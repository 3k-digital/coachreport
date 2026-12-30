import { expect, test, type Locator, type Page } from '@playwright/test';
import {
	accept, band, dropFile, fileAt, multiTap, openApp, openContent, openMenu, openNew, openStation, painted, REPORT_ID as ID, reportFileText, seedReport, settled, slowFileCheck, slowVideo, slowVideoCheck, storageFull,
	stillEditor, stored, videoReady, VIDEOS, type Seed
} from './helpers.ts';

// A phone held sideways (spec 2, 6.4, 11.1 and 14): „Bewerten“ goes on with the video as large as possible, everything
// else asks for the phone to be held upright. Whatever was under way when the phone turns has to survive it or end cleanly.

const UP = { width: 360, height: 680 };
const SIDE = { width: 680, height: 360 };
const NOTICE = 'Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.';
const KURZ = { gb1: 'Rhythmisch und kurvenangepasst', gb2: 'Aktionen aus den Beinen', gb3: 'Skienden folgen den Skispitzen' };

test.use({ viewport: UP, hasTouch: true, isMobile: true });

const notice = (page: Page) => page.getByText(NOTICE, { exact: true });
const turn = (page: Page, size: { width: number; height: number }) => page.setViewportSize(size);
/** The app has taken its place for a phone held sideways, or for one held upright. */
const lies = (page: Page) => expect(page.getByRole('banner')).toBeHidden();
const stands = (page: Page) => expect(page.getByRole('banner')).toBeVisible();

/** Opens „Bewerten“ upright and turns the phone, as a hand does. */
async function openSideways(page: Page, seed?: Seed, size = SIDE): Promise<void> {
	await openStation(page, 'bewerten', seed);
	await turn(page, size);
	await lies(page);
}
/** `size` and the height of the band of the test instance, so the app has the whole window of a phone. */
async function withTestBand(page: Page, { width, height }: { width: number; height: number }): Promise<{ width: number; height: number }> {
	const testBand = page.getByText(/^Testinstanz/);
	await turn(page, { width, height });
	return { width, height: height + Math.round((await testBand.boundingBox())!.height) };
}

const light = (page: Page) => page.getByRole('group', { name: /^Ampel/ });
const LEVELS = ['Grün', 'Gelb', 'Orange', 'Rot'] as const;
const level = (page: Page, name: (typeof LEVELS)[number]) => light(page).getByRole('button', { name, exact: true });
const counter = (page: Page) => page.getByRole('img', { name: /^Merkmal \d+ von \d+$/ });
const title = (page: Page) => page.getByRole('heading', { level: 2 });
const tools = (page: Page) => page.getByRole('navigation', { name: 'Werkzeuge' });
const tool = (page: Page, name: string) => tools(page).getByRole('button', { name, exact: true });
const line = (page: Page) => page.getByRole('group', { name: 'Zeitleiste' });
const timeBar = (page: Page) => page.getByRole('slider', { name: 'Stelle im Video' });
const hint = (page: Page) => page.getByRole('textbox', { name: /^Hinweis/ });
const content = (page: Page) => page.getByRole('dialog', { name: /^Report (von|ohne)/ });
/** The lower bar: what stands beside the time bar. */
const bar = (page: Page) => page.getByRole('region', { name: 'Merkmal', exact: true });

/** The dark surface. Without a video it says why and offers the choice. */
const stage = (page: Page) => page.getByRole('region', { name: 'Video' });
/** Taps a button that opens the file chooser and takes `file` there. */
async function pick(page: Page, button: Locator, file: string): Promise<void> {
	const chooser = page.waitForEvent('filechooser');
	await button.tap();
	await (await chooser).setFiles(file);
}

const box = async (what: Locator) => (await what.boundingBox())!;
const right = (b: { x: number; width: number }) => b.x + b.width;
const bottom = (b: { y: number; height: number }) => b.y + b.height;
/** The paragraph `text` lies in `outer` with all its lines, no word is wider than it and nothing is cut. */
async function isWhole(text: Locator, outer: Locator): Promise<void> {
	const [p, o] = [await box(text), await box(outer)];
	const beyond = await text.evaluate((el) => ({ wide: el.scrollWidth - el.clientWidth, high: el.scrollHeight - el.clientHeight }));
	expect(beyond.wide).toBe(0);
	// The letters of a tight line reach 1 px beyond it.
	expect(beyond.high).toBeLessThanOrEqual(1);
	expect(p.x).toBeGreaterThanOrEqual(o.x);
	expect(right(p)).toBeLessThanOrEqual(right(o));
	expect(p.y).toBeGreaterThanOrEqual(o.y - 0.5);
	expect(bottom(p)).toBeLessThanOrEqual(bottom(o) + 0.5);
}
const levelOf = async (page: Page, id: string) => (await stored(page)).bewertungen.find((b) => b.merkmal === id)?.ampel;
const video = (page: Page) => page.locator('video').evaluate((v: HTMLVideoElement) => ({ at: v.currentTime, plays: !v.paused }));
const seek = (page: Page, s: number) =>
	page.locator('video').evaluate(async (v: HTMLVideoElement, s) => {
		await new Promise((done) => {
			v.addEventListener('seeked', done, { once: true });
			v.currentTime = s;
		});
	}, s);
const entry = (page: Page) => page.evaluate(() => JSON.stringify(history.state));
const stillsAt = (page: Page, merkmal: string) =>
	page.evaluate(
		async ([id, merkmal]) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).filter((s) => s.merkmal === merkmal).length,
		[ID, merkmal]
	);
/** Longer than the 500 ms of the advance. */
const wait = (page: Page) => page.waitForTimeout(700);

/** The page keeps hold of the video element and notes every loading and every jump it makes from now on. */
const watchVideo = (page: Page) =>
	page.evaluate(() => {
		const v = document.querySelector('video')!;
		const events: string[] = [];
		window.__coachreport.scratch.video = { v, events };
		for (const type of ['loadstart', 'emptied', 'seeking']) v.addEventListener(type, () => events.push(type));
	});
const watched = (page: Page) =>
	page.evaluate(() => {
		const { v, events } = window.__coachreport.scratch.video as { v: HTMLVideoElement; events: string[] };
		return { same: v === document.querySelector('video'), events };
	});

/** Where the focus is. In a field it would open the keyboard of the screen. */
const focus = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement!;
		if (el === document.body) return 'nowhere';
		if (!el.checkVisibility({ visibilityProperty: true })) return 'out of sight';
		return el.matches('textarea, input') ? 'in a field' : `on ${el.getAttribute('aria-label') ?? el.textContent!.trim()}`;
	});

/** One finger on the glass. */
async function finger(page: Page) {
	const cdp = await page.context().newCDPSession(page);
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number; y: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
	let at = { x: 0, y: 0 };
	return {
		down: (x: number, y: number) => send('touchStart', [(at = { x, y })]),
		async by(dx: number, dy: number): Promise<void> {
			const { x, y } = at;
			for (let i = 1; i <= 6; i++) await send('touchMove', [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }]);
			at = { x: x + dx, y: y + dy };
		},
		up: () => send('touchEnd', [])
	};
}

/** The safe areas of a phone with a notch, for `env(safe-area-inset-*)`. */
async function notch(page: Page, insets: { left: number; right: number; bottom: number }): Promise<void> {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
}

