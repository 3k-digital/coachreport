import { expect, test, type Locator, type Page } from '@playwright/test';
import { openApp, openContent, openStation, REPORT_ID as ID, seedReport, settled, stored, type Seed } from './helpers.ts';

// The gestures of the report (spec 2, 7.1 and 7.4): seek on the picture, swipe to another feature, pull the sheet,
// slide over the traffic light. The finger comes through the DevTools protocol, so the browser itself decides what is
// a tap, a roll or a touch that it takes over.

const PHONE = { width: 360, height: 680 };
const PC = { width: 1280, height: 800 };
test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

type Point = readonly [x: number, y: number];

const openRate = (page: Page, seed?: Seed) => openStation(page, 'bewerten', seed);
const light = (page: Page) => page.getByRole('group', { name: 'Ampel' });
const level = (page: Page, name: 'Grün' | 'Gelb' | 'Orange' | 'Rot') => light(page).getByRole('button', { name, exact: true });
const counter = (page: Page) => page.getByRole('img', { name: /^Merkmal \d+ von \d+$/ });
const titleButton = (page: Page) => page.getByRole('heading', { level: 2 }).getByRole('button');
const hint = (page: Page) => page.getByRole('textbox', { name: /^Hinweis/ });
const wording = (page: Page) => page.getByRole('button', { name: 'Merkmal im Wortlaut' });
const timeBar = (page: Page) => page.getByRole('slider', { name: 'Stelle im Video' });
/** The part of the sheet that rolls. */
const input = (page: Page) => page.getByRole('region', { name: /^Merkmal/ }).locator('> div');
const tools = (page: Page) => page.getByRole('navigation', { name: 'Werkzeuge' });

const box = async (what: Locator) => (await what.boundingBox())!;
async function middle(what: Locator): Promise<Point> {
	const { x, y, width, height } = await box(what);
	return [x + width / 2, y + height / 2];
}
/** A place on the picture, clear of the traffic light and of the edges. */
async function onPicture(page: Page, x = 60): Promise<Point> {
	const { y, height } = await box(page.locator('video'));
	return [x, y + height / 3];
}
/** A place in the title line, `x` px from the left. */
async function onTitle(page: Page, x = 180): Promise<Point> {
	return [x, (await middle(titleButton(page)))[1]];
}

const levels = async (page: Page) => (await stored(page)).bewertungen.map((b) => [b.merkmal, b.ampel]);
const video = (page: Page) => page.locator('video').evaluate((v: HTMLVideoElement) => ({ at: v.currentTime, plays: !v.paused, speed: v.playbackRate }));
const place = (page: Page) => page.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime);
const large = (page: Page) => titleButton(page).getAttribute('aria-expanded');
/** Seeks by code and waits for the picture there. */
const seek = (page: Page, s: number) =>
	page.locator('video').evaluate(async (v: HTMLVideoElement, s) => {
		v.pause();
		await new Promise((done) => {
			v.addEventListener('seeked', done, { once: true });
			v.currentTime = s;
		});
	}, s);

/** The feature, the size of the sheet, the ratings, and of the video the speed and whether it plays. */
async function state(page: Page): Promise<unknown> {
	const { plays, speed } = await video(page);
	return { counter: await counter(page).textContent(), title: await titleButton(page).innerText(), large: await large(page), levels: await levels(page), plays, speed };
}
/** Where picture, title, traffic light, time bar and hint stand, to a pixel; of the features the current one. */
const places = (page: Page) =>
	page.evaluate(() =>
		['video', 'h2 button', '[aria-label^=Ampel]', '[role=slider]', 'textarea'].map((s) => {
			const r = [...document.querySelectorAll(s)].find((el) => !el.closest('[aria-hidden]'))!.getBoundingClientRect();
			return [r.left, r.top, r.width].map(Math.round);
		})
	);

/** One finger on the glass, a second one beside it on demand. */
async function finger(page: Page) {
	const cdp = await page.context().newCDPSession(page);
	let at: Point = [0, 0];
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', points: Point[]) =>
		cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
	return {
		down: (p: Point) => send('touchStart', [(at = p)]),
		/** Goes on to `p` in steps, as a hand does. */
		async to(p: Point, steps = 6): Promise<void> {
			const [x, y] = at;
			for (let i = 1; i <= steps; i++) await send('touchMove', [[x + ((p[0] - x) * i) / steps, y + ((p[1] - y) * i) / steps]]);
			at = p;
		},
		/** Rests, so nothing is thrown. */
		rest: () => page.waitForTimeout(150),
		second: () => send('touchStart', [at, [180, 60]]),
		up: () => send('touchEnd', []),
		cancel: () => send('touchCancel', [])
	};
}

/** One whole drag; `slow` rests before the finger lifts. Each step takes a frame or two: fewer `steps`, more speed. */
async function drag(page: Page, from: Point, dx: number, dy: number, { slow = false, steps = 6 } = {}): Promise<void> {
	const f = await finger(page);
	await f.down(from);
	await f.to([from[0] + dx, from[1] + dy], steps);
	if (slow) await f.rest();
	await f.up();
}

/** What would still follow by itself has happened. */
async function calm(page: Page): Promise<void> {
	await page.waitForTimeout(350);
	await settled(page);
}

