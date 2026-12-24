import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ReportData } from '../../src/lib/format/types.ts';
import {
	allReports,
	chooseVideo as chooseFirst,
	openApp,
	openContent,
	openNew,
	openStation,
	opfsExists,
	refuseCopies,
	rememberDiscipline,
	REPORT_ID as ID,
	seedReport,
	stored,
	VIDEOS,
	tab,
	type Seed
} from './helpers.ts';

// The station „Fahrt“ (spec 2, 6.6): the details of the run with its video, and the overall impression.

const FINGER = { viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true };

/** Leaves `b` × `h` px to the app: the band of the test instance comes on top. Gives back the height of the band. */
async function phone(page: Page, b: number, h: number): Promise<number> {
	await page.setViewportSize({ width: b, height: h });
	await openApp(page);
	const band = Math.round((await page.getByText(/^Testinstanz/).boundingBox())!.height);
	await page.setViewportSize({ width: b, height: h + band });
	return band;
}

/** Opens „Fahrt“ of a report without ratings. */
const openRide = (page: Page, { over, ...seed }: Seed = {}) => openStation(page, 'fahrt', { ...seed, over: { bewertungen: [], rangfolge: [], ...over } });

const main = (page: Page) => page.getByRole('main');
const field = (page: Page, name: string) => main(page).getByRole('textbox', { name, exact: true });
const date = (page: Page) => main(page).getByLabel('Datum der Fahrt');
const disciplines = (page: Page) => main(page).getByRole('group', { name: 'Disziplin' });
const discipline = (page: Page, name: string) => disciplines(page).getByRole('button', { name });
/** The row that holds coach, date and discipline on the phone. */
const row = (page: Page) => main(page).locator('summary');
const half = (page: Page, name: 'Angaben' | 'Gesamtbild') => page.getByRole('tab', { name });
const card = (page: Page) => main(page).getByRole('region', { name: 'Video der Fahrt' });
const consent = (page: Page) => main(page).getByText('Filme nur Personen, die einverstanden sind.');
const box = async (what: Locator) => (await what.boundingBox())!;

async function chooseVideo(page: Page, button: string, file: string): Promise<void> {
	const chooser = page.waitForEvent('filechooser');
	await card(page).getByRole('button', { name: button, exact: true }).click();
	await (await chooser).setFiles(file);
}

/** The one Ski feature that has no wording for Snowboard. */
const onlySki = (page: Page) =>
	page.evaluate(() => window.__coachreport.catalog.merkmale.find((m) => m.fassungen.Ski?.fassung && !m.fassungen.Snowboard?.fassung)!);