test.describe('Bewerten', () => {
	test('held sideways in Bewerten: the video is at least 570 px wide, tools left, traffic light right', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await turn(page, await withTestBand(page, SIDE));
		await lies(page);
		await expect(notice(page)).toHaveCount(0);
		await expect.poll(async () => (await box(page.locator('video'))).width).toBeGreaterThanOrEqual(570);
		const picture = await box(page.locator('video'));

		const names = ['Zur Station Fahrt', 'Zeitlupe', 'Abspielen', 'Standbild', 'Nächstes Merkmal'];
		await expect(tools(page).getByRole('button')).toHaveCount(5);
		let above = 0;
		for (const name of names) {
			const b = await box(tool(page, name));
			expect(b.x).toBe(0);
			expect(right(b)).toBeLessThanOrEqual(picture.x + 0.5);
			expect(b.width).toBeGreaterThanOrEqual(44);
			expect(b.height).toBeGreaterThanOrEqual(44);
			expect(b.y).toBeGreaterThanOrEqual(above - 0.5);
			above = bottom(b);
		}
		above = 0;
		for (const name of LEVELS) {
			const b = await box(level(page, name));
			expect(b.x).toBeGreaterThanOrEqual(right(picture) - 0.5);
			expect(right(b)).toBeCloseTo(680, 0);
			expect(b.width).toBeGreaterThanOrEqual(44);
			expect(b.height).toBeGreaterThanOrEqual(44);
			expect(b.y).toBeGreaterThanOrEqual(above - 0.5);
			above = bottom(b);
		}
		// Below them one bar of 36 px: the time bar, then number, title and level.
		const [time, state] = [await box(line(page)), await box(bar(page))];
		expect([time.x, time.height, state.height]).toEqual([0, 36, 36]);
		expect(Math.abs(time.y - bottom(picture))).toBeLessThanOrEqual(1);
		expect(state.y).toBeCloseTo(time.y, 0);
		expect(state.x).toBeCloseTo(right(time), 0);
		expect(right(state)).toBeCloseTo(680, 0);
		await expect(bar(page)).toHaveText(/1\/17.*Rhythmisch und kurvenangepasst.*offen/);
		// Nobody writes here and no sheet opens.
		await expect(hint(page)).toBeHidden();
		await expect(page.getByRole('button', { name: 'Alle Merkmale und Stationen' })).toBeHidden();
	});

	// The sizes of the phones the design was made for and a low window of a browser, each also with a band on top.
	for (const { width, height } of [SIDE, { width: 640, height: 320 }, { width: 740, height: 360 }, { width: 915, height: 412 }, { width: 568, height: 320 }, { width: 640, height: 280 }]) {
		for (const kind of ['hoch', 'quer'] as const) {
			test(`every part stands beside the others and keeps its size (${width} × ${height}, ${kind})`, async ({ page }) => {
				// With a still the word below its button takes two lines.
				await openStation(page, 'bewerten', { video: kind, stills: [{ merkmal: 'gb1' }] });
				await turn(page, await withTestBand(page, { width, height }));
				await lies(page);
				await expect(tools(page)).toContainText('Standbild 1/2');
				const check = async ({ least, words }: { least: number; words: boolean }) => {
					await painted(page);
					await settled(page);
					const [t, p, l, z, s] = await Promise.all([tools(page), page.locator('video'), light(page), line(page), bar(page)].map(box));
					expect(right(t)).toBeLessThanOrEqual(p.x + 0.5);
					expect(right(p)).toBeLessThanOrEqual(l.x + 0.5);
					expect(right(l)).toBeCloseTo(width, 0);
					expect(bottom(p)).toBeLessThanOrEqual(z.y + 0.5);
					expect(bottom(t)).toBeLessThanOrEqual(z.y + 0.5);
					expect(bottom(l)).toBeLessThanOrEqual(z.y + 0.5);
					// In the middle of the room between them.
					expect(p.y - t.y).toBeCloseTo(z.y - bottom(p), 0);
					expect(p.x - right(t)).toBeCloseTo(l.x - right(p), 0);
					expect([z.height, s.height]).toEqual([36, 36]);
					expect(bottom(s)).toBeCloseTo(await page.evaluate(() => innerHeight), 0);
					// Whole, neither cropped nor stretched, and as high or as wide as the room allows.
					expect(p.width / p.height).toBeCloseTo(kind === 'hoch' ? 9 / 16 : 16 / 9, 1);
					expect(Math.min(l.x - right(t) - p.width, z.y - t.y - p.height)).toBeLessThanOrEqual(1);
					const buttons = await tools(page)
						.getByRole('button')
						.evaluateAll((all) =>
							all.map((el) => {
								const { top, bottom, height } = el.getBoundingClientRect();
								const parts = [...el.children].map((part) => part.getBoundingClientRect()).filter((part) => part.height);
								return { height, whole: parts.every((part) => part.top >= top - 0.5 && part.bottom <= bottom + 0.5) };
							})
						);
					expect(buttons).toHaveLength(5);
					for (const { height, whole } of buttons) {
						expect(whole).toBe(true);
						expect(height).toBeGreaterThanOrEqual(least);
						// Without the words nothing makes one of them higher than the others.
						if (!words) expect(height).toBeCloseTo(buttons[0].height, 0);
					}
					for (const word of ['Fahrt', 'Zeitlupe', 'Standbild 1/2']) await expect(tools(page).getByText(word, { exact: true })).toBeVisible({ visible: words });
					for (const name of LEVELS) expect((await box(level(page, name))).height).toBeGreaterThanOrEqual(44);
				};
				await check({ least: 44, words: true });
				await storageFull(page);
				await expect(band(page)).toBeVisible();
				// In the low window a band leaves five times 40 px: the size of a small target (spec 2, 3.2), without the words.
				await check(height < 320 ? { least: 40, words: false } : { least: 44, words: true });
			});
		}
	}

	// Here every frame counts, so that `painted` above hides no moment in which a part stands wrong.
	test('no frame shows the parts at their old places when the phone turns or a band comes or goes', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		type Painted = { window: string; top: number; off: number };
		await page.evaluate(() => {
			const frames: Painted[] = (window.__coachreport.scratch.frames = []);
			const look = () => {
				// The first report of an IntersectionObserver holds the boxes as this frame paints them, after every ResizeObserver.
				const observer = new IntersectionObserver((entries) => {
					observer.disconnect();
					const [area, sheet, head, ...low] = entries.map((e) => e.boundingClientRect);
					const { width, height } = entries[0].rootBounds!;
					// The sheet reaches the right edge; sideways the time bar and the title beside it end at the lower one.
					const off = [area.bottom - height, sheet.right - width, ...low.map((part) => part.bottom - height)];
					frames.push({ window: `${width} × ${height}`, top: head.height - (width > height ? 0 : 44), off: Math.max(...off.map(Math.abs)) });
				});
				const sideways = innerWidth > innerHeight;
				for (const part of ['.rahmen', '.blatt', '.oben', ...(sideways ? ['.zeitleiste', '[aria-label="Merkmal"]'] : [])]) observer.observe(document.querySelector(part)!);
				requestAnimationFrame(look);
			};
			requestAnimationFrame(look);
		});
		const frames = () => page.evaluate(() => window.__coachreport.scratch.frames as Painted[]);
		const last = async () => (await frames()).at(-1);
		await expect.poll(last).toMatchObject({ window: '360 × 680' });
		const { top } = (await last())!;
		const shows = (size: string, withBand: boolean) =>
			expect
				.poll(async () => {
					const now = (await last())!;
					return [now.window, now.top > top + 30];
				})
				.toEqual([size, withBand]);

		await turn(page, SIDE);
		await shows('680 × 360', false);
		await storageFull(page);
		await shows('680 × 360', true);
		await storageFull(page, false);
		await shows('680 × 360', false);
		await storageFull(page);
		await shows('680 × 360', true);
		await turn(page, UP);
		await shows('360 × 680', true);
		await turn(page, SIDE);
		await shows('680 × 360', true);
		expect((await frames()).filter((f) => f.off > 0.5)).toEqual([]);
	});

	test('beside a notch every control stays in the safe area, and the video in the middle of the rest', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		await notch(page, { left: 44, right: 30, bottom: 21 });
		await turn(page, { width: 812, height: 375 });
		await lies(page);
		await expect.poll(async () => (await box(tools(page))).width).toBe(96);
		for (const b of await tools(page).getByRole('button').all()) {
			const { x, width } = await box(b);
			expect(x).toBeGreaterThanOrEqual(44);
			expect(width).toBeGreaterThanOrEqual(44);
		}
		for (const name of LEVELS) {
			const b = await box(level(page, name));
			expect(right(b)).toBeLessThanOrEqual(812 - 30);
			expect(b.width).toBeGreaterThanOrEqual(44);
		}
		const [z, s, p, l] = [await box(line(page)), await box(bar(page)), await box(page.locator('video')), await box(light(page))];
		expect(z.x).toBe(44);
		expect(right(s)).toBeCloseTo(812 - 30, 0);
		expect(bottom(s)).toBeCloseTo(375 - 21, 0);
		expect(p.x - 96).toBeCloseTo(l.x - right(p), 0);
		// The colour of the bar goes on to the edges of the glass.
		const ground = await page.evaluate(() => {
			const colour = (x: number, y: number) => {
				let el = document.elementFromPoint(x, y);
				while (el && getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)') el = el.parentElement;
				return el && getComputedStyle(el).backgroundColor;
			};
			return [colour(5, innerHeight - 30), colour(innerWidth - 5, innerHeight - 30), colour(400, innerHeight - 5), getComputedStyle(document.querySelector('[data-layout] .spalte')!).backgroundColor];
		});
		expect(new Set(ground).size).toBe(1);
	});

	test('beside a notch a band stands in the safe area too', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await storageFull(page);
		await notch(page, { left: 44, right: 44, bottom: 21 });
		await turn(page, { width: 812, height: 375 });
		await lies(page);
		await expect.poll(async () => (await box(band(page).locator('.icon'))).x).toBeGreaterThanOrEqual(44);
	});

	// The two narrow ones are halves of a split screen.
	for (const disziplin of ['Ski', 'Snowboard'] as const) {
		for (const width of [330, 395, 568, 640, 680]) {
			test(`every short title shows whole in the lower bar (${disziplin}, ${width} px)`, async ({ page }) => {
				await openApp(page);
				const auswahl = await page.evaluate((d) => window.__coachreport.catalog.merkmale.filter((m) => m.fassungen[d]?.fassung).map((m) => m.id), disziplin);
				await seedReport(page, { video: 'quer', over: { disziplin, auswahl } });
				await openApp(page, `/report/bewerten#${ID}`);
				await turn(page, { width, height: 320 });
				await lies(page);
				// What the title takes leaves enough of the time bar for a finger.
				expect((await box(timeBar(page))).width).toBeGreaterThanOrEqual(44);
				const cut: string[] = [];
				for (let n = 1; n <= auswahl.length; n++) {
					// Out of sight in the narrow ones, where the title needs its room, but still there for a screen reader.
					await expect(counter(page)).toHaveText(`${n}/${auswahl.length}`);
					await page.waitForTimeout(280);
					cut.push(
						...(await bar(page).evaluate((el) => {
							const h2 = [...el.querySelectorAll('h2')].find((h) => !h.closest('[aria-hidden]'))!;
							const outer = el.getBoundingClientRect();
							const range = document.createRange();
							range.selectNodeContents(h2);
							const { top, bottom } = h2.getBoundingClientRect();
							const word = [...el.querySelectorAll('.wort')].find((h) => !h.closest('[aria-hidden]'))!.getBoundingClientRect();
							const number = [...el.querySelectorAll('.nr')].find((h) => !h.closest('[aria-hidden]'))!.getBoundingClientRect();
							const from = number.width > 1 ? number.right : outer.left;
							const whole = [...range.getClientRects()].every((r) => r.left >= from && r.right <= word.left + 0.5);
							return whole && top >= outer.top - 0.5 && bottom <= outer.bottom + 0.5 ? [] : [h2.textContent!];
						}))
					);
					if (n < auswahl.length) await tool(page, 'Nächstes Merkmal').tap();
				}
				expect(cut).toEqual([]);
			});
		}
	}

	test('turning keeps feature, position and a hint not yet saved, and pauses the video', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		await tool(page, 'Nächstes Merkmal').tap();
		await expect(counter(page)).toHaveText('2/17');
		await title(page).getByRole('button').tap();
		await settled(page);
		await seek(page, 0.6);
		await watchVideo(page);
		await tool(page, 'Abspielen').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		await hint(page).tap();
		await hint(page).pressSequentially('Hüfte bleibt hinten');
		await expect(hint(page)).toBeFocused();
		const before = (await video(page)).at;

		await turn(page, SIDE);
		await lies(page);
		await expect.poll(async () => (await video(page)).plays).toBe(false);
		const { at } = await video(page);
		// It ran on for the moment the turn took, and it has not begun anew.
		expect(at).toBeGreaterThanOrEqual(before);
		expect(at - before).toBeLessThan(1);
		await expect(counter(page)).toHaveText('2/17');
		await expect(title(page)).toHaveText(KURZ.gb2);
		// Out of the field, so the keyboard of the screen closes, and what stood in it is saved.
		await expect(hint(page)).toBeHidden();
		expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
		await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb2')?.hinweis).toBe('Hüfte bleibt hinten');

		await turn(page, UP);
		await stands(page);
		await expect(counter(page)).toHaveText('2/17');
		// The sheet is as large as it was.
		await expect(title(page).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
		await expect(hint(page)).toHaveValue('Hüfte bleibt hinten');
		expect(await video(page)).toEqual({ at, plays: false });
		expect(await watched(page)).toEqual({ same: true, events: [] });
	});

	test('a video played sideways stops when the phone is turned upright', async ({ page }) => {
		await openSideways(page, { video: 'quer' });
		await watchVideo(page);
		await page.locator('video').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		await turn(page, UP);
		await stands(page);
		await expect.poll(async () => (await video(page)).plays).toBe(false);
		expect((await watched(page)).same).toBe(true);
	});

	test('nothing slides when the phone turns', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		await title(page).getByRole('button').tap();
		await settled(page);
		await page.evaluate(() => {
			const runs: string[] = [];
			window.__coachreport.scratch.runs = runs;
			document.addEventListener('transitionrun', (e) => e.propertyName === 'transform' && runs.push((e.target as Element).className || (e.target as Element).tagName));
		});
		for (const size of [SIDE, UP]) {
			await turn(page, size);
			await (size === SIDE ? lies(page) : stands(page));
			await page.waitForTimeout(350);
		}
		expect(await page.evaluate(() => window.__coachreport.scratch.runs)).toEqual([]);
	});

	test('a rating advances after 500 ms here too; the title shows in the lower bar', async ({ page }) => {
		await openSideways(page, { video: 'quer' });
		await expect(title(page)).toHaveText(KURZ.gb1);
		await level(page, 'Gelb').tap();
		await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
		await expect(bar(page)).toContainText('Gelb');
		await expect(counter(page)).toHaveText('1/17');
		await expect(counter(page)).toHaveText('2/17');
		await expect(title(page)).toHaveText(KURZ.gb2);
		await expect(title(page)).toBeInViewport({ ratio: 1 });
		await expect(bar(page)).toContainText('offen');
		expect(await levelOf(page, 'gb1')).toBe('gelb');
		// The arrows go on by hand, the level of a feature stands there as a word.
		await page.waitForTimeout(750);
		await tool(page, 'Voriges Merkmal').tap();
		await expect(counter(page)).toHaveText('1/17');
		await expect(bar(page)).toContainText('Gelb');
	});

	test('the line runs along the lower bar until the next feature follows, and a touch stops it', async ({ page }) => {
		await openSideways(page, { video: 'quer' });
		const lauf = bar(page).locator('.lauf');
		await expect(lauf).not.toHaveClass(/laeuft/);
		await level(page, 'Rot').tap();
		await expect(lauf).toHaveClass(/laeuft/);
		await page.touchscreen.tap(340, 100);
		await expect(lauf).not.toHaveClass(/laeuft/);
		await wait(page);
		await expect(counter(page)).toHaveText('1/17');
	});

	for (const [name, from, to] of [['to the side', UP, SIDE], ['upright', SIDE, UP]] as const) {
		test(`turning ${name} within the 500 ms stops the advance like a touch`, async ({ page }) => {
			await openStation(page, 'bewerten', { video: 'quer' });
			await turn(page, from);
			await expect(page.getByRole('banner')).toBeVisible({ visible: from === UP });
			await level(page, 'Gelb').tap();
			await turn(page, to);
			await wait(page);
			await expect(counter(page)).toHaveText('1/17');
			await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
			expect(await levelOf(page, 'gb1')).toBe('gelb');
			// On by hand, and the next rating advances as ever.
			await tool(page, 'Nächstes Merkmal').tap();
			await expect(counter(page)).toHaveText('2/17');
			await level(page, 'Orange').tap();
			await expect(counter(page)).toHaveText('3/17');
		});
	}

	test('after the last feature the bar says so and points to the upright phone, where "Zum Fazit" stands', async ({ page }) => {
		await openSideways(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2'] } });
		await level(page, 'Grün').tap();
		await expect(counter(page)).toHaveText('2/2');
		await page.waitForTimeout(300);
		await level(page, 'Rot').tap();
		await expect(bar(page)).toContainText('Alle Merkmale bewertet');
		await expect(bar(page)).toContainText('Fürs Fazit hochkant drehen');
		// The chosen level has no other name beside the traffic light (spec 2, 7.1).
		await expect(bar(page)).toContainText('Rot');
		await expect(page.getByRole('button', { name: 'Zum Fazit' })).toHaveCount(0);
		await turn(page, UP);
		await expect(page.getByRole('button', { name: 'Zum Fazit' })).toBeVisible();
		await turn(page, SIDE);
		await lies(page);
		await tool(page, 'Voriges Merkmal').tap();
		await expect(bar(page)).not.toContainText('Alle Merkmale bewertet');
		await expect(title(page)).toHaveText(KURZ.gb1);
	});

	test('the offer that waits for the small sheet shows as soon as the phone lies on its side', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch', over: { auswahl: ['gb1'] } });
		await title(page).getByRole('button').tap();
		await settled(page);
		await level(page, 'Grün').tap();
		await wait(page);
		await expect(page.getByText('Alle Merkmale bewertet')).toBeHidden();
		await turn(page, SIDE);
		await expect(bar(page)).toContainText('Alle Merkmale bewertet');
	});

	test('in half a split screen "Alle Merkmale bewertet" stands whole in the lower bar too', async ({ page }) => {
		await openSideways(page, { video: 'quer', over: { auswahl: ['gb1'] } }, { width: 330, height: 320 });
		await level(page, 'Orange').tap();
		const offer = bar(page).getByText(/^Alle Merkmale bewertet/);
		await expect(offer).toBeVisible();
		await settled(page);
		await isWhole(offer, bar(page));
		expect(right(await box(offer))).toBeLessThanOrEqual((await box(bar(page).getByText('Orange', { exact: true }))).x);
	});

	test('without a video: the reason and "Video wählen" on top, rating goes on, the title takes the whole bar', async ({ page }) => {
		await openSideways(page);
		await expect(stage(page).getByText('Kein Video', { exact: true })).toBeVisible();
		const [choose, l, t, s] = [await box(stage(page).getByRole('button', { name: 'Video wählen' })), await box(light(page)), await box(tools(page)), await box(bar(page))];
		expect(right(choose)).toBeLessThanOrEqual(l.x);
		expect(choose.height).toBeGreaterThanOrEqual(40);
		expect((await box(stage(page).getByText('Kein Video', { exact: true }))).x).toBeGreaterThanOrEqual(right(t));
		expect([s.x, s.width]).toEqual([0, 680]);
		// The tools leave the line on top of the bar free.
		expect(bottom(t)).toBeLessThanOrEqual(s.y - 1);
		await expect(line(page)).toHaveCount(0);
		await expect(tools(page).getByRole('button')).toHaveCount(2);
		await level(page, 'Grün').tap();
		await expect(counter(page)).toHaveText('2/17');
	});

	for (const video of ['quer', 'hoch', undefined] as const) {
		test(`the line above the lower bar runs from edge to edge, ${video ? `video ${video}` : 'without a video'}`, async ({ page }) => {
			await openSideways(page, { video });
			await settled(page);
			const { y } = await box(bar(page));
			const row = (await page.screenshot({ clip: { x: 0, y: y - 1, width: SIDE.width, height: 1 } })).toString('base64');
			const colours = await page.evaluate(async (row) => {
				const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${row}`)).blob());
				const ctx = new OffscreenCanvas(picture.width, 1).getContext('2d')!;
				ctx.drawImage(picture, 0, 0);
				const { data } = ctx.getImageData(0, 0, picture.width, 1);
				return [...new Set(Array.from({ length: picture.width }, (_, x) => data.slice(4 * x, 4 * x + 3).join(' ')))];
			}, row);
			expect(colours).toHaveLength(1);
		});
	}

	test('a video chosen sideways shows at once; a message about one says to hold the phone upright', async ({ page }) => {
		await openSideways(page);
		const choose = stage(page).getByRole('button', { name: 'Video wählen' });
		await pick(page, choose, 'tests/fixtures/ton.m4a');
		await expect(stage(page).getByText('Bitte halte das Handy hochkant.')).toBeVisible();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await turn(page, UP);
		const message = page.getByRole('dialog', { name: 'Video der Fahrt' });
		await expect(message).toContainText('Dieses Video spielt hier nicht ab.');
		await page.goBack();
		await expect(message).toBeHidden();
		await turn(page, SIDE);
		await lies(page);
		await expect(stage(page).getByText('Bitte halte das Handy hochkant.')).toHaveCount(0);
		await pick(page, choose, VIDEOS.quer);
		await expect(line(page)).toBeVisible();
		await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();
	});

	test('while a chosen video is checked, the stage says so', async ({ page }) => {
		await openSideways(page, { fehlt: true });
		await expect(stage(page).getByText('IMG_2038.MOV, 0:34')).toBeVisible();
		await slowVideoCheck(page, 800);
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), VIDEOS.quer);
		await expect(stage(page).getByText('Video wird geprüft', { exact: true })).toBeVisible();
		await expect(stage(page).getByText('Video fehlt', { exact: true })).toBeVisible();
		await expect(line(page)).toBeVisible();
	});

	test('while its video has no size yet, sheet, traffic light and time bar stay out of sight here too', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		await turn(page, SIDE);
		// Shorter than the 400 ms the frame waits for a size.
		await slowVideo(page, 150);
		await page.addInitScript(() => {
			const w = window as unknown as { seen: string[]; since: number; waited: number };
			w.seen = [];
			w.since = w.waited = 0;
			const look = () => {
				const picture = document.querySelector('video');
				const parts = [...document.querySelectorAll('.blatt, .schiene, .zeitleiste')];
				if (parts.length && !picture?.videoWidth) {
					w.since ||= performance.now();
					w.waited = performance.now() - w.since;
					const shown = parts.filter((el) => getComputedStyle(el).visibility === 'visible');
					if (shown.length) w.seen.push(shown.map((el) => el.className).join());
				}
				requestAnimationFrame(look);
			};
			requestAnimationFrame(look);
		});
		await page.reload();
		await expect(light(page)).toBeVisible();
		await expect(bar(page)).toBeVisible();
		await videoReady(page);
		const { seen, waited } = await page.evaluate(() => {
			const { seen, waited } = window as unknown as { seen: string[]; waited: number };
			return { seen, waited };
		});
		expect(seen).toEqual([]);
		expect(waited).toBeGreaterThan(100);
	});

	test('a report opened sideways stands there at once, and says which station it is', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await turn(page, SIDE);
		await page.reload();
		await expect(bar(page)).toBeVisible();
		await lies(page);
		await expect(notice(page)).toHaveCount(0);
		await expect(page.getByRole('heading', { level: 1, name: 'Bewerten' })).toHaveCount(1);
		await turn(page, UP);
		await expect(hint(page)).toBeInViewport();
	});

	test('a report without a chosen feature says so, there is nothing to rate', async ({ page }) => {
		await openSideways(page, { video: 'quer', over: { auswahl: [] } });
		await expect(bar(page)).toHaveText('Noch keine Merkmale gewählt.');
		await expect(light(page)).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Merkmale wählen' })).toBeHidden();
		// Whole in half a split screen too.
		await turn(page, { width: 330, height: 320 });
		await expect.poll(async () => right(await box(bar(page)))).toBe(330);
		await isWhole(bar(page).getByText('Noch keine Merkmale gewählt.', { exact: true }), bar(page));
	});
});

// Spec 2, 7.5: with a keyboard at the phone.
test.describe('the keys', () => {
	test('they act as on an upright phone', async ({ page }) => {
		await openSideways(page, { video: 'quer' });
		await page.keyboard.press('2');
		await expect(counter(page)).toHaveText('2/17');
		expect(await levelOf(page, 'gb1')).toBe('gelb');
		await wait(page);
		await page.keyboard.press('ArrowDown');
		await expect(counter(page)).toHaveText('3/17');
		await page.keyboard.press('ArrowUp');
		await expect(counter(page)).toHaveText('2/17');
		await page.keyboard.press('Shift+ArrowRight');
		await expect.poll(async () => (await video(page)).at).toBeCloseTo(1, 1);
		await page.keyboard.press('s');
		await accept(page);
		await expect.poll(() => stillsAt(page, 'gb2')).toBe(1);
		await page.keyboard.press('z');
		await expect(tool(page, 'Zeitlupe')).toHaveAttribute('aria-pressed', 'true');
		await page.keyboard.press('Space');
		await expect.poll(async () => (await video(page)).plays).toBe(true);
	});

	test('H does nothing: nobody writes here (spec 2, 6.4)', async ({ page }) => {
		await openSideways(page, { video: 'hoch' });
		await page.keyboard.press('h');
		await page.waitForTimeout(200);
		expect(await focus(page)).toBe('nowhere');
		await turn(page, UP);
		await stands(page);
		// The sheet is as small as it was, and nothing waits to be written in.
		await expect(title(page).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
		expect(await focus(page)).toBe('nowhere');
	});

	test('behind the notice none acts, only its own button', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		for (const station of ['fahrt', 'fazit', 'teilen']) {
			await page.evaluate((station) => window.__coachreport.nav.go(`/report/${station}${location.hash}`), station);
			await expect(page).toHaveURL(`/report/${station}#${ID}`);
			await turn(page, SIDE);
			await expect(notice(page)).toBeVisible();
			const before = await video(page);
			for (const key of ['Space', 'ArrowRight', 'Shift+ArrowRight', 'ArrowDown', '1', 'h', 's']) await page.keyboard.press(key);
			await page.waitForTimeout(200);
			expect(await video(page)).toEqual({ ...before, plays: false });
			await expect(page).toHaveURL(`/report/${station}#${ID}`);
			expect((await stored(page)).bewertungen).toEqual([]);
			await page.keyboard.press('Tab');
			expect(await focus(page)).toBe('on Zurück zum Bewerten');
			await page.keyboard.press('Space');
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
			await lies(page);
			expect((await video(page)).plays).toBe(false);
			// From here on they act again.
			await page.keyboard.press('Space');
			await expect.poll(async () => (await video(page)).plays).toBe(true);
			await turn(page, UP);
			await stands(page);
		}
	});

	test('a sheet that waits does not silence them, and Esc does not close it', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await openContent(page);
		await settled(page);
		const state = await entry(page);
		await turn(page, SIDE);
		await lies(page);
		await page.keyboard.press('3');
		await expect(counter(page)).toHaveText('2/17');
		expect(await levelOf(page, 'gb1')).toBe('orange');
		for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
		await wait(page);
		await page.keyboard.press('ArrowDown');
		await expect(counter(page)).toHaveText('3/17');
		expect(await entry(page)).toBe(state);
		await turn(page, UP);
		await expect(content(page)).toBeVisible();
		// In sight again, it is closed by Esc and silences the other keys.
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Escape');
		await expect(content(page)).toBeHidden();
		await expect(counter(page)).toHaveText('3/17');
	});
});

