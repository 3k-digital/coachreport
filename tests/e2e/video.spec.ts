import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openApp, slowVideoCheck } from './helpers.ts';

// Spec 5.1 (accepting by a shown frame), 5.4 (frame step) and 5.5 (stills); ticket 83 (no fixed duration).
// The videos come from tests/fixtures/make-videos.ts.

/** Puts bytes into the page as `scratch.file` (a File with the given name and type). */
async function putBytes(page: Page, bytes: Uint8Array, name: string, type: string): Promise<void> {
	await page.evaluate(
		({ name, type, base64 }) => {
			const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
			window.__coachreport.scratch.file = new File([bytes], name, { type });
		},
		{ name, type, base64: Buffer.from(bytes).toString('base64') }
	);
}

const putFile = (page: Page, name: string, type: string) => putBytes(page, readFileSync(`tests/fixtures/${name}`), name, type);

/** Shows `scratch.file` in a visible muted `<video>` (`scratch[key]`); resolves at `loadedmetadata`. */
function mountVideo(page: Page, key = 'video'): Promise<void> {
	return page.evaluate(async (key) => {
		const s = window.__coachreport.scratch;
		const video = document.createElement('video');
		video.muted = true;
		video.playsInline = true;
		video.width = 320;
		document.body.append(video);
		video.src = URL.createObjectURL(s.file as File);
		await new Promise((resolve, reject) => {
			video.onloadedmetadata = resolve;
			video.onerror = () => reject(new Error('video error'));
		});
		s[key] = video;
	}, key);
}

/** Records `ms` of a canvas in bright changing colours with MediaRecorder as VP8 WebM and returns the bytes. */
async function recordWebm(page: Page, ms: number): Promise<Uint8Array> {
	const base64 = await page.evaluate(async (ms) => {
		const canvas = document.createElement('canvas');
		canvas.width = 320;
		canvas.height = 180;
		const ctx = canvas.getContext('2d')!;
		const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm;codecs=vp8' });
		const chunks: Blob[] = [];
		recorder.ondataavailable = (e) => chunks.push(e.data);
		const stopped = new Promise((resolve) => (recorder.onstop = resolve));
		let n = 0;
		const draw = () => {
			ctx.fillStyle = `hsl(${(n++ * 15) % 360} 80% 55%)`;
			ctx.fillRect(0, 0, 320, 180);
		};
		draw();
		const timer = setInterval(draw, 40);
		recorder.start();
		await new Promise((resolve) => setTimeout(resolve, ms));
		recorder.stop();
		await stopped;
		clearInterval(timer);
		const reader = new FileReader();
		const url = await new Promise<string>((resolve) => {
			reader.onload = () => resolve(reader.result as string);
			reader.readAsDataURL(new Blob(chunks));
		});
		return url.slice(url.indexOf(',') + 1);
	}, ms);
	return new Uint8Array(Buffer.from(base64, 'base64'));
}

type Element = { id: number; start: number; data: number; end: number };

/** EBML variable-length number at `i`: its value (ID with marker bits, size without) and length. */
function vint(bytes: Uint8Array, i: number, keepMarker: boolean): [number, number] {
	let length = 1;
	while (length <= 8 && !(bytes[i] & (0x100 >> length))) length++;
	let value = keepMarker ? bytes[i] : bytes[i] & (0xff >> length);
	for (let k = 1; k < length; k++) value = value * 256 + bytes[i + k];
	return [value, length];
}

/** The child elements between `from` and `to`. */
function children(bytes: Uint8Array, from: number, to: number): Element[] {
	const out: Element[] = [];
	for (let i = from; i < to; ) {
		const [id, idLength] = vint(bytes, i, true);
		const [size, sizeLength] = vint(bytes, i + idLength, false);
		const data = i + idLength + sizeLength;
		out.push({ id, start: i, data, end: Math.min(data + size, to) });
		i = data + size;
	}
	return out;
}

const SEGMENT = 0x18538067;
const INFO = 0x1549a966;
const DURATION = 0x4489;
const CLUSTER = 0x1f43b675;

function segmentChildren(bytes: Uint8Array): Element[] {
	const segment = children(bytes, 0, bytes.length).find((e) => e.id === SEGMENT)!;
	return children(bytes, segment.data, segment.end);
}

/** Offset of the first Cluster: everything before it is the header. */
const firstCluster = (bytes: Uint8Array) => segmentChildren(bytes).find((e) => e.id === CLUSTER)!.start;

