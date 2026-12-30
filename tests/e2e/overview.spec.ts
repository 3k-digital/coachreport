import { expect, test, type Locator, type Page } from '@playwright/test';
import { holdReports, reportFileText, askInStorage, removeInStorage, openNew, multiTap, openApp, openInstall, opfsExists, persistNo, settled } from './helpers.ts';

// Spec 4.4, 4.6 to 4.10: the sheet „Speicher“, other windows, copies and the notice page. What the start page shows is
// in start.spec.ts.

type Seed = {
	id: string;
	fahrerin?: string;
	geaendert: string;
	/** Size the report claims for its video; the copied file behind it is small. */
	video?: { groesse: number };
};

/** Stores the reports; a video is copied (2 kB) and referenced. Resolves with the file names by ID. */
function seed(page: Page, reports: Seed[]): Promise<Record<string, string>> {
	return page.evaluate(async (reports) => {
		const c = window.__coachreport;
		const db = await c.db();
		const names: Record<string, string> = {};
		for (const s of reports) {
			const katalog = structuredClone(c.catalog);
			const base = c.testRecord(s.id, { katalog, disziplin: katalog.disziplinen[0].schluessel });
			const auswahl = base.katalog.merkmale.filter((m) => m.fassungen[base.disziplin]?.fassung).map((m) => m.id);
			const record = {
				...base,
				fahrerin: s.fahrerin ?? '',
				fahraufgabe: '',
				geaendert: s.geaendert,
				datum: s.geaendert.slice(0, 10),
				auswahl,
				bewertungen: [],
				video: null
			};
			await c.createIfAbsent(db, record, []);
			if (s.video) {
				const info = { dateiname: 'IMG_1.MOV', groesse: s.video.groesse, dauer: 21 };
				const name = await c.writeVideo(s.id, new File([new Uint8Array(2000)], info.dateiname), () => {}, new AbortController().signal);
				await c.setVideoRef(db, s.id, name, info);
				names[s.id] = name;
			}
		}
		return names;
	}, reports);
}

const reportOf = (page: Page, id: string) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		return (await c.getReport(await c.db(), id)) ?? null;
	}, id);

const rows = (page: Page) => page.getByRole('list', { name: 'Reports' }).getByRole('link');