// Spec 2, 8.3: a control goes out of sight as the phone turns.
test.describe('the focus', () => {
	for (const [name, control] of [
		['the wording', (page: Page) => page.getByRole('button', { name: 'Merkmal im Wortlaut' })],
		['a still', (page: Page) => page.getByRole('button', { name: 'Standbild bei 1,00 entfernen' })],
		['the title', (page: Page) => title(page).getByRole('button')],
		['the header', (page: Page) => page.getByRole('button', { name: 'Inhalt des Reports öffnen' })]
	] as const) {
		test(`on ${name} it is nowhere once the phone lies on its side, and no field takes it`, async ({ page }) => {
			await openStation(page, 'bewerten', { video: 'hoch', stills: [{ merkmal: 'gb1', zeit: 1 }] });
			await title(page).getByRole('button').tap();
			await settled(page);
			await control(page).focus();
			await turn(page, SIDE);
			await lies(page);
			await expect.poll(() => focus(page)).toBe('nowhere');
			// The control goes with its feature.
			await page.keyboard.press('ArrowDown');
			await expect(counter(page)).toHaveText('2/17');
			await wait(page);
			expect(await focus(page)).toBe('nowhere');
			// What is out of sight comes last in the page, so the first Tab may lead out of it, and the next to the top.
			const way: string[] = [];
			for (let i = 0; i < 2; i++) {
				await page.keyboard.press('Tab');
				way.push(await focus(page));
			}
			expect(way.join()).toMatch(/^(nowhere|on [^,]+),on /);
			await page.evaluate(() => (document.activeElement as HTMLElement).blur());

			await turn(page, UP);
			await stands(page);
			await page.keyboard.press('ArrowUp');
			await expect(counter(page)).toHaveText('1/17');
			await wait(page);
			expect(await focus(page)).toBe('nowhere');
		});
	}

	test('a control in both arrangements keeps it', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		for (const size of [SIDE, UP]) {
			await level(page, 'Gelb').focus();
			await turn(page, size);
			await (size === SIDE ? lies(page) : stands(page));
			await page.waitForTimeout(200);
			expect(await focus(page)).toBe('on Gelb');
		}
	});

	test('iOS 17.0: a sheet closes after a turn there and back, and its button in the title line has the focus again', async ({ page }) => {
		// Safari has it since 17.4, the app runs from 17.0 on.
		await page.addInitScript(() => void delete (Element.prototype as { checkVisibility?: unknown }).checkVisibility);
		await openStation(page, 'bewerten', { video: 'quer' });
		await page.getByRole('button', { name: 'Alle Merkmale und Stationen' }).tap();
		await expect(content(page)).toBeVisible();
		await settled(page);
		await turn(page, SIDE);
		await expect(content(page)).toBeHidden();
		await turn(page, UP);
		await expect(content(page)).toBeVisible();
		await settled(page);
		await page.keyboard.press('Escape');
		await expect(content(page)).toBeHidden();
		await expect(page.getByRole('button', { name: 'Alle Merkmale und Stationen' })).toBeFocused();
	});

	test('a tablet turned while someone writes: the hint is saved, the station takes the focus, no field', async ({ page }) => {
		const errors: string[] = [];
		await turn(page, { width: 768, height: 1024 });
		await openStation(page, 'bewerten', { video: 'quer' });
		page.on('pageerror', (error) => errors.push(error.message));
		let text = '';
		for (const size of [{ width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
			await hint(page).tap();
			await page.keyboard.type('spät ');
			text += 'spät ';
			await turn(page, size);
			await expect(page.locator('.app')).toHaveAttribute('data-layout', size.width > 900 ? 'breit' : 'handy');
			await expect(hint(page)).toHaveValue(text);
			await page.waitForTimeout(300);
			expect(await focus(page)).toBe('on Bewerten');
			await expect(page.locator('[data-schreibt]')).toHaveCount(0);
			await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.hinweis)).toEqual([text]);
			expect(errors).toEqual([]);
		}
		await page.keyboard.press('2');
		await expect.poll(() => levelOf(page, 'gb1')).toBe('gelb');
	});

	test('a sheet opened out of the hint does not give it back to the hint while the phone lies on its side', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await hint(page).tap();
		// As in Safari, where a tap on a button leaves the focus in the field.
		await page.evaluate(() => window.__coachreport.nav.openSheet('inhalt'));
		await expect(content(page)).toBeVisible();
		await turn(page, SIDE);
		await lies(page);
		await expect.poll(() => focus(page)).toBe('nowhere');
		await page.goBack();
		await expect.poll(() => entry(page)).not.toContain('inhalt');
		await page.waitForTimeout(200);
		expect(await focus(page)).toBe('nowhere');
		await page.keyboard.press('4');
		await expect(counter(page)).toHaveText('2/17');
		await turn(page, UP);
		await stands(page);
		await page.waitForTimeout(200);
		expect(await focus(page)).toBe('nowhere');
	});
});

