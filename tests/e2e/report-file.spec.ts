import { expect, test, type Page } from '@playwright/test';
import type { ReportRecord } from '#lib/format/types.ts';
import { openApp, openNew } from './helpers.ts';

// Spec 8.3 to 8.5: loading a report file, the question for a known ID, replacing under the locks.

type StillSpec = { kennung: string; merkmal: string; broken?: boolean };

/**
 * Writes a report file in the page and returns its text. Stills are real 96 x 96 JPEGs from a canvas;
 * a broken one keeps the JPEG header up to the frame header (valid size) and drops tables and image data.
 */
function fileText(page: Page, id: string, stills: StillSpec[], over: Partial<ReportRecord> = {}): Promise<string> {
	return page.evaluate(
		async ({ id, stills, over }) => {
			const c = window.__coachreport;
			const canvas = new OffscreenCanvas(96, 96);
			const ctx = canvas.getContext('2d')!;
			ctx.fillStyle = '#c33';
			ctx.fillRect(0, 0, 96, 96);
			const good = await canvas.convertToBlob({ type: 'image/jpeg' });
			const bytes = new Uint8Array(await good.arrayBuffer());
			let end = 2;
			while (bytes[end + 1] !== 0xc0) end += 2 + ((bytes[end + 2] << 8) | bytes[end + 3]);
			end += 2 + ((bytes[end + 2] << 8) | bytes[end + 3]);
			const broken = new Blob([bytes.slice(0, end), new Uint8Array([0xff, 0xd9])], { type: 'image/jpeg' });
			const record = c.testRecord(id, over);
			record.katalog.quelle = 'https://example.org/quelle'; // the fixture's source is no link
			const records = stills.map((s) => ({
				reportKennung: id, kennung: s.kennung, merkmal: s.merkmal, zeit: 1, breite: 96, hoehe: 96, jpeg: s.broken ? broken : good
			}));
			return (await c.createReportFile(record, records, new Date())).text();
		},
		{ id, stills, over }
	);
}

/** „Report-Datei laden“ without UI: read with the browser's decoder, then import. */
function load(page: Page, text: string) {
	return page.evaluate(async (text) => {
		const c = window.__coachreport;
		const read = await c.readReportFile(new File([text], 'r.coachreport.txt', { type: 'text/plain' }), c.decodeJpeg);
		if (!read.ok) return read;
		return c.importReport(await c.db(), read.file);
	}, text);
}

/**
 * Answers the question; a rejected promise comes back as `{ error: name }`. The question showed the counter
 * the report has now (0 when it is gone), so only a change in between makes it ask again.
 */
function resolve(page: Page, text: string, choice: 'kopie' | 'ersetzen') {
	return page.evaluate(
		async ({ text, choice }) => {
			const c = window.__coachreport;
			const db = await c.db();
			const read = await c.readReportFile(new File([text], 'r.coachreport.txt'), c.decodeJpeg);
			if (!read.ok) throw new Error(read.reason);
			const shown = (await c.getReport(db, read.file.report.kennung))?.zaehler ?? 0;
			try {
				return await c.resolveConflict(db, read.file, choice, shown);
			} catch (error) {
				return { error: (error as Error).name };
			}
		},
		{ text, choice }
	);
}