test.describe('the picture', () => {
	test('dragging the picture 150 px seeks two seconds and changes nothing else', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		await page.getByRole('button', { name: 'Zeitlupe' }).tap();
		const before = await state(page);
		const end = await page.locator('video').evaluate((v: HTMLVideoElement) => v.duration);
		expect(end).toBeGreaterThan(1.95);
		await seek(page, 0);
		// The whole video of the test: two seconds.
		await drag(page, await onPicture(page), 150, 0);
		await expect.poll(() => place(page)).toBeCloseTo(Math.min(2, end), 1);
		await drag(page, await onPicture(page, 220), -75, 0);
		await expect.poll(() => place(page)).toBeCloseTo(end - 1, 1);
		await drag(page, await onPicture(page), 30, 0);
		await expect.poll(() => place(page)).toBeCloseTo(end - 0.6, 1);
		await calm(page);
		expect(await state(page)).toEqual(before);
	});

	test('a playing video stands while the finger leads it, and after it', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await page.touchscreen.tap(...(await onPicture(page)));
		await expect.poll(async () => (await video(page)).plays).toBe(true);
		const f = await finger(page);
		const from = await onPicture(page);
		await f.down(from);
		await f.to([from[0] + 60, from[1]]);
		expect((await video(page)).plays).toBe(false);
		await f.up();
		await calm(page);
		expect((await video(page)).plays).toBe(false);
	});

	for (const plays of [false, true]) {
		test(`dragged beyond its end the video stays there and does not begin anew (${plays ? 'playing' : 'paused'} before)`, async ({ page }) => {
			await openRate(page, { video: 'quer' });
			// From 1.6 s the finger is beyond the end for several moves; there Chrome once looped back to 0.
			for (const start of [1, 1.6]) {
				await seek(page, start);
				if (plays) await page.locator('video').evaluate((v: HTMLVideoElement) => v.play());
				await drag(page, await onPicture(page), 250, 0);
				await calm(page);
				expect(await place(page)).toBeGreaterThan(1.9);
				// The time bar goes the same way.
				await seek(page, start);
				if (plays) await page.locator('video').evaluate((v: HTMLVideoElement) => v.play());
				await drag(page, await middle(timeBar(page)), 170, 0);
				await calm(page);
				expect(await place(page)).toBeGreaterThan(1.9);
			}
		});
	}

	test('a tap on the picture plays and pauses', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		for (const plays of [true, false, true]) {
			await page.touchscreen.tap(...(await onPicture(page)));
			await expect.poll(async () => (await video(page)).plays).toBe(plays);
			await page.waitForTimeout(100);
		}
	});

	test('up, down and from the outer 24 px a drag on the picture does nothing', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await seek(page, 1);
		const before = await state(page);
		const [, y] = await onPicture(page);
		await drag(page, [180, y], 10, 60);
		await drag(page, [20, y], 120, 0);
		await drag(page, [343, y], -120, 0);
		await calm(page);
		expect(await place(page)).toBeCloseTo(1, 2);
		expect(await state(page)).toEqual(before);
	});

	test('with the keyboard open a drag on the picture does not seek', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await seek(page, 0.2);
		await hint(page).tap();
		// The window gives way as it does to a keyboard.
		await page.setViewportSize({ width: 360, height: 400 });
		await expect(tools(page)).toHaveCount(0);
		await drag(page, await onPicture(page, 100), 120, 0);
		await calm(page);
		expect(await video(page)).toMatchObject({ plays: false });
		expect(await place(page)).toBeCloseTo(0.2, 2);
		await expect(hint(page)).toBeFocused();
	});

	test('after a drag that came to nothing with the keyboard open, a click without a press plays', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await hint(page).tap();
		await page.setViewportSize({ width: 360, height: 400 });
		await expect(tools(page)).toHaveCount(0);
		const [x, y] = await onPicture(page, 100);
		let plays = false;
		// Sideways, down, and from the edge.
		for (const [from, dx, dy] of [[x, 120, 0], [x, 5, 60], [10, 120, 0]]) {
			await drag(page, [from, y], dx, dy);
			await calm(page);
			// As assistive technology does it.
			await page.getByRole('button', { name: /^Video der Fahrt/ }).evaluate((el: HTMLElement) => el.click());
			plays = !plays;
			await expect.poll(async () => (await video(page)).plays).toBe(plays);
		}
	});

	test('a drag before the video is ready, or without one, does nothing', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { video: 'hoch' });
		// The player has its source, but the file never tells its size.
		await page.addInitScript(() => {
			const { createObjectURL } = URL;
			URL.createObjectURL = (o: Blob) => createObjectURL(o.type === 'video/mp4' || o instanceof File ? new Blob([new Uint8Array(8)]) : o);
			addEventListener('error', (e) => e.target instanceof HTMLVideoElement && e.stopImmediatePropagation(), true);
		});
		await page.goto(`/report/bewerten#${ID}`);
		await expect(light(page)).toBeVisible();
		await expect(page.locator('video')).toHaveCount(1);
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(String(e)));
		await drag(page, [60, 200], 150, 0);
		await calm(page);
		expect(await place(page)).toBe(0);
		await expect(counter(page)).toHaveText('1/17');

		const other = crypto.randomUUID();
		await seedReport(page, { id: other });
		await page.evaluate((id) => window.__coachreport.nav.go(`/report/bewerten#${id}`), other);
		const surface = await middle(page.getByText('Kein Video', { exact: true }));
		await drag(page, surface, 150, 0);
		await calm(page);
		await expect(counter(page)).toHaveText('1/17');
		expect(errors).toEqual([]);
	});
});