test.describe('a finger (spec 2, 7.4)', () => {
	test('it seeks on the picture and on the time bar, slides over the traffic light and swipes the title', async ({ page }) => {
		await openSideways(page, { video: 'quer' });
		await seek(page, 0.2);
		const f = await finger(page);
		await f.down(300, 120);
		await f.by(75, 0);
		await f.up();
		await expect.poll(async () => (await video(page)).at).toBeCloseTo(1.2, 1);

		const z = await box(timeBar(page));
		await page.touchscreen.tap(z.x + z.width / 4, z.y + z.height / 2);
		await expect.poll(async () => (await video(page)).at).toBeCloseTo(0.5, 0);

		const [top, low] = [await box(level(page, 'Grün')), await box(level(page, 'Orange'))];
		await f.down(top.x + 20, top.y + top.height / 2);
		await f.by(0, low.y - top.y);
		// The level below the finger stands in the bar before it counts.
		await expect(bar(page)).toContainText('Orange');
		expect(await levelOf(page, 'gb1')).toBeUndefined();
		await f.up();
		await expect(counter(page)).toHaveText('2/17');
		expect(await levelOf(page, 'gb1')).toBe('orange');
		// Right after the advance a swipe still means the step that has just happened (spec 2, 7.2).
		await wait(page);

		const t = await box(title(page));
		await f.down(t.x + 100, t.y + t.height / 2);
		await f.by(-90, 0);
		await f.up();
		await expect(counter(page)).toHaveText('3/17');
	});

	test('turning while the finger leads the video brings it back to its place, and it does not play', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await seek(page, 0.4);
		await page.locator('video').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		const f = await finger(page);
		const p = await box(page.locator('video'));
		await f.down(p.x + 100, p.y + 60);
		await f.by(10, 0);
		const { at } = await video(page);
		await f.by(60, 0);
		await turn(page, SIDE);
		await lies(page);
		await page.waitForTimeout(300);
		expect((await video(page)).plays).toBe(false);
		expect(Math.abs((await video(page)).at - at)).toBeLessThan(0.3);
		// What the finger still does means nothing any more.
		await f.by(60, 0);
		await f.up();
		await page.waitForTimeout(200);
		expect(Math.abs((await video(page)).at - at)).toBeLessThan(0.3);
		await page.locator('video').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
	});

	test('turning while the finger leads the time bar brings the video back to its place, and it does not play', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await seek(page, 0.2);
		await page.locator('video').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		const z = await box(timeBar(page));
		const f = await finger(page);
		const { at } = await video(page);
		await f.down(z.x + z.width * 0.75, z.y + z.height / 2);
		await f.by(z.width * 0.2, 0);
		await expect.poll(async () => (await video(page)).at).toBeGreaterThan(1.6);
		await turn(page, SIDE);
		await lies(page);
		await page.waitForTimeout(300);
		expect((await video(page)).plays).toBe(false);
		expect(Math.abs((await video(page)).at - at)).toBeLessThan(0.4);
		// What the finger still does means nothing any more.
		const rest = (await video(page)).at;
		await f.by(-z.width * 0.5, 0);
		await f.up();
		await page.waitForTimeout(200);
		expect((await video(page)).at).toBe(rest);
	});

	test('turning while the finger slides over the traffic light rates nothing', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		const [top, low] = [await box(level(page, 'Grün')), await box(level(page, 'Orange'))];
		const f = await finger(page);
		await f.down(top.x + 20, top.y + 20);
		await f.by(0, low.y - top.y);
		await turn(page, SIDE);
		await lies(page);
		await f.up();
		await page.waitForTimeout(600);
		expect((await stored(page)).bewertungen.filter((b) => b.ampel)).toEqual([]);
		await expect(bar(page)).toContainText('offen');
		await expect(counter(page)).toHaveText('1/17');
	});

	test('turning while the finger pulls the sheet or a feature leaves both as they were', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'hoch' });
		for (const [dx, dy] of [[0, -60], [-80, 0]]) {
			const t = await box(title(page));
			const f = await finger(page);
			await f.down(t.x + 100, t.y + 20);
			await f.by(dx, dy);
			await turn(page, SIDE);
			await lies(page);
			await f.up();
			await expect(title(page)).toHaveText(KURZ.gb1);
			await expect(title(page)).toBeInViewport({ ratio: 1 });
			await turn(page, UP);
			await stands(page);
			await settled(page);
			await expect(title(page).getByRole('button')).toHaveAttribute('aria-expanded', 'false');
			await expect(counter(page)).toHaveText('1/17');
		}
	});
});