/** Chooses a file in the picker behind „Report-Datei laden“ in the sheet „Neuer Report“. */
async function chooseFile(page: Page, text: string): Promise<void> {
	const sheet = await openNew(page);
	const chooser = page.waitForEvent('filechooser');
	await sheet.getByRole('button', { name: 'Report-Datei laden' }).click();
	await (await chooser).setFiles({ name: 'r.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
}

/** Report and still IDs as stored; `null` for a missing report. */
function stored(page: Page, id: string) {
	return page.evaluate(async (id) => {
		const c = window.__coachreport;
		const db = await c.db();
		const report = (await c.getReport(db, id)) ?? null;
		const stills = (await c.listStills(db, id)).map((s) => s.kennung).sort();
		return { report, stills };
	}, id);
}

const countReports = (page: Page) => page.evaluate(async () => (await window.__coachreport.listReports(await window.__coachreport.db())).length);
const uuid = () => crypto.randomUUID();
const stillsOn = (...merkmale: string[]): StillSpec[] => merkmale.map((merkmal) => ({ kennung: uuid(), merkmal }));

test.beforeEach(async ({ page }) => {
	await openApp(page);
});

test('broken JPEG rejects the whole file', async ({ page }) => {
	const id = uuid();
	const [good] = stillsOn('gb1');
	const text = await fileText(page, id, [good, { kennung: uuid(), merkmal: 'gb2', broken: true }]);
	expect(await load(page, text)).toEqual({ ok: false, reason: 'kaputt' });
	expect(await countReports(page)).toBe(0);
	// The same file without the broken still loads: the decoder takes real JPEGs.
	expect(await load(page, await fileText(page, id, [good]))).toEqual({ status: 'angelegt', id });
});

test('still ID already used by another report on the device does not matter', async ({ page }) => {
	const [other, id] = [uuid(), uuid()];
	const shared = stillsOn('gb1');
	await load(page, await fileText(page, other, shared));
	expect(await load(page, await fileText(page, id, shared))).toEqual({ status: 'angelegt', id });
	expect((await stored(page, other)).stills).toEqual([shared[0].kennung]);
	expect((await stored(page, id)).stills).toEqual([shared[0].kennung]);
});

test('two windows load the same file with an unknown ID at once: one report, the second gets the question', async ({ context }) => {
	const [a, b] = [await context.newPage(), await context.newPage()];
	await openApp(a);
	await openApp(b);
	const id = uuid();
	const text = await fileText(a, id, stillsOn('gb1', 'gb2'));
	const results = await Promise.all([load(a, text), load(b, text)]);
	expect(results.map((r) => ('status' in r ? r.status : r.reason)).sort()).toEqual(['angelegt', 'konflikt']);
	const question = results.find((r) => 'status' in r && r.status === 'konflikt');
	expect(question).toMatchObject({ vorhanden: { kennung: id }, datei: { kennung: id }, aelter: false });
	expect(await countReports(a)).toBe(1);
	expect((await stored(b, id)).stills).toHaveLength(2);
});

test('import aborted in the middle of the stills leaves report and old stills unchanged', async ({ page }) => {
	const id = uuid();
	await load(page, await fileText(page, id, stillsOn('gb1', 'gb2'), { gesamtbild: 'alt' }));
	const before = await stored(page, id);
	const newer = await fileText(page, id, stillsOn('gb1', 'gb1', 'gb2', 'gb3', 'gb4'), { gesamtbild: 'neu' });
	expect(await load(page, newer)).toMatchObject({ status: 'konflikt' });

	await page.evaluate(() => (window.__coachreport.hooks.failStillWriteAt = 3));
	expect(await resolve(page, newer, 'ersetzen')).toEqual({ error: 'UnknownError' });
	expect(await stored(page, id)).toEqual(before);

	// The hook fires once; the next attempt replaces report and stills.
	expect(await resolve(page, newer, 'ersetzen')).toEqual({ status: 'fertig', id, warnDuration: false });
	const after = await stored(page, id);
	expect(after.report?.gesamtbild).toBe('neu');
	expect(after.stills).toHaveLength(5);
	expect(after.stills).not.toContain(before.stills[0]);
});

test('loaded report keeps angelegt and geaendert from the file and has no video', async ({ page }) => {
	const id = uuid();
	const video = { dateiname: 'IMG_2041.MOV', groesse: 1000, dauer: 42 };
	const text = await fileText(page, id, stillsOn('gb1'), {
		angelegt: '2025-03-01T08:00:00.000Z', geaendert: '2025-03-02T09:30:00.000Z', video, videoVerweis: 'abc.mp4', zaehler: 7
	});
	expect(text).not.toContain('videoVerweis');
	expect(text).not.toContain('zaehler');
	expect(await load(page, text)).toEqual({ status: 'angelegt', id });
	const { report } = await stored(page, id);
	expect(report).toMatchObject({ angelegt: '2025-03-01T08:00:00.000Z', geaendert: '2025-03-02T09:30:00.000Z', videoVerweis: null, video });
});

test('replace keeps the video of the device and warns when the durations differ by more than half a second', async ({ page }) => {
	const id = uuid();
	const device = { dateiname: 'IMG_1.MOV', groesse: 2000, dauer: 30 };
	await page.evaluate(
		async ({ id, device }) => {
			const c = window.__coachreport;
			const db = await c.db();
			const r = c.testRecord(id, { videoposition: 7.5 });
			r.katalog.quelle = 'https://example.org/quelle';
			await c.createIfAbsent(db, r, []);
			await c.setVideoRef(db, id, 'v.mp4', device);
		},
		{ id, device }
	);
	const close = await fileText(page, id, stillsOn('gb1'), { gesamtbild: 'nah', videoposition: 1, video: { dateiname: 'x.MOV', groesse: 5, dauer: 30.5 } });
	expect(await resolve(page, close, 'ersetzen')).toEqual({ status: 'fertig', id, warnDuration: false });
	expect((await stored(page, id)).report).toMatchObject({ gesamtbild: 'nah', videoVerweis: 'v.mp4', video: device, videoposition: 7.5 });

	const far = await fileText(page, id, stillsOn('gb1'), { gesamtbild: 'fern', video: { dateiname: 'x.MOV', groesse: 5, dauer: 30.6 } });
	expect(await resolve(page, far, 'ersetzen')).toEqual({ status: 'fertig', id, warnDuration: true });
	expect((await stored(page, id)).report).toMatchObject({ gesamtbild: 'fern', videoVerweis: 'v.mp4', video: device });

	// Without a video on the device the file's video info stays as a search aid.
	await page.evaluate(async (id) => window.__coachreport.clearVideoRef(await window.__coachreport.db(), id), id);
	const other = { dateiname: 'y.MOV', groesse: 9, dauer: 99 };
	expect(await resolve(page, await fileText(page, id, [], { video: other }), 'ersetzen')).toEqual({ status: 'fertig', id, warnDuration: false });
	expect((await stored(page, id)).report).toMatchObject({ videoVerweis: null, video: other });
	// Both locks are free again.
	expect(await page.evaluate((id) => Promise.all([window.__coachreport.isHeld(window.__coachreport.reportLock(id)), window.__coachreport.isHeld(window.__coachreport.copyLock(id))]), id)).toEqual([false, false]);
});

test('replace creates the report anew when it is gone', async ({ page }) => {
	const id = uuid();
	const text = await fileText(page, id, stillsOn('gb1'));
	await load(page, text);
	await page.evaluate(async (id) => window.__coachreport.deleteReport(await window.__coachreport.db(), id), id);
	expect(await resolve(page, text, 'ersetzen')).toEqual({ status: 'fertig', id, warnDuration: false });
	const after = await stored(page, id);
	expect(after.report).toMatchObject({ kennung: id, videoVerweis: null });
	expect(after.stills).toHaveLength(1);
});

for (const holder of ['reportLock', 'copyLock', 'own'] as const) {
	const what = { reportLock: 'the report is open in another window', copyLock: 'a video is copied into it', own: 'this window keeps it for unsaved inputs' }[holder];
	test(`replace is refused while ${what}, a copy still works`, async ({ page }) => {
		const id = uuid();
		const text = await fileText(page, id, stillsOn('gb1'), { gesamtbild: 'alt' });
		await load(page, text);
		const before = await stored(page, id);
		await page.evaluate(
			async ({ id, holder }) => {
				const c = window.__coachreport;
				// A lock taken with holdLock directly, outside the register, plays another window.
				if (holder === 'own') await c.acquireReportLock(id);
				else await c.holdLock(c[holder](id));
			},
			{ id, holder }
		);
		const newer = await fileText(page, id, stillsOn('gb2'), { gesamtbild: 'neu' });
		expect(await resolve(page, newer, 'ersetzen')).toEqual({ status: 'gesperrt' });
		expect(await stored(page, id)).toEqual(before);

		const copy = await resolve(page, newer, 'kopie');
		if (!('status' in copy) || copy.status !== 'fertig') throw new Error(JSON.stringify(copy));
		expect(copy.id).not.toBe(id);
		expect((await stored(page, copy.id)).report?.gesamtbild).toBe('neu');
		expect(await countReports(page)).toBe(2);
	});
}

test('an input in another window after the question showed makes „Ersetzen“ ask again with the new date', async ({ context }) => {
	const [a, b] = [await context.newPage(), await context.newPage()];
	await openApp(a);
	const id = uuid();
	const old = '2025-03-02T09:30:00.000Z';
	await load(a, await fileText(a, id, stillsOn('gb1'), { fahrerin: 'Mara K.', geaendert: old }));
	const text = await fileText(a, id, stillsOn('gb2'), { fahrerin: 'Mara K.', gesamtbild: 'Aus der Datei.', geaendert: '2025-03-03T09:30:00.000Z' });
	await openApp(a);
	await chooseFile(a, text);
	const sheet = a.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
	const changed = (iso: string) =>
		a.evaluate((iso) => new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), iso);
	await expect(sheet.getByText(await changed(old))).toBeVisible();
	await expect(sheet).not.toContainText('älter');

	// The second window makes an input and leaves the report, so its lock is free again.
	await openApp(b, `/report/fahrt#${id}`);
	const coach = b.getByRole('textbox', { name: 'Coach' });
	await coach.fill('Kim L.');
	await coach.blur();
	await expect.poll(async () => (await stored(b, id)).report?.coach).toBe('Kim L.');
	await b.goto('/');
	await expect.poll(() => a.evaluate((id) => window.__coachreport.isHeld(window.__coachreport.reportLock(id)), id)).toBe(false);
	const now = (await stored(a, id)).report!;

	await sheet.getByRole('button', { name: 'Ersetzen' }).click();
	await expect(sheet.getByText(await changed(now.geaendert))).toBeVisible();
	await expect(sheet.getByText(await changed(old))).toHaveCount(0);
	// The file was newer than the report; after the input it is older, and the question says so now.
	await expect(sheet).toContainText('Die Datei ist älter als der Report auf diesem Gerät.');
	expect((await stored(a, id)).report).toMatchObject({ coach: 'Kim L.', zaehler: now.zaehler });

	// Asked again and confirmed, it replaces.
	await sheet.getByRole('button', { name: 'Ersetzen' }).click();
	await expect(a).toHaveURL(new RegExp(`/report/[a-z]+#${id}$`));
	await expect.poll(async () => (await stored(a, id)).report?.gesamtbild).toBe('Aus der Datei.');
	expect((await stored(a, id)).report?.coach).not.toBe('Kim L.');
});

test.describe('a turned tablet or a resized window changes the layout of the start page', () => {
	const PHONE = { width: 360, height: 680 };
	const PC = { width: 1440, height: 810 };
	/** Resizes and waits for the other layout; only the wide one has column heads. */
	async function resize(page: Page, size: typeof PC): Promise<void> {
		await page.setViewportSize(size);
		await expect(page.getByText('Fahrer*in, Fahraufgabe')).toHaveCount(size === PC ? 1 : 0);
	}

	for (const [name, from, to] of [['from phone to PC', PHONE, PC], ['from PC to phone', PC, PHONE]] as const) {
		test(`the question stays and „Ersetzen“ works (${name})`, async ({ page }) => {
			const id = uuid();
			await load(page, await fileText(page, id, stillsOn('gb1'), { gesamtbild: 'alt' }));
			const text = await fileText(page, id, stillsOn('gb2'), { gesamtbild: 'neu' });
			await openApp(page);
			await resize(page, from);
			await chooseFile(page, text);
			const sheet = page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
			await expect(sheet).toBeVisible();

			await resize(page, to);
			await sheet.getByRole('button', { name: 'Ersetzen' }).click();
			await expect(page).toHaveURL(new RegExp(`/report/[a-z]+#${id}$`));
			expect((await stored(page, id)).report?.gesamtbild).toBe('neu');
		});

		test(`the message, the link for all files and an open file chooser stay (${name})`, async ({ page }) => {
			const id = uuid();
			await load(page, await fileText(page, uuid(), []));
			const text = await fileText(page, id, []);
			await openApp(page);
			await resize(page, from);
			await chooseFile(page, 'kein Report');
			const message = page.getByText('Das ist keine Report-Datei von Coachreport.');
			await expect(message).toBeVisible();
			await page.evaluate(() => document.querySelector('input[accept=".txt,text/plain"]')!.dispatchEvent(new Event('cancel')));
			const all = page.getByRole('button', { name: 'Datei nicht dabei? Alle Dateien zeigen' });
			await expect(all).toBeVisible();

			const chooser = page.waitForEvent('filechooser');
			await all.click();
			const open = await chooser;
			await resize(page, to);
			await expect(message).toBeVisible();
			await expect(all).toBeVisible();
			await open.setFiles({ name: 'r.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
			await expect(page).toHaveURL(new RegExp(`/report/[a-z]+#${id}$`));
		});
	}
});