/**
 * The recording with its Duration element overwritten by a Void element of the same length, as older
 * Chromium and other recorders write it (ticket 83); Chromium 160 itself writes a duration on stop.
 */
function withoutDuration(bytes: Uint8Array): Uint8Array {
	const out = bytes.slice();
	const info = segmentChildren(out).find((e) => e.id === INFO)!;
	const duration = children(out, info.data, info.end).find((e) => e.id === DURATION)!;
	const length = duration.end - duration.start;
	out.fill(0, duration.start, duration.end);
	out[duration.start] = 0xec; // Void
	out[duration.start + 1] = 0x80 | (length - 2); // one-byte size
	return out;
}

test.beforeEach(async ({ page }) => {
	await openApp(page);
});

test('a video with picture is accepted with its duration', async ({ page }) => {
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	const result = await page.evaluate(() => window.__coachreport.probeVideo(window.__coachreport.scratch.file as File));
	expect(result).toMatchObject({ ok: true, breite: 960, hoehe: 540 });
	expect(result.ok && result.dauer).toBeCloseTo(2, 1);
	expect(await page.locator('video').count()).toBe(0); // the hidden probe element is gone
});

test('a video that shows its first picture only after 4 s is accepted (ruling R50)', async ({ page }) => {
	await slowVideoCheck(page, 4000);
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	const result = await page.evaluate(() => window.__coachreport.probeVideo(window.__coachreport.scratch.file as File));
	expect(result).toMatchObject({ ok: true, breite: 960, hoehe: 540 });
});

/** Checks `scratch.file`. The answer does not wait until the time for the first picture is over, which takes 8 s. */
async function refusedAtOnce(page: Page): Promise<string | null> {
	const { result, ms } = await page.evaluate(async () => {
		const start = performance.now();
		const result = await window.__coachreport.probeVideo(window.__coachreport.scratch.file as File);
		return { result, ms: performance.now() - start };
	});
	expect(ms).toBeLessThan(4000);
	return result.ok ? null : result.grund;
}

test('audio only is rejected at once', async ({ page }) => {
	await putFile(page, 'ton.m4a', 'audio/mp4');
	expect(await refusedAtOnce(page)).toBe('kein-bild');
});

test('a camcorder file without picture gets the camcorder way out at once', async ({ page }) => {
	await putBytes(page, new Uint8Array(4096).fill(0x47), 'FAHRT0001.MTS', 'video/mp2t');
	expect(await refusedAtOnce(page)).toBe('camcorder');
});

test('portrait still is rotated and at most 300 KB', async ({ page }) => {
	// Both fixtures carry the same picture; the portrait one is stored landscape with a 90° rotation.
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page, 'quer');
	await putFile(page, 'hoch-2s.mp4', 'video/mp4');
	await mountVideo(page, 'hoch');
	const still = await page.evaluate(async () => {
		const c = window.__coachreport;
		const pixels = async (video: HTMLVideoElement) => {
			if (!(await c.seekSeconds(video, 0.5))) throw new Error('no frame after the jump');
			const capture = await c.captureStill(video);
			if (!capture.ok) throw new Error(capture.grund);
			const result = capture.still;
			const bitmap = await createImageBitmap(result.blob);
			const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
			ctx.drawImage(bitmap, 0, 0);
			return { result, w: bitmap.width, h: bitmap.height, data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data };
		};
		const quer = await pixels(c.scratch.quer as HTMLVideoElement);
		const hoch = await pixels(c.scratch.hoch as HTMLVideoElement);
		// Mean difference of the portrait still against the landscape one turned by 90° either way.
		const diff = (source: (x: number, y: number) => [number, number]) => {
			let sum = 0;
			let n = 0;
			for (let y = 0; y < hoch.h; y += 7) {
				for (let x = 0; x < hoch.w; x += 7) {
					const [qx, qy] = source(x, y);
					const a = (y * hoch.w + x) * 4;
					const b = (qy * quer.w + qx) * 4;
					for (let k = 0; k < 3; k++) sum += Math.abs(hoch.data[a + k] - quer.data[b + k]);
					n += 3;
				}
			}
			return sum / n;
		};
		const turned = Math.min(diff((x, y) => [quer.w - 1 - y, x]), diff((x, y) => [y, quer.h - 1 - x]));
		const { breite, hoehe, blob } = hoch.result;
		return { breite, hoehe, size: blob.size, type: blob.type, bild: [hoch.w, hoch.h], turned };
	});
	expect(still).toMatchObject({ breite: 540, hoehe: 960, type: 'image/jpeg', bild: [540, 960] });
	expect(still.size).toBeLessThanOrEqual(300_000);
	expect(still.turned).toBeLessThan(15); // the picture itself is upright, not squeezed into portrait
});