test.describe('on the phone', () => {
	test.use(FINGER);

	test('phone: rider and task first; coach, date and discipline in one row that opens', async ({ page }) => {
		await phone(page, 360, 680);
		await openRide(page, { video: 'quer', over: { coach: 'Kim L.' } });
		await expect(field(page, 'Fahrer*in')).toHaveValue('Mara K.');
		await expect(field(page, 'Fahraufgabe')).toHaveValue('Kurzschwung im Steilhang');
		await expect(row(page)).toHaveText('Kim L., 14.12.2026, Ski alpin');
		const tops = [];
		for (const part of [field(page, 'Fahrer*in'), field(page, 'Fahraufgabe'), row(page), card(page)]) tops.push((await box(part)).y);
		expect(tops).toEqual([...tops].sort((a, b) => a - b));
		expect((await box(row(page))).height).toBeGreaterThanOrEqual(44);
		for (const folded of [field(page, 'Coach'), date(page), disciplines(page)]) await expect(folded).toBeHidden();

		await row(page).tap();
		for (const open of [field(page, 'Coach'), date(page), disciplines(page)]) await expect(open).toBeInViewport({ ratio: 1 });
		expect((await box(date(page))).y).toBe((await box(field(page, 'Coach'))).y);
		await field(page, 'Coach').fill('Tom B.');
		await expect(row(page)).toHaveText('Tom B., 14.12.2026, Ski alpin');
		await field(page, 'Coach').fill('');
		await expect(row(page)).toHaveText('14.12.2026, Ski alpin');
		await row(page).tap();
		await expect(field(page, 'Coach')).toBeHidden();
	});

	test('phone: "Gesamtbild" fills the space; the video stays at 27 % while writing', async ({ page }) => {
		const band = await phone(page, 360, 680);
		await openRide(page, { video: 'hoch' });
		await half(page, 'Gesamtbild').tap();
		const text = field(page, 'Gesamtbild');
		await expect(text).toBeVisible();
		const left = async () => {
			const [all, own] = [await box(main(page)), await box(text)];
			return all.y + all.height - own.y - own.height;
		};
		const rolls = () => main(page).evaluate((el) => el.scrollHeight - el.clientHeight);
		// Below it only the edge of the sheet, and nothing to roll.
		await expect.poll(left).toBeCloseTo(12, 0);
		expect(await rolls()).toBe(0);
		// A long text rolls inside the field.
		await text.fill('Ruhige Fahrt.\n'.repeat(20));
		expect(await rolls()).toBe(0);
		expect(await text.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);

		// The keyboard opens.
		await text.tap();
		await page.setViewportSize({ width: 360, height: 380 + band });
		const video = page.locator('video');
		await expect.poll(async () => (await box(video)).height).toBeCloseTo(0.27 * 680, 0);
		await expect(video).toBeInViewport({ ratio: 1 });
		await expect(text).toBeInViewport();
		expect((await box(text)).height).toBeGreaterThanOrEqual(88);
	});

	test('the question about the discipline shows over the other half; the sentence about the ranking is in sight', async ({ page }) => {
		await phone(page, 360, 680);
		const missing = await onlySki(page);
		await openRide(page, { video: 'quer', over: { bewertungen: [{ merkmal: missing.id, ampel: 'rot', hinweis: '' }], rangfolge: [missing.id] } });
		const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
		await row(page).tap();
		await discipline(page, 'Snowboard').tap();
		await expect(sheet).toBeVisible();
		// Neither the fields, disabled while the report is only shown, nor a half that can be hidden may hold it.
		expect(await sheet.evaluate((el) => el.closest('fieldset, main') === null)).toBe(true);
		await page.goBack();
		await expect(sheet).toBeHidden();
		await half(page, 'Gesamtbild').tap();
		await page.goForward();
		await expect(sheet).toBeVisible();
		await page.goBack();
		await expect(sheet).toBeHidden();

		await half(page, 'Angaben').tap();
		await discipline(page, 'Snowboard').tap();
		await sheet.getByRole('button', { name: 'Wechseln' }).tap();
		await expect(sheet).toBeHidden();
		await expect(page.getByText(`${missing.fassungen.Ski.kurz} steht nicht mehr in der Rangfolge.`)).toBeInViewport({ ratio: 1 });
		await expect(row(page)).toHaveText('14.12.2026, Snowboard');
	});

	test('a second switch that changes the sentence about the ranking brings it into sight again', async ({ page }) => {
		await phone(page, 360, 680);
		const missing = await onlySki(page);
		// A third discipline without gb2, so that the second switch drops another fault than the first.
		const katalog = await page.evaluate(() => {
			const all = structuredClone(window.__coachreport.catalog);
			all.disziplinen.push({ name: 'Telemark', schluessel: 'Telemark' });
			for (const m of all.merkmale) if (m.id !== 'gb2') m.fassungen.Telemark = structuredClone(m.fassungen.Ski);
			return all;
		});
		const red = [missing.id, 'gb2'];
		await openRide(page, { video: 'quer', over: { katalog, bewertungen: red.map((merkmal) => ({ merkmal, ampel: 'rot', hinweis: '' })), rangfolge: red } });
		const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
		const sentence = (title: string) => main(page).getByText(`${title} steht nicht mehr in der Rangfolge.`, { exact: true });
		const first = sentence(missing.fassungen.Ski.kurz);
		await row(page).tap();
		await discipline(page, 'Snowboard').tap();
		await sheet.getByRole('button', { name: 'Wechseln' }).tap();
		await expect(first).toBeInViewport({ ratio: 1 });

		// The disciplines at the lower edge, the sentence below it.
		await disciplines(page).evaluate((el) => el.scrollIntoView({ block: 'end' }));
		await expect(first).not.toBeInViewport();
		await discipline(page, 'Telemark').tap();
		await sheet.getByRole('button', { name: 'Wechseln' }).tap();
		await expect(sheet).toBeHidden();
		await expect(sentence(katalog.merkmale.find((m) => m.id === 'gb2')!.fassungen.Snowboard.kurz)).toBeInViewport({ ratio: 1 });
	});
});

