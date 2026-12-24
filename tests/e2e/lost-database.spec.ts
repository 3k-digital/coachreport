import { expect, test, type Page } from '@playwright/test';
import { allReports, band, chooseVideo, dropFile, fileAt, inRating, openApp, openStation, refuseCopies, stored, VIDEOS } from './helpers.ts';

// The browser ends the connection to the database by itself, as iOS does with a web app in the background. The app
// opens it again and says nothing; if that fails, it says so and „Neu laden“ helps (spec 1, 4.5; spec 2, 11.1).

test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });

/** Before the first page: from there on `cut` can end the connections, and `opens` tells whether a new one opens. */
const track = (page: Page) =>
	page.addInitScript(() => {
		const w = window as unknown as { dbs: IDBDatabase[]; closedForGood: boolean };
		w.dbs = [];
		w.closedForGood = false;
		const { open } = IDBFactory.prototype;
		IDBFactory.prototype.open = function (this: IDBFactory, ...args: [string, number?]) {
			if (w.closedForGood) throw new DOMException('Simulated', 'UnknownError');
			const req = open.apply(this, args);
			req.addEventListener('success', () => w.dbs.push(req.result));
			return req;
		};
	});
/** The test must not have used the connection of the test API on this page before; it would end, too. */
const cut = (page: Page, { opens }: { opens: boolean }) =>
	page.evaluate((opens) => {
		const w = window as unknown as { dbs: IDBDatabase[]; closedForGood: boolean };
		w.closedForGood = !opens;
		for (const db of w.dbs) db.close();
	}, opens);
/** The database can be opened again; what was open stays closed. */
const allow = (page: Page) => page.evaluate(() => void ((window as unknown as { closedForGood: boolean }).closedForGood = false));
/** Tells a page that was loaded anew from the one before. */
const mark = (page: Page) => page.evaluate(() => void ((window as unknown as { same: boolean }).same = true));
const isSame = (page: Page) => page.evaluate(() => (window as unknown as { same?: boolean }).same === true);

const yellow = (page: Page) => page.getByRole('button', { name: 'Gelb', exact: true });
const reloadButton = (page: Page) => page.getByRole('button', { name: 'Neu laden' });
const NOT_SAVED = 'Änderungen werden nicht gespeichert.';
/** The band says `sentence` and has the button `button`. */
const says = async (page: Page, sentence: string, button: string) => {
	await expect(band(page).getByRole('paragraph')).toHaveText(sentence);
	await expect(band(page).getByRole('button')).toHaveText(button);
};
const NOT_READ = 'Die Reports lassen sich gerade nicht lesen.';

test.beforeEach(({ page }) => track(page));

test('in a station the next rating is saved on a new connection, and nothing is said', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await cut(page, { opens: true });
	await yellow(page).tap();
	await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['gelb']);
	await expect(band(page)).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('lost three times while the same report stays open, every rating is saved', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	const levels = ['Gelb', 'Rot', 'Orange'] as const;
	for (const [i, level] of levels.entries()) {
		await cut(page, { opens: true });
		await page.getByRole('button', { name: level, exact: true }).tap();
		// The next feature: its rating is saved.
		await expect(page.getByRole('region', { name: `Merkmal ${i + 2} von 17`, exact: true })).toBeVisible();
	}
	await expect(band(page)).toHaveCount(0);
	expect((await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['gelb', 'rot', 'orange']);
});

test('after two losses „Neu laden“ on the start page saves the report that was left, and the browser asks nothing', async ({ page }) => {
	const asked: string[] = [];
	page.on('dialog', (dialog) => {
		asked.push(dialog.type());
		void dialog.accept();
	});
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	await mark(page);
	await cut(page, { opens: true });
	await yellow(page).tap();
	await expect(page.getByRole('region', { name: 'Merkmal 2 von 17', exact: true })).toBeVisible();
	await cut(page, { opens: false });
	await yellow(page).tap();
	await says(page, NOT_SAVED, 'Neu laden');
	await page.getByRole('button', { name: 'Zur Startseite' }).tap();
	await expect(page.getByText(NOT_READ)).toBeVisible();

	await allow(page);
	await reloadButton(page).tap();
	await expect(page.getByRole('link', { name: /^Weiter bei/ })).toBeVisible();
	await expect(band(page)).toHaveCount(0);
	expect([await isSame(page), asked]).toEqual([true, []]);
	expect((await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['gelb', 'gelb']);
});

test('the data of the site are deleted while a report is open: the start page loads, and the report does not come back', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Storage.clearDataForOrigin', { origin: new URL(page.url()).origin, storageTypes: 'indexeddb' });
	// Chromium says nothing of it; the next save finds out.
	page.on('dialog', (dialog) => void dialog.accept());
	await yellow(page).tap();
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await expect(page).toHaveURL('/');
	expect(await allReports(page)).toEqual([]);
});