test('a video below 960 px keeps its own size in the still (ticket 88)', async ({ page }) => {
	await putFile(page, 'kurz-1s.mp4', 'video/mp4'); // 640 x 360
	await mountVideo(page);
	const still = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		if (!(await c.seekSeconds(video, 0.5))) throw new Error('no frame after the jump');
		const capture = await c.captureStill(video);
		if (!capture.ok) throw new Error(capture.grund);
		const result = capture.still;
		const bitmap = await createImageBitmap(result.blob);
		return { breite: result.breite, hoehe: result.hoehe, bild: [bitmap.width, bitmap.height] };
	});
	expect(still).toEqual({ breite: 640, hoehe: 360, bild: [640, 360] });
});

test('still before first play waits for the frame', async ({ page }) => {
	// Chromium decodes a local file straight to readyState 4. Media Source with only the header appended
	// holds the video at readyState 1, as Safari does before the first play; the pictures follow 300 ms
	// after the still was asked for (the jump on the phone takes up to 300 ms, spec 5.5).
	const webm = await recordWebm(page, 1000);
	await putBytes(page, webm, 'aufnahme.webm', 'video/webm');
	const still = await page.evaluate(async (cluster) => {
		const c = window.__coachreport;
		const bytes = new Uint8Array(await (c.scratch.file as File).arrayBuffer());
		const source = new MediaSource();
		const video = document.createElement('video');
		video.muted = true;
		video.width = 320;
		document.body.append(video);
		video.src = URL.createObjectURL(source);
		await new Promise((resolve) => source.addEventListener('sourceopen', resolve, { once: true }));
		const buffer = source.addSourceBuffer('video/webm;codecs=vp8');
		const append = (part: Uint8Array<ArrayBuffer>) =>
			new Promise((resolve) => {
				buffer.addEventListener('updateend', resolve, { once: true });
				buffer.appendBuffer(part);
			});
		const metadata = new Promise((resolve) => video.addEventListener('loadedmetadata', resolve, { once: true }));
		await append(bytes.subarray(0, cluster));
		await metadata;
		const readyStateBefore = video.readyState;
		const capture = c.captureStill(video);
		await new Promise((resolve) => setTimeout(resolve, 300));
		await append(bytes.subarray(cluster));
		const captured = await capture;
		if (!captured.ok) return { readyStateBefore, result: null };
		const result = captured.still;
		const bitmap = await createImageBitmap(result.blob);
		const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
		const ctx = canvas.getContext('2d')!;
		ctx.drawImage(bitmap, 0, 0);
		const px = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
		let bright = 0;
		for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 60) bright++;
		return { readyStateBefore, result: { breite: result.breite, hoehe: result.hoehe, bright: bright / (px.length / 4) } };
	}, firstCluster(webm));
	expect(still.readyStateBefore).toBe(1);
	expect(still.result).toMatchObject({ breite: 320, hoehe: 180 }); // the recording's own size, not scaled up to 960
	expect(still.result!.bright).toBeGreaterThan(0.5); // a real picture, not an empty black canvas
});

test('a recording with infinite duration gets its real duration', async ({ page }) => {
	await putBytes(page, withoutDuration(await recordWebm(page, 2000)), 'aufnahme.webm', 'video/webm');
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		const file = c.scratch.file as File;
		// The recording really has no fixed duration in this browser.
		const plain = document.createElement('video');
		plain.muted = true;
		plain.src = URL.createObjectURL(file);
		await new Promise((resolve) => (plain.onloadedmetadata = resolve));
		return { reported: plain.duration, probe: await c.probeVideo(file) };
	});
	expect(result.reported).toBe(Infinity);
	expect(result.probe).toEqual({ ok: true, dauer: expect.any(Number), breite: 320, hoehe: 180 });
	expect(result.probe.ok && result.probe.dauer).toBeGreaterThan(1.7);
	expect(result.probe.ok && result.probe.dauer).toBeLessThan(2.5);
});