test('PC: both halves stand below each other beside the video', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 960 });
	await openRide(page, { video: 'quer' });
	await expect(page.getByRole('tab', { name: 'Gesamtbild' })).toHaveCount(0);
	await expect(main(page).getByRole('heading', { name: 'Angaben' })).toBeVisible();
	await expect(row(page)).toBeHidden();
	const parts = [field(page, 'Fahrer*in'), field(page, 'Fahraufgabe'), field(page, 'Coach'), disciplines(page), card(page), consent(page), field(page, 'Gesamtbild')];
	const places = [];
	for (const part of parts) {
		await expect(part).toBeInViewport({ ratio: 1 });
		places.push(await box(part));
	}
	const video = await box(page.locator('video'));
	for (const [i, place] of places.entries()) {
		expect(place.x).toBeGreaterThanOrEqual(video.x + video.width);
		if (i) expect(place.y).toBeGreaterThanOrEqual(places[i - 1].y + places[i - 1].height);
	}
	expect((await box(date(page))).y).toBe(places[2].y);
	// „Gesamtbild“ takes what is left of the column.
	const [all, text] = [await box(main(page)), places.at(-1)!];
	expect(all.y + all.height - text.y - text.height).toBeCloseTo(16, 0);
});

test('PC: "Gesamtbild" keeps 180 px in a low window; the column rolls', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 520 });
	await openRide(page, { video: 'quer' });
	await expect(main(page).getByRole('heading', { name: 'Angaben' })).toBeVisible();
	expect((await box(main(page).locator('[data-haelfte="2"]'))).height).toBe(180);
	const text = field(page, 'Gesamtbild');
	await expect(text).not.toBeInViewport({ ratio: 1 });
	await text.scrollIntoViewIfNeeded();
	await expect(text).toBeInViewport({ ratio: 1 });
});

// Spec 2, 3.2: no field below 16 px for the finger, or iOS zooms the page. One style for every label.
for (const [pointer, use, font, height] of [
	['finger', FINGER, '16px', 44],
	['mouse', { viewport: { width: 1280, height: 720 } }, '15px', 36]
] as const) {
	test.describe(`the fields for the ${pointer}`, () => {
		test.use(use);

		test(`every field has the same label, ${font} and ${height} px`, async ({ page }) => {
			await openRide(page);
			if (pointer === 'finger') await row(page).tap();
			for (const input of [field(page, 'Fahrer*in'), field(page, 'Fahraufgabe'), field(page, 'Coach'), date(page)]) {
				await expect(input).toHaveCSS('font-size', font);
				expect((await box(input)).height).toBe(height);
			}
			for (const name of ['Fahrer*in', 'Fahraufgabe', 'Coach', 'Datum der Fahrt', 'Disziplin', 'Gesamtbild']) {
				if (name === 'Gesamtbild') {
					if (pointer === 'finger') await half(page, name).tap();
					await expect(field(page, name)).toHaveCSS('font-size', font);
				}
				const label = main(page).locator('label, span').and(page.getByText(name, { exact: true }));
				await expect(label).toBeVisible();
				const style = await label.evaluate((el) => {
					const s = getComputedStyle(el);
					return [s.fontFamily.split(',')[0].replaceAll('"', ''), s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.textTransform, s.color];
				});
				expect(style, name).toEqual(['Hanken Grotesk', '13px', '600', '16px', 'normal', 'none', 'rgb(86, 96, 107)']);
			}
		});
	});
}

