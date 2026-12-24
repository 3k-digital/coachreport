import { expect, test, type Page } from '@playwright/test';
import { fillIndexedDb, openApp, opfsCount, opfsExists, setQuota } from './helpers.ts';

// Spec 18, „Mit gesetzter Speichergrenze …“; the limit comes from CDP (ruling R3).
test.beforeEach(async ({ page }) => {
	await setQuota(page, 8_000_000);
	await openApp(page);
});

/** Report r1 and a copied video of 1 MB; with `ref` the report points to it. Resolves with the file name. */
function reportWithVideo(page: Page, ref: boolean): Promise<string> {
	return page.evaluate(async (ref) => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1'), []);
		const file = new File([new Uint8Array(1_000_000)], 'IMG_1.MOV');
		const name = await c.writeVideo('r1', file, () => {}, new AbortController().signal);
		if (ref) await c.setVideoRef(db, 'r1', name, { dateiname: file.name, groesse: file.size, dauer: 12 });
		return name;
	}, ref);
}

const reportOf = (page: Page, id: string) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		return (await c.getReport(await c.db(), id)) ?? null;
	}, id);

/** A rewrite of the stored reference: proves that IndexedDB takes no write of the record any more. */
const rewriteFails = (page: Page, name: string) =>
	page.evaluate(async (name) => {
		const c = window.__coachreport;
		try {
			await c.setVideoRef(await c.db(), 'r1', name, { dateiname: 'IMG_1.MOV', groesse: 1_000_000, dauer: 12 });
			return 'geschrieben';
		} catch (error) {
			return (error as DOMException).name;
		}
	}, name);

test('reference cannot be saved after a finished copy, and the file is cleaned up', async ({ page }) => {
	const name = await reportWithVideo(page, false);
	expect(await opfsCount(page, 'reports/')).toBe(1);
	await fillIndexedDb(page);

	const result = await page.evaluate(async (name) => {
		const c = window.__coachreport;
		try {
			return await c.setVideoRefOrDiscard(await c.db(), 'r1', name, { dateiname: 'IMG_1.MOV', groesse: 1_000_000, dauer: 12 });
		} catch (error) {
			return (error as DOMException).name;
		}
	}, name);

	expect(result).toBe('QuotaExceededError');
	await expect.poll(() => opfsCount(page, 'reports/')).toBe(0);
	expect((await reportOf(page, 'r1'))?.videoVerweis).toBeNull();
});

test('remove video fails on write and succeeds through the exception', async ({ page }) => {
	const name = await reportWithVideo(page, true);
	await fillIndexedDb(page);
	expect(await rewriteFails(page, name)).toBe('QuotaExceededError');

	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		return c.removeVideo(await c.db(), 'r1');
	});

	expect(result).toBe('entfernt');
	expect(await opfsExists(page, `reports/r1/${name}`)).toBe(false);
	const r = await reportOf(page, 'r1');
	expect(r?.videoVerweis).toBeNull();
	expect(r?.video).toEqual({ dateiname: 'IMG_1.MOV', groesse: 1_000_000, dauer: 12 });
});

test('delete report succeeds while the storage is full', async ({ page }) => {
	const name = await reportWithVideo(page, true);
	await fillIndexedDb(page);
	expect(await rewriteFails(page, name)).toBe('QuotaExceededError');

	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		return c.deleteReportFully(await c.db(), 'r1');
	});

	expect(result).toBe('geloescht');
	expect(await reportOf(page, 'r1')).toBeNull();
	expect(await opfsExists(page, 'reports/r1')).toBe(false);
});

// Chrome deletes in a full IndexedDB (test above), so the exception of spec 4.5 is simulated here.
test('delete report goes through the exception when its write fails', async ({ page }) => {
	await reportWithVideo(page, true);
	const result = await page.evaluate(async () => {
		const c = window.__coachreport;
		c.hooks.quotaOnNextRemoveWrite = true;
		return c.deleteReportFully(await c.db(), 'r1');
	});
	expect(result).toBe('geloescht');
	expect(await page.evaluate(() => window.__coachreport.hooks.quotaOnNextRemoveWrite)).toBe(false);
	expect(await reportOf(page, 'r1')).toBeNull();
	expect(await opfsExists(page, 'reports/r1')).toBe(false);
});

// Spec 4.5 with a parked session: the window frees space by removing this report's own video.
test('parked input is saved after removing the video of the same report', async ({ page }) => {
	await reportWithVideo(page, true);
	await page.evaluate(async () => {
		const c = window.__coachreport;
		c.scratch.session = await c.ReportSession.open(await c.db(), 'r1');
	});
	await fillIndexedDb(page);

	const parked = await page.evaluate(async () => {
		const c = window.__coachreport;
		const session = c.scratch.session as Awaited<ReturnType<typeof c.ReportSession.open>>;
		session.edit('gesamtbild', 'abc');
		await session.dispose();
		return { full: c.saveState.full, holds: c.holdsReportLock('r1') };
	});
	expect(parked).toEqual({ full: true, holds: true });

	const after = await page.evaluate(async () => {
		const c = window.__coachreport;
		const removed = await c.removeVideo(await c.db(), 'r1');
		await c.retryAll();
		return { removed, full: c.saveState.full, unsaved: c.saveState.unsaved.size, holds: c.holdsReportLock('r1') };
	});
	expect(after).toEqual({ removed: 'entfernt', full: false, unsaved: 0, holds: false });
	const r = await reportOf(page, 'r1');
	expect([r?.gesamtbild, r?.videoVerweis]).toEqual(['abc', null]);
});

test('after freeing space the unsaved input is saved and the strip is gone', async ({ page }) => {
	await page.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1'), []);
		c.scratch.session = await c.ReportSession.open(db, 'r1');
	});
	await fillIndexedDb(page);

	const before = await page.evaluate(async () => {
		const c = window.__coachreport;
		const session = c.scratch.session as Awaited<ReturnType<typeof c.ReportSession.open>>;
		session.edit('gesamtbild', 'abc');
		await session.flush();
		return { full: c.saveState.full, unsaved: [...c.saveState.unsaved.values()].map((e) => e.text) };
	});
	expect(before).toEqual({ full: true, unsaved: ['abc'] });

	await setQuota(page);
	const after = await page.evaluate(async () => {
		const c = window.__coachreport;
		await c.retryAll();
		return { full: c.saveState.full, unsaved: c.saveState.unsaved.size };
	});
	expect(after).toEqual({ full: false, unsaved: 0 });
	expect((await reportOf(page, 'r1'))?.gesamtbild).toBe('abc');
});