test.describe('a sheet', () => {
	test('an open sheet waits out of sight and does not block the page; upright it is back', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await openContent(page);
		await settled(page);
		const [depth, state] = [await page.evaluate(() => history.length), await entry(page)];

		await turn(page, SIDE);
		await lies(page);
		await expect(content(page)).toBeHidden();
		await expect(page.locator('dialog[open]')).toHaveCount(0);
		// Rating goes on below it.
		await level(page, 'Grün').tap();
		await expect(counter(page)).toHaveText('2/17');
		await page.locator('video').tap();
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		expect(await page.evaluate(() => history.length)).toBe(depth);
		expect(await entry(page)).toBe(state);

		await turn(page, UP);
		await expect(content(page)).toBeVisible();
		await expect(page.locator('dialog[open]')).toHaveCount(1);
		expect(await entry(page)).toBe(state);
		// One way back closes it, and the page below is the same.
		await page.goBack();
		await expect(content(page)).toBeHidden();
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await expect(page.getByRole('button', { name: 'Inhalt des Reports öffnen' })).toBeFocused();
	});

	test('it goes and comes back at once, without a slide', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await openContent(page);
		await settled(page);
		await page.evaluate(() => {
			const runs: string[] = [];
			window.__coachreport.scratch.runs = runs;
			document.addEventListener('transitionrun', (e) => (e.target as Element).matches('dialog') && runs.push(e.propertyName));
		});
		await turn(page, SIDE);
		await lies(page);
		// Closed is not gone: with a slide the browser keeps it on the screen for that long.
		expect(await content(page).count()).toBe(0);
		await turn(page, UP);
		await expect(content(page)).toBeVisible();
		await page.waitForTimeout(100);
		expect(await page.evaluate(() => window.__coachreport.scratch.runs)).toEqual([]);
	});

	test('Back closes a waiting sheet and only that, and it does not come back', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await openContent(page);
		await turn(page, SIDE);
		await lies(page);
		await page.goBack();
		await expect.poll(() => entry(page)).not.toContain('inhalt');
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await level(page, 'Grün').tap();
		await expect(counter(page)).toHaveText('2/17');
		await turn(page, UP);
		await stands(page);
		await page.waitForTimeout(300);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		// The next one opens as ever.
		await openContent(page);
		await page.goBack();
		await expect(content(page)).toBeHidden();
	});

	test('a sheet above another waits, and both are there upright', async ({ page }) => {
		await openApp(page, '/?bausteine');
		await page.getByRole('button', { name: 'Bogen öffnen' }).press('Enter');
		const first = page.getByRole('dialog', { name: 'Report löschen?' });
		const second = page.getByRole('dialog', { name: 'Merkmale wählen' });
		await first.getByRole('button', { name: 'Merkmale wählen' }).press('Enter');
		await expect(second).toBeVisible();
		await turn(page, SIDE);
		await expect(notice(page)).toBeVisible();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await turn(page, UP);
		await expect(second).toBeVisible();
		await page.goBack();
		await expect(first).toBeVisible();
		await page.goBack();
		await expect(first).toBeHidden();
		await expect(page.getByRole('button', { name: 'Bogen öffnen' })).toBeFocused();
	});

	test('a sheet that works waits too, and Back does not close it', async ({ page }) => {
		await openApp(page, '/?bausteine');
		await page.getByRole('button', { name: 'Bogen öffnen' }).press('Enter');
		const first = page.getByRole('dialog', { name: 'Report löschen?' });
		await first.getByRole('button', { name: 'Arbeiten' }).press('Enter');
		await turn(page, SIDE);
		await expect(notice(page)).toBeVisible();
		await page.goBack();
		await expect.poll(() => entry(page)).toContain('loeschen');
		await turn(page, UP);
		await expect(first).toBeVisible();
		await first.getByRole('button', { name: 'Fertig' }).click();
		await page.goBack();
		await expect(first).toBeHidden();
	});

	test('the finger that pulls it when the phone turns does not close it', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		const sheet = await openContent(page);
		await settled(page);
		const { x, y, width } = await box(sheet);
		const f = await finger(page);
		await f.down(x + width / 2 - 40, y + 20);
		await f.by(0, 120);
		await turn(page, SIDE);
		await lies(page);
		await f.up();
		await turn(page, UP);
		await expect(sheet).toBeVisible();
		await settled(page);
		const back = await box(sheet);
		expect(bottom(back)).toBeCloseTo(UP.height, 0);
	});
});