test.describe('the swipe', () => {
	test('a swipe on title line or input changes the feature; from the outer 24 px it does nothing', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		const label = page.getByText('Hinweis', { exact: true });
		const [, y] = await middle(wording(page));
		await drag(page, await onTitle(page, 250), -120, 0);
		await expect(counter(page)).toHaveText('2/17');
		await settled(page);
		await drag(page, [250, y], -120, 5);
		await expect(counter(page)).toHaveText('3/17');
		await settled(page);
		// Also from a button, which does not take it for a tap.
		await drag(page, await middle(wording(page)), -120, 0);
		await expect(counter(page)).toHaveText('4/17');
		await settled(page);
		await expect(wording(page)).toHaveAttribute('aria-expanded', 'false');
		await drag(page, [100, y], 120, 0);
		await expect(counter(page)).toHaveText('3/17');
		await calm(page);
		await expect(label).toHaveCount(1);

		const before = await places(page);
		for (const at of [y, (await onTitle(page))[1]]) {
			for (const [x, way] of [[23, 200], [337, -200]]) {
				const f = await finger(page);
				await f.down([x, at]);
				await f.to([x + way, at]);
				expect(await places(page)).toEqual(before);
				await f.up();
			}
		}
		await calm(page);
		await expect(counter(page)).toHaveText('3/17');
		// Just inside it counts.
		await drag(page, [24, y], 120, 0);
		await expect(counter(page)).toHaveText('2/17');
	});

	test('the row follows the finger and shows the neighbour; let go before a quarter of the width it springs back', async ({ page }) => {
		await openRate(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2', 'gb3'] } });
		await page.getByRole('button', { name: 'Nächstes Merkmal' }).tap();
		await calm(page);
		const row = () => page.evaluate(() => [...document.querySelectorAll('h2 button')].map((el) => [Math.round(el.getBoundingClientRect().left), el.textContent!.trim().slice(0, 7)]));
		const [[rest, name]] = await row();
		const f = await finger(page);
		const from = await onTitle(page, 260);
		await f.down(from);
		await f.to([from[0] - 89, from[1]]);
		const led = await row();
		expect(led).toHaveLength(3);
		const now = led.find(([, text]) => text === name)!;
		expect(now[0]).toBeLessThan((rest as number) - 50);
		expect(led.some(([left]) => (left as number) > (now[0] as number) && (left as number) < 360)).toBe(true);
		// Only the current one is there for a screen reader.
		await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
		await f.rest();
		await f.up();
		await calm(page);
		expect(await row()).toEqual([[rest, name]]);
		await expect(counter(page)).toHaveText('2/3');
	});

	test('at the first and the last feature it only gives way a little and stays in the station', async ({ page }) => {
		await openRate(page, { video: 'quer', over: { auswahl: ['gb1', 'gb2'] } });
		const f = await finger(page);
		const from = await onTitle(page, 40);
		const rest = await places(page);
		await f.down(from);
		await f.to([from[0] + 300, from[1]]);
		const [, [title]] = await places(page);
		expect(title).toBeGreaterThan(rest[1][0]);
		expect(title - rest[1][0]).toBeLessThanOrEqual(0.12 * 360);
		await f.up();
		await calm(page);
		expect(await places(page)).toEqual(rest);
		await expect(counter(page)).toHaveText('1/2');

		await drag(page, await onTitle(page, 260), -200, 0);
		await expect(counter(page)).toHaveText('2/2');
		await calm(page);
		await drag(page, await onTitle(page, 260), -200, 0);
		await calm(page);
		await expect(counter(page)).toHaveText('2/2');
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	});

	test('the first tap after a swipe works', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		const rot = await middle(level(page, 'Rot'));
		await drag(page, await onTitle(page, 260), -150, 0);
		await page.touchscreen.tap(...rot);
		await expect(counter(page)).toHaveText('3/17');
		await expect.poll(() => levels(page)).toEqual([['gb2', 'rot']]);
		// So does one after a drag on the picture.
		await drag(page, await onPicture(page), 60, 0);
		await page.touchscreen.tap(...(await onPicture(page)));
		await expect.poll(async () => (await video(page)).plays).toBe(true);
	});

	test('swiping inside a text field with focus moves the cursor, not the feature', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await hint(page).tap();
		await page.keyboard.type('Arme ruhig, Blick voraus');
		const cursor = () => hint(page).evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]);
		// The app leaves every move to the browser, whose cursor it is.
		await page.evaluate(() => {
			const w = window as unknown as { taken: number; moves: number };
			w.taken = w.moves = 0;
			addEventListener('touchmove', (e) => void (w.moves++, e.defaultPrevented && w.taken++), { passive: true });
		});
		const { x, y } = await box(hint(page));
		await drag(page, [x + 170, y + 20], -130, 0);
		expect(await page.evaluate(() => (window as unknown as { taken: number }).taken)).toBe(0);
		expect(await page.evaluate(() => (window as unknown as { moves: number }).moves)).toBeGreaterThan(0);
		await page.touchscreen.tap(x + 30, y + 20);
		await expect.poll(async () => (await cursor())[0]).toBeLessThan(10);
		await calm(page);
		await expect(hint(page)).toBeFocused();
		await expect(counter(page)).toHaveText('1/17');
	});

	test('a swipe while a hint is being written keeps the hint and closes the keyboard', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await hint(page).tap();
		await page.keyboard.type('Arme ruhig');
		await drag(page, await onTitle(page, 260), -150, 0);
		await expect(counter(page)).toHaveText('2/17');
		await calm(page);
		await expect(hint(page)).toHaveValue('');
		await expect(hint(page)).not.toBeFocused();
		await expect.poll(async () => (await stored(page)).bewertungen).toEqual([{ merkmal: 'gb1', ampel: null, hinweis: 'Arme ruhig' }]);
	});
});

