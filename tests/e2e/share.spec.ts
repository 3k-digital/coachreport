import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { ReportData } from '../../src/lib/format/types.ts';
import { pdfPageCount, pdfText } from '../fixtures/pdf-text.ts';
import { allReports, dropFile, holdReports, openApp, openNew, openStation, REPORT_ID, reportFileText, seedReport, settled, slowVideo, stored, tab } from './helpers.ts';

// Spec 2, 9 (the station „Teilen“ with its preview), spec 7.3 (the way out of the app), 8.2 to 8.5 (sharing and
// loading a report file), 6.7 (a report file dropped on the start page).

const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

const unrated = (over: Partial<ReportData> = {}) => ({ over: { bewertungen: [], rangfolge: [], ...over } });
/** The report of `seedReport` without ratings, then `over`. */
const seed = (page: Page, over?: Partial<ReportData>) => seedReport(page, unrated(over));
/** „Teilen“ of that report. */
const openShare = (page: Page, over?: Partial<ReportData>) => openStation(page, 'teilen', unrated(over));

/** Chooses a file in the picker behind „Report-Datei laden“ in the sheet „Neuer Report“. */
async function chooseFile(page: Page, text: string): Promise<void> {
	const sheet = await openNew(page);
	const chooser = page.waitForEvent('filechooser');
	await sheet.getByRole('button', { name: 'Report-Datei laden' }).click();
	await (await chooser).setFiles({ name: 'Report-Mara-K-2026-12-14.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
}

const dropText = (page: Page, text: string) => dropFile(page, { name: 'mara.coachreport.txt', type: 'text/plain', body: text });

/**
 * Replaces the browser's share with a stub: `ok` shares, `abort` rejects with AbortError, `fehler` with
 * DataError, `keins` removes file sharing. `abgelaufen` rejects the first share with NotAllowedError, as a
 * browser does once the tap has expired, and shares from then on; `verweigert` always rejects with it. With `offen`
 * the share menu stays open until `window.__zu()` closes it without a choice.
 * The shared file names land in `window.__geteilt`. `active` is what `navigator.userActivation.isActive` says;
 * `null` is a browser without `userActivation`, which does not say whether the tap still counts.
 */
async function stubShare(page: Page, mode: 'ok' | 'abort' | 'fehler' | 'keins' | 'abgelaufen' | 'verweigert' | 'offen', active: boolean | null = true): Promise<void> {
	await page.addInitScript(
		({ mode, active }) => {
			const w = window as unknown as { __geteilt: string[]; __zu?: () => void };
			w.__geteilt = [];
			Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => (active === null ? undefined : { isActive: active, hasBeenActive: true }) });
			if (mode === 'keins') {
				Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
				Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: undefined });
				return;
			}
			Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: () => true });
			let calls = 0;
			Object.defineProperty(Navigator.prototype, 'share', {
				configurable: true,
				value: async (data: ShareData) => {
					calls++;
					if (mode === 'offen') await new Promise<void>((resolve) => (w.__zu = resolve));
					if (mode === 'abort' || mode === 'offen') throw new DOMException('Share canceled', 'AbortError');
					if (mode === 'fehler') throw new DOMException('Bad data', 'DataError');
					if (mode === 'verweigert' || (mode === 'abgelaufen' && calls === 1)) {
						throw new DOMException('Requires transient activation', 'NotAllowedError');
					}
					w.__geteilt.push(...(data.files ?? []).map((f) => f.name));
				}
			});
		},
		{ mode, active }
	);
}

const shared = (page: Page) => page.evaluate(() => (window as unknown as { __geteilt: string[] }).__geteilt);

const PHONE = { width: 360, height: 680 };
const ALL = ['gb1', 'gb2', 'gb3', 'gb4', 'gb5', 'rgp1', 'rgp2', 'rgp3', 'rgp4', 'rgp5', 'ksp1', 'ksp2', 'ksp3', 'kant1', 'kant2', 'dreh1', 'dreh2'];
/** The first `n` features are rated, each with a hint: with all 17 the PDF has several pages. */
const rated = (n: number) =>
	ALL.slice(0, n).map((merkmal) => ({ merkmal, ampel: 'gelb' as const, hinweis: 'Beim Kurvenwechsel aktiv nach vorne aufrichten und den Stock früher setzen. '.repeat(3).trim() }));

const stage = (page: Page) => page.getByRole('region', { name: 'Vorschau des PDF' });
const allPages = (page: Page) => page.getByRole('dialog', { name: 'So sieht das PDF aus' });
const view = (page: Page) => page.getByRole('button', { name: 'Ansehen', exact: true });
const nameField = (page: Page) => page.getByRole('textbox', { name: 'Fahrer*in' });

/** The share of pixels of a canvas that are not white; 0 also for a canvas without pixels. */
const inkedIn = (canvas: Locator) =>
	canvas.evaluate((c: HTMLCanvasElement) => {
		if (!c.width) return 0;
		const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
		let inked = 0;
		for (let i = 0; i < data.length; i += 4) if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) inked++;
		return inked / (data.length / 4);
	});
const inked = (page: Page, selector: string) => inkedIn(page.locator(selector));
const picture = (canvas: Locator) => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());

/** The preview of the first page is drawn. */
async function drawn(page: Page): Promise<Locator> {
	const first = stage(page).locator('canvas').first();
	await expect.poll(async () => ((await first.count()) ? inkedIn(first) : 0)).toBeGreaterThan(0.01);
	return first;
}

/** What the page writes to its console from now on. */
function consoleOf(page: Page): string[] {
	const said: string[] = [];
	page.on('console', (message) => said.push(message.text()));
	return said;
}

/** From the next page on `canvases` counts what the preview draws on: one canvas for every page of the PDF. */
async function countCanvases(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const w = window as unknown as { canvases: number };
		w.canvases = 0;
		const create = Document.prototype.createElement;
		Document.prototype.createElement = function (this: Document, ...args: Parameters<typeof create>) {
			if (args[0] === 'canvas') w.canvases++;
			return create.apply(this, args);
		} as typeof create;
	});
}
const canvases = (page: Page) => page.evaluate(() => (window as unknown as { canvases: number }).canvases);

/** A phone held sideways: the notice covers the station. */
const SIDE = { width: 680, height: 360 };
const notice = (page: Page) => page.getByText('Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.', { exact: true });
/** Longer than the pause before the pages are drawn again, and the drawing. */
const DRAWN_BY_NOW = 900;

/** Every key that acts in one of the stations (spec 2, 7.5). */
const KEYS = ['Space', 'z', 'ArrowLeft', 'ArrowRight', 'Shift+ArrowRight', 'ArrowUp', 'ArrowDown', '1', '4', 'h', 's', 'Escape'];
/** The keys change neither video nor report, and the station stays. */
async function nothingBy(page: Page, keys: string[]): Promise<void> {
	const state = async () => ({
		url: page.url(),
		video: await page.locator('video').evaluate((v: HTMLVideoElement) => [v.currentTime, v.paused, v.playbackRate]),
		bewertungen: (await stored(page)).bewertungen,
		stills: await page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, REPORT_ID)
	});
	const before = await state();
	expect(before).toMatchObject({ video: [0, true, 1], bewertungen: [], stills: 0 });
	for (const key of keys) await page.keyboard.press(key);
	await page.waitForTimeout(300);
	expect(await state()).toEqual(before);
}

