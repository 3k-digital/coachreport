import { expect, test, type Locator, type Page } from '@playwright/test';
import { openApp, openMenu, openStation, REPORT_ID, settled, stored, withFeedback } from './helpers.ts';

// Spec 6.2 and ticket 91: the keyboard lies over the app, the app area gives way and the field stays in view.

test.use({ viewport: { width: 384, height: 748 }, hasTouch: true, isMobile: true });

test('the keyboard overlays the app instead of panning the page (ticket 91)', async ({ page }) => {
	await openApp(page);
	const state = await page.evaluate(() => {
		const keyboard = (navigator as Navigator & { virtualKeyboard?: { overlaysContent: boolean } }).virtualKeyboard;
		return { overlays: keyboard?.overlaysContent ?? null, app: document.querySelector('.app')?.getBoundingClientRect().height, inner: innerHeight };
	});
	expect(state.overlays).toBe(true);
	// Without a keyboard the inset is 0: the app fills the window.
	expect(state.app).toBe(state.inner);
});

test('when the keyboard changes, the focused field is scrolled into view (ticket 91)', async ({ page }) => {
	await openApp(page);
	const scrolled = await page.evaluate(async () => {
		const box = document.createElement('div');
		box.style.cssText = 'height: 100px; overflow: auto';
		const spacer = document.createElement('div');
		spacer.style.height = '1000px';
		const field = document.createElement('input');
		box.append(spacer, field);
		document.querySelector('.app')!.append(box);
		field.focus({ preventScroll: true });
		box.scrollTop = 0;
		const keyboard = (navigator as Navigator & { virtualKeyboard: EventTarget }).virtualKeyboard;
		keyboard.dispatchEvent(new Event('geometrychange'));
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		return box.scrollTop;
	});
	expect(scrolled).toBeGreaterThan(800);
});

// Safari on the iPhone and Firefox have no VirtualKeyboard API: only `visualViewport` tells of the keyboard (spec 2, 6.3).
// Neither runs here, so a stand-in plays the part: the window keeps its height, and it says which part stays visible.

/** From the next page on: no VirtualKeyboard API, and a visual viewport that `keyboard` moves. */
async function likeSafari(page: Page): Promise<void> {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'virtualKeyboard', { configurable: true, value: undefined });
		const state = { keyboard: 0, offsetTop: 0, pinch: 1, pageZoom: 1 };
		const viewport = Object.defineProperties(new EventTarget(), {
			state: { value: state },
			width: { get: () => innerWidth / state.pinch },
			height: { get: () => (innerHeight - state.keyboard) / state.pinch },
			offsetTop: { get: () => state.offsetTop },
			// Safari counts its page zoom („aA“ in the address bar) in, although nothing is cut off then.
			scale: { get: () => state.pinch * state.pageZoom }
		});
		Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
	});
}

/** The keyboard covers `height` px, 0 closes it; the visible part begins `offsetTop` px down the window. */
async function keyboard(page: Page, height: number, { offsetTop = 0, pinch = 1, pageZoom = 1 } = {}): Promise<void> {
	await page.evaluate(
		(next) => {
			const viewport = visualViewport as unknown as EventTarget & { state: typeof next };
			const { state } = viewport;
			const resized = state.keyboard !== next.keyboard || state.pinch !== next.pinch || state.pageZoom !== next.pageZoom;
			Object.assign(state, next);
			viewport.dispatchEvent(new Event(resized ? 'resize' : 'scroll'));
		},
		{ keyboard: height, offsetTop, pinch, pageZoom }
	);
}

/** As in Safari, a tapped button gets no focus, so a field keeps its own. */
const focusStays = (page: Page) =>
	page.evaluate(() => addEventListener('mousedown', (event) => (event.target as Element).closest('button') && event.preventDefault()));

/** Upper and lower edge of what the app draws, from the band of the test instance to the end of the page. */
const appEdges = (page: Page) =>
	page.evaluate(() => {
		const app = document.querySelector('.app')!;
		return [app.firstElementChild!.getBoundingClientRect().top, app.lastElementChild!.getBoundingClientRect().bottom].map(Math.round);
	});