test.describe('the sheet', () => {
	test('a vertical drag on the title line makes the sheet large and small; the feature stays', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		const small = await places(page);
		const from = await onTitle(page);
		const f = await finger(page);
		await f.down(from);
		await f.to([from[0] + 10, from[1] - 100]);
		// Title line, time bar, picture and traffic light move with the finger.
		const led = await places(page);
		for (const i of [1, 2, 3]) expect(small[i][1] - led[i][1]).toBeGreaterThan(80);
		expect(led[0][2]).toBeLessThan(small[0][2]);
		await f.to([from[0] + 10, from[1] - 200]);
		await f.rest();
		await f.up();
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
		await calm(page);
		await expect(hint(page)).toBeInViewport({ ratio: 1 });
		await expect(counter(page)).toHaveText('1/17');

		// Not far enough: the nearer size. A swing counts more than the way.
		await drag(page, await onTitle(page), 0, 60, { slow: true });
		await calm(page);
		expect(await large(page)).toBe('true');
		await drag(page, await onTitle(page), 0, 60, { steps: 2 });
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'false');
		await calm(page);
		expect(await places(page)).toEqual(small);
		await expect(counter(page)).toHaveText('1/17');
	});

	test('pulled down with the focus in it, the station takes the focus', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		await titleButton(page).tap();
		await calm(page);
		await wording(page).focus();
		await drag(page, await onTitle(page), 0, 200);
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'false');
		await expect(page.getByRole('main', { name: 'Bewerten' })).toBeFocused();
	});

	test('rolling the sheet neither changes the feature nor its size', async ({ page }) => {
		await openRate(page, { video: 'hoch', stills: [{ merkmal: 'gb1', n: 2 }] });
		await titleButton(page).tap();
		await calm(page);
		await wording(page).tap();
		const rolled = () => input(page).evaluate((el) => el.scrollTop);
		const { x, y, height } = await box(input(page));
		const before = await state(page);
		// Slanted, as a thumb rolls.
		await drag(page, [x + 200, y + height - 20], -40, -120);
		await expect.poll(rolled).toBeGreaterThan(60);
		await drag(page, [x + 100, y + 60], 30, 150);
		await expect.poll(rolled).toBe(0);
		// Beyond the start the sheet stays, too.
		await drag(page, [x + 100, y + 60], 0, 150);
		await calm(page);
		expect(await state(page)).toEqual(before);
	});

	test('beside a landscape video the title line is not to be pulled', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		const before = await places(page);
		const from = await onTitle(page);
		const f = await finger(page);
		await f.down(from);
		await f.to([from[0], from[1] - 150]);
		expect(await places(page)).toEqual(before);
		await f.up();
		await calm(page);
		expect(await places(page)).toEqual(before);
		await expect(wording(page)).toHaveAttribute('aria-expanded', 'false');
	});

	test('the page itself never rolls beyond its ends', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe('none');
	});
});