test('the video plays by button and key, without „Standbild“; in a field the space writes', async ({ page }) => {
	const paused = () => page.evaluate(() => document.querySelector('video')!.paused);
	await openRide(page, { video: 'quer' });
	await expect(page.getByRole('group', { name: 'Zeitleiste' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Standbild' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Abspielen' }).click();
	await expect.poll(paused).toBe(false);
	await page.keyboard.press('Space');
	await expect.poll(paused).toBe(true);

	await field(page, 'Gesamtbild').click();
	await page.keyboard.type('Ruhige Fahrt');
	await expect(field(page, 'Gesamtbild')).toHaveValue('Ruhige Fahrt');
	expect(await paused()).toBe(true);
	await page.keyboard.press('Escape');
	await page.keyboard.press('Space');
	await expect.poll(paused).toBe(false);
});

test('without a name the field says nothing; „Teilen“ does', async ({ page }) => {
	await openRide(page, { over: { fahrerin: '' } });
	await expect(field(page, 'Fahrer*in')).toHaveValue('');
	expect(await field(page, 'Fahrer*in').getAttribute('placeholder')).toBeNull();
	await field(page, 'Fahrer*in').focus();
	await field(page, 'Fahrer*in').blur();
	expect(await field(page, 'Fahrer*in').getAttribute('aria-invalid')).toBeNull();
	await expect(main(page).getByRole('alert')).toHaveCount(0);
});

/** „Fahrt“ of a new report while its video is being copied; `releaseCopy` lets the copy end. */
async function openCopying(page: Page): Promise<void> {
	await openApp(page);
	await rememberDiscipline(page);
	await page.evaluate(() => void (window.__coachreport.hooks.pauseCopyAt = 1000));
	await openNew(page);
	await chooseFirst(page);
	await page.waitForFunction(() => window.__coachreport.copyPaused());
	await expect(page.getByRole('heading', { name: 'Bewerten' })).toBeVisible();
	await tab(page, 'Fahrt').click();
}

test('the video card shows name, duration, size and "auf diesem Gerät gespeichert" or the progress', async ({ page }) => {
	await openCopying(page);
	await expect(card(page).getByText('quer-2s.mp4', { exact: true })).toBeVisible();
	await expect(card(page).getByText(/^0:02, \d+\skB, wird gespeichert, \d+\s%$/)).toBeVisible();
	const [r] = await allReports(page);
	expect(r.videoVerweis).toBeNull();

	await page.evaluate(() => window.__coachreport.releaseCopy());
	await expect(card(page).getByText(/^0:02, \d+\skB, auf diesem Gerät gespeichert$/)).toBeVisible();
	await expect(card(page).getByText('quer-2s.mp4', { exact: true })).toBeVisible();
	await expect.poll(async () => (await stored(page, r.kennung)).videoVerweis).not.toBeNull();
	await expect(card(page).getByRole('button')).toHaveText(['Anderes Video', 'Video entfernen']);
});

test('the end of the copy is announced, the progress is not', async ({ page }) => {
	await openCopying(page);
	const status = card(page).getByRole('status');
	await expect(status).toHaveText(/^wird gespeichert, \d+\s%$/);
	await expect(status).toHaveAttribute('aria-busy', 'true');
	const element = await status.elementHandle();

	await page.evaluate(() => window.__coachreport.releaseCopy());
	await expect(status).toHaveText('auf diesem Gerät gespeichert');
	await expect(status).toHaveAttribute('aria-busy', 'false');
	// The same region says it: one that comes new with its text is not read out.
	expect(await element!.evaluate((el) => el.isConnected)).toBe(true);
});

test('a video that could not be stored shows as such in the card', async ({ page }) => {
	await openRide(page);
	await refuseCopies(page);
	await chooseVideo(page, 'Video wählen', VIDEOS.quer);
	await expect(page.getByRole('alert')).toContainText('Das Video ist nicht gespeichert.');
	await expect(card(page).getByText('quer-2s.mp4', { exact: true })).toBeVisible();
	await expect(card(page).getByText(/^0:02, \d+\skB, nicht gespeichert$/)).toBeVisible();
	expect((await stored(page)).videoVerweis).toBeNull();
});

test('the card says what is the matter without a video, or with one that is missing or does not play', async ({ page }) => {
	await openRide(page, { id: crypto.randomUUID() });
	await expect(card(page).getByText('Kein Video', { exact: true })).toBeVisible();
	await expect(card(page).getByText('Bewerten geht auch ohne.', { exact: true })).toBeVisible();
	await expect(card(page).getByRole('button')).toHaveText(['Video wählen']);

	await openRide(page, { id: crypto.randomUUID(), fehlt: true });
	await expect(card(page).getByText('Video fehlt', { exact: true })).toBeVisible();
	await expect(card(page).getByText('IMG_2038.MOV, 0:34', { exact: true })).toBeVisible();
	await expect(card(page).getByRole('button')).toHaveText(['Video wählen']);

	// The file lies on the device, but is no video any more: it can still be removed.
	const id = crypto.randomUUID();
	await openApp(page);
	await seedReport(page, { id });
	await page.evaluate(async (id) => {
		const c = window.__coachreport;
		const info = { dateiname: 'ALT.MOV', groesse: 2000, dauer: 3 };
		const name = await c.writeVideo(id, new File([new Uint8Array(info.groesse)], info.dateiname), () => {}, new AbortController().signal);
		await c.setVideoRef(await c.db(), id, name, info);
	}, id);
	await openApp(page, `/report/fahrt#${id}`);
	await expect(card(page).getByText('Video lässt sich nicht abspielen', { exact: true })).toBeVisible();
	await expect(card(page).getByText(/^ALT\.MOV, 0:03, .+, auf diesem Gerät gespeichert$/)).toBeVisible();
	await expect(card(page).getByRole('button')).toHaveText(['Anderes Video', 'Video entfernen']);
});

test('a stored video whose file is gone shows as missing, not as stored', async ({ page }) => {
	await openRide(page, { video: 'quer' });
	await expect(card(page).getByRole('status')).toHaveText('auf diesem Gerät gespeichert');
	const name = (await stored(page)).videoVerweis!;
	await page.evaluate(({ id, name }) => window.__coachreport.deleteVideo(id, name), { id: ID, name });
	await page.reload();
	await expect(card(page).getByText('Video fehlt', { exact: true })).toBeVisible();
	expect((await stored(page)).videoVerweis).toBe(name);
	await expect(card(page).getByText('quer-2s.mp4, 0:02', { exact: true })).toBeVisible();
	await expect(card(page).getByRole('status')).toHaveCount(0);
	await expect(card(page).getByRole('button')).toHaveText(['Video wählen']);
	const choose = card(page).getByRole('button', { name: 'Video wählen' });
	expect(await choose.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe('rgb(182, 92, 37)');
});

test('"Video entfernen" asks, then the card offers "Video wählen" in copper', async ({ page }) => {
	await openRide(page, { video: 'hoch' });
	const name = (await stored(page)).videoVerweis;
	expect(await opfsExists(page, `reports/${ID}/${name}`)).toBe(true);
	await card(page).getByRole('button', { name: 'Video entfernen' }).click();
	const sheet = page.getByRole('dialog', { name: 'Video entfernen?' });
	await expect(sheet).toContainText('hoch-2s.mp4');
	await expect(sheet).toContainText('Standbilder bleiben');
	await sheet.getByRole('button', { name: 'Video entfernen' }).click();
	await expect(card(page).getByText('Video entfernt', { exact: true })).toBeVisible();
	await expect(card(page).getByText('hoch-2s.mp4, 0:02', { exact: true })).toBeVisible();
	const choose = card(page).getByRole('button', { name: 'Video wählen' });
	await expect(choose).toBeVisible();
	expect(await choose.evaluate((el) => getComputedStyle(el, '::before').backgroundColor)).toBe('rgb(182, 92, 37)');
	expect((await box(choose)).height).toBe(48);
	expect((await stored(page)).videoVerweis).toBeNull();
	await expect.poll(() => opfsExists(page, `reports/${ID}/${name}`)).toBe(false);
});

test('replace asks with the current video name', async ({ page }) => {
	await openRide(page, { video: 'hoch' });
	await expect(card(page).getByText('hoch-2s.mp4', { exact: true })).toBeVisible();

	await chooseVideo(page, 'Anderes Video', VIDEOS.quer);
	const sheet = page.getByRole('dialog', { name: 'Video ersetzen?' });
	await expect(sheet).toContainText('hoch-2s.mp4');
	await expect(sheet).toContainText('Standbilder bleiben');
	await sheet.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(sheet).toBeHidden();
	expect((await stored(page)).video?.dateiname).toBe('hoch-2s.mp4');

	await chooseVideo(page, 'Anderes Video', VIDEOS.quer);
	await sheet.getByRole('button', { name: 'Ersetzen' }).click();
	await expect.poll(async () => (await stored(page)).video?.dateiname).toBe('quer-2s.mp4');
	await expect(card(page).getByText('quer-2s.mp4', { exact: true })).toBeVisible();
	await expect(card(page).getByText('hoch-2s.mp4', { exact: true })).toHaveCount(0);
});

test('a video without a picture is refused with the ways out (spec 5.1)', async ({ page }) => {
	await openRide(page);
	await chooseVideo(page, 'Video wählen', 'tests/fixtures/ton.m4a');
	const message = page.getByRole('alert');
	await expect(message).toContainText('Dieses Video spielt hier nicht ab. Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.');
	await expect(message.getByRole('button', { name: 'Anderes Video wählen' })).toBeVisible();
	expect((await stored(page)).video).toBeNull();
});

test('a large video asks before it is taken (spec 5.1)', async ({ page }) => {
	await openRide(page);
	await page.evaluate(() => (window.__coachreport.hooks.largeVideoBytes = 1000));
	await chooseVideo(page, 'Video wählen', VIDEOS.quer);
	await expect(page.getByText('Eine Fahrt reicht, kürzere Videos laden schneller')).toBeVisible();
	expect((await stored(page)).video).toBeNull();
	await page.getByRole('button', { name: 'Trotzdem nehmen' }).click();
	await expect.poll(async () => (await stored(page)).video?.dateiname).toBe('quer-2s.mp4');
});

test('a switch of the discipline asks when a feature is missing there', async ({ page }) => {
	await openRide(page);
	await discipline(page, 'Snowboard').click();
	const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
	await expect(sheet).toContainText('1 Merkmal gibt es in Snowboard nicht. Seine Bewertung wird ausgeblendet.');
	await sheet.getByRole('button', { name: 'Abbrechen' }).click();
	await expect(discipline(page, 'Ski alpin')).toHaveAttribute('aria-pressed', 'true');
	expect((await stored(page)).disziplin).toBe('Ski');

	await discipline(page, 'Snowboard').click();
	await sheet.getByRole('button', { name: 'Wechseln' }).click();
	await expect(discipline(page, 'Snowboard')).toHaveAttribute('aria-pressed', 'true');
	await expect.poll(async () => (await stored(page)).disziplin).toBe('Snowboard');
});

test('the question about the discipline closes when the report turns read-only', async ({ page }) => {
	await openRide(page);
	const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
	await discipline(page, 'Snowboard').click();
	await expect(sheet).toBeVisible();
	await page.evaluate(() => void (window.__coachreport.current.readOnly = 'kopie'));
	await expect(sheet).toBeHidden();
	await expect(discipline(page, 'Ski alpin')).toBeDisabled();
	await expect(discipline(page, 'Ski alpin')).toHaveAttribute('aria-pressed', 'true');
});

test('an answer that meets the report just turned read-only switches nothing', async ({ page }) => {
	await openRide(page);
	const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
	await discipline(page, 'Snowboard').click();
	await sheet.getByRole('button', { name: 'Wechseln' }).evaluate((button: HTMLElement) => {
		window.__coachreport.current.readOnly = 'kopie';
		button.click();
	});
	await expect(sheet).toBeHidden();
	await expect(discipline(page, 'Ski alpin')).toBeVisible();
	await expect(discipline(page, 'Ski alpin')).toHaveAttribute('aria-pressed', 'true');
	expect((await stored(page)).disziplin).toBe('Ski');
});

test('switching the discipline in „Fahrt“ shows the dropped notice there (spec 4.11)', async ({ page }) => {
	// gb1 to gb5 exist in both disciplines; the one without a Snowboard version drops out of the ranking.
	await openApp(page);
	const missing = await onlySki(page);
	await openRide(page, { over: { bewertungen: [{ merkmal: missing.id, ampel: 'rot', hinweis: '' }], rangfolge: [missing.id] } });
	await discipline(page, 'Snowboard').click();
	await page.getByRole('button', { name: 'Wechseln' }).click();
	await expect(page.getByText(`${missing.fassungen.Ski.kurz} steht nicht mehr in der Rangfolge.`)).toBeVisible();
	await expect.poll(async () => (await stored(page)).rangfolge).toEqual([]);
});

test('a date before the year 1000 or an empty one is not taken', async ({ page }) => {
	await openRide(page);
	for (const wrong of ['0999-12-14', '']) {
		await date(page).fill(wrong);
		await expect(date(page)).toHaveValue(wrong);
		await date(page).blur();
		// What is stored is back in the field, so nobody shares another date than the one in sight.
		await expect(date(page)).toHaveValue('2026-12-14');
	}
	await date(page).fill('2026-12-20');
	await date(page).blur();
	await expect(date(page)).toHaveValue('2026-12-20');
	await expect.poll(async () => (await stored(page)).datum).toBe('2026-12-20');
});

test('21st line break in gesamtbild is not accepted at input', async ({ page }) => {
	await openRide(page);
	await field(page, 'Gesamtbild').fill('a\n'.repeat(21));
	expect((await field(page, 'Gesamtbild').inputValue()).split('\n')).toHaveLength(21);
	await expect.poll(async () => (await stored(page)).gesamtbild.split('\n')).toHaveLength(21);
});

test('read-only: every field shows its text and takes none', async ({ context }) => {
	const [page, other] = [await context.newPage(), await context.newPage()];
	const texts = { coach: 'Kim L.', gesamtbild: 'Ruhige Fahrt.\nMehr Druck auf dem Außenski.' } satisfies Partial<ReportData>;
	await openRide(other, { video: 'quer', over: texts });
	await openApp(page, `/report/fahrt#${ID}`);
	await expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();

	const shown = [
		[field(page, 'Fahrer*in'), 'Mara K.'],
		[field(page, 'Fahraufgabe'), 'Kurzschwung im Steilhang'],
		[field(page, 'Coach'), texts.coach],
		[date(page), '2026-12-14'],
		[field(page, 'Gesamtbild'), texts.gesamtbild]
	] as const;
	for (const [input, value] of shown) {
		await expect(input).toHaveValue(value);
		await expect(input).toBeDisabled();
		// Readable like a text: full ink, only the edge is pale.
		await expect(input).toHaveCSS('color', 'rgb(20, 24, 28)');
		await expect(input).toHaveCSS('opacity', '1');
		await expect(input).toHaveCSS('border-top-color', 'rgb(226, 216, 206)');
	}
	for (const name of ['Ski alpin', 'Snowboard']) await expect(discipline(page, name)).toBeDisabled();
	await expect(card(page).getByText('quer-2s.mp4', { exact: true })).toBeVisible();
	await expect(card(page).getByRole('button')).toHaveCount(0);

	// On the phone the row still opens, or nobody could read what is in it.
	await page.setViewportSize(FINGER.viewport);
	await expect(field(page, 'Coach')).toBeHidden();
	await row(page).click();
	await expect(field(page, 'Coach')).toHaveValue('Kim L.');
	await expect(field(page, 'Coach')).toBeDisabled();
});

test('a report open in another window: the stations are read-only (spec 4.8)', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(b);
	await openApp(a);
	await seedReport(a, {
		over: {
			bewertungen: [
				{ merkmal: 'gb2', ampel: 'rot', hinweis: '' },
				{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' }
			],
			rangfolge: ['gb2'],
			korrekturmassnahmen: ['Hüfte nach vorn']
		}
	});
	await b.evaluate((id) => window.__coachreport.acquireReportLock(id), ID);

	await a.goto(`/report/bewerten#${ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	const content = await openContent(a);
	await expect(content.getByRole('link', { name: 'Fazit' })).toBeVisible();
	await expect(content.getByRole('button', { name: 'Merkmale wählen' })).toHaveCount(0);

	await a.goto(`/report/fazit#${ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(a.getByRole('list', { name: 'Rangfolge' })).toContainText('Die Aktionen werden nicht aus den Beinen initiiert.');
	await expect(a.getByRole('button', { name: /Rhythmisch und kurvenangepasst/ })).toBeDisabled();
	for (const name of ['Einen Rang nach oben', 'Aus der Rangfolge nehmen']) await expect(a.getByRole('button', { name })).toHaveCount(0);

	await expect(a.getByRole('textbox', { name: 'Korrekturmaßnahme 1' })).toBeDisabled();
	await expect(a.getByRole('textbox', { name: 'Korrekturmaßnahme 1' })).toHaveValue('Hüfte nach vorn');
	for (const name of ['Korrekturmaßnahme hinzufügen', 'Korrekturmaßnahme 1 entfernen']) await expect(a.getByRole('button', { name })).toHaveCount(0);
	expect((await stored(a)).korrekturmassnahmen).toEqual(['Hüfte nach vorn']);

	await a.goto(`/report/fahrt#${ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(field(a, 'Gesamtbild')).toBeDisabled();
	await expect(field(a, 'Fahrer*in')).toBeDisabled();
});

test('"Filme nur Personen, die einverstanden sind." stands below the video', async ({ page }) => {
	await openRide(page, { video: 'quer' });
	await expect(consent(page)).toBeVisible();
	const [above, sentence] = [await box(card(page)), await box(consent(page))];
	expect(sentence.y).toBeGreaterThanOrEqual(above.y + above.height);
	const style = await consent(page).evaluate((el) => {
		const s = getComputedStyle(el);
		return { border: s.borderTopWidth, background: s.backgroundColor, color: s.color };
	});
	// Muted text, no edge and no tint (spec 6.2).
	expect(style).toEqual({ border: '0px', background: 'rgba(0, 0, 0, 0)', color: 'rgb(86, 96, 107)' });
});