/** The whole field lies in the visible part, and nothing lies over it or cuts it off. */
async function inSight(field: Locator): Promise<void> {
	await expect
		.poll(() =>
			field.evaluate((el) => {
				const { top, bottom, left, width } = el.getBoundingClientRect();
				const { offsetTop, height } = visualViewport!;
				if (top < offsetTop || bottom > offsetTop + height) return `${top} to ${bottom}, visible ${offsetTop} to ${offsetTop + height}`;
				const hit = (y: number) => document.elementFromPoint(left + width / 2, y) === el;
				return hit(top + 2) && hit(bottom - 2) ? 'in sight' : `${top} to ${bottom}, covered`;
			})
		)
		.toBe('in sight');
}

const hint = (page: Page) => page.getByRole('textbox', { name: /^Hinweis/ });
const line = (page: Page) => page.getByRole('group', { name: 'Zeitleiste' });
const tools = (page: Page) => page.getByRole('navigation', { name: 'Werkzeuge' });
const paused = (page: Page) => page.evaluate(() => document.querySelector('video')!.paused);
const bottom = async (what: Locator) => {
	const { y, height } = (await what.boundingBox())!;
	return Math.round(y + height);
};

/** The one sheet with text fields. */
async function openFeedback(page: Page): Promise<Locator> {
	await withFeedback(page);
	await openApp(page);
	// By key: a field may come up where the button is, and a tap there at once would move no focus (double-tap.ts).
	await (await openMenu(page)).getByRole('button', { name: 'Feedback geben' }).press('Enter');
	const sheet = page.getByRole('dialog', { name: 'Feedback geben' });
	await expect(sheet).toBeVisible();
	await settled(page);
	return sheet;
}

const PHONES = [
	{ width: 360, height: 680 },
	{ width: 320, height: 568 }
];
/** About the height of the keyboard of an iPhone with the bar of buttons above it. */
const KEYBOARD = 300;