test.describe('the traffic light', () => {
	for (const form of ['hoch', 'quer'] as const) {
		test(`sliding over the rail shows the level below the finger and takes it on release; 57 px beside changes nothing (${form})`, async ({ page }) => {
			await openRate(page, { video: form, over: { bewertungen: [{ merkmal: 'gb2', ampel: 'gelb', hinweis: '' }] } });
			const shown = (name: 'Grün' | 'Gelb' | 'Orange' | 'Rot') => level(page, name).evaluate((el) => getComputedStyle(el.firstElementChild!).boxShadow !== 'none');
			/** The title line carries the word where the fields have no names (spec 2, 7.1). */
			const word = (text: string) => (form === 'hoch' ? expect(titleButton(page)).toContainText(text) : Promise.resolve());
			const f = await finger(page);
			await f.down(await middle(level(page, 'Grün')));
			await f.to(await middle(level(page, 'Orange')));
			await word('Orange');
			await expect.poll(() => shown('Orange')).toBe(true);
			expect(await shown('Grün')).toBe(false);
			expect(await levels(page)).toEqual([['gb2', 'gelb']]);
			await f.to(await middle(level(page, 'Rot')));
			await word('Rot');
			await f.up();
			await expect.poll(() => levels(page)).toEqual([['gb2', 'gelb'], ['gb1', 'rot']]);
			// A level like any other: the next open feature follows.
			await expect(counter(page)).toHaveText('3/17');
			await calm(page);

			const [x, y] = await middle(level(page, 'Gelb'));
			const rail = await box(light(page));
			const beside: Point = form === 'hoch' ? [rail.x - 57, y] : [x, rail.y - 57];
			await f.down([x, y]);
			await f.to(await middle(level(page, 'Rot')));
			await word('Rot');
			await f.to(beside);
			await word('offen');
			await expect.poll(() => shown('Rot')).toBe(false);
			await f.up();
			await calm(page);
			expect(await levels(page)).toEqual([['gb2', 'gelb'], ['gb1', 'rot']]);
			await expect(counter(page)).toHaveText('3/17');
			// At 56 px it still counts.
			await f.down([x, y]);
			await f.to(form === 'hoch' ? [rail.x - 56, y] : [x, rail.y - 56]);
			await f.up();
			await expect.poll(async () => (await levels(page)).at(-1)).toEqual(['gb3', 'gelb']);
		});
	}

	test('two fingers may enlarge the page on it, as on picture and title line', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		// Headless Chromium enlarges nothing, so this reads what the page allows.
		const allowed = (what: Locator) => what.evaluate((el) => getComputedStyle(el).touchAction);
		await expect(light(page)).toBeVisible();
		for (const what of [light(page), page.getByRole('button', { name: /^Video der Fahrt/ }), page.locator('.titelzeile')]) expect(await allowed(what)).toBe('pinch-zoom');
		await page.setViewportSize(PC);
		// There the column rolls, too.
		await expect.poll(() => allowed(light(page))).toBe('pan-y pinch-zoom');
	});

	test('sliding back to the chosen level keeps it', async ({ page }) => {
		await openRate(page, { video: 'hoch', over: { auswahl: ['gb1'], bewertungen: [{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' }] } });
		const gelb = await middle(level(page, 'Gelb'));
		const f = await finger(page);
		await f.down(gelb);
		await f.to(await middle(level(page, 'Rot')));
		await f.to(gelb);
		await f.up();
		await calm(page);
		expect(await levels(page)).toEqual([['gb1', 'gelb']]);
		// A tap on it still takes it away.
		await level(page, 'Gelb').tap();
		await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'false');
	});

	test('right after an advance another level by sliding goes to the feature just rated', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		const [gelb, rot] = [await middle(level(page, 'Gelb')), await middle(level(page, 'Rot'))];
		await page.clock.install();
		await page.clock.pauseAt(Date.now() + 60_000);
		await level(page, 'Gelb').tap();
		await page.clock.runFor(500);
		await expect(counter(page)).toHaveText('2/17');
		// The press counts; the way itself takes longer than the 250 ms.
		await page.clock.runFor(250);
		const f = await finger(page);
		await f.down(gelb);
		await page.clock.runFor(400);
		await f.to(rot);
		await f.up();
		await expect(counter(page)).toHaveText('1/17');
		await expect(level(page, 'Rot')).toHaveAttribute('aria-pressed', 'true');
		await page.clock.runFor(500);
		await expect(counter(page)).toHaveText('2/17');

		// Later it means the feature on the screen.
		await page.clock.runFor(251);
		await drag(page, gelb, rot[0] - gelb[0], rot[1] - gelb[1]);
		await expect(counter(page)).toHaveText('2/17');
		await expect(level(page, 'Rot')).toHaveAttribute('aria-pressed', 'true');
	});
});

test('a swipe right after an advance meant that same step and springs back; one to the feature before does not', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	const from = await onTitle(page, 260);
	await page.clock.install();
	await page.clock.pauseAt(Date.now() + 60_000);
	const rate = async () => {
		await level(page, 'Gelb').tap();
		await page.clock.runFor(500);
	};
	const swipeOn = async (ms: number) => {
		const f = await finger(page);
		await f.down(from);
		await f.to([from[0] - 150, from[1]]);
		// How long the way takes does not matter.
		await page.clock.runFor(ms);
		await f.up();
		await page.clock.runFor(400);
	};
	await rate();
	await expect(counter(page)).toHaveText('2/17');
	await page.clock.runFor(700);
	await swipeOn(300);
	await expect(counter(page)).toHaveText('2/17');
	await expect.poll(async () => (await box(titleButton(page))).x).toBeLessThan(60);
	await swipeOn(0);
	await expect(counter(page)).toHaveText('3/17');

	await rate();
	await expect(counter(page)).toHaveText('4/17');
	await page.clock.runFor(100);
	await drag(page, [100, from[1]], 150, 0);
	await expect(counter(page)).toHaveText('3/17');
});

test('a gesture that begins within the 500 ms stops the advance', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	const picture = await onPicture(page);
	const title = await onTitle(page);
	await level(page, 'Gelb').tap();
	await drag(page, picture, 60, 0);
	await page.waitForTimeout(700);
	await expect(counter(page)).toHaveText('1/17');
	await drag(page, title, -120, 0);
	await expect(counter(page)).toHaveText('2/17');
	await calm(page);
	await level(page, 'Gelb').tap();
	await drag(page, title, 0, -200);
	await page.waitForTimeout(700);
	await expect(counter(page)).toHaveText('2/17');
	expect(await large(page)).toBe('true');
});