async function downloadPdf(page: Page): Promise<Blob> {
	const dl = page.waitForEvent('download');
	await page.getByRole('button', { name: 'PDF herunterladen' }).click();
	return new Blob([readFileSync(await (await dl).path())]);
}

/** „Teilen“ of the report with one rated feature and real pictures at it. */
async function openWithStill(page: Page, over: Partial<ReportData> = {}, count = 1): Promise<void> {
	await openApp(page);
	await seed(page, { bewertungen: rated(1), ...over });
	await page.evaluate(async ({ id, count }) => {
		const canvas = new OffscreenCanvas(96, 54);
		const ctx = canvas.getContext('2d')!;
		ctx.fillStyle = '#3e678a';
		ctx.fillRect(0, 0, 96, 54);
		const jpeg = await canvas.convertToBlob({ type: 'image/jpeg' });
		const c = window.__coachreport;
		for (let n = 0; n < count; n++) await c.addStill(await c.db(), { reportKennung: id, kennung: `s${n}`, merkmal: 'gb1', zeit: n, breite: 96, hoehe: 54, jpeg });
	}, { id: REPORT_ID, count });
	await openApp(page, `/report/teilen#${REPORT_ID}`);
}

test.describe('the preview (spec 2, 9)', () => {
	test.describe('on the phone', () => {
		test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

		test('phone: the first page stands on the stage; "Ansehen" shows all pages, "Größer" enlarges', async ({ page }) => {
			await openShare(page, { bewertungen: rated(17) });
			const first = await drawn(page);
			await expect(stage(page).locator('canvas')).toHaveCount(1);
			// 74 % of the width, 14 px below the header; the sheet covers the rest of the page.
			const paper = (await first.boundingBox())!;
			const header = (await page.getByRole('banner').boundingBox())!;
			expect(paper.width).toBeCloseTo(0.74 * 360, 0);
			expect(paper.x + paper.width / 2).toBeCloseTo(180, 0);
			expect(paper.y - header.y - header.height).toBeCloseTo(14, 0);

			await view(page).tap();
			const sheet = allPages(page);
			await expect(sheet).toHaveAttribute('open');
			await settled(page);
			const all = sheet.locator('canvas');
			const count = await all.count();
			expect(count).toBeGreaterThan(1);
			for (let n = 0; n < count; n++) {
				expect(await all.nth(n).getAttribute('data-seite')).toBe(String(n + 1));
				expect(await all.nth(n).boundingBox()).toMatchObject({ x: 0, width: 360 });
				expect(await inkedIn(all.nth(n))).toBeGreaterThan(0.001);
			}
			const pixels = () => all.last().evaluate((c: HTMLCanvasElement) => c.width);
			// Measured in the page: a canvas that is just being replaced has no `boundingBox`.
			const width = () => all.last().evaluate((c) => c.getBoundingClientRect().width);
			const before = await pixels();

			await sheet.getByRole('button', { name: 'Größer' }).tap();
			await expect.poll(width).toBeCloseTo(684, 0);
			// Drawn anew for that size, not only stretched.
			await expect.poll(pixels).toBeGreaterThan(1.8 * before);
			await expect(all).toHaveCount(count);
			expect(await inkedIn(all.last())).toBeGreaterThan(0.001);
			await sheet.getByRole('button', { name: 'Kleiner' }).tap();
			await expect.poll(width).toBe(360);

			await page.keyboard.press('Escape');
			await expect(sheet).toBeHidden();
			await expect(view(page)).toBeFocused();
			// Clear of the tap before, so it is no double tap.
			await page.waitForTimeout(400);
			await page.touchscreen.tap(180, paper.y + 60);
			await expect(sheet).toHaveAttribute('open');
		});

		test('"Größer" stays at the page the user reads', async ({ page }) => {
			await openShare(page, { bewertungen: rated(17) });
			await drawn(page);
			await view(page).tap();
			await settled(page);
			await allPages(page).locator('canvas').nth(1).evaluate((c) => c.scrollIntoView({ block: 'start' }));
			const top = () => allPages(page).evaluate((sheet) => sheet.querySelectorAll('canvas')[1].getBoundingClientRect().y - sheet.querySelector('h2')!.getBoundingClientRect().y);
			const pixels = () => allPages(page).evaluate((sheet) => sheet.querySelectorAll('canvas')[1].width);
			const [before, small] = [await top(), await pixels()];
			await allPages(page).getByRole('button', { name: 'Größer' }).tap();
			// Also after the pages were drawn again for that size.
			await expect.poll(pixels).toBeGreaterThan(1.8 * small);
			expect(Math.abs((await top()) - before)).toBeLessThan(20);
		});

		test('leaving with all pages open leaves nothing in the console', async ({ page }) => {
			await openShare(page, { bewertungen: rated(1) });
			await drawn(page);
			await view(page).tap();
			await settled(page);
			const said = consoleOf(page);
			await page.evaluate(() => window.__coachreport.nav.go(`/report/fazit${location.hash}`));
			await expect(page).toHaveURL(/\/report\/fazit#/);
			await expect(page.locator('canvas')).toHaveCount(0);
			await settled(page);
			expect(said).toEqual([]);
		});

		test('on a small phone with the keyboard open the field for the name has room', async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 568 });
			await openShare(page, { fahrerin: '' });
			await nameField(page).tap();
			// As on Android: the keyboard lies over the app, which gives way (keyboard.ts); the window keeps its height.
			const appHeight = (height: string) => page.evaluate((height) => void (document.querySelector<HTMLElement>('.app')!.style.height = height), height);
			await appHeight('300px');
			await expect(stage(page)).toBeHidden();
			await expect(page.getByText('Der Name fehlt.')).toBeInViewport({ ratio: 1 });
			await expect(nameField(page)).toBeInViewport({ ratio: 1 });
			await nameField(page).fill('Jona');
			await nameField(page).press('Enter');
			await expect(nameField(page)).not.toBeFocused();
			await appHeight('');
			await drawn(page);
		});

		test('"Ansehen" comes with the first page: before, there is nothing to look at', async ({ page }) => {
			// The drawing waits at its picture until the test lets it go on.
			await page.addInitScript(() => {
				const real = window.createImageBitmap.bind(window);
				const w = window as unknown as { goOn?: () => void };
				window.createImageBitmap = (async (blob: Blob) => {
					await new Promise<void>((resolve) => (w.goOn = resolve));
					return real(blob);
				}) as typeof window.createImageBitmap;
			});
			await openWithStill(page);
			await page.waitForFunction(() => (window as unknown as { goOn?: () => void }).goOn);
			await expect(page.getByRole('heading', { name: 'PDF und Report-Datei' })).toBeVisible();
			await expect(view(page)).toHaveCount(0);
			await expect(stage(page).getByRole('button')).toHaveCount(0);

			await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
			await view(page).tap();
			await expect(allPages(page)).toHaveAttribute('open');
			expect(await inkedIn(allPages(page).locator('canvas').first())).toBeGreaterThan(0.001);
		});

		test('the sheet covers the first page from the start, also while a slow video has no size yet', async ({ page }) => {
			await openStation(page, 'teilen', { video: 'hoch', ...unrated() });
			await slowVideo(page, 1000);
			await page.addInitScript(() => {
				const w = window as unknown as { bare: number; covered: number };
				w.bare = w.covered = 0;
				const look = () => {
					if (document.querySelector('canvas')) w[getComputedStyle(document.querySelector('main')!).visibility === 'visible' ? 'covered' : 'bare']++;
					requestAnimationFrame(look);
				};
				requestAnimationFrame(look);
			});
			await page.reload();
			await drawn(page);
			await page.waitForTimeout(500);
			const { bare, covered } = await page.evaluate(() => {
				const { bare, covered } = window as unknown as { bare: number; covered: number };
				return { bare, covered };
			});
			expect(covered).toBeGreaterThan(0);
			expect(bare).toBe(0);
		});

		test('"Größer" and at once "Kleiner" leave the pause after typing as it is', async ({ page }) => {
			await countCanvases(page);
			await openShare(page, { fahrerin: '' });
			await drawn(page);
			await view(page).tap();
			await settled(page);
			// Both within one frame, so nothing is drawn for the first.
			await allPages(page).getByRole('button', { name: 'Größer' }).evaluate(async (button: HTMLElement) => {
				button.click();
				await new Promise((done) => setTimeout(done));
				button.click();
			});
			await expect(allPages(page).getByRole('button', { name: 'Größer' })).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(allPages(page)).toBeHidden();
			await page.waitForTimeout(DRAWN_BY_NOW);
			const before = await canvases(page);
			expect(before).toBe(1);

			await nameField(page).pressSequentially('Jona', { delay: 100 });
			await page.waitForTimeout(DRAWN_BY_NOW);
			expect(await canvases(page)).toBe(before + 1);
		});

		test('held sideways nothing is drawn; upright the first page is right again', async ({ page }) => {
			await countCanvases(page);
			const right = async () => {
				const first = await drawn(page);
				expect((await first.boundingBox())!.width).toBeCloseTo(0.74 * PHONE.width, 0);
				expect(await first.evaluate((c: HTMLCanvasElement) => c.width / Math.min(devicePixelRatio, 2))).toBeCloseTo(0.74 * PHONE.width, 0);
				return picture(first);
			};
			// Opened like that: the station waits for the upright phone.
			await openApp(page);
			await seed(page, { fahrerin: '' });
			await page.setViewportSize(SIDE);
			await openApp(page, `/report/teilen#${REPORT_ID}`);
			await expect(notice(page)).toBeVisible();
			await page.waitForTimeout(DRAWN_BY_NOW);
			expect(await canvases(page)).toBe(0);
			await page.setViewportSize(PHONE);
			await expect(notice(page)).toHaveCount(0);
			const without = await right();
			expect(await canvases(page)).toBe(1);

			// Turned within the pause after the last letter.
			await nameField(page).fill('Jona');
			await page.setViewportSize(SIDE);
			await expect(notice(page)).toBeVisible();
			await page.waitForTimeout(DRAWN_BY_NOW);
			expect(await canvases(page)).toBe(1);
			await page.setViewportSize(PHONE);
			await expect.poll(async () => picture(await drawn(page))).not.toBe(without);
			const written = await right();
			expect(await canvases(page)).toBe(2);

			// To and fro with nothing new to show.
			await page.setViewportSize(SIDE);
			await expect(notice(page)).toBeVisible();
			await page.setViewportSize(PHONE);
			await expect(notice(page)).toHaveCount(0);
			await page.waitForTimeout(DRAWN_BY_NOW);
			expect(await right()).toBe(written);
			expect(await canvases(page)).toBe(2);
		});

		test('a first drawing that a turn has ended begins again at once, without the pause after typing', async ({ page }) => {
			// The pause takes 5 s here. The first drawing waits at its picture for the turn.
			await page.addInitScript(() => {
				const wait = window.setTimeout.bind(window);
				const make = window.createImageBitmap.bind(window);
				window.setTimeout = ((fn: TimerHandler, ms?: number, ...rest: unknown[]) => wait(fn, ms === 400 ? 5000 : ms, ...rest)) as typeof window.setTimeout;
				const w = window as unknown as { goOn?: () => void };
				let first = true;
				window.createImageBitmap = (async (blob: Blob) => {
					if (first) {
						first = false;
						await new Promise<void>((resolve) => (w.goOn = resolve));
					}
					return make(blob);
				}) as typeof window.createImageBitmap;
			});
			await openWithStill(page);
			await page.waitForFunction(() => (window as unknown as { goOn?: () => void }).goOn);
			await page.setViewportSize(SIDE);
			await expect(notice(page)).toBeVisible();
			await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
			await page.setViewportSize(PHONE);
			await expect(notice(page)).toHaveCount(0);
			await expect(stage(page).locator('canvas')).toBeVisible({ timeout: 2500 });
		});

		test('held sideways all pages wait; upright they are back, as large and at the same place', async ({ page }) => {
			await countCanvases(page);
			await openShare(page, { bewertungen: rated(17) });
			await drawn(page);
			const count = await canvases(page);
			await view(page).tap();
			await settled(page);
			const sheet = allPages(page);
			await sheet.getByRole('button', { name: 'Größer' }).tap();
			const second = sheet.locator('canvas').nth(1);
			await expect.poll(() => second.evaluate((c: HTMLCanvasElement) => c.width / Math.min(devicePixelRatio, 2))).toBeCloseTo(684, 0);
			await second.evaluate((c) => c.scrollIntoView({ block: 'start', inline: 'end' }));
			const place = () => second.evaluate((c) => {
				const { x, y, width } = c.getBoundingClientRect();
				return [x, y, width].map(Math.round);
			});
			const before = await place();
			expect(before[0]).toBe(PHONE.width - 684);

			await page.setViewportSize(SIDE);
			await expect(notice(page)).toBeVisible();
			await expect(page.locator('dialog[open]')).toHaveCount(0);
			await page.waitForTimeout(DRAWN_BY_NOW);
			await page.setViewportSize(PHONE);
			await expect(sheet).toHaveAttribute('open');
			await expect(sheet.getByRole('button', { name: 'Kleiner' })).toBeVisible();
			await page.waitForTimeout(DRAWN_BY_NOW);
			expect(await place()).toEqual(before);
			expect(await inkedIn(second)).toBeGreaterThan(0.001);
			expect(await canvases(page)).toBe(2 * count);

			await page.goBack();
			await expect(sheet).toBeHidden();
			await expect(page).toHaveURL(`/report/teilen#${REPORT_ID}`);
		});

		test('"Ansehen" has the focus again once its sheet closes, also when the phone was turned meanwhile', async ({ page }) => {
			await openWithStill(page);
			await drawn(page);
			await view(page).tap();
			await settled(page);
			await page.setViewportSize(SIDE);
			await expect(notice(page)).toBeVisible();
			await page.setViewportSize(PHONE);
			await expect(allPages(page)).toHaveAttribute('open');
			await page.goBack();
			await expect(allPages(page)).toBeHidden();
			await expect(view(page)).toBeFocused();
		});

		// Spec 2, 8.3: a focus whose control goes stays in the station.
		for (const [what, go, station] of [
			['a drawing that fails', (page: Page) => page.setViewportSize({ width: 340, height: 680 }), 'Teilen'],
			['the layout of the PC', (page: Page) => page.setViewportSize({ width: 1280, height: 720 }), 'Teilen'],
			['another station', (page: Page) => page.evaluate(() => window.__coachreport.nav.go(`/report/fazit${location.hash}`)), 'Fazit']
		] as const) {
			test(`"Ansehen" goes with the focus on it by ${what}: the station takes it`, async ({ page }) => {
				await openWithStill(page);
				await drawn(page);
				await view(page).focus();
				await page.evaluate(() => {
					window.createImageBitmap = () => Promise.reject(new DOMException('The source image could not be decoded.', 'InvalidStateError'));
				});
				await go(page);
				await expect(view(page)).toHaveCount(0);
				await expect(page.getByRole('main', { name: station })).toBeFocused();
			});
		}

		test('no key acts while all pages are open', async ({ page }) => {
			await openStation(page, 'teilen', { video: 'quer', ...unrated() });
			await drawn(page);
			await view(page).tap();
			await settled(page);
			await nothingBy(page, KEYS.filter((key) => key !== 'Escape'));
			await expect(allPages(page)).toHaveAttribute('open');
		});
	});

	test('no key acts but Esc in the field for the name, over the preview neither (spec 2, 7.5)', async ({ page }) => {
		await openStation(page, 'teilen', { video: 'quer', ...unrated({ fahrerin: '' }) });
		await drawn(page);
		await stage(page).hover();
		await nothingBy(page, KEYS);
		await stage(page).focus();
		await nothingBy(page, KEYS);

		await nameField(page).click();
		await page.keyboard.type('zsh 1');
		await expect(nameField(page)).toHaveValue('zsh 1');
		await page.keyboard.press('Escape');
		await expect(nameField(page)).not.toBeFocused();
		await expect(nameField(page)).toHaveValue('zsh 1');
		await nothingBy(page, KEYS);
	});

	test('PC: all pages roll on the stage; the buttons are "PDF herunterladen" and "Report-Datei herunterladen"', async ({ page }) => {
		await openShare(page, { bewertungen: rated(17) });
		await drawn(page);
		const pages = stage(page).locator('canvas[data-seite]');
		expect(await pages.count()).toBeGreaterThan(1);
		await expect(pages.last()).not.toBeInViewport();
		const { x, y, width } = (await pages.first().boundingBox())!;
		await page.mouse.move(x + width / 2, y + 100);
		await page.mouse.wheel(0, 20_000);
		await expect(pages.last()).toBeInViewport();
		expect(await inkedIn(pages.last())).toBeGreaterThan(0.001);
		// The keyboard rolls it too.
		await stage(page).focus();
		await page.keyboard.press('Home');
		await expect(pages.last()).not.toBeInViewport();

		for (const name of ['PDF herunterladen', 'Report-Datei herunterladen']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: /weitergeben/ })).toHaveCount(0);
		await expect(view(page)).toHaveCount(0);
	});

	test('preview and PDF have the same number of pages and show the name', async ({ page }) => {
		await openShare(page, { bewertungen: rated(17) });
		await drawn(page);
		const pages = await page.locator('canvas[data-seite]').count();
		const pdf = await downloadPdf(page);
		expect(pages).toBeGreaterThan(1);
		expect(await pdfPageCount(pdf)).toBe(pages);
		expect(await pdfText(pdf)).toContain('Report für Mara K.');
		expect(await inked(page, 'canvas[data-seite="1"]')).toBeGreaterThan(0.01); // share of pixels that are not white
	});

	test('a missing name says "Der Name fehlt."; typing it draws the preview again, once', async ({ page }) => {
		// The report has one page, so every drawing makes one canvas.
		await countCanvases(page);
		const drawings = () => canvases(page);
		await openShare(page, { fahrerin: '' });
		const without = await picture(await drawn(page));
		expect(await drawings()).toBe(1);
		const missing = page.getByText('Der Name fehlt.');
		await expect(missing).toBeVisible();

		await nameField(page).pressSequentially('Jona', { delay: 100 });
		await expect(missing).toHaveCount(0);
		// The field stays under the hands that write, until the PDF goes out.
		await expect(nameField(page)).toBeFocused();
		await expect.poll(async () => picture(await drawn(page))).not.toBe(without);
		const written = await picture(await drawn(page));
		await expect.poll(async () => (await stored(page)).fahrerin).toBe('Jona');
		// Not with every letter, and not because the report was saved.
		await page.waitForTimeout(500);
		expect(await drawings()).toBe(2);
		expect(await pdfText(await downloadPdf(page))).toContain('Report für Jona');
		await expect(nameField(page)).toHaveCount(0);

		// The preview shows what a fresh one shows.
		await page.reload();
		await expect(page.getByText('Der Name fehlt.')).toHaveCount(0);
		expect(await picture(await drawn(page))).toBe(written);
	});

	test('"6 Merkmale sind noch offen." leads to the first open feature', async ({ page }) => {
		await openShare(page, { bewertungen: rated(11) });
		await expect(page.getByText('6 Merkmale sind noch offen. Das PDF lässt sie weg.')).toBeVisible();
		await page.getByRole('button', { name: 'Zum ersten offenen Merkmal' }).click();
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		await expect(page.getByRole('region', { name: 'Merkmal 12 von 17', exact: true })).toBeVisible();
	});

	test('if the preview fails, the stage says "Vorschau nicht möglich" and the PDF still goes out', async ({ page }) => {
		await page.addInitScript(() => {
			window.createImageBitmap = () => Promise.reject(new DOMException('The source image could not be decoded.', 'InvalidStateError'));
		});
		await openWithStill(page);
		await expect(stage(page).getByText('Vorschau nicht möglich')).toBeVisible();
		await expect(page.locator('canvas')).toHaveCount(0);
		expect(await pdfText(await downloadPdf(page))).toContain('Report für Mara K.');
		// Nothing to look at on the phone either.
		await page.setViewportSize(PHONE);
		await expect(page.getByRole('heading', { name: 'PDF und Report-Datei' })).toBeVisible();
		await expect(stage(page).getByText('Vorschau nicht möglich')).toBeVisible();
		await expect(view(page)).toHaveCount(0);
	});

	test('the preview stays white in the dark scheme', async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await openShare(page);
		const first = await drawn(page);
		await expect(page.locator('html')).toHaveAttribute('data-schema', 'dunkel');
		const corner = await first.evaluate((c: HTMLCanvasElement) => [...c.getContext('2d')!.getImageData(2, 2, 1, 1).data]);
		expect(corner).toEqual([255, 255, 255, 255]);
		expect(await inkedIn(first)).toBeLessThan(0.5);
		// As on the screen, with everything that lies over it.
		const shot = (await first.screenshot()).toString('base64');
		const seen = await page.evaluate(async (shot) => {
			const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
			const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
			ctx.drawImage(bitmap, 0, 0);
			return [...ctx.getImageData(4, 4, 1, 1).data];
		}, shot);
		expect(seen).toEqual([255, 255, 255, 255]);
	});

	test('a result that arrives after a newer change does not replace it', async ({ page }) => {
		// The first drawing waits at its picture until the test lets it go on.
		await page.addInitScript(() => {
			const real = window.createImageBitmap.bind(window);
			const w = window as unknown as { goOn?: () => void };
			let first = true;
			window.createImageBitmap = (async (blob: Blob) => {
				if (first) {
					first = false;
					await new Promise<void>((resolve) => (w.goOn = resolve));
				}
				return real(blob);
			}) as typeof window.createImageBitmap;
		});
		await openWithStill(page, { fahrerin: '' });
		await page.waitForFunction(() => (window as unknown as { goOn?: () => void }).goOn);
		await nameField(page).fill('Jona');
		const newer = await picture(await drawn(page));

		await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
		await page.waitForTimeout(500);
		expect(await picture(await drawn(page))).toBe(newer);
		await page.reload();
		await page.waitForFunction(() => (window as unknown as { goOn?: () => void }).goOn);
		await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
		expect(await picture(await drawn(page))).toBe(newer);
	});

	test('while the PDF is being made the preview waits, then it catches up', async ({ page }) => {
		// PDF and preview both read the pictures first. From `hold` on every reading waits until `goOn`.
		type W = { hold: boolean; readings: number; goOn: () => void };
		await page.addInitScript(() => {
			const w = window as unknown as W;
			w.readings = 0;
			const wait = new Promise<void>((resolve) => (w.goOn = resolve));
			const real = Blob.prototype.arrayBuffer;
			Blob.prototype.arrayBuffer = async function (this: Blob) {
				if (w.hold && this.type === 'image/jpeg') {
					w.readings++;
					await wait;
				}
				return real.call(this);
			};
		});
		await openWithStill(page, { fahrerin: '' });
		const without = await picture(await drawn(page));
		await page.evaluate(() => void ((window as unknown as W).hold = true));
		await nameField(page).fill('Jona');
		const dl = page.waitForEvent('download');
		await page.getByRole('button', { name: 'PDF herunterladen' }).click();
		await expect(page.getByRole('button', { name: 'PDF wird erstellt' })).toBeVisible();
		// Longer than the pause after the last letter.
		await page.waitForTimeout(800);
		expect(await page.evaluate(() => (window as unknown as W).readings)).toBe(1);

		await page.evaluate(() => (window as unknown as W).goOn());
		expect(await pdfText(new Blob([readFileSync(await (await dl).path())]))).toContain('Report für Jona');
		await expect.poll(async () => picture(await drawn(page))).not.toBe(without);
		// Once: the PDF alone is no reason to draw.
		await downloadPdf(page);
		await page.waitForTimeout(600);
		expect(await page.evaluate(() => (window as unknown as W).readings)).toBe(3);
	});

	test('leaving the station gives the memory of the pages back and leaves nothing in the console', async ({ page }) => {
		for (const size of [{ width: 1280, height: 720 }, PHONE]) {
			await page.setViewportSize(size);
			await openShare(page, { bewertungen: rated(17) });
			await drawn(page);
			const pages = await page.evaluateHandle(() => [...document.querySelectorAll('canvas')]);
			const widths = () => pages.evaluate((all) => all.map((c) => [c.width, c.height]));
			for (const [width] of await widths()) expect(width).toBeGreaterThan(0);
			const said = consoleOf(page);
			await page.evaluate(() => window.__coachreport.nav.go(`/report/fazit${location.hash}`));
			await expect(page).toHaveURL(/\/report\/fazit#/);
			await expect(page.locator('canvas')).toHaveCount(0);
			for (const wh of await widths()) expect(wh).toEqual([0, 0]);
			await settled(page);
			expect(said).toEqual([]);
		}
	});
});