test.describe('without the VirtualKeyboard API (spec 2, 6.3)', () => {
	test.use({ viewport: PHONES[0] });
	test.beforeEach(({ page }) => likeSafari(page));

	test('without the VirtualKeyboard API the app takes the height the keyboard leaves', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		expect(await appEdges(page)).toEqual([0, 680]);
		// Only while a text field has the focus is it the keyboard that takes the room.
		await keyboard(page, KEYBOARD);
		expect(await appEdges(page)).toEqual([0, 680]);

		await hint(page).tap();
		await expect.poll(() => appEdges(page)).toEqual([0, 380]);
		// Safari shows a field by moving the visible part of the page, and so can the user.
		await keyboard(page, KEYBOARD, { offsetTop: 120 });
		await expect.poll(() => appEdges(page)).toEqual([120, 500]);
		await inSight(hint(page));
		// The page itself has nothing to roll.
		expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBe(680);

		await keyboard(page, 0);
		await expect.poll(() => appEdges(page)).toEqual([0, 680]);
		await expect(hint(page)).toBeFocused();
		// Zoomed in, as much of the window is visible as above.
		await keyboard(page, 0, { pinch: 680 / 380 });
		expect(await appEdges(page)).toEqual([0, 680]);
	});

	test('the page zoom of Safari does not hide the keyboard from the app', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await hint(page).tap();
		for (const pageZoom of [0.85, 1.15]) {
			await keyboard(page, KEYBOARD, { pageZoom });
			await expect.poll(() => appEdges(page)).toEqual([0, 380]);
			await expect(tools(page)).toBeHidden();
			await inSight(hint(page));
			await keyboard(page, 0, { pageZoom });
			await expect.poll(() => appEdges(page)).toEqual([0, 680]);
		}
	});

	test('the hint stays in sight when the wording opens above it while writing', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await focusStays(page);
		await hint(page).tap();
		await keyboard(page, KEYBOARD);
		await expect(tools(page)).toBeHidden();
		const wording = page.getByRole('button', { name: 'Merkmal im Wortlaut' });
		const title = page.getByRole('heading', { level: 2 }).getByRole('button');
		for (const [button, open] of [[wording, true], [title, false], [title, true]] as const) {
			await button.tap();
			await expect(wording).toHaveAttribute('aria-expanded', String(open));
			await expect(hint(page)).toBeFocused();
			await inSight(hint(page));
		}
	});

	test('with the focus gone the app has its full height again, also before the visual viewport says so', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await hint(page).tap();
		await keyboard(page, KEYBOARD);
		await expect(tools(page)).toBeHidden();
		await hint(page).blur();
		await expect(tools(page)).toBeVisible();
		expect(await appEdges(page)).toEqual([0, 680]);
	});

	test('a tapped button does not move away while the field loses the focus', async ({ page }) => {
		const sheet = await openFeedback(page);
		await sheet.getByRole('textbox', { name: 'Dein Feedback' }).tap();
		await keyboard(page, KEYBOARD);
		await expect.poll(() => bottom(sheet)).toBe(680 - KEYBOARD);
		await sheet.getByRole('button', { name: 'Schließen' }).tap();
		await expect(sheet).toBeHidden();
	});

	for (const viewport of PHONES) {
		test.describe(`${viewport.width} × ${viewport.height}`, () => {
			test.use({ viewport });

			for (const video of ['hoch', 'quer'] as const) {
				test(`writing a hint: bars give way, the video takes at most 27 %, the field is in view (${video})`, async ({ page }) => {
					await openStation(page, 'bewerten', { video });
					// Beside an upright video the sheet has to be large first.
					if (video === 'hoch') await page.getByRole('heading', { level: 2 }).getByRole('button').tap();
					await settled(page);
					await hint(page).tap();
					await expect(line(page)).toBeVisible();
					await keyboard(page, KEYBOARD);
					await expect(line(page)).toBeHidden();
					await expect(tools(page)).toBeHidden();
					await expect(page.getByRole('group', { name: 'Ampel' })).toBeHidden();
					await inSight(hint(page));
					const { height } = (await page.locator('video').boundingBox())!;
					expect(height).toBeGreaterThanOrEqual(38);
					expect(height).toBeLessThanOrEqual(0.27 * viewport.height + 1);
				});
			}

			test('every field of the stations is in sight while writing in it', async ({ page }) => {
				const korrekturmassnahmen = ['eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
				const write = async (name: string) => {
					const field = page.getByRole('textbox', { name, exact: true });
					await field.tap();
					await keyboard(page, KEYBOARD);
					await expect(tools(page)).toBeHidden();
					await inSight(field);
					await field.blur();
					await keyboard(page, 0);
					await expect(tools(page)).toBeVisible();
				};
				await openStation(page, 'fahrt', { video: 'quer', over: { korrekturmassnahmen } });
				for (const name of ['Fahrer*in', 'Fahraufgabe']) await write(name);
				await page.getByRole('main').locator('summary').tap();
				await write('Coach');
				await page.getByRole('tab', { name: 'Gesamtbild' }).tap();
				await write('Gesamtbild');
				await openApp(page, `/report/fazit#${REPORT_ID}`);
				await page.getByRole('tab', { name: 'Korrekturmaßnahmen' }).tap();
				for (const i of korrekturmassnahmen.keys()) await write(`Korrekturmaßnahme ${i + 1}`);
				await openStation(page, 'teilen', { id: crypto.randomUUID(), video: 'quer', over: { fahrerin: '' } });
				await write('Fahrer*in');
			});

			test('a sheet stands on the keyboard with its field in sight', async ({ page }) => {
				const sheet = await openFeedback(page);
				for (const [name, offsetTop] of [['Dein Feedback', 0], ['Name (freiwillig)', 0], ['Dein Feedback', 90]] as const) {
					const field = sheet.getByRole('textbox', { name });
					await field.tap();
					await keyboard(page, KEYBOARD, { offsetTop });
					await inSight(field);
					expect(await bottom(sheet)).toBe(viewport.height - KEYBOARD + offsetTop);
					expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(offsetTop);
				}
				await sheet.getByRole('textbox', { name: 'Dein Feedback' }).blur();
				await expect.poll(() => bottom(sheet)).toBe(viewport.height);
			});
		});
	}

	test('"Gesamtbild" gives way to the keyboard only where its 88 px do not fit', async ({ page }) => {
		const field = page.getByRole('textbox', { name: 'Gesamtbild' });
		const height = async () => (await field.boundingBox())!.height;
		/** Drawn, or only for a screen reader: never cut in half below the title line, where „Gesamtbild“ stands already. */
		const label = async () => ((await page.locator('label', { hasText: 'Gesamtbild' }).boundingBox())!.height > 1 ? 'drawn' : 'heard');
		/** What is left between the field and the end of the sheet. */
		const below = async () => (await bottom(page.getByRole('main'))) - (await bottom(field));
		for (const [width, tall, high] of [[320, 568, 72], [360, 680, 88], [390, 844, null]] as const) {
			await page.setViewportSize({ width, height: tall });
			await openStation(page, 'fahrt', { id: crypto.randomUUID(), video: 'quer' });
			await page.getByRole('tab', { name: 'Gesamtbild' }).tap();
			await settled(page);
			await expect.poll(below).toBe(12);
			const before = await height();
			expect(await label()).toBe('drawn');
			await field.tap();
			await keyboard(page, KEYBOARD);
			await expect(tools(page)).toBeHidden();
			await inSight(field);
			expect(await label()).toBe('heard');
			// With more room it fills that.
			if (high) await expect.poll(height).toBe(high);
			else {
				await expect.poll(below).toBe(12);
				expect(await height()).toBeGreaterThan(88);
			}
			await field.blur();
			await keyboard(page, 0);
			await expect.poll(height).toBe(before);
			expect(await label()).toBe('drawn');
		}
	});

	test('on a tablet held sideways the app and a sheet end at the keyboard too', async ({ page }) => {
		await page.setViewportSize({ width: 1024, height: 768 });
		await openStation(page, 'bewerten', { video: 'quer' });
		await hint(page).tap();
		await keyboard(page, 400);
		await expect.poll(() => appEdges(page)).toEqual([0, 368]);
		await inSight(hint(page));
		await page.locator('video').tap();
		await expect(hint(page)).not.toBeFocused();
		expect(await paused(page)).toBe(true);
		await keyboard(page, 0);
		await expect.poll(() => appEdges(page)).toEqual([0, 768]);
		await page.locator('video').tap();
		await expect.poll(() => paused(page)).toBe(false);

		const sheet = await openFeedback(page);
		const field = sheet.getByRole('textbox', { name: 'Name (freiwillig)' });
		await field.tap();
		await keyboard(page, 400, { offsetTop: 100 });
		await inSight(field);
		expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(100);
		expect(await bottom(sheet)).toBeLessThanOrEqual(468);
	});

	test('"Fertig" on the keyboard closes it, on the PC Enter stays a new line', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: { bewertungen: [] } });
		await expect(hint(page)).toHaveAttribute('enterkeyhint', 'done');
		await hint(page).tap();
		await keyboard(page, KEYBOARD);
		await expect(tools(page)).toBeHidden();
		await page.keyboard.type('Knie tiefer');
		await page.keyboard.press('Enter');
		await expect(hint(page)).not.toBeFocused();
		await expect(hint(page)).toHaveValue('Knie tiefer');
		await expect(tools(page)).toBeVisible();
		await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.hinweis)).toEqual(['Knie tiefer']);

		await page.setViewportSize({ width: 1280, height: 720 });
		await expect(hint(page)).not.toHaveAttribute('enterkeyhint');
		await hint(page).click();
		await page.keyboard.press('End');
		await page.keyboard.press('Enter');
		await page.keyboard.type('und vorn');
		await expect(hint(page)).toBeFocused();
		await expect(hint(page)).toHaveValue('Knie tiefer\nund vorn');
	});

	for (const safari of [false, true]) {
		test(`a tap on the video while writing closes the keyboard and does not play${safari ? ', also if the field keeps the focus' : ''}`, async ({ page }) => {
			await openStation(page, 'bewerten', { video: 'quer' });
			if (safari) await focusStays(page);
			const write = async () => {
				await hint(page).tap();
				await keyboard(page, KEYBOARD);
				await expect(tools(page)).toBeHidden();
				await page.locator('video').tap();
				await expect(hint(page)).not.toBeFocused();
				await keyboard(page, 0);
				await expect(tools(page)).toBeVisible();
			};
			await write();
			expect(await paused(page)).toBe(true);
			await page.locator('video').tap();
			await expect.poll(() => paused(page)).toBe(false);
			// Nor does it stop a video that plays.
			await write();
			expect(await paused(page)).toBe(false);
			// The next click counts, also one without a touch before it.
			await page.locator('video').evaluate((video) => video.closest('button')!.click());
			await expect.poll(() => paused(page)).toBe(true);
		});
	}
});

test.describe('on the PC', () => {
	test.use({ viewport: { width: 1280, height: 900 }, hasTouch: false, isMobile: false });

	test('a window made lower is no keyboard: a click on the video while writing plays', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await hint(page).click();
		await page.setViewportSize({ width: 1280, height: 600 });
		await expect.poll(() => appEdges(page)).toEqual([0, 600]);
		await page.locator('video').click();
		await expect.poll(() => paused(page)).toBe(false);
	});
});