/** The video stands at another place, though it may have played before. */
const seeks = async (page: Page) => {
	const { at, plays } = await video(page);
	return at > 0.9 && !plays;
};
/** Every drag of the station: where it begins, its way, and how to see that it is on. */
const DRAGS: { name: string; from: (page: Page) => Promise<Point>; by: Point; runs: (page: Page, before: Awaited<ReturnType<typeof places>>) => Promise<boolean> }[] = [
	{ name: 'on the picture', from: (page) => onPicture(page), by: [90, 0], runs: seeks },
	{ name: 'of the feature', from: (page) => onTitle(page, 260), by: [-150, 0], runs: async (page, before) => (await places(page))[1][0] < before[1][0] - 80 },
	{ name: 'of the sheet', from: (page) => onTitle(page), by: [0, -200], runs: async (page, before) => (await places(page))[1][1] < before[1][1] - 150 },
	{ name: 'over the traffic light', from: (page) => middle(level(page, 'Grün')), by: [0, 150], runs: async (page) => (await titleButton(page).innerText()).includes('Rot') },
	{ name: 'on the time bar', from: async (page) => [100, (await middle(timeBar(page)))[1]], by: [80, 0], runs: seeks }
];

test.describe('a gesture that ends early leaves everything as it was', () => {
	/** Beside an upright video, playing in slow motion from a known place: there is every zone and every state. */
	async function start(page: Page, plays: boolean): Promise<void> {
		await openRate(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2', 'gb3'] } });
		await page.getByRole('button', { name: 'Zeitlupe' }).tap();
		await seek(page, 0.2);
		if (plays) await page.locator('video').evaluate((v: HTMLVideoElement) => v.play());
		await calm(page);
	}

	/** Begins the drag, ends it with `stop`, and lifts the finger if that is still on. */
	async function ends(page: Page, { from, by, runs }: (typeof DRAGS)[number], stop: (f: Awaited<ReturnType<typeof finger>>) => Promise<unknown>, { lift = true } = {}): Promise<void> {
		const before = await places(page);
		const f = await finger(page);
		const at = await from(page);
		await f.down(at);
		await f.to([at[0] + by[0], at[1] + by[1]]);
		await expect.poll(() => runs(page, before)).toBe(true);
		await stop(f);
		if (lift) {
			await f.to([at[0] + by[0] + 5, at[1] + by[1] + 5], 2);
			await f.up();
		}
	}

	for (const d of DRAGS) {
		test(`a cancelled drag ${d.name}`, async ({ page }) => {
			await start(page, false);
			const [before, stood] = [await state(page), await places(page)];
			await ends(page, d, (f) => f.cancel(), { lift: false });
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);
			expect(await place(page)).toBeCloseTo(0.2, 2);
		});

		test(`a second finger during the drag ${d.name}`, async ({ page }) => {
			await start(page, true);
			const [before, stood] = [await state(page), await places(page)];
			await ends(page, d, (f) => f.second());
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);
			// The next finger counts again.
			await page.getByRole('button', { name: 'Nächstes Merkmal' }).tap();
			await expect(counter(page)).toHaveText('2/3');
		});

		test(`a sheet that opens, another layout or station during the drag ${d.name}`, async ({ page }) => {
			await start(page, true);
			const [before, stood] = [await state(page), await places(page)];
			await ends(page, d, () => page.evaluate(() => document.querySelector<HTMLButtonElement>('button[aria-label="Alle Merkmale und Stationen"]')!.click()));
			await expect(page.getByRole('dialog', { name: /^Report von/ })).toHaveAttribute('open');
			await page.keyboard.press('Escape');
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);

			await ends(page, d, () => page.setViewportSize(PC));
			await page.setViewportSize(PHONE);
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);

			await ends(page, d, () => page.evaluate((id) => window.__coachreport.nav.go(`/report/fazit#${id}`), ID));
			await expect(page).toHaveURL(`/report/fazit#${ID}`);
			await page.goBack();
			await expect(counter(page)).toHaveText('1/3');
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);
		});
	}

	test('a station without the video lets it rest, also out of a drag on the picture', async ({ page }) => {
		await start(page, true);
		await ends(page, DRAGS[0], () => page.evaluate((id) => window.__coachreport.nav.go(`/report/teilen#${id}`), ID));
		await expect(page).toHaveURL(`/report/teilen#${ID}`);
		await calm(page);
		expect((await video(page)).plays).toBe(false);
	});
});