test('storage sheet lists videos by size and removes after a question', async ({ page }) => {
	await openApp(page);
	const names = await seed(page, [
		{ id: 'klein', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z', video: { groesse: 413_000_000 } },
		{ id: 'gross', fahrerin: 'Jonas T.', geaendert: '2026-12-12T10:00:00.000Z', video: { groesse: 968_000_000 } },
		{ id: 'ohne', fahrerin: 'Elif S.', geaendert: '2026-12-09T10:00:00.000Z' }
	]);
	await page.reload();
	await openApp(page);

	await page.getByRole('button', { name: /^Speicher:/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Speicher' });
	await expect(sheet).toBeVisible();
	await expect(sheet).toContainText('1,4 GB');
	const videos = sheet.getByRole('listitem');
	await expect(videos).toHaveCount(2);
	await expect(videos.nth(0)).toContainText('Jonas T.');
	await expect(videos.nth(0)).toContainText('968 MB');
	await expect(videos.nth(1)).toContainText('Mara K.');

	// The question is a sheet above; „Behalten“ and Back leave everything as it is, and the row has the focus again.
	for (const keep of [(q: Locator) => q.getByRole('button', { name: 'Behalten' }).press('Enter'), () => page.goBack()]) {
		const question = await askInStorage(page, 'Jonas T.');
		await expect(question).toContainText('Das Video aus dem Report von Jonas T. vom 12.12.2026 wird von diesem Gerät gelöscht. Bewertung und Standbilder bleiben.');
		await keep(question);
		await expect(sheet).toBeVisible();
		await expect(videos.nth(0).getByRole('button')).toBeFocused();
	}
	expect((await reportOf(page, 'gross'))?.videoVerweis).toBe(names.gross);

	await removeInStorage(page, 'Jonas T.');
	await expect(videos).toHaveCount(1);
	await expect(videos.nth(0).getByRole('button')).toBeFocused();
	await expect(sheet).toContainText('413 MB');
	expect((await reportOf(page, 'gross'))?.videoVerweis).toBeNull();
	await expect.poll(() => opfsExists(page, `reports/gross/${names.gross}`)).toBe(false);

	await sheet.getByRole('button', { name: 'Schließen' }).click();
	await expect(sheet).toBeHidden();
	await expect(rows(page).filter({ hasText: 'Jonas T.' })).toContainText('Video fehlt');
});

test('a double tap on a row opens the question and answers nothing', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 680 });
	await openApp(page);
	const names = await seed(page, [{ id: 'r1', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z', video: { groesse: 413_000_000 } }]);
	await openApp(page);
	await page.evaluate(() => window.__coachreport.nav.openSheet('speicher'));
	const sheet = page.getByRole('dialog', { name: 'Speicher' });
	const question = page.getByRole('dialog', { name: 'Video entfernen?' });
	await settled(page);
	const row = (await sheet.getByRole('listitem').boundingBox())!;
	const [x, y] = [row.x + row.width - 60, row.y + row.height / 2];
	for (const finger of [true, false]) {
		await multiTap(page, x, y, 200, { finger });
		await page.waitForTimeout(600);
		await expect(question).toBeVisible();
		expect((await reportOf(page, 'r1'))?.videoVerweis).toBe(names.r1);
		const [keep, remove] = [(await question.getByRole('button', { name: 'Behalten' }).boundingBox())!, (await question.getByRole('button', { name: 'Video entfernen' }).boundingBox())!];
		expect(keep.x + keep.width).toBeLessThanOrEqual(remove.x);
		await question.getByRole('button', { name: 'Behalten' }).click();
		await expect(sheet).toBeVisible();
		await page.waitForTimeout(600);
	}
});

test('over „Neuer Report“ there are never three sheets: the question takes the place of „Speicher“ and gives it back', async ({ page }) => {
	await openApp(page);
	await seed(page, [{ id: 'r1', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z', video: { groesse: 413_000_000 } }]);
	await openApp(page);
	const sheet = await openNew(page);
	await page.evaluate(() => {
		IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = ((real) =>
			function (this: IDBObjectStore) {
				IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = real;
				throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
			})(IDBObjectStore.prototype.put) as typeof IDBObjectStore.prototype.put;
	});
	const chooser = page.waitForEvent('filechooser');
	await sheet.getByRole('button', { name: 'Report-Datei laden' }).press('Enter');
	await (await chooser).setFiles({ name: 'r.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from(await reportFileText(page)) });
	await sheet.getByRole('button', { name: 'Speicher freigeben' }).press('Enter');
	const depth = () => page.evaluate(() => JSON.stringify(history.state).match(/speicher|neu/g)?.length);
	const question = await askInStorage(page);
	expect(await depth()).toBe(2);
	await question.getByRole('button', { name: 'Behalten' }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();

	// Back while it works leads to „Neuer Report“, and „Speicher“ does not come up over that by itself.
	await askInStorage(page);
	await holdReports(page, 1000);
	await question.getByRole('button', { name: 'Video entfernen' }).press('Enter');
	await expect(question.getByRole('button', { name: 'Wird entfernt' })).toBeVisible();
	await page.goBack();
	const neu = page.getByRole('dialog', { name: 'Neuer Report' });
	await expect(neu).toBeVisible();
	await expect.poll(async () => (await reportOf(page, 'r1'))?.videoVerweis).toBeNull();
	await page.waitForTimeout(500);
	await expect(neu).toBeVisible();
	await neu.getByRole('button', { name: 'Speicher freigeben' }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Speicher' })).toContainText('Kein Report hat ein Video.');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog', { name: 'Neuer Report' })).toBeVisible();
});

test('remove video is refused while another window holds a lock of the report', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	await seed(a, [{ id: 'r1', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z', video: { groesse: 413_000_000 } }]);
	await a.reload();
	await openApp(a);
	const sheet = a.getByRole('dialog', { name: 'Speicher' });
	const remove = () => removeInStorage(a);

	await b.evaluate(() => window.__coachreport.acquireReportLock('r1'));
	await a.getByRole('button', { name: /^Speicher:/ }).click();
	await remove();
	await expect(sheet).toContainText('In einem anderen Fenster geöffnet.');

	await b.evaluate(async () => {
		const c = window.__coachreport;
		c.scratch.copy = await c.holdLock(c.copyLock('r1'));
	});
	await remove();
	await expect(sheet).toContainText('Für diesen Report wird gerade ein Video gespeichert.');
	expect((await reportOf(a, 'r1'))?.videoVerweis).not.toBeNull();
});

test('remove video in the sheet aborts a copy of the same window first (spec 4.4)', async ({ page }) => {
	await openApp(page);
	await seed(page, [{ id: 'r1', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z', video: { groesse: 413_000_000 } }]);
	await page.reload();
	await openApp(page);
	await page.evaluate(async () => {
		const c = window.__coachreport;
		c.hooks.pauseCopyAt = 1000;
		const file = new File([new Uint8Array(5000)], 'NEU.MOV');
		c.scratch.job = c.startCopy(await c.db(), 'r1', file, { dateiname: 'NEU.MOV', groesse: 5000, dauer: 21 });
	});
	await page.waitForFunction(() => window.__coachreport.copyPaused());

	await page.getByRole('button', { name: /^Speicher:/ }).click();
	const sheet = page.getByRole('dialog', { name: 'Speicher' });
	await removeInStorage(page);
	await expect(sheet).toContainText('Kein Report hat ein Video.');
	expect(await page.evaluate(() => (window.__coachreport.scratch.job as { result: Promise<string> }).result)).toBe('abgebrochen');
	expect((await reportOf(page, 'r1'))?.videoVerweis).toBeNull();
});

test('overview updates across windows', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	await expect(a.getByRole('heading', { name: 'Aus einer Fahrt wird ein Report' })).toBeVisible();

	// B creates a report and types the name; every save tells the other windows (spec 4.8).
	await seed(b, [{ id: 'r1', geaendert: '2026-12-14T10:00:00.000Z' }]);
	await b.evaluate(async () => {
		const c = window.__coachreport;
		const session = await c.ReportSession.open(await c.db(), 'r1');
		session.edit('fahrerin', 'Mara K.');
		await session.flush();
	});
	await expect(rows(a)).toHaveCount(1);
	await expect(rows(a).nth(0)).toContainText('Mara K.');
});

test('a copy that finishes in this window while the overview shows updates the row (spec 4.8)', async ({ page }) => {
	await openApp(page);
	await seed(page, [{ id: 'r1', fahrerin: 'Mara K.', geaendert: '2026-12-14T10:00:00.000Z' }]);
	await page.reload();
	await openApp(page);
	await expect(rows(page).nth(0)).toContainText('kein Video');

	await page.evaluate(async () => {
		const c = window.__coachreport;
		c.hooks.pauseCopyAt = 1000;
		const file = new File([new Uint8Array(5000)], 'NEU.MOV');
		c.scratch.job = c.startCopy(await c.db(), 'r1', file, { dateiname: 'NEU.MOV', groesse: 413_000_000, dauer: 21 });
	});
	await page.waitForFunction(() => window.__coachreport.copyPaused());
	await expect(rows(page).nth(0)).toContainText('kein Video');
	await page.evaluate(() => window.__coachreport.releaseCopy());
	await expect(rows(page).nth(0)).toContainText('413 MB');
});

test('the first report asks for persistent storage, and a no shows the quiet hint in the same session (spec 4.7)', async ({ page }) => {
	await persistNo(page);
	await openApp(page);
	await expect(page.getByRole('heading', { name: 'Aus einer Fahrt wird ein Report' })).toBeVisible();
	// It stands in the sheet „Installieren“ of the menu (spec 2, 11.2), which this browser offers anyway.
	const sheet = await openInstall(page);
	const hint = sheet.getByText('Der Browser kann Reports bei Platzmangel löschen.');
	await expect(hint).toHaveCount(0);

	// A new report is stored at once (spec 2, 5.3).
	await page.evaluate(async () => {
		const c = window.__coachreport;
		const session = c.ReportSession.create(c.catalog, {}, await c.db(), { disziplin: c.catalog.disziplinen[0].schluessel, auswahl: [] });
		session.edit('fahrerin', 'Mara K.');
		await session.flush();
	});
	await expect(hint).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(rows(page)).toHaveCount(1);
	const remembered = await page.evaluate(async () => {
		const db = await window.__coachreport.db();
		return new Promise((resolve) => {
			const req = db.transaction('einstellungen').objectStore('einstellungen').get('dauerhaft');
			req.onsuccess = () => resolve(req.result);
		});
	});
	expect(remembered).toBe(false);
});

test('„Freigeben“ in the band opens the sheet „Speicher“', async ({ page }) => {
	await openApp(page);
	await page.evaluate(() => (window.__coachreport.saveState.full = true));
	await page.getByRole('alert').getByRole('button', { name: 'Freigeben' }).click();
	await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
});

test('missing hard requirement shows the notice page', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'locks', { configurable: true, get: () => undefined });
	});
	expect(await openApp(page)).toEqual({ status: 'fehlt', was: 'locks' });
	await expect(page.getByRole('heading', { name: /kann hier nicht starten/ })).toBeVisible();
	await expect(page.getByText(/privaten Modus/)).toBeVisible();
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toHaveCount(0);
});
