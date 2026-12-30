import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
	holdReports,
	allReports, chooseVideo, dropFile, inRating, multiTap, openApp, openMenu, openNew, refuseReportLocks, rememberDiscipline, REPORT_ID, reportFileText, seedReport, slowFileCheck, slowVideoCheck, VIDEOS
} from './helpers.ts';

// Spec 2, 5.3 and 8.2: a new report comes from one sheet, with a checked video or without one; until then nothing is
// stored. Dropping a video (spec 2, 10) goes through the same sheet and stands in drop.spec.ts.

test.use({ viewport: { width: 360, height: 680 } });

const newSheet = (page: Page) => page.getByRole('dialog', { name: 'Neuer Report' });
const features = (page: Page) => page.getByRole('dialog', { name: 'Merkmale wählen' });
const change = (page: Page) => newSheet(page).getByRole('button', { name: /Ändern/ });
const FIRST = 'Wähle zuerst die Disziplin.';
const CONSENT = 'Filme nur Personen, die einverstanden sind.';

async function chooseReportFile(page: Page, text: string): Promise<void> {
	const chooser = page.waitForEvent('filechooser');
	await newSheet(page).getByRole('button', { name: 'Report-Datei laden' }).click();
	await (await chooser).setFiles({ name: 'r.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
}

/** The app with „Ski alpin“ as the last used discipline, the sheet open. */
async function openKnown(page: Page): Promise<Locator> {
	await openApp(page);
	await rememberDiscipline(page);
	return openNew(page);
}

const depth = (page: Page) => page.evaluate(() => history.length);

/** Counts taps from now on; a file taken in the chooser of the device counts as one. */
const countTaps = (page: Page) =>
	page.evaluate(() => {
		const { scratch } = window.__coachreport;
		let n = 0;
		const count = (yes: boolean) => (scratch.taps = yes ? ++n : n);
		count(false);
		addEventListener('click', (event) => count(event.isTrusted), true);
		addEventListener('change', (event) => count((event.target as HTMLInputElement).type === 'file'), true);
	});
const taps = (page: Page) => page.evaluate(() => window.__coachreport.scratch.taps);

test('four taps from the start to the first rating with a known discipline, five on the very first report', async ({ page }) => {
	for (const [n, known] of [
		[5, false],
		[4, true]
	] as const) {
		await openApp(page);
		await countTaps(page);
		await page.getByRole('button', { name: 'Neuer Report' }).click();
		if (!known) await newSheet(page).getByRole('button', { name: 'Ski alpin' }).click();
		// „Video wählen“ lies where „Neuer Report“ was: two taps at once would be one double tap.
		else await page.waitForTimeout(600);
		await chooseVideo(page);
		await page.getByRole('button', { name: 'gelb' }).click();
		expect(await taps(page)).toBe(n);
		await expect.poll(async () => (await allReports(page)).map((r) => r.bewertungen.length)).toContain(1);
		await expect.poll(async () => (await allReports(page)).every((r) => r.video?.dateiname === 'quer-2s.mp4' && r.videoVerweis !== null)).toBe(true);
	}
	const reports = await allReports(page);
	expect(reports.map((r) => [r.disziplin, r.auswahl.length])).toEqual([['Ski', 17], ['Ski', 17]]);
	const today = await page.evaluate(() => {
		const d = new Date();
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
	});
	expect(reports.map((r) => r.datum)).toEqual([today, today]);
});

test.describe('"Video wählen" comes up where "Neuer Report" was', () => {
	test.use({ hasTouch: true, isMobile: true });

	// 450 ms is a coach who knows the way.
	for (const [ms, count] of [[200, 0], [300, 0], [450, 1]] as const) {
		test(`${ms} ms after the first tap the second ${count ? 'opens the file chooser' : 'does nothing, the next one opens the file chooser'}`, async ({ page }) => {
			await openApp(page);
			await rememberDiscipline(page);
			const { x, y, width, height } = (await page.getByRole('button', { name: 'Neuer Report' }).boundingBox())!;
			const place = [x + width / 2, y + height / 2] as const;
			let choosers = 0;
			page.on('filechooser', () => choosers++);
			await multiTap(page, ...place, ms, { finger: true });
			await page.waitForTimeout(500);
			expect(choosers).toBe(count);
			await expect(newSheet(page)).toHaveAttribute('open');
			if (count) return;
			await page.touchscreen.tap(...place);
			await expect.poll(() => choosers).toBe(1);
		});
	}
});

test('the sheet holds what a new report needs, and one sentence', async ({ page }) => {
	const sheet = await openKnown(page);
	await expect(sheet.getByRole('button', { name: 'Ski alpin' })).toHaveAttribute('aria-pressed', 'true');
	await expect(sheet.getByRole('button', { name: 'Snowboard' })).toHaveAttribute('aria-pressed', 'false');
	await expect(change(page)).toHaveText(/Alle 17 Merkmale\s*Ändern/);
	await expect(sheet.getByRole('paragraph')).toHaveText([CONSENT]);
	for (const name of ['Ohne Video beginnen', 'Report-Datei laden', 'Video wählen']) await expect(sheet.getByRole('button', { name })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	// The start page itself has no other way to load a file.
	await expect(page.getByRole('button', { name: 'Report-Datei laden' })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Neuer Report' })).toBeFocused();
});

test('a new report takes the entry of the sheet, and Back leads to the start page', async ({ page }) => {
	await openKnown(page);
	const n = await depth(page);
	await newSheet(page).getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await inRating(page);
	await expect(page.getByRole('button', { name: 'gelb' })).toBeVisible();
	expect(await depth(page)).toBe(n);
	const [report] = await allReports(page);
	expect([report.disziplin, report.auswahl.length, report.video]).toEqual(['Ski', 17, null]);
	await page.goBack();
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('link', { name: /^Weiter bei/ })).toBeVisible();
	await expect(newSheet(page)).toBeHidden();
});

test('closing the sheet keeps what was chosen, until a report comes of it', async ({ page }) => {
	await openApp(page);
	await rememberDiscipline(page);
	let sheet = await openNew(page);
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	// Also over another page.
	await (await openMenu(page)).getByRole('link', { name: 'Impressum' }).press('Enter');
	await page.getByRole('button', { name: 'Zurück' }).click();
	sheet = await openNew(page);
	await expect(sheet.getByRole('button', { name: 'Snowboard' })).toHaveAttribute('aria-pressed', 'true');
	await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await inRating(page);
	expect((await allReports(page))[0].disziplin).toBe('Snowboard');
});

test('closing the sheet leaves no record, also while the video is checked', async ({ page }) => {
	const sheet = await openKnown(page);
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();

	await openNew(page);
	await slowVideoCheck(page, 600);
	await chooseVideo(page);
	await expect(sheet.getByText('Video wird geprüft')).toBeVisible();
	await sheet.getByRole('button', { name: 'Schließen' }).click();
	await expect(sheet).toBeHidden();
	await page.waitForTimeout(1500);
	await expect(page).toHaveURL('/');
	expect(await allReports(page)).toEqual([]);
	await openNew(page);
	await expect(sheet.getByRole('button', { name: 'Video wählen' })).toBeVisible();
});

test('without a discipline each way says "Wähle zuerst die Disziplin." and creates nothing', async ({ page }) => {
	await openApp(page);
	const sheet = await openNew(page);
	await expect(change(page)).toHaveText(/Alle Merkmale\s*Ändern/);
	for (const way of [/Ändern/, 'Ohne Video beginnen', /^Video wählen$/]) {
		await expect(sheet.getByText(CONSENT)).toBeVisible();
		await sheet.getByRole('button', { name: way }).click();
		await expect(sheet.getByRole('alert')).toHaveText(FIRST);
		// Right below what it asks for, and the other sentence stays (spec 2, 12).
		const [choice, asked, row] = await Promise.all([sheet.getByRole('button', { name: 'Ski alpin' }), sheet.getByRole('alert'), change(page)].map(async (el) => (await el.boundingBox())!));
		expect(asked.y).toBeGreaterThanOrEqual(choice.y + choice.height);
		expect(asked.y + asked.height).toBeLessThanOrEqual(row.y);
		await expect(sheet.getByText(CONSENT)).toBeInViewport({ ratio: 1 });
		await expect(sheet.getByRole('button', { name: 'Ski alpin' })).toBeFocused();
		await expect(features(page)).toBeHidden();
		expect(await allReports(page)).toEqual([]);
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await openNew(page);
	}
	await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await expect(sheet.getByText(FIRST)).toHaveCount(0);
	await expect(change(page)).toContainText('Alle 16 Merkmale');
	expect(await allReports(page)).toEqual([]);
});

const box = (page: Page, name: string) => features(page).getByRole('checkbox', { name });

test('three of 17 features: the row says "3 von 17 Merkmalen", the report counts three', async ({ page }) => {
	await openKnown(page);
	await change(page).click();
	const sheet = features(page);
	await expect(sheet.getByRole('status')).toHaveText('17 von 17 gewählt');
	await expect(sheet.getByRole('checkbox')).toHaveCount(17);
	await sheet.getByRole('button', { name: 'Keines' }).click();
	await expect(sheet.getByRole('status')).toHaveText('0 von 17 gewählt');
	for (const name of ['Drehen aus dem ganzen Körper', 'Aktionen aus den Beinen', 'Rhythmisch und kurvenangepasst']) await box(page, name).click();
	await expect(sheet.getByRole('status')).toHaveText('3 von 17 gewählt');
	await sheet.getByRole('button', { name: 'Fertig' }).click();
	await expect(change(page)).toContainText('3 von 17 Merkmalen');

	await newSheet(page).getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await inRating(page);
	await expect(page.getByText('Rhythmisch und kurvenangepasst').first()).toBeVisible();
	await expect(page.getByRole('banner').getByText(/1\s*\/\s*3/)).toBeVisible();
	// In the order of the catalog, whatever the order of the taps.
	expect((await allReports(page))[0].auswahl).toEqual(['gb1', 'gb2', 'dreh2']);

	// The next report starts with all of them again.
	await openApp(page);
	await openNew(page);
	await expect(change(page)).toContainText('Alle 17 Merkmale');
});

test('none chosen: "Fertig" says "Wähle mindestens ein Merkmal."; closing keeps the last choice', async ({ page }) => {
	await openKnown(page);
	await change(page).click();
	const sheet = features(page);
	await sheet.getByRole('button', { name: 'Keines' }).click();
	await box(page, 'Aktionen aus den Beinen').click();
	await box(page, 'Aktionen aus den Beinen').click();
	await sheet.getByRole('button', { name: 'Fertig' }).click();
	await expect(sheet.getByRole('status')).toHaveText('Wähle mindestens ein Merkmal.');
	await expect(sheet).toBeVisible();
	await sheet.getByRole('button', { name: 'Schließen' }).click();
	await expect(change(page)).toContainText('1 von 17 Merkmalen');

	await change(page).click();
	await expect(sheet.getByRole('status')).toHaveText('1 von 17 gewählt');
	await expect(box(page, 'Aktionen aus den Beinen')).toBeChecked();
	await sheet.getByRole('button', { name: 'Alle' }).click();
	await sheet.getByRole('button', { name: 'Fertig' }).click();
	await expect(change(page)).toContainText('Alle 17 Merkmale');
});

test('Snowboard counts 16; a switch of the discipline keeps the choice', async ({ page }) => {
	const sheet = await openKnown(page);
	const [ski, snowboard] = [sheet.getByRole('button', { name: 'Ski alpin' }), sheet.getByRole('button', { name: 'Snowboard' })];
	const [onlySki, both] = await page.evaluate(() => {
		const { merkmale } = window.__coachreport.catalog;
		const only = merkmale.find((m) => !m.fassungen.Snowboard?.fassung)!;
		return [only.fassungen.Ski.kurz, merkmale[0].fassungen.Ski.kurz];
	});
	await snowboard.click();
	await expect(change(page)).toContainText('Alle 16 Merkmale');
	await ski.click();
	await change(page).click();
	await features(page).getByRole('button', { name: 'Keines' }).click();
	for (const name of [onlySki, both]) await box(page, name).click();
	await features(page).getByRole('button', { name: 'Fertig' }).click();
	await expect(change(page)).toContainText('2 von 17 Merkmalen');
	await snowboard.click();
	await expect(change(page)).toContainText('1 von 16 Merkmalen');
	await ski.click();
	await expect(change(page)).toContainText('2 von 17 Merkmalen');
	await snowboard.click();
	await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await inRating(page);
	const [report] = await allReports(page);
	expect([report.disziplin, report.auswahl.length]).toEqual(['Snowboard', 1]);
});

test('an unreadable, a large and a camcorder video show their message in the sheet, without a record', async ({ page }) => {
	const sheet = await openKnown(page);
	// „Video wählen“ is the button for another one, and there is no report yet that another device could open.
	const alone = async (count = 0) => {
		await expect(sheet.getByRole('main').or(sheet.locator('.meldung')).getByRole('button')).toHaveCount(count);
		await expect(sheet.getByText('Öffne den Report')).toHaveCount(0);
		await expect(sheet.getByRole('button', { name: 'Video wählen', exact: true })).toBeInViewport({ ratio: 1 });
	};
	await chooseVideo(page, 'tests/fixtures/ton.m4a');
	await expect(sheet.getByRole('alert')).toContainText('Dieses Video spielt hier nicht ab.');
	await alone();

	const chooser = page.waitForEvent('filechooser');
	await sheet.getByRole('button', { name: 'Video wählen', exact: true }).click();
	await (await chooser).setFiles({ name: 'CLIP.MTS', mimeType: 'video/mp2t', buffer: Buffer.from('no picture') });
	await expect(sheet.getByRole('alert')).toContainText('Eine Camcorder-Datei wandelst du am PC in MP4 um');
	await alone();

	await page.evaluate(() => (window.__coachreport.hooks.largeVideoBytes = 1000));
	await chooseVideo(page);
	await expect(sheet.getByRole('status')).toContainText('Eine Fahrt reicht, kürzere Videos laden schneller.');
	await expect(sheet.getByRole('alert')).toHaveCount(0);
	// Only the answer to its question.
	await alone(1);
	expect(await allReports(page)).toEqual([]);
	await expect(page).toHaveURL('/');

	// Closed and opened again, no message is left.
	await page.keyboard.press('Escape');
	await openNew(page);
	await expect(sheet.getByRole('status')).toHaveCount(0);

	await chooseVideo(page);
	await sheet.getByRole('button', { name: 'Trotzdem nehmen' }).click();
	await inRating(page);
	await expect.poll(async () => (await allReports(page)).map((r) => r.video?.dateiname)).toEqual(['quer-2s.mp4']);
});

test('two quick taps on "Ohne Video beginnen" create one report', async ({ page }) => {
	await openKnown(page);
	const n = await depth(page);
	await newSheet(page)
		.getByRole('button', { name: 'Ohne Video beginnen' })
		.evaluate((button: HTMLElement) => {
			button.click();
			button.click();
		});
	await inRating(page);
	await expect(page.getByRole('button', { name: 'gelb' })).toBeVisible();
	expect(await allReports(page)).toHaveLength(1);
	expect(await depth(page)).toBe(n);
});

test('while the report is being created the button says so', async ({ page }) => {
	const sheet = await openKnown(page);
	await holdReports(page, 800);
	await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await expect(sheet.getByRole('button', { name: 'Wird angelegt' })).toBeVisible();
	await expect(sheet.getByRole('button', { name: 'Report-Datei laden' })).toBeDisabled();
	await inRating(page);
});

test('a report that cannot be created: the sheet says so until the next tap, and the next try creates one', async ({ page }) => {
	// Only this error: the blocked service worker of the tests (playwright.config.ts) makes one at the start, too.
	let reported = 0;
	page.on('pageerror', (error) => error.message === 'lock refused' && reported++);
	const sheet = await openKnown(page);
	const begin = sheet.getByRole('button', { name: 'Ohne Video beginnen' });
	await refuseReportLocks(page, 3);
	const failed = async () => {
		await begin.click();
		await expect(sheet.getByRole('alert')).toHaveText('Der Report wurde nicht angelegt. Versuche es noch einmal.');
		await expect(sheet.getByRole('alert')).toHaveAttribute('data-art', 'fehler');
		await expect(sheet.getByText(CONSENT)).toBeVisible();
	};
	const cleared = async () => {
		await expect(sheet.getByRole('alert')).toHaveCount(0);
		await expect(sheet.getByText(CONSENT)).toBeVisible();
	};
	await failed();
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await cleared();
	await failed();
	const chooser = page.waitForEvent('filechooser');
	await sheet.getByRole('button', { name: 'Report-Datei laden' }).click();
	await chooser;
	await cleared();
	await failed();
	expect(reported).toBe(3);
	expect(await allReports(page)).toEqual([]);

	await begin.click();
	await inRating(page);
	expect((await allReports(page)).map((r) => r.disziplin)).toEqual(['Snowboard']);
});

test('Back closes "Merkmale wählen" first, then the sheet', async ({ page }) => {
	const sheet = await openKnown(page);
	await change(page).click();
	await expect(features(page)).toBeVisible();
	await expect(features(page).getByRole('heading')).toBeFocused();
	await expect(sheet).toBeHidden();
	await page.goBack();
	await expect(features(page)).toBeHidden();
	await expect(sheet).toBeVisible();
	await expect(change(page)).toBeFocused();
	await page.goBack();
	await expect(sheet).toBeHidden();
	await expect(page.getByRole('button', { name: 'Neuer Report' })).toBeFocused();
	await expect(page).toHaveURL('/');
});

for (const [what, from, to] of [['wider', 360, 1280], ['narrower', 1280, 360]] as const) {
	test(`the focus goes back to "Neuer Report" also when the window has become ${what} meanwhile`, async ({ page }) => {
		await page.setViewportSize({ width: from, height: 680 });
		await openApp(page);
		await openNew(page);
		await page.setViewportSize({ width: to, height: 680 });
		await expect(page.locator('.app')).toHaveAttribute('data-layout', to === 1280 ? 'breit' : 'handy');
		await page.keyboard.press('Escape');
		await expect(newSheet(page)).toBeHidden();
		await expect(page.getByRole('button', { name: 'Neuer Report' })).toBeFocused();
	});
}

test('a change of the layout keeps the sheet, its choice, its message and a running check', async ({ page }) => {
	const sheet = await openKnown(page);
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await change(page).click();
	await features(page).getByRole('button', { name: 'Keines' }).click();
	await features(page).getByRole('checkbox').first().click();
	await page.setViewportSize({ width: 1280, height: 720 });
	await expect(features(page).getByRole('status')).toHaveText('1 von 16 gewählt');
	await features(page).getByRole('button', { name: 'Fertig' }).click();
	await expect(change(page)).toContainText('1 von 16 Merkmalen');
	await chooseVideo(page, 'tests/fixtures/ton.m4a');
	await expect(sheet.getByRole('alert')).toBeVisible();
	await page.setViewportSize({ width: 360, height: 680 });
	await expect(sheet.getByRole('alert')).toContainText('Dieses Video spielt hier nicht ab.');
	await slowVideoCheck(page, 500);
	await chooseVideo(page);
	await expect(sheet.getByText('Video wird geprüft')).toBeVisible();
	await page.setViewportSize({ width: 1280, height: 720 });
	await inRating(page);
	const [report] = await allReports(page);
	expect([report.disziplin, report.auswahl.length]).toEqual(['Snowboard', 1]);
});

test('a video dropped on the page while the closed sheet holds a choice shows that choice first', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const sheet = await openKnown(page);
	await sheet.getByRole('button', { name: 'Snowboard' }).click();
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	await dropFile(page, { name: 'quer-2s.mp4', type: 'video/mp4', body: readFileSync(VIDEOS.quer) });
	await expect(sheet).toBeVisible();
	await expect(sheet.getByText('quer-2s.mp4 ist bereit.')).toBeVisible();
	expect(await allReports(page)).toEqual([]);
	// Changed once more, nothing begins by itself.
	await sheet.getByRole('button', { name: 'Ski alpin' }).click();
	await page.waitForTimeout(300);
	expect(await allReports(page)).toEqual([]);
	await sheet.getByRole('button', { name: 'Mit diesem Video beginnen' }).press('Enter');
	await inRating(page);
	expect((await allReports(page))[0].disziplin).toBe('Ski');
	// Without a choice of its own the next one begins at once.
	await page.evaluate(() => window.__coachreport.nav.goStart());
	await expect(page).toHaveURL('/');
	await dropFile(page, { name: 'quer-2s.mp4', type: 'video/mp4', body: readFileSync(VIDEOS.quer) });
	await inRating(page);
});

test('a video dropped on the open sheet counts as chosen in it', async ({ page }) => {
	await openKnown(page);
	await newSheet(page).getByRole('button', { name: 'Snowboard' }).click();
	await dropFile(page, { name: 'quer-2s.mp4', type: 'video/mp4', body: readFileSync(VIDEOS.quer) });
	await inRating(page);
	expect((await allReports(page)).map((r) => [r.disziplin, r.auswahl.length])).toEqual([['Snowboard', 16]]);
});

test.describe('a report file loads from the sheet', () => {
	const question = (page: Page) => page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });

	test('it opens where the report goes on, also without a discipline', async ({ page }) => {
		await openApp(page);
		await openNew(page);
		await chooseReportFile(page, await reportFileText(page));
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		await page.goBack();
		await expect(page).toHaveURL('/');
		await openNew(page);
		const levels = await page.evaluate(() => window.__coachreport.catalog.merkmale.slice(0, 2).map((m) => ({ merkmal: m.id, ampel: 'rot' as const, hinweis: '' })));
		const id = '6d3e0f2a-4b5c-4d6e-9f70-8b9c0d1e2f3a';
		await chooseReportFile(page, await reportFileText(page, { kennung: id, auswahl: levels.map((l) => l.merkmal), bewertungen: levels }));
		await expect(page).toHaveURL(`/report/fazit#${id}`);
	});

	test('its messages stand in the sheet', async ({ page }) => {
		const sheet = await openKnown(page);
		await chooseReportFile(page, '{"info": "kaputt"');
		await expect(sheet.getByRole('alert')).toContainText('Das ist keine Report-Datei von Coachreport.');
		await page.evaluate(() => document.querySelector('input[accept=".txt,text/plain"]')!.dispatchEvent(new Event('cancel')));
		await expect(sheet.getByRole('button', { name: 'Datei nicht dabei? Alle Dateien zeigen' })).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect(page.getByRole('alert')).toHaveCount(0);
		await openNew(page);
		await expect(sheet.getByRole('alert')).toHaveCount(0);
		await expect(sheet.getByRole('button', { name: /Alle Dateien zeigen/ })).toHaveCount(0);
		expect(await allReports(page)).toEqual([]);
	});

	test('it takes the message about a video down, so the main button stays in sight', async ({ page }) => {
		for (const height of [680, 568]) {
			await page.setViewportSize({ width: height === 680 ? 360 : 320, height });
			const sheet = await openKnown(page);
			await chooseVideo(page, 'tests/fixtures/ton.m4a');
			await expect(sheet.getByRole('alert')).toContainText('Dieses Video spielt hier nicht ab.');
			await chooseReportFile(page, 'no report');
			await expect(sheet.getByRole('alert')).toHaveText(/^ *Das ist keine Report-Datei von Coachreport/);
			await expect(sheet.getByRole('button', { name: 'Video wählen', exact: true })).toBeInViewport({ ratio: 1 });
		}
	});

	test('a video takes the message about a report file down', async ({ page }) => {
		const sheet = await openKnown(page);
		await chooseReportFile(page, 'no report');
		await expect(sheet.getByRole('alert')).toContainText('Das ist keine Report-Datei von Coachreport');
		await chooseVideo(page, 'tests/fixtures/ton.m4a');
		await expect(sheet.getByRole('alert')).toHaveText(/^ *Dieses Video spielt hier nicht ab/);
		await expect(sheet.getByRole('button', { name: 'Video wählen', exact: true })).toBeInViewport({ ratio: 1 });
	});

	test('closing the sheet while a file is checked creates nothing', async ({ page }) => {
		const sheet = await openKnown(page);
		const text = await reportFileText(page);
		await slowFileCheck(page, 600);
		await chooseReportFile(page, text);
		await expect(sheet.getByRole('status')).toHaveText('Report-Datei wird geprüft');
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await page.waitForTimeout(1000);
		await expect(page).toHaveURL('/');
		expect(await allReports(page)).toEqual([]);
	});

	test('beginning without a video while a file is checked gives up the file', async ({ page }) => {
		const sheet = await openKnown(page);
		const text = await reportFileText(page);
		await slowFileCheck(page, 600);
		await chooseReportFile(page, text);
		await expect(sheet.getByRole('status')).toHaveText('Report-Datei wird geprüft');
		await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).click();
		await inRating(page);
		await page.waitForTimeout(1000);
		const reports = await allReports(page);
		expect(reports).toHaveLength(1);
		await expect(page).toHaveURL(`/report/bewerten#${reports[0].kennung}`);
		expect(reports[0].kennung).not.toBe(REPORT_ID);
	});

	test('a check that ends right after the tap on "Ohne Video beginnen" creates no second report', async ({ page }) => {
		const sheet = await openKnown(page);
		const text = await reportFileText(page);
		await page.evaluate(() => {
			const read = Blob.prototype.text;
			const end = new Promise<void>((resolve) => (window.__coachreport.scratch.endCheck = resolve));
			Blob.prototype.text = async function () {
				await end;
				return read.call(this);
			};
		});
		await chooseReportFile(page, text);
		await expect(sheet.getByRole('status')).toHaveText('Report-Datei wird geprüft');
		await sheet.getByRole('button', { name: 'Ohne Video beginnen' }).evaluate((button: HTMLElement) => {
			button.click();
			(window.__coachreport.scratch.endCheck as () => void)();
		});
		await inRating(page);
		await page.waitForTimeout(1000);
		const reports = await allReports(page);
		expect(reports).toHaveLength(1);
		expect(reports[0].kennung).not.toBe(REPORT_ID);
		await expect(page).toHaveURL(`/report/bewerten#${reports[0].kennung}`);
	});

	test('a tap on "Ohne Video beginnen" while the checked file is being stored creates no second report', async ({ page }) => {
		await openKnown(page);
		const text = await reportFileText(page);
		await page.evaluate(() => {
			const { transaction } = IDBDatabase.prototype;
			IDBDatabase.prototype.transaction = function (stores, mode, options) {
				if (mode === 'readwrite' && [stores].flat().includes('reports')) {
					IDBDatabase.prototype.transaction = transaction;
					[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Ohne Video beginnen')!.click();
				}
				return transaction.call(this, stores, mode, options);
			};
		});
		await chooseReportFile(page, text);
		await inRating(page);
		await page.waitForTimeout(1000);
		expect((await allReports(page)).map((r) => r.kennung)).toEqual([REPORT_ID]);
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
	});

	test('the question takes the place of the sheet', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { over: { geaendert: '2026-12-14T17:20:00.000Z' } });
		await openApp(page);
		await openNew(page);
		const n = await depth(page);
		await chooseReportFile(page, await reportFileText(page, { gesamtbild: 'Aus der Datei.' }));
		await expect(question(page)).toBeVisible();
		await expect(newSheet(page)).toBeHidden();
		expect(await depth(page)).toBe(n);
		await question(page).getByRole('button', { name: 'Ersetzen' }).press('Enter');
		await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
		expect(await depth(page)).toBe(n);
		expect((await allReports(page)).map((r) => r.gesamtbild)).toEqual(['Aus der Datei.']);
	});

	test('an answer that fails leads back to the sheet with its message', async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		await openApp(page);
		await openNew(page);
		await chooseReportFile(page, await reportFileText(page));
		await expect(question(page)).toBeVisible();
		await page.evaluate(() => {
			IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = () => {
				throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
			};
		});
		await question(page).getByRole('button', { name: 'Ersetzen' }).press('Enter');
		await expect(question(page)).toBeHidden();
		const message = newSheet(page).getByRole('alert');
		await expect(message).toContainText('passt nicht mehr auf dieses Gerät.');
		// „Speicher“ lies above, so the file can be chosen again afterwards.
		await message.getByRole('button', { name: 'Speicher freigeben' }).click();
		await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
		await page.goBack();
		await expect(message).toBeVisible();
	});

	test.describe('on a phone', () => {
		test.use({ hasTouch: true, isMobile: true });

		test('an answer that fails while the phone lies on its side leads back to the page with its message', async ({ page }) => {
			await openApp(page);
			await seedReport(page);
			await openApp(page);
			await openNew(page);
			await chooseReportFile(page, await reportFileText(page));
			await expect(question(page)).toBeVisible();
			// The answer fails, but only after the turn.
			await page.evaluate(() => {
				const { request } = LockManager.prototype;
				const w = window as unknown as { goOn: () => void };
				const turned = new Promise<void>((resolve) => (w.goOn = resolve));
				Object.defineProperty(LockManager.prototype, 'request', {
					configurable: true,
					value: async function (this: LockManager, ...args: unknown[]) {
						await turned;
						return Reflect.apply(request, this, args);
					}
				});
				IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = () => {
					throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
				};
			});
			await question(page).getByRole('button', { name: 'Ersetzen' }).press('Enter');
			await page.setViewportSize({ width: 680, height: 360 });
			await expect(page.getByText('Bitte halte das Handy hochkant.')).toBeVisible();
			await page.evaluate(() => (window as unknown as { goOn: () => void }).goOn());
			await expect.poll(() => page.evaluate(() => JSON.stringify(history.state))).not.toContain('konflikt');
			await page.waitForTimeout(300);
			await page.setViewportSize({ width: 360, height: 680 });
			await expect(page.getByRole('main').getByRole('alert')).toContainText('passt nicht mehr auf dieses Gerät.');
			await expect(page.getByRole('dialog')).toHaveCount(0);
		});
	});
});