test.describe('the preview in "Teilen"', () => {
	const preview = (page: Page) => page.getByRole('region', { name: 'Vorschau des PDF' });
	const allPages = (page: Page) => page.getByRole('dialog', { name: 'So sieht das PDF aus' });
	/** Eight rated features make a PDF of more than one page. */
	const over = {
		bewertungen: ['gb1', 'gb2', 'gb3', 'gb4', 'gb5', 'rgp1', 'rgp2', 'rgp3'].map((merkmal) => ({ merkmal, ampel: 'gelb' as const, hinweis: 'Den Stock früher setzen. '.repeat(20).trim() }))
	};
	async function openPreview(page: Page): Promise<void> {
		await openStation(page, 'teilen', { video: 'quer', over });
		await expect(preview(page).locator('canvas').first()).toBeVisible();
		await settled(page);
	}
	/** Address and history, report and video, what is open or selected, and where everything stands. */
	const all = async (page: Page) => ({
		levels: await levels(page),
		video: await video(page),
		page: await page.evaluate(() => ({
			url: location.href,
			entries: history.length,
			open: document.querySelectorAll('dialog[open]').length,
			selected: !getSelection()!.isCollapsed,
			places: ['section[aria-label^=Vorschau]', 'section[aria-label^=Vorschau] canvas', 'main', 'nav[aria-label=Werkzeuge]'].map((s) => {
				const r = document.querySelector(s)?.getBoundingClientRect();
				return r && [r.left, r.top, r.width].map(Math.round);
			})
		}))
	});

	test('a swipe over it changes nothing in the station, a tap opens all pages', async ({ page }) => {
		await openPreview(page);
		const before = await all(page);
		const [x, y] = await middle(preview(page).locator('canvas'));
		const { height } = await box(preview(page));
		expect(height).toBeGreaterThan(150);
		for (const [dx, dy] of [[-150, 0], [150, 0], [0, 100], [0, -60]]) {
			await drag(page, [x, Math.min(y, 160)], dx, dy);
			await calm(page);
			expect(await all(page)).toEqual(before);
		}
		await page.touchscreen.tap(x, 160);
		await expect(allPages(page)).toHaveAttribute('open');
	});

	test('a swipe to the side over the open pages neither closes them nor leads away; up and down they roll', async ({ page }) => {
		await openPreview(page);
		await page.touchscreen.tap(180, 160);
		await expect(allPages(page)).toHaveAttribute('open');
		await settled(page);
		const before = await all(page);
		const top = async () => (await box(allPages(page).locator('canvas').first())).y;
		const start = await top();
		for (const dx of [-150, 150]) await drag(page, [180, 400], dx, 0);
		await calm(page);
		expect(await all(page)).toEqual(before);
		expect(await top()).toBe(start);
		await drag(page, [180, 500], 0, -200);
		await calm(page);
		await expect.poll(top).toBeLessThan(start - 100);
		await expect(allPages(page)).toHaveAttribute('open');
		expect(await all(page)).toEqual(before);
	});

	for (const [name, size] of [['the phone layout in a narrow window', { width: 420, height: 800 }], ['the PC', PC]] as const) {
		test.describe(name, () => {
			test.use({ viewport: size, hasTouch: false, isMobile: false });

			test('a drag with the mouse over it is no click and selects nothing', async ({ page }) => {
				await openPreview(page);
				const before = await all(page);
				const { x, y, width } = await box(preview(page));
				for (const [dx, dy] of [[width - 60, 0], [-(width - 60), 0], [0, 120]]) {
					const from = dx < 0 ? x + width - 30 : x + 30;
					await page.mouse.move(from, y + 60);
					await page.mouse.down();
					await page.mouse.move(from + dx, y + 60 + dy, { steps: 6 });
					await page.mouse.up();
					await calm(page);
					expect(await all(page)).toEqual(before);
				}
				if (size === PC) {
					// Out of it over the text beside it.
					const text = await box(page.getByTestId('pdf-inhalt'));
					await page.mouse.move(x + width - 30, y + 60);
					await page.mouse.down();
					await page.mouse.move(text.x + text.width / 2, text.y + text.height / 2, { steps: 8 });
					await page.mouse.up();
					expect(await all(page)).toEqual(before);
					return;
				}
				await page.mouse.click(x + width / 2, y + 100);
				await expect(allPages(page)).toHaveAttribute('open');
			});
		});
	}
});

test('the second half of a double tap that closed a sheet begins no gesture', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	const from = await middle(level(page, 'Gelb'));
	await openContent(page);
	await settled(page);
	const cdp = await page.context().newCDPSession(page);
	const start = Date.now() / 1000;
	const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ms: number, ...points: { x: number; y: number }[]) =>
		cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points, timestamp: start + ms / 1000 });
	const [x, y] = from;
	await send('touchStart', 0, { x, y });
	await send('touchEnd', 20);
	// The first tap went to a row of the sheet and closed it.
	await expect(page.locator('dialog[open]')).toHaveCount(0);
	await settled(page);
	const place = await counter(page).textContent();
	await send('touchStart', 200, { x, y });
	for (const way of [40, 80, 120]) await send('touchMove', 200 + way, { x: x + way, y });
	await send('touchEnd', 340);
	await calm(page);
	expect(await levels(page)).toEqual([]);
	await expect(counter(page)).toHaveText(place!);
	await drag(page, from, 120, 0);
	await expect.poll(() => levels(page)).toHaveLength(1);
});

test('reduced motion: the picture follows the finger, and nothing slides after it', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openRate(page, { video: 'hoch' });
	const small = await places(page);
	const running = () => page.evaluate(() => document.getAnimations().length);
	const from = await onTitle(page, 260);
	const f = await finger(page);
	await f.down(from);
	await f.to([from[0], from[1] - 100]);
	expect((await places(page))[1][1]).toBeLessThan(small[1][1] - 80);
	await f.cancel();
	expect(await running()).toBe(0);
	expect(await places(page)).toEqual(small);
	await drag(page, from, -150, 0);
	expect(await running()).toBe(0);
	await expect(counter(page)).toHaveText('2/17');
	expect((await places(page))[1]).toEqual(small[1]);
});