test.describe('what there is to say about a video while the phone lies on its side', () => {
	/** On the stage without a video, and in the lower bar with one. */
	const STAGE = 'Bitte halte das Handy hochkant.';
	const BAR = 'Videomeldung: hochkant drehen';
	const DAUER = 'Dieses Video ist 0:02 lang, das frühere war 0:34 lang.';
	const message = (page: Page) => page.getByRole('dialog', { name: 'Video der Fahrt' });
	const question = (page: Page) => page.getByRole('dialog', { name: 'Video ersetzen?' });
	/** From „Fahrt“ on to „Bewerten“, so Back leads to a station of the same report. */
	async function onToBewerten(page: Page): Promise<void> {
		await page.evaluate(() => window.__coachreport.nav.go(`/report/bewerten${location.hash}`));
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	}
	/** The hint as it is seen. What is read out stands beside it in a region of its own. */
	const hintInBar = (page: Page) => bar(page).locator('small').getByText(BAR, { exact: true });
	/** Nothing has opened, and Back leads where it did before. The bar still says which feature is rated. */
	async function onlyTheHint(page: Page): Promise<void> {
		await expect(hintInBar(page)).toBeVisible();
		// Read out once, not again with every feature: it stands in a region of its own.
		await expect(bar(page).getByRole('status')).toHaveText(BAR);
		await expect(bar(page).locator('[aria-live] small')).toHaveAttribute('aria-hidden', 'true');
		await expect(title(page)).toBeVisible();
		await page.waitForTimeout(300);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await entry(page)).not.toContain('video');
	}

	for (const back of [false, true]) {
		const after = back ? 'after Back too' : 'at once';

		test(`another duration opens no sheet; the hint stands in the lower bar, and upright the message is there ${after}`, async ({ page }) => {
			await openStation(page, 'fahrt', { fehlt: true });
			await onToBewerten(page);
			await turn(page, SIDE);
			await lies(page);
			await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), VIDEOS.quer);
			await expect(line(page)).toBeVisible();
			await onlyTheHint(page);
			if (back) {
				await page.goBack();
				await expect(page).toHaveURL(`/report/fahrt#${ID}`);
				await expect(notice(page)).toBeVisible();
			}
			await turn(page, UP);
			await expect(message(page)).toContainText(DAUER);
			// One way back answers it.
			await page.goBack();
			await expect(message(page)).toBeHidden();
			await expect(page).toHaveURL(`/report/${back ? 'fahrt' : 'bewerten'}#${ID}`);
			if (back) await onToBewerten(page);
			await turn(page, SIDE);
			await lies(page);
			await expect(title(page)).toBeVisible();
			await expect(page.getByText(BAR, { exact: true })).toHaveCount(0);
		});

		test(`"Video ersetzen?" is not answered by itself; the hint stands in the lower bar, and upright the question is there ${after}`, async ({ page }) => {
			await openStation(page, 'fahrt', { video: 'hoch' });
			await slowVideoCheck(page, 1500);
			await pick(page, page.getByRole('main').getByRole('button', { name: 'Anderes Video' }), VIDEOS.quer);
			await onToBewerten(page);
			await turn(page, SIDE);
			await lies(page);
			await onlyTheHint(page);
			if (back) {
				await page.goBack();
				await expect(page).toHaveURL(`/report/fahrt#${ID}`);
				await expect(notice(page)).toBeVisible();
			}
			await turn(page, UP);
			await expect(question(page)).toContainText('hoch-2s.mp4');
			await question(page).getByRole('button', { name: 'Ersetzen' }).tap();
			await expect.poll(async () => (await stored(page)).video?.dateiname).toBe('quer-2s.mp4');
		});
	}

	test('a file that does not play says so by the hint while another sheet waits, and by its message after that', async ({ page }) => {
		await openStation(page, 'bewerten');
		await openContent(page);
		await settled(page);
		await turn(page, SIDE);
		await lies(page);
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), 'tests/fixtures/ton.m4a');
		await expect(stage(page).getByText(STAGE, { exact: true })).toBeVisible();
		await expect(title(page)).toBeVisible();
		await turn(page, UP);
		await expect(content(page)).toBeVisible();
		await page.goBack();
		await expect(message(page)).toContainText('Dieses Video spielt hier nicht ab.');
	});

	test('a sheet that waits is only answered for what it said upright', async ({ page }) => {
		await openStation(page, 'bewerten', { fehlt: true });
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), 'tests/fixtures/ton.m4a');
		await expect(message(page)).toContainText('Dieses Video spielt hier nicht ab.');
		await settled(page);
		await slowVideoCheck(page, 1500);
		await pick(page, message(page).getByRole('button', { name: 'Anderes Video wählen' }), VIDEOS.quer);
		await expect(message(page)).toContainText('Video wird geprüft');
		await turn(page, SIDE);
		await lies(page);
		await expect(hintInBar(page)).toBeVisible();
		await page.goBack();
		await expect.poll(() => entry(page)).not.toContain('video');
		await turn(page, UP);
		await expect(message(page)).toContainText(DAUER);
	});

	test('below the hint rating goes on: number, title in one line and level stand in the bar', async ({ page }) => {
		// The short title takes more than the line.
		const LANG = 'Angemessene Beugung in Sprung-, Knie- und Hüftgelenk';
		await openSideways(page, { fehlt: true, over: { auswahl: ['gb2', 'rgp1'], bewertungen: [{ merkmal: 'gb2', ampel: 'gruen', hinweis: '' }] } });
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), VIDEOS.quer);
		const hint = hintInBar(page);
		await expect(hint).toBeVisible();
		await expect(counter(page)).toHaveText('2/2');
		await expect(title(page)).toHaveText(LANG);
		await expect(title(page)).toHaveAttribute('title', LANG);
		await expect(bar(page).getByText('offen', { exact: true })).toBeVisible();
		const cut = await title(page).evaluate((el) => ({ more: el.scrollWidth > el.clientWidth, dots: getComputedStyle(el).textOverflow, lines: el.clientHeight / parseFloat(getComputedStyle(el).lineHeight) }));
		expect(cut).toEqual({ more: true, dots: 'ellipsis', lines: 1 });
		const [t, m] = [await box(title(page)), await box(hint)];
		expect(m.y).toBeGreaterThanOrEqual(bottom(t) - 0.5);
		await isWhole(hint, bar(page));

		await tool(page, 'Voriges Merkmal').tap();
		await expect(counter(page)).toHaveText('1/2');
		await expect(title(page)).toHaveText(KURZ.gb2);
		// The feature before has slid out of the bar.
		await expect(hint).toHaveCount(1);
		await expect(hint).toBeVisible();
		await expect(bar(page).getByText('Grün', { exact: true })).toBeVisible();
		await tool(page, 'Nächstes Merkmal').tap();
		await expect(counter(page)).toHaveText('2/2');
		await page.waitForTimeout(300);
		await level(page, 'Rot').tap();
		// It goes before „Fürs Fazit hochkant drehen“.
		await expect(bar(page).getByText('Alle Merkmale bewertet', { exact: true })).toBeVisible();
		await expect(hint).toBeVisible();
		await expect(bar(page)).toContainText('Rot');
		await expect(bar(page)).not.toContainText('Fürs Fazit');
	});

	test('a message about a still goes before the hint, which then comes back', async ({ page }) => {
		await openSideways(page, { fehlt: true, stills: [{ merkmal: 'gb1', n: 2 }] });
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), VIDEOS.quer);
		const hint = hintInBar(page);
		await expect(hint).toBeVisible();
		// A screen reader hears it, from the region of its own.
		await expect(bar(page).getByRole('status')).toHaveText(BAR);
		await videoReady(page);
		await tool(page, 'Standbild').tap();
		await expect(bar(page).getByText('Höchstens zwei Standbilder. Entferne zuerst eines.', { exact: true })).toBeVisible();
		await expect(hint).toBeHidden();
		await expect(hint).toBeVisible({ timeout: 6000 });
	});

	for (const video of [undefined, 'hoch'] as const) {
		test(`in half a split screen the hint stands whole (${video ? 'with' : 'without'} a video)`, async ({ page }) => {
			await openStation(page, 'bewerten', { video });
			if (video) {
				await slowVideoCheck(page, 1500);
				await page.evaluate(() => window.__coachreport.nav.go(`/report/fahrt${location.hash}`));
				await pick(page, page.getByRole('main').getByRole('button', { name: 'Anderes Video' }), VIDEOS.quer);
				await onToBewerten(page);
			}
			await turn(page, { width: 330, height: 320 });
			await lies(page);
			const where = video ? bar(page) : stage(page);
			if (!video) await pick(page, where.getByRole('button', { name: 'Video wählen' }), 'tests/fixtures/ton.m4a');
			const hint = video ? hintInBar(page) : where.getByText(STAGE, { exact: true });
			await expect(hint).toBeVisible();
			await isWhole(hint, where);
		});
	}

	test('without a chosen feature the hint stands below that', async ({ page }) => {
		await openSideways(page, { fehlt: true, over: { auswahl: [] } });
		await pick(page, stage(page).getByRole('button', { name: 'Video wählen' }), VIDEOS.quer);
		await expect(line(page)).toBeVisible();
		for (const size of [SIDE, { width: 330, height: 320 }]) {
			await turn(page, size);
			await expect.poll(async () => right(await box(bar(page)))).toBe(size.width);
			await isWhole(hintInBar(page), bar(page));
			await isWhole(bar(page).getByText('Noch keine Merkmale gewählt.', { exact: true }), bar(page));
		}
	});
});

