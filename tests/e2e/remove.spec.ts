import { expect, test, type Page } from '@playwright/test';
import { openApp, opfsCount, opfsExists, writeOpfs } from './helpers.ts';

// Spec 4.4 and 4.8: removing a video and deleting a report, under the locks of the report.

const info = { dateiname: 'IMG_1.MOV', groesse: 2000, dauer: 3 };

/** Report r1 with a still and a copied video it points to. Resolves with the file name. */
function reportWithVideo(page: Page): Promise<string> {
	return page.evaluate(async (info) => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1'), []);
		await c.addStill(db, {
			reportKennung: 'r1', kennung: 's1', merkmal: 'gb1', zeit: 1, breite: 960, hoehe: 540,
			jpeg: new Blob([new Uint8Array(10)], { type: 'image/jpeg' })
		});
		const name = await c.writeVideo('r1', new File([new Uint8Array(info.groesse)], info.dateiname), () => {}, new AbortController().signal);
		await c.setVideoRef(db, 'r1', name, info);
		return name;
	}, info);
}

const state = (page: Page) =>
	page.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		const r = await c.getReport(db, 'r1');
		return { verweis: r ? r.videoVerweis : 'kein Report', video: r?.video ?? null, stills: (await c.listStills(db, 'r1')).length };
	});

test.beforeEach(async ({ page }) => {
	await openApp(page);
});

test('remove video drops the reference and the file, and keeps the video info and the stills', async ({ page }) => {
	const name = await reportWithVideo(page);
	const result = await page.evaluate(async () => window.__coachreport.removeVideo(await window.__coachreport.db(), 'r1'));
	expect(result).toBe('entfernt');
	expect(await state(page)).toEqual({ verweis: null, video: info, stills: 1 });
	expect(await opfsExists(page, `reports/r1/${name}`)).toBe(false);
	// No lock stays behind.
	expect(await page.evaluate(() => window.__coachreport.isHeld(window.__coachreport.reportLock('r1')))).toBe(false);
});

test('delete report removes the record, the stills and the whole folder', async ({ page }) => {
	await reportWithVideo(page);
	await writeOpfs(page, 'reports/r1/rest.mp4', 10);
	const result = await page.evaluate(async () => window.__coachreport.deleteReportFully(await window.__coachreport.db(), 'r1'));
	expect(result).toBe('geloescht');
	expect(await state(page)).toEqual({ verweis: 'kein Report', video: null, stills: 0 });
	expect(await opfsExists(page, 'reports/r1')).toBe(false);
});

for (const [lock, what] of [['reportLock', 'the report lock'], ['copyLock', 'the copy lock']] as const) {
	test(`both are refused while another holder has ${what}`, async ({ page }) => {
		const name = await reportWithVideo(page);
		const results = await page.evaluate(async (lock) => {
			const c = window.__coachreport;
			const db = await c.db();
			// A lock taken with holdLock directly, outside the report lock register, plays another window.
			const held = await c.holdLock(c[lock]('r1'));
			const out = [await c.removeVideo(db, 'r1'), await c.deleteReportFully(db, 'r1')];
			held!.release();
			return out;
		}, lock);
		expect(results).toEqual(['gesperrt', 'gesperrt']);
		expect(await state(page)).toEqual({ verweis: name, video: info, stills: 1 });
		expect(await opfsExists(page, `reports/r1/${name}`)).toBe(true);
	});
}

test('a window that holds the report lock removes under it and keeps it', async ({ page }) => {
	await reportWithVideo(page);
	const out = await page.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.acquireReportLock('r1');
		const result = await c.removeVideo(db, 'r1');
		return { result, holds: c.holdsReportLock('r1'), held: await c.isHeld(c.reportLock('r1')) };
	});
	expect(out).toEqual({ result: 'entfernt', holds: true, held: true });
});

test('a copy running in the same window is aborted first', async ({ page }) => {
	const old = await reportWithVideo(page);
	await page.evaluate(async () => {
		const c = window.__coachreport;
		const lock = await c.holdLock(c.copyLock('r1'));
		const controller = new AbortController();
		c.hooks.pauseCopyAt = 1000;
		const copy = c.writeVideo('r1', new File([new Uint8Array(5000)], 'NEU.MOV'), () => {}, controller.signal);
		c.scratch.aborted = false;
		c.scratch.abortCopy = async () => {
			controller.abort();
			await copy.catch(() => {});
			lock!.release();
			c.scratch.aborted = true;
		};
	});
	await page.waitForFunction(() => window.__coachreport.copyPaused());
	expect(await opfsCount(page, 'reports/r1')).toBe(2);

	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		return c.removeVideo(await c.db(), 'r1', c.scratch.abortCopy as () => Promise<void>);
	});

	expect(result).toBe('entfernt');
	expect(await page.evaluate(() => window.__coachreport.scratch.aborted)).toBe(true);
	expect(await opfsExists(page, `reports/r1/${old}`)).toBe(false);
	await expect.poll(() => opfsCount(page, 'reports/r1')).toBe(0);
	expect((await state(page)).verweis).toBeNull();
});