test.describe('with the mouse', () => {
	test.use({ hasTouch: false, isMobile: false });

	async function pull(page: Page, [x, y]: Point, dx: number, dy: number): Promise<void> {
		await page.mouse.move(x, y);
		await page.mouse.down();
		await page.mouse.move(x + dx, y + dy, { steps: 6 });
		await page.mouse.up();
	}
	const selection = (page: Page) => page.evaluate(() => String(getSelection()));

	for (const size of [PC, PHONE]) {
		test(`${size.width} px: a drag on the picture seeks and is no click, the next click plays`, async ({ page }) => {
			await page.setViewportSize(size);
			await openRate(page, { video: 'quer' });
			await seek(page, 0);
			const at = await middle(page.locator('video'));
			await pull(page, at, 75, 0);
			await expect.poll(() => place(page)).toBeCloseTo(1, 1);
			await page.waitForTimeout(100);
			expect((await video(page)).plays).toBe(false);
			for (const plays of [true, false]) {
				await page.mouse.click(...at);
				await expect.poll(async () => (await video(page)).plays).toBe(plays);
			}
		});

		test(`${size.width} px: the wording is still to be selected, and the hint too`, async ({ page }) => {
			await page.setViewportSize(size);
			await openRate(page, { video: 'quer' });
			await hint(page).fill('Arme ruhig, Blick voraus');
			await wording(page).click();
			const text = await page.evaluate(() => window.__coachreport.catalog.merkmale.find((m) => m.id === 'gb1')!.fassungen.Ski.fassung);
			const p = await box(page.getByText(text));
			await pull(page, [p.x + 4, p.y + 10], 200, 0);
			expect((await selection(page)).length).toBeGreaterThan(10);
			await expect(page.getByText(text)).toBeInViewport();
			const { x, y } = await box(hint(page));
			await pull(page, [x + 12, y + 20], 120, 0);
			expect(await hint(page).evaluate((el: HTMLTextAreaElement) => el.selectionEnd - el.selectionStart)).toBeGreaterThan(5);
			await expect(hint(page)).toBeFocused();
			await expect(page.getByRole('region', { name: 'Merkmal 1 von 17', exact: true })).toBeVisible();
		});
	}

	test('PC: sliding over the row takes the level, a click after it counts; the time bar follows', async ({ page }) => {
		await page.setViewportSize(PC);
		await openRate(page, { video: 'quer' });
		const [gruen, orange] = [await middle(level(page, 'Grün')), await middle(level(page, 'Orange'))];
		await pull(page, gruen, orange[0] - gruen[0], 5);
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'true');
		await level(page, 'Orange').click();
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'false');

		const bar = await box(timeBar(page));
		await pull(page, [bar.x + 4, bar.y + 24], (bar.width - 8) / 2, 0);
		await expect.poll(() => place(page)).toBeCloseTo(1, 1);
		await expect(timeBar(page)).not.toBeFocused();
	});

	test('PC: selected text does not keep the mouse from sliding, jumping and seeking', async ({ page }) => {
		await page.setViewportSize(PC);
		await openRate(page, { video: 'quer' });
		const [gruen, orange] = [await middle(level(page, 'Grün')), await middle(level(page, 'Orange'))];
		// Three clicks select the line and reach into what follows.
		await page.getByRole('heading', { level: 2 }).click({ clickCount: 3 });
		expect((await selection(page)).length).toBeGreaterThan(5);
		await pull(page, gruen, orange[0] - gruen[0], 5);
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'true');

		await page.keyboard.press('Control+a');
		expect((await selection(page)).length).toBeGreaterThan(50);
		await pull(page, orange, gruen[0] - orange[0], 5);
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'true');
		await page.keyboard.press('Control+a');
		const bar = await box(timeBar(page));
		await pull(page, [bar.x + 4, bar.y + 24], (bar.width - 8) / 2, 0);
		await expect.poll(() => place(page)).toBeCloseTo(1, 1);
		await page.keyboard.press('Control+a');
		await pull(page, await middle(page.locator('video')), 60, 0);
		await expect.poll(() => place(page)).toBeCloseTo(1.8, 1);
		expect((await video(page)).plays).toBe(false);
	});

	for (const d of DRAGS) {
		test(`a release that got lost: the next move without a button cancels the drag ${d.name}`, async ({ page }) => {
			await openRate(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2', 'gb3'] } });
			await seek(page, 0.2);
			await calm(page);
			const [before, stood, [x, y]] = [await state(page), await places(page), await d.from(page)];
			const cdp = await page.context().newCDPSession(page);
			const send = (type: 'mousePressed' | 'mouseMoved', part: number, buttons: number) =>
				cdp.send('Input.dispatchMouseEvent', { type, x: x + d.by[0] * part, y: y + d.by[1] * part, button: buttons ? 'left' : 'none', buttons, clickCount: type === 'mousePressed' ? 1 : 0 });
			await send('mousePressed', 0, 1);
			for (const part of [0.25, 0.5, 0.75, 1]) await send('mouseMoved', part, 1);
			await expect.poll(() => d.runs(page, stood)).toBe(true);
			for (const part of [0.9, 1]) await send('mouseMoved', part, 0);
			await calm(page);
			expect(await state(page)).toEqual(before);
			expect(await places(page)).toEqual(stood);
			expect(await place(page)).toBeCloseTo(0.2, 2);
		});
	}

	test('a phone layout in a narrow window: the title line swipes and pulls', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		await pull(page, await onTitle(page, 260), -150, 0);
		await expect(counter(page)).toHaveText('2/17');
		await calm(page);
		await pull(page, await onTitle(page), 0, -200);
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
		await calm(page);
		expect(await selection(page)).toBe('');
		await titleButton(page).click();
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'false');
	});
});