test('frame step moves by the measured frame duration', async ({ page }) => {
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page);
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		const before = c.measureFrameDuration(video); // starts measuring, 1/30 s until measured
		await video.play();
		await new Promise((resolve) => setTimeout(resolve, 600));
		video.pause();
		const measured = c.measureFrameDuration(video);
		const t0 = video.currentTime;
		const forward = await c.stepFrame(video, 1);
		const t1 = video.currentTime;
		const back = await c.stepFrame(video, -1);
		const t2 = video.currentTime;
		const jumped = await c.seekSeconds(video, 1.5);
		return { before, measured, forward, back, step: t1 - t0, stepBack: t1 - t2, jumped, at: video.currentTime };
	});
	expect(result.before).toBeCloseTo(1 / 30, 5);
	expect(result.measured).toBeCloseTo(0.04, 3); // the fixture has 25 frames per second
	expect(result).toMatchObject({ forward: true, back: true, jumped: true });
	expect(result.step).toBeGreaterThan(0.02);
	expect(result.step).toBeLessThan(0.08);
	expect(result.stepBack).toBeCloseTo(0.04, 3);
	expect(result.at).toBeCloseTo(1.5, 2);
});

test('a still after a jump without play, with frame tracking running, takes the shown frame', async ({ page }) => {
	// 25 fps, nothing measured yet (1/30 s assumed): at 0.079 s the shown frame starts at 0.04 s, more than
	// 1/30 s before currentTime. The frame on screen is the right one, so no wait and no null.
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page);
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		c.measureFrameDuration(video);
		const jumped = await c.seekSeconds(video, 0.079);
		let start = performance.now();
		const first = await c.captureStill(video);
		const firstMs = performance.now() - start;
		// A second jump within the same frame, still in flight when the still is asked for.
		video.currentTime = 0.075;
		start = performance.now();
		const second = await c.captureStill(video);
		const secondMs = performance.now() - start;
		return { jumped, first: first.ok, firstMs, second: second.ok, secondMs };
	});
	expect(result).toMatchObject({ jumped: true, first: true, second: true });
	expect(result.firstMs).toBeLessThan(1000);
	expect(result.secondMs).toBeLessThan(1000);
});

test('at the end of the video a second jump there brings no frame, and the still is taken all the same', async ({ page }) => {
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page);
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		c.measureFrameDuration(video);
		const jumped = await c.seekSeconds(video, video.duration);
		await new Promise((resolve) => setTimeout(resolve, 100));
		const again = await c.seekSeconds(video, video.duration + 1);
		const capture = await c.captureStill(video);
		return { jumped, again, zeit: capture.ok ? capture.still.zeit : null, dauer: video.duration };
	});
	expect(result).toMatchObject({ jumped: true, again: true, zeit: result.dauer });
});

test('a second jump to the start of a video in a loop brings no frame, and the still is taken all the same', async ({ page }) => {
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page);
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		// As in the app (`Stage.svelte`).
		video.loop = true;
		c.measureFrameDuration(video);
		const jumped = await c.seekSeconds(video, 0);
		await new Promise((resolve) => setTimeout(resolve, 100));
		const again = await c.seekSeconds(video, 0);
		const start = performance.now();
		const capture = await c.captureStill(video);
		return { jumped, again, zeit: capture.ok ? capture.still.zeit : null, ms: performance.now() - start };
	});
	expect(result).toMatchObject({ jumped: true, again: true, zeit: 0 });
	expect(result.ms).toBeLessThan(1000);
});

test('a still during a jump without frame tracking waits for the new frame, not for seeked', async ({ page }) => {
	await putFile(page, 'quer-2s.mp4', 'video/mp4');
	await mountVideo(page);
	const order = await page.evaluate(async () => {
		const c = window.__coachreport;
		const video = c.scratch.video as HTMLVideoElement;
		const order: string[] = [];
		video.addEventListener('seeked', () => order.push('seeked'), { once: true });
		video.requestVideoFrameCallback(() => order.push('frame'));
		video.currentTime = 1;
		order.push((await c.frameReady(video)) ? 'ready' : 'timeout');
		return order;
	});
	// `frame` before `ready`: the still is taken only after the frame from the jump was presented.
	expect(order.indexOf('frame')).toBeGreaterThanOrEqual(0);
	expect(order.indexOf('frame')).toBeLessThan(order.indexOf('ready'));
});