test('if the database does not open, the band says so; „Neu laden“ saves without a new page as soon as it does', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	await mark(page);
	await cut(page, { opens: false });
	await yellow(page).tap();
	await says(page, NOT_SAVED, 'Neu laden');

	await cut(page, { opens: true });
	await reloadButton(page).tap();
	await expect(band(page)).toHaveCount(0);
	expect(await isSame(page)).toBe(true);
	expect((await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['gelb']);
});

test('„Neu laden“ loads the page anew if it still does not open; the browser asks first', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [], rangfolge: [] } });
	await mark(page);
	await cut(page, { opens: false });
	await yellow(page).tap();
	const asked: string[] = [];
	page.on('dialog', (dialog) => {
		asked.push(dialog.type());
		void dialog.accept();
	});
	await reloadButton(page).tap();
	await expect.poll(() => asked).toEqual(['beforeunload']);
	await expect(page.getByRole('button', { name: 'Gelb', exact: true, pressed: false })).toBeVisible();
	await expect(band(page)).toHaveCount(0);
	expect(await isSame(page)).toBe(false);
});

test('the start page says that it cannot read the reports, instead of standing blank', async ({ page }) => {
	await openStation(page, 'bewerten');
	await mark(page);
	await cut(page, { opens: false });
	await page.getByRole('button', { name: 'Zur Startseite' }).tap();
	await expect(page.getByRole('alert')).toContainText(NOT_READ);

	await cut(page, { opens: true });
	await reloadButton(page).tap();
	await expect(page.getByRole('link', { name: /^Weiter bei/ })).toBeVisible();
	await expect(page.getByText(NOT_READ)).toHaveCount(0);
	expect(await isSame(page)).toBe(true);
});

test('a new report that could not be stored is stored with its video once the database is back', async ({ page }) => {
	await openApp(page);
	await cut(page, { opens: false });
	// Not `openNew`: it asks the database for the discipline used last.
	await page.getByRole('button', { name: 'Neuer Report' }).press('Enter');
	await page.getByRole('dialog', { name: 'Neuer Report' }).getByRole('button', { name: 'Ski alpin' }).tap();
	await chooseVideo(page);
	await inRating(page);
	await yellow(page).tap();
	await says(page, NOT_SAVED, 'Neu laden');
	await page.getByRole('button', { name: 'Zur Startseite' }).tap();
	await expect(page.getByText(NOT_READ)).toBeVisible();

	await cut(page, { opens: true });
	await reloadButton(page).tap();
	await expect(band(page)).toHaveCount(0);
	const [report, ...others] = await allReports(page);
	expect(others).toEqual([]);
	expect(report.bewertungen.map((b) => b.ampel)).toEqual(['gelb']);

	await page.getByRole('link', { name: /^Weiter bei/ }).tap();
	await inRating(page);
	await expect.poll(async () => (await allReports(page))[0].videoVerweis).not.toBeNull();
	await expect(band(page)).toHaveCount(0);
});

test('a video that could not be stored for another reason than space says nothing of space, and can be tried again', async ({ page }) => {
	await openStation(page, 'bewerten');
	await refuseCopies(page, 'UnknownError');
	await dropFile(page, fileAt(VIDEOS.quer));
	await says(page, 'Das Video ist nicht gespeichert.', 'Ansehen');
	await band(page).getByRole('button').tap();
	const sheet = page.getByRole('dialog', { name: 'Video der Fahrt' });
	await expect(sheet.getByRole('alert').getByRole('paragraph')).toHaveText([
		'Das Video ist nicht gespeichert. Der Report bleibt vorerst ohne Video.',
		'Bis du die App schließt, spielt es trotzdem.'
	]);
	await expect(sheet.getByRole('alert').getByRole('button')).toHaveText(['Noch einmal versuchen']);

	await refuseCopies(page, false);
	await sheet.getByRole('button', { name: 'Noch einmal versuchen' }).tap();
	await expect(sheet).toBeHidden();
	await expect(band(page)).toHaveCount(0);
	await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();
});
