import { beforeEach, describe, expect, test } from 'bun:test';
import type { ReportFile, ReportRecord } from '#lib/format/types.ts';
import { openDb } from '#lib/storage/db.ts';
import { createIfAbsent, getReport, listReports } from '#lib/storage/reports.ts';
import { addStill, listStills } from '#lib/storage/stills.ts';
import { freshIndexedDb, still } from '#lib/storage/testing.ts';
import { makeReportFile } from '../../../tests/fixtures/report-file.ts';
import { importReport, resolveConflict } from './import.ts';

let db: IDBDatabase;

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
});

const stored = (f: ReportFile, over: Partial<ReportRecord> = {}): ReportRecord =>
	({ ...structuredClone(f.report), format: 1, videoVerweis: null, zaehler: 3, ...over });

/** A database whose every transaction fails at once with `name`. */
const failingDb = (name: string) =>
	({ transaction: () => { throw new DOMException('simulated', name); } }) as unknown as IDBDatabase;

describe('importReport', () => {
	test('unknown ID: creates report and stills, keeps the dates from the file, no video reference', async () => {
		const f: ReportFile = makeReportFile();
		const result = await importReport(db, f);
		expect(result).toEqual({ status: 'angelegt', id: f.report.kennung });
		const r = await getReport(db, f.report.kennung);
		expect(r).toMatchObject({ angelegt: f.report.angelegt, geaendert: f.report.geaendert, videoVerweis: null, format: 1 });
		expect(r?.video).toEqual(f.report.video);
		const stills = await listStills(db, f.report.kennung);
		expect(stills.map((s) => s.kennung).sort()).toEqual(f.standbilder.map((s) => s.kennung).sort());
		const first = stills.find((s) => s.kennung === f.standbilder[0].kennung)!;
		expect(first).toMatchObject({ reportKennung: f.report.kennung, merkmal: f.standbilder[0].merkmal, zeit: 3.2, breite: 960, hoehe: 540 });
		expect(first.jpeg.type).toBe('image/jpeg');
		expect(Buffer.from(await first.jpeg.arrayBuffer()).toString('base64')).toBe(f.standbilder[0].jpeg);
	});

	test('known ID: conflict with both versions, nothing written', async () => {
		const f: ReportFile = makeReportFile();
		const device = stored(f, { geaendert: '2026-12-14T09:10:00.000Z', fahrerin: 'Gerät' });
		await createIfAbsent(db, device, []);
		const result = await importReport(db, f);
		expect(result).toEqual({ status: 'konflikt', vorhanden: device, datei: f.report, aelter: false });
		expect((await getReport(db, f.report.kennung))?.fahrerin).toBe('Gerät');
		expect(await listStills(db, f.report.kennung)).toEqual([]);
	});

	test('a file older than the report on the device says so', async () => {
		const f: ReportFile = makeReportFile();
		await createIfAbsent(db, stored(f, { geaendert: '2026-12-15T00:00:00.000Z' }), []);
		const result = await importReport(db, f);
		expect(result.status === 'konflikt' && result.aelter).toBe(true);
	});

	test('a still ID that another report already uses does not matter', async () => {
		const f: ReportFile = makeReportFile();
		await createIfAbsent(db, stored(makeReportFile()), []);
		const otherId = (await listReports(db))[0].kennung;
		await addStill(db, still(otherId, f.standbilder[0].kennung));
		expect((await importReport(db, f)).status).toBe('angelegt');
		expect((await listStills(db, otherId)).map((s) => s.kennung)).toEqual([f.standbilder[0].kennung]);
		expect(await listStills(db, f.report.kennung)).toHaveLength(2);
	});

	test('full storage gives voll, other errors reach the caller', async () => {
		expect(await importReport(failingDb('QuotaExceededError'), makeReportFile())).toEqual({ status: 'voll' });
		await expect(importReport(failingDb('UnknownError'), makeReportFile())).rejects.toMatchObject({ name: 'UnknownError' });
	});
});

describe('resolveConflict: kopie', () => {
	test('a copy gets a new ID, keeps the still IDs and leaves the existing report alone', async () => {
		const f: ReportFile = makeReportFile();
		const device = stored(f, { fahrerin: 'Gerät' });
		await createIfAbsent(db, device, []);
		const result = await resolveConflict(db, f, 'kopie', 3);
		if (result.status !== 'fertig') throw new Error(result.status);
		expect(result.id).not.toBe(f.report.kennung);
		expect(result.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
		expect(result.warnDuration).toBe(false);
		const copy = await getReport(db, result.id);
		expect(copy).toMatchObject({ kennung: result.id, fahrerin: f.report.fahrerin, angelegt: f.report.angelegt, geaendert: f.report.geaendert, videoVerweis: null });
		const stills = await listStills(db, result.id);
		expect(stills.map((s) => s.kennung).sort()).toEqual(f.standbilder.map((s) => s.kennung).sort());
		expect(stills.every((s) => s.reportKennung === result.id)).toBe(true);
		expect(await getReport(db, f.report.kennung)).toEqual(device);
		expect(f.report.kennung).not.toBe(result.id); // the parsed file stays as it was
	});

	test('full storage gives voll', async () => {
		expect(await resolveConflict(failingDb('QuotaExceededError'), makeReportFile(), 'kopie', 0)).toEqual({ status: 'voll' });
	});
});
