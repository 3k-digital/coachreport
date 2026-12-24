import { expect, test } from 'bun:test';
import { captureStill } from './still.ts';

// Spec 5.5: the time of a still is the point of the video it was taken from, also while the video plays.

test('a still carries the time of the drawn frame, not the time after encoding', async () => {
	let now = 1.2;
	const video = {
		readyState: 4,
		seeking: false,
		paused: false,
		videoWidth: 960,
		videoHeight: 540,
		get currentTime() {
			return now;
		}
	} as unknown as HTMLVideoElement;
	let drawnAt: number | null = null;
	const canvas = {
		width: 0,
		height: 0,
		getContext: () => ({
			drawImage: (source: unknown) => {
				if (source === video) drawnAt = now;
			}
		}),
		// The video plays on while the JPEG is encoded.
		toBlob: (done: (blob: Blob | null) => void) =>
			setTimeout(() => {
				now += 0.3;
				done(new Blob([new Uint8Array(1000)], { type: 'image/jpeg' }));
			}, 0)
	};
	const create = document.createElement.bind(document);
	document.createElement = ((tag: string) => (tag === 'canvas' ? canvas : create(tag))) as typeof document.createElement;
	try {
		const result = await captureStill(video);
		expect(drawnAt).not.toBeNull();
		expect(result.ok && result.still.zeit).toBe(drawnAt!);
		expect(now).toBeGreaterThan(drawnAt!);
	} finally {
		document.createElement = create;
	}
});

// Ruling R51: a video whose still would have an edge below 16 px gives no still (format 1 rejects it).
test.each([
	[10, 10],
	[960, 10]
])('a %i x %i video gives no still, with its own reason', async (videoWidth, videoHeight) => {
	const video = { readyState: 4, seeking: false, paused: true, videoWidth, videoHeight, currentTime: 0 } as unknown as HTMLVideoElement;
	let drawn = false;
	const canvas = {
		width: 0,
		height: 0,
		getContext: () => ({ drawImage: () => void (drawn = true) }),
		toBlob: (done: (blob: Blob | null) => void) => done(new Blob([new Uint8Array(100)], { type: 'image/jpeg' }))
	};
	const create = document.createElement.bind(document);
	document.createElement = ((tag: string) => (tag === 'canvas' ? canvas : create(tag))) as typeof document.createElement;
	try {
		expect(await captureStill(video)).toEqual({ ok: false, grund: 'zu-klein' });
		expect(drawn).toBe(false);
	} finally {
		document.createElement = create;
	}
});