test.describe('the station „Teilen“ (spec 2, 9)', () => {
	test('shows the open features and in one line what the PDF holds; explanations stand behind an "i"', async ({ page }) => {
		await openShare(page, {
			bewertungen: [
				{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' },
				{ merkmal: 'gb2', ampel: 'rot', hinweis: 'Zu spät.' }
			],
			rangfolge: ['gb2'],
			korrekturmassnahmen: ['Hüfte vor']
		});
		await expect(page.getByText('15 Merkmale sind noch offen. Das PDF lässt sie weg.')).toBeVisible();
		await expect(page.getByTestId('pdf-inhalt')).toHaveText('Im PDF: 2 Merkmale, 1 Fehler, 1 Korrekturmaßnahme. Das Gesamtbild fehlt.');

		const pdf = 'Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.';
		const datei = 'Zum Weiterarbeiten an einem anderen Gerät. Die Datei enthält Namen, Texte und Standbilder, aber kein Video.';
		for (const [button, title, text] of [
			['Erklärung zum PDF', 'Das PDF', pdf],
			['Erklärung zur Report-Datei', 'Die Report-Datei', datei]
		]) {
			await expect(page.getByText(text)).toBeHidden();
			await page.getByRole('button', { name: button }).click();
			const sheet = page.getByRole('dialog', { name: title });
			await expect(sheet.getByText(text)).toBeVisible();
			await page.keyboard.press('Escape');
			await expect(sheet).toBeHidden();
			await expect(page.getByRole('button', { name: button })).toBeFocused();
		}
	});

	for (const [count, text] of [[1, '1 Standbild'], [3, '2 Standbilder']] as const) {
		test(`${count} stills at one feature: the line says "${text}", as many as the PDF takes`, async ({ page }) => {
			await openWithStill(page, {}, count);
			await expect(page.getByTestId('pdf-inhalt')).toHaveText(`Im PDF: 1 Merkmal, ${text}. Das Gesamtbild fehlt.`);
		});
	}

	test('PC downloads and names the file', async ({ page }) => {
		await openShare(page, { bewertungen: [{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' }] });
		const dl = page.waitForEvent('download');
		await page.getByRole('button', { name: 'PDF herunterladen' }).click();
		const download = await dl;
		expect(download.suggestedFilename()).toMatch(/^Report-.*\.pdf$/);
		await expect(page.getByText(/^Download gestartet: Report-/)).toBeVisible();
		await expect(page.getByText(`Download gestartet: ${download.suggestedFilename()}. Du findest die Datei bei den Downloads des Browsers.`)).toBeVisible();
		const text = await pdfText(new Blob([readFileSync(await download.path())]));
		expect(text).toContain('Report für Mara K.');
	});

	test('PDF can always be created, also with only header and overall impression', async ({ page }) => {
		await openShare(page, { auswahl: [], gesamtbild: 'Ruhige, saubere Fahrt.' });
		await expect(page.getByTestId('pdf-inhalt')).toHaveText('Im PDF: 0 Merkmale.');
		await expect(page.getByText(/noch offen/)).toHaveCount(0);
		expect(await pdfText(await downloadPdf(page))).toContain('Ruhige, saubere Fahrt.');
	});

	test('the report file downloads on the PC, and loading it back asks with both dates', async ({ page }) => {
		await openShare(page, { gesamtbild: 'Vom PC.' });
		const dl = page.waitForEvent('download');
		await page.getByRole('button', { name: 'Report-Datei herunterladen' }).click();
		const download = await dl;
		expect(download.suggestedFilename()).toMatch(/^Report-Mara-K-.*\.coachreport\.txt$/);
		await expect(page.getByText(`Download gestartet: ${download.suggestedFilename()}. Du findest die Datei bei den Downloads des Browsers.`)).toBeVisible();

		await page.goto('/');
		await chooseFile(page, readFileSync(await download.path(), 'utf8'));
		const sheet = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		await expect(sheet.getByText('Auf diesem Gerät, geändert')).toBeVisible();
		await expect(sheet.getByText('In der Datei, geändert')).toBeVisible();
		await holdReports(page, 800);
		await sheet.getByRole('button', { name: 'Als Kopie anlegen' }).click();
		await expect(sheet.getByRole('button', { name: 'Wird angelegt' })).toBeVisible();
		await expect(sheet.getByRole('button', { name: 'Ersetzen' })).toBeDisabled();
		await expect(page).toHaveURL(/\/report\/bewerten#/);
		expect(new URL(page.url()).hash).not.toBe(`#${REPORT_ID}`);
		await expect(page.getByRole('banner').getByText('Mara K.')).toBeVisible();
		expect(await allReports(page)).toHaveLength(2);
	});
});

test('a read-only report can still be shared: both files (spec 4.8 locks only input, ruling R41)', async ({ page, context }) => {
	await openApp(page);
	await seed(page);
	// Another window has the report open.
	const other = await context.newPage();
	await openApp(other);
	await other.evaluate(async (id) => void (await window.__coachreport.holdLock(window.__coachreport.reportLock(id))), REPORT_ID);
	await page.goto(`/report/teilen#${REPORT_ID}`);
	await expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	const file = page.getByRole('button', { name: 'Report-Datei herunterladen' });
	await expect(file).toBeEnabled();
	const dl = page.waitForEvent('download');
	await file.click();
	expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.coachreport.txt');
	await expect(page.getByRole('button', { name: 'PDF herunterladen' })).toBeEnabled();
});

test('read-only: a missing name is said, but nobody types it here', async ({ page, context }) => {
	await openApp(page);
	await seed(page, { fahrerin: '' });
	const other = await context.newPage();
	await openApp(other);
	await other.evaluate(async (id) => void (await window.__coachreport.holdLock(window.__coachreport.reportLock(id))), REPORT_ID);
	await openApp(page, `/report/teilen#${REPORT_ID}`);
	await expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(page.getByText('Der Name fehlt.')).toBeVisible();
	await expect(nameField(page)).toBeDisabled();
	await drawn(page);
});

test.describe('on an Android phone (spec 7.3)', () => {
	test.use({ userAgent: ANDROID_UA });

	test('the PDF is shared', async ({ page }) => {
		await stubShare(page, 'ok');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		await expect.poll(() => shared(page)).toEqual(['Report-Mara-K-2026-12-14.pdf']);
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('aborted share shows no message but offers "Stattdessen speichern"', async ({ page }) => {
		await stubShare(page, 'abort');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const instead = page.getByRole('button', { name: 'Stattdessen speichern' });
		await expect(instead).toBeVisible();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await expect(page.getByText(/Download gestartet/)).toHaveCount(0);
		const dl = page.waitForEvent('download');
		await instead.click();
		expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.pdf');
		await expect(page.getByText(/^Download gestartet: Report-Mara-K-2026-12-14\.pdf\./)).toBeVisible();
	});

	test('a failed share says so and offers "Speichern"', async ({ page }) => {
		await stubShare(page, 'fehler');
		await openShare(page);
		await page.getByRole('button', { name: 'Report-Datei weitergeben' }).click();
		const alert = page.getByRole('alert');
		await expect(alert).toContainText('Teilen ging nicht. Du kannst die Datei stattdessen speichern.');
		// Any share that ends without success leaves the quiet way out under the button too (spec 7.3).
		await expect(page.getByRole('button', { name: 'Stattdessen speichern' })).toBeVisible();
		const dl = page.waitForEvent('download');
		await alert.getByRole('button', { name: 'Speichern' }).click();
		expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.coachreport.txt');
	});

	test.describe('on a small one', () => {
		test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

		// The button stands in the tool bar, the rest rolls above it.
		for (const [mode, text] of [['abort', 'Stattdessen speichern'], ['fehler', 'Teilen ging nicht. Du kannst die Datei stattdessen speichern.']] as const) {
			test(`what ${mode} leaves behind comes into sight`, async ({ page }) => {
				await stubShare(page, mode);
				await openShare(page);
				await page.getByRole('button', { name: 'PDF weitergeben' }).tap();
				await expect(page.getByText(text)).toBeInViewport({ ratio: 0.9 });
			});
		}
	});

	test('without file sharing the phone saves', async ({ page }) => {
		await stubShare(page, 'keins');
		await openShare(page);
		const dl = page.waitForEvent('download');
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.pdf');
	});

	test('past the deadline of the tap, "PDF ist fertig" shares with a second tap', async ({ page }) => {
		await stubShare(page, 'ok', false);
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const ready = page.getByRole('button', { name: /^PDF ist fertig/ });
		await expect(ready).toBeVisible();
		expect(await shared(page)).toEqual([]);
		await ready.click();
		await expect.poll(() => shared(page)).toEqual(['Report-Mara-K-2026-12-14.pdf']);
		await expect(page.getByRole('button', { name: 'PDF weitergeben' })).toBeVisible();
	});

	test('a share refused for an expired tap (NotAllowedError) keeps the file: "PDF ist fertig", then shared', async ({ page }) => {
		await stubShare(page, 'abgelaufen', null);
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const ready = page.getByRole('button', { name: /^PDF ist fertig/ });
		await expect(ready).toBeVisible();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await ready.click();
		await expect.poll(() => shared(page)).toEqual(['Report-Mara-K-2026-12-14.pdf']);
		await expect(page.getByRole('button', { name: 'PDF weitergeben' })).toBeVisible();
	});

	test('refused although the tap still counts: saving is offered at once, without a second tap (ticket 96)', async ({ page }) => {
		await stubShare(page, 'verweigert');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const alert = page.getByRole('alert');
		await expect(alert).toContainText('Teilen ging nicht. Du kannst die Datei stattdessen speichern.');
		await expect(page.getByRole('button', { name: /^PDF ist fertig/ })).toHaveCount(0);
		const dl = page.waitForEvent('download');
		await alert.getByRole('button', { name: 'Speichern' }).click();
		expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.pdf');
	});

	test('refused again on the second tap: the failure message', async ({ page }) => {
		await stubShare(page, 'verweigert', null);
		await openShare(page);
		await page.getByRole('button', { name: 'Report-Datei weitergeben' }).click();
		await page.getByRole('button', { name: /^Report-Datei ist fertig/ }).click();
		await expect(page.getByRole('alert')).toContainText('Teilen ging nicht. Du kannst die Datei stattdessen speichern.');
	});

	test.describe('a created file is the report as it is now', () => {
		const NAMES = { PDF: 'Report-Lena-B-2026-12-14.pdf', 'Report-Datei': 'Report-Lena-B-2026-12-14.coachreport.txt' };
		const instead = (page: Page) => page.getByRole('button', { name: 'Stattdessen speichern' });
		const giveName = async (page: Page) => {
			await nameField(page).fill('Lena B.');
			await nameField(page).press('Enter');
		};

		for (const what of ['PDF', 'Report-Datei'] as const) {
			test(`${what}: one that waits for a second tap is over once the name is there`, async ({ page }) => {
				await stubShare(page, 'ok', false);
				await openShare(page, { fahrerin: '' });
				const give = page.getByRole('button', { name: `${what} weitergeben` });
				const ready = page.getByRole('button', { name: `${what} ist fertig, jetzt teilen` });
				await give.click();
				await expect(ready).toBeVisible();
				await giveName(page);
				await expect(ready).toHaveCount(0);
				await give.click();
				await ready.click();
				await expect.poll(() => shared(page)).toEqual([NAMES[what]]);
			});

			test(`${what}: "Stattdessen speichern" is over once the name is there, and comes back with the new one`, async ({ page }) => {
				await stubShare(page, 'abort');
				await openShare(page, { fahrerin: '' });
				const give = page.getByRole('button', { name: `${what} weitergeben` });
				await give.click();
				await expect(instead(page)).toBeVisible();
				await giveName(page);
				await expect(instead(page)).toHaveCount(0);
				await give.click();
				const dl = page.waitForEvent('download');
				await instead(page).click();
				expect((await dl).suggestedFilename()).toBe(NAMES[what]);
			});
		}

		// A copy of the video may end meanwhile, for example.
		for (const what of ['PDF', 'Report-Datei'] as const) {
			for (const second of [false, true]) {
				test(`${what}: a change while the share menu is open, by the ${second ? 'second' : 'first'} tap: nothing offers the old file`, async ({ page }) => {
					await stubShare(page, 'offen', !second);
					await openShare(page, { fahrerin: '' });
					const give = page.getByRole('button', { name: `${what} weitergeben` });
					const openMenuOf = async () => {
						await give.click();
						if (second) await page.getByRole('button', { name: `${what} ist fertig, jetzt teilen` }).click();
						await page.waitForFunction(() => (window as unknown as { __zu?: () => void }).__zu);
					};
					const closeMenu = () =>
						page.evaluate(() => {
							const w = window as unknown as { __zu?: () => void };
							w.__zu!();
							delete w.__zu;
						});
					await openMenuOf();
					await page.evaluate(() => window.__coachreport.current.session!.edit('fahrerin', 'Lena B.'));
					await expect(page.getByRole('banner')).toContainText('Lena B.');
					await closeMenu();
					await page.waitForTimeout(200);
					await expect(instead(page)).toHaveCount(0);

					// The next one is the report as it is now, and closed without a choice it can be saved.
					await openMenuOf();
					await closeMenu();
					const dl = page.waitForEvent('download');
					await instead(page).click();
					expect((await dl).suggestedFilename()).toBe(NAMES[what]);
				});
			}
		}

		test('a change that the PDF does not show ends the report file only', async ({ page }) => {
			await stubShare(page, 'ok', false);
			await openShare(page);
			await page.getByRole('button', { name: 'PDF weitergeben' }).click();
			await page.getByRole('button', { name: 'Report-Datei weitergeben' }).click();
			await expect(page.getByRole('button', { name: /ist fertig, jetzt teilen$/ })).toHaveCount(2);
			await page.evaluate(() => window.__coachreport.current.session!.set((r) => ({ ...r, videoposition: 1.5 })));
			await expect(page.getByRole('button', { name: 'Report-Datei weitergeben' })).toBeVisible();
			await expect(page.getByRole('button', { name: 'PDF ist fertig, jetzt teilen' })).toBeVisible();
		});

		test('a change while the file is being made goes into it', async ({ page }) => {
			await stubShare(page, 'ok', false);
			await openShare(page, { fahrerin: '' });
			// The stills are the last thing it reads before the file is made: the name comes meanwhile.
			await page.evaluate(() => {
				const { getAll } = IDBIndex.prototype;
				IDBIndex.prototype.getAll = function (...args) {
					IDBIndex.prototype.getAll = getAll;
					window.__coachreport.current.session!.edit('fahrerin', 'Lena B.');
					return getAll.apply(this, args);
				};
			});
			await page.getByRole('button', { name: 'Report-Datei weitergeben' }).click();
			await page.getByRole('button', { name: 'Report-Datei ist fertig, jetzt teilen' }).click();
			await expect.poll(() => shared(page)).toEqual([NAMES['Report-Datei']]);
		});
	});

	test('without file sharing, past the deadline of the tap: saved at once, no second tap', async ({ page }) => {
		await stubShare(page, 'keins', false);
		await openShare(page);
		const dl = page.waitForEvent('download');
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		expect((await dl).suggestedFilename()).toBe('Report-Mara-K-2026-12-14.pdf');
		await expect(page.getByRole('button', { name: /^PDF ist fertig/ })).toHaveCount(0);
	});
});

test.describe('on an iPhone before round B (spec 7.3, ticket 85)', () => {
	test.use({ userAgent: IPHONE_UA });
	// Reports exist only in the installed web app on the iPhone (spec 9.1): Safari's `navigator.standalone`.
	test.beforeEach(({ page }) =>
		page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'standalone', { configurable: true, get: () => true }))
	);

	test('an aborted share offers no saving', async ({ page }) => {
		await stubShare(page, 'abort');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		await expect(page.getByRole('button', { name: 'PDF weitergeben' })).toBeEnabled();
		await expect(page.getByRole('button', { name: 'Stattdessen speichern' })).toHaveCount(0);
		await expect(page.getByRole('alert')).toHaveCount(0);
	});

	test('a failed share names no saving', async ({ page }) => {
		await stubShare(page, 'fehler');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const alert = page.getByRole('alert');
		await expect(alert).toContainText('Teilen ging nicht.');
		await expect(alert).not.toContainText('speichern');
		await expect(alert.getByRole('button', { name: 'Speichern' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Stattdessen speichern' })).toHaveCount(0);
	});

	test('a share refused for an expired tap keeps the file for a second tap, not "Versuche es noch einmal"', async ({ page }) => {
		await stubShare(page, 'abgelaufen');
		await openShare(page);
		await page.getByRole('button', { name: 'PDF weitergeben' }).click();
		const ready = page.getByRole('button', { name: /^PDF ist fertig/ });
		await expect(ready).toBeVisible();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await ready.click();
		await expect.poll(() => shared(page)).toEqual(['Report-Mara-K-2026-12-14.pdf']);
	});
});

test.describe('loading a report file (spec 8.3 to 8.5)', () => {
	test.use({ timezoneId: 'Europe/Berlin' });

	test('the picker asks for text files and opens the loaded report', async ({ page }) => {
		await openApp(page);
		const text = await reportFileText(page, { gesamtbild: 'Geladen.' });
		await openNew(page);
		const chooser = page.waitForEvent('filechooser');
		await page.getByRole('button', { name: 'Report-Datei laden' }).click();
		const picker = await chooser;
		expect(await picker.element().getAttribute('accept')).toBe('.txt,text/plain');
		await picker.setFiles({ name: 'Report-Mara-K.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		expect((await stored(page))?.gesamtbild).toBe('Geladen.');
	});

	test('a closed picker offers all files, so a renamed report file can be chosen', async ({ page }) => {
		await openApp(page);
		const text = await reportFileText(page);
		await openNew(page);
		await expect(page.getByRole('button', { name: /Alle Dateien zeigen/ })).toHaveCount(0);
		await page.evaluate(() => document.querySelector('input[accept=".txt,text/plain"]')!.dispatchEvent(new Event('cancel')));
		const all = page.getByRole('button', { name: 'Datei nicht dabei? Alle Dateien zeigen' });
		await expect(all).toBeVisible();
		const chooser = page.waitForEvent('filechooser');
		await all.click();
		const picker = await chooser;
		expect(await picker.element().getAttribute('accept')).toBeNull();
		await picker.setFiles({ name: 'mara.json', mimeType: 'application/json', buffer: Buffer.from(text) });
		await expect(page.getByRole('banner').getByText('Mara K.')).toBeVisible();
	});

	test('loading a newer format says to update', async ({ page }) => {
		await openApp(page);
		const name = (await page.locator('.wortmarke').textContent())!.trim();
		await chooseFile(page, await reportFileText(page, {}, 2));
		await expect(page.getByRole('alert')).toContainText(`Diese Datei stammt aus einer neueren Version. Aktualisiere ${name}.`);
		expect(await allReports(page)).toEqual([]);
		await expect(page).toHaveURL('/');
	});

	test('loading an existing report asks with both dates', async ({ page }) => {
		await openApp(page);
		await seed(page, { geaendert: '2026-12-14T17:20:00.000Z', gesamtbild: 'Auf dem Gerät.' });
		await openApp(page);
		await chooseFile(page, await reportFileText(page, { geaendert: '2026-12-14T15:05:00.000Z', gesamtbild: 'Aus der Datei.' }));
		const sheet = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		await expect(sheet).toContainText('Mara K.');
		await expect(sheet.getByText('14.12.2026, 18:20')).toBeVisible();
		await expect(sheet.getByText('14.12.2026, 16:05')).toBeVisible();
		await expect(sheet).toContainText('Die Datei ist älter als der Report auf diesem Gerät.');

		await sheet.getByRole('button', { name: 'Nicht laden' }).click();
		await expect(sheet).toBeHidden();
		expect((await stored(page))?.gesamtbild).toBe('Auf dem Gerät.');

		await chooseFile(page, await reportFileText(page, { geaendert: '2026-12-14T15:05:00.000Z', gesamtbild: 'Aus der Datei.' }));
		await sheet.getByRole('button', { name: 'Ersetzen' }).click();
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		await expect.poll(async () => (await stored(page))?.gesamtbild).toBe('Aus der Datei.');
		expect(await allReports(page)).toHaveLength(1);
	});

	for (const [where, rated] of [
		['bewerten', false],
		['fazit', true]
	] as const) {
		test(`replacing keeps the video of the device and warns once about another duration (${where})`, async ({ page }) => {
			await openApp(page);
			await seedReport(page, { video: 'hoch' });
			const device = (await stored(page))?.video;
			await openApp(page);
			const over = rated ? { auswahl: ['gb1'], bewertungen: [{ merkmal: 'gb1', ampel: 'gelb' as const, hinweis: '' }] } : {};
			await chooseFile(page, await reportFileText(page, { video: { dateiname: 'IMG_9.MOV', groesse: 5, dauer: 42 }, ...over }));
			await page.getByRole('dialog', { name: 'Diesen Report gibt es schon' }).getByRole('button', { name: 'Ersetzen' }).click();
			await expect(page).toHaveURL(`/report/${where}#${REPORT_ID}`);
			const warning = page.getByText('Das Video auf diesem Gerät ist 0:02 lang, das in der Datei war 0:42 lang.');
			await expect(warning).toBeVisible();
			expect((await stored(page))?.video).toEqual(device);
			await tab(page, 'Fahrt').click();
			await expect(page.getByRole('heading', { name: 'Fahrt', level: 1 })).toBeVisible();
			await expect(warning).toHaveCount(0);
			await page.goBack();
			await expect(page).toHaveURL(`/report/${where}#${REPORT_ID}`);
			// The report itself is there again, only without the warning.
			await expect(page.getByText('Rhythmisch und kurvenangepasst').first()).toBeVisible();
			await expect(warning).toHaveCount(0);
		});
	}

	test('a newer file is not called older', async ({ page }) => {
		await openApp(page);
		await seed(page, { geaendert: '2026-12-14T15:05:00.000Z' });
		await openApp(page);
		await chooseFile(page, await reportFileText(page, { geaendert: '2026-12-14T17:20:00.000Z' }));
		const sheet = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		await expect(sheet.getByRole('button', { name: 'Ersetzen' })).toBeVisible();
		await expect(sheet).not.toContainText('älter');
	});

	test('a report open in another window can only be copied', async ({ page }) => {
		await openApp(page);
		await seed(page);
		await openApp(page);
		await page.evaluate(async (id) => void (await window.__coachreport.holdLock(window.__coachreport.reportLock(id))), REPORT_ID);
		await chooseFile(page, await reportFileText(page));
		const sheet = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		await expect(sheet).toContainText('In einem anderen Fenster geöffnet.');
		await expect(sheet.getByRole('button', { name: 'Ersetzen' })).toHaveCount(0);
		await sheet.getByRole('button', { name: 'Als Kopie anlegen' }).click();
		await expect(page).toHaveURL(/\/report\/bewerten#/);
		expect(await allReports(page)).toHaveLength(2);
	});

	test('a report file dropped on the start page is loaded', async ({ page }) => {
		await openApp(page);
		expect(await dropText(page, await reportFileText(page, { gesamtbild: 'Abgelegt.' }))).toBe(true);
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		expect((await stored(page))?.gesamtbild).toBe('Abgelegt.');
	});

	test('a broken report file dropped on the start page says it is none, and nothing is created', async ({ page }) => {
		await openApp(page);
		await dropText(page, '{"info": "kaputt"');
		await expect(page.getByRole('alert')).toContainText('Das ist keine Report-Datei von Coachreport.');
		expect(await allReports(page)).toEqual([]);
		await expect(page).toHaveURL('/');
	});
});