test.describe('a sheet of the start page that opens by itself', () => {
	test('"Diesen Report gibt es schon" waits for the upright phone, also after Back', async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		await openApp(page);
		const text = await reportFileText(page);
		const sheet = await openNew(page);
		await slowFileCheck(page, 1000);
		const chooser = page.waitForEvent('filechooser');
		await sheet.getByRole('button', { name: 'Report-Datei laden' }).click();
		await (await chooser).setFiles({ name: 'report.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
		const checking = page.getByText('Report-Datei wird geprüft');
		await expect(checking).toBeVisible();
		await turn(page, SIDE);
		await expect(notice(page)).toBeVisible();
		await expect(checking).toHaveCount(0);
		await page.waitForTimeout(300);
		expect(await entry(page)).not.toContain('konflikt');
		await page.goBack();
		await expect.poll(() => entry(page)).not.toContain('neu');
		await turn(page, UP);
		const question = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		await expect(question).toBeVisible();
		await question.getByRole('button', { name: 'Schließen' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page).toHaveURL('/');
	});

	test('"Neuer Report" with a message about a dropped video waits for the upright phone, also after Back', async ({ page }) => {
		await openApp(page);
		await openMenu(page);
		await slowVideoCheck(page, 1000);
		await dropFile(page, fileAt('tests/fixtures/ton.m4a', 'audio/mp4'));
		// On the page, below the menu.
		const checking = page.locator('.meldungen').getByText('Video wird geprüft');
		await expect(checking).toHaveCount(1);
		await turn(page, SIDE);
		await expect(notice(page)).toBeVisible();
		await expect(checking).toHaveCount(0);
		await page.waitForTimeout(300);
		expect(await entry(page)).not.toContain('neu');
		await page.goBack();
		await expect.poll(() => entry(page)).not.toContain('menue');
		await turn(page, UP);
		const sheet = page.getByRole('dialog', { name: 'Neuer Report' });
		await expect(sheet.getByRole('alert')).toContainText('Dieses Video spielt hier nicht ab.');
		await page.goBack();
		await expect(sheet).toBeHidden();
		await page.waitForTimeout(300);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});
});

test.describe('work that goes on', () => {
	test('a message about a still shows for a moment in the lower bar', async ({ page }) => {
		await openSideways(page, { video: 'quer', stills: [{ merkmal: 'gb1', n: 2 }] });
		const SATZ = 'Höchstens zwei Standbilder. Entferne zuerst eines.';
		await tool(page, 'Standbild').tap();
		const message = bar(page).getByText(SATZ, { exact: true });
		await expect(message).toBeVisible();
		await expect(message).toBeInViewport({ ratio: 1 });
		await expect(title(page)).toBeHidden();
		// A screen reader hears it, once.
		await expect(page.locator('p.sr[role=status]').getByText(SATZ, { exact: true })).toHaveCount(1);
		expect(await message.evaluate((el) => el.closest('[role=status], [aria-live]'))).toBeNull();
		await expect(message).toBeHidden({ timeout: 6000 });
		await expect(title(page)).toHaveText(KURZ.gb1);
		await expect(title(page)).toBeVisible();
		// Another feature takes it back at once.
		await tool(page, 'Standbild').tap();
		await expect(message).toBeVisible();
		await tool(page, 'Nächstes Merkmal').tap();
		await expect(message).toBeHidden();
		await expect(title(page)).toHaveText(KURZ.gb2);
	});

	const FULL = 'Der Report ist voll: 50 Standbilder. Lösche zuerst ein anderes Standbild.';
	const messages: [name: string, text: string, seed: Seed, before: (page: Page) => Promise<void>][] = [
		['a full report', FULL, { stills: [{ merkmal: 'gb2', n: 50 }] }, async () => {}],
		[
			'a picture that did not come',
			'Das Standbild wurde nicht übernommen. Versuche es noch einmal.',
			{},
			(page) => page.evaluate(() => void (HTMLCanvasElement.prototype.toBlob = (done) => done(null)))
		],
		[
			'a full storage',
			'Das Standbild wurde nicht übernommen. Der Speicher dieses Geräts ist voll.',
			{},
			(page) =>
				page.evaluate(() => {
					const { transaction } = IDBDatabase.prototype;
					IDBDatabase.prototype.transaction = function (this: IDBDatabase, names, mode, ...rest) {
						if (mode === 'readwrite' && [names].flat().includes('standbilder')) throw new DOMException('Simulated', 'QuotaExceededError');
						return transaction.call(this, names, mode, ...rest);
					} as typeof transaction;
				})
		],
		[
			'a failure to save',
			'Das Standbild ließ sich nicht speichern. Versuche es noch einmal.',
			{},
			(page) =>
				page.evaluate(() => {
					const { transaction } = IDBDatabase.prototype;
					IDBDatabase.prototype.transaction = function (this: IDBDatabase, names, mode, ...rest) {
						if (mode === 'readwrite' && [names].flat().includes('standbilder')) throw new Error('Simulated');
						return transaction.call(this, names, mode, ...rest);
					} as typeof transaction;
				})
		]
	];
	for (const [name, text, seed, before] of messages) {
		for (const width of [640, 330]) {
			test(`the lower bar has the whole sentence for ${name} (${width} px)`, async ({ page }) => {
				await openSideways(page, { video: 'quer', ...seed }, { width, height: 320 });
				await before(page);
				await tool(page, 'Standbild').tap();
				if (text !== FULL) await accept(page);
				const message = bar(page).getByText(text, { exact: true });
				await expect(message).toBeVisible();
				await isWhole(message, bar(page));
				// The message in the sheet is out of sight, also for a screen reader.
				await expect(page.locator('p.sr[role=status]').filter({ hasText: text })).toBeVisible();
			});
		}
	}

	test('a still taken as the phone turns belongs to its feature', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await page.evaluate(() => {
			const { toBlob } = HTMLCanvasElement.prototype;
			HTMLCanvasElement.prototype.toBlob = function (...args) {
				setTimeout(() => toBlob.apply(this, args), 500);
			};
		});
		await tool(page, 'Standbild').tap();
		await stillEditor(page).getByRole('button', { name: 'Übernehmen' }).tap();
		await turn(page, SIDE);
		await lies(page);
		await expect(tools(page).getByText('Standbild 1/2')).toBeVisible();
		expect(await stillsAt(page, 'gb1')).toBe(1);
		await turn(page, UP);
		await stands(page);
		await expect(page.getByRole('button', { name: /^Standbild bei|^Zu 0:/ }).first()).toBeAttached();
	});

	test('a video being copied as the phone turns stays the same and arrives', async ({ page }) => {
		await openStation(page, 'bewerten');
		await page.evaluate(() => (window.__coachreport.hooks.pauseCopyAt = 1000));
		const chooser = page.waitForEvent('filechooser');
		await page.getByRole('button', { name: 'Video wählen' }).tap();
		await (await chooser).setFiles(VIDEOS.quer);
		await page.waitForFunction(() => window.__coachreport.copyPaused() && (document.querySelector('video')?.readyState ?? 0) >= 2);
		await watchVideo(page);
		await turn(page, SIDE);
		await lies(page);
		await expect(line(page)).toBeVisible();
		await page.evaluate(() => window.__coachreport.releaseCopy());
		await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();
		expect(await watched(page)).toEqual({ same: true, events: [] });
	});

	test('another window that takes the report leaves the traffic light to be read', async ({ context }) => {
		const [other, page] = [await context.newPage(), await context.newPage()];
		await openStation(other, 'bewerten', { video: 'quer', over: { bewertungen: [{ merkmal: 'gb1', ampel: 'rot', hinweis: '' }] } });
		await openApp(page, `/report/bewerten#${ID}`);
		await expect(band(page)).toBeVisible();
		await turn(page, SIDE);
		await lies(page);
		await expect(band(page)).toContainText('Hier kannst du nur lesen.');
		// It opened at the first open feature.
		await tool(page, 'Voriges Merkmal').tap();
		await expect(bar(page)).toContainText('Rot');
		await expect(level(page, 'Rot')).toBeDisabled();
		await expect(tool(page, 'Standbild')).toHaveCount(0);
		// The others keep their places.
		expect((await box(tool(page, 'Nächstes Merkmal'))).y).toBeGreaterThan((await box(tool(page, 'Abspielen'))).y + 60);
	});
});

test('every other station and the start page say "Bitte halte das Handy hochkant. Quer geht nur beim Bewerten."', async ({ page }) => {
	const back = page.getByRole('button', { name: 'Zurück zum Bewerten' });
	await openApp(page);
	await turn(page, SIDE);
	await expect(notice(page)).toBeVisible();
	await expect(back).toHaveCount(0);
	await turn(page, UP);
	await expect(notice(page)).toHaveCount(0);

	for (const station of ['fahrt', 'fazit', 'teilen'] as const) {
		const id = crypto.randomUUID();
		await openStation(page, station, { id, video: 'quer' });
		await turn(page, SIDE);
		await expect(notice(page)).toBeVisible();
		// It covers everything, and nothing below it can be reached.
		expect(await page.evaluate(() => [[5, 5], [340, 180], [675, 355]].every(([x, y]) => document.elementFromPoint(x, y)?.closest('[popover]')))).toBe(true);
		await expect(page.locator('.app')).toHaveAttribute('inert');
		expect((await box(back)).height).toBeGreaterThanOrEqual(40);
		await back.tap();
		await expect(page).toHaveURL(`/report/bewerten#${id}`);
		await expect(notice(page)).toHaveCount(0);
		await expect(tools(page)).toBeVisible();
		await expect(page.locator('.app')).not.toHaveAttribute('inert');
		// An entry like any other: Back leads to the station, which says the same again.
		await page.goBack();
		await expect(page).toHaveURL(`/report/${station}#${id}`);
		await expect(notice(page)).toBeVisible();
		await turn(page, UP);
		await expect(notice(page)).toHaveCount(0);
	}
	// A legal page is no station either.
	await openApp(page, '/impressum');
	await turn(page, SIDE);
	await expect(notice(page)).toBeVisible();
	await expect(back).toHaveCount(0);
});

test('"Zurück zum Bewerten" out of a station with an open sheet takes the sheet along', async ({ page }) => {
	await openStation(page, 'fahrt', { video: 'quer' });
	await openContent(page);
	await turn(page, SIDE);
	await expect(notice(page)).toBeVisible();
	await page.getByRole('button', { name: 'Zurück zum Bewerten' }).tap();
	await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	expect(await entry(page)).not.toContain('inhalt');
	await turn(page, UP);
	await stands(page);
	await page.waitForTimeout(300);
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a double tap on "Zurück zum Bewerten" does nothing in Bewerten', async ({ page }) => {
	await openStation(page, 'fahrt', { video: 'quer' });
	await turn(page, SIDE);
	const { x, y, width, height } = await box(page.getByRole('button', { name: 'Zurück zum Bewerten' }));
	await multiTap(page, x + width / 2, y + height / 2, 120, { finger: true });
	await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	await page.waitForTimeout(300);
	expect((await video(page)).plays).toBe(false);
});

test('a band stays, without its button', async ({ page }) => {
	await openStation(page, 'bewerten', { video: 'quer' });
	await storageFull(page);
	await expect(band(page).getByRole('button', { name: 'Freigeben' })).toBeVisible();
	const upright = (await box(band(page))).height;
	await turn(page, SIDE);
	await lies(page);
	await expect(band(page)).toBeVisible();
	await expect(band(page)).toContainText('Änderungen werden nicht gespeichert. Der Speicher ist voll.');
	await expect(band(page).getByRole('button')).toHaveCount(0);
	const b = await box(band(page));
	expect([b.x, b.width]).toEqual([0, 680]);
	expect(b.height).toBeLessThanOrEqual(upright);
	expect((await box(page.locator('video'))).y).toBeCloseTo(bottom(b), 0);
	await turn(page, UP);
	await expect(band(page).getByRole('button', { name: 'Freigeben' })).toBeVisible();
});

test.describe('a flat window', () => {
	test.use({ viewport: { width: 1000, height: 450 }, hasTouch: false, isMobile: false });

	test('a flat window on the PC keeps the phone layout', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await expect(page.locator('[data-layout]')).toHaveAttribute('data-layout', 'handy');
		await expect(notice(page)).toHaveCount(0);
		await stands(page);
		await expect(hint(page)).toBeVisible();
		// The tools lie below, side by side, in the column of 640 px.
		const [bar, first, last] = [await box(tools(page)), await box(tool(page, 'Zur Station Fahrt')), await box(tool(page, 'Nächstes Merkmal'))];
		expect([bar.width, bar.height]).toEqual([640, 44]);
		expect(first.y).toBe(last.y);
		await page.evaluate(() => window.__coachreport.nav.go(`/report/fahrt${location.hash}`));
		await expect(page.getByRole('heading', { level: 1, name: 'Fahrt' })).toBeVisible();
		await expect(notice(page)).toHaveCount(0);
	});
});
