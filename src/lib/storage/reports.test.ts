import { beforeEach, describe, expect, test } from 'bun:test';
import type { VideoInfo } from '#lib/format/types.ts';
import { baseReport } from '../rules.fixtures.ts';
import { openDb } from './db.ts';
import {
	clearVideoRef, createIfAbsent, deleteReport, getReport, listReports, replaceReport, saveReport, setVideoRef
} from './reports.ts';
import { addStill, deleteStill, listStills, replaceStill } from './stills.ts';
import { getPrefs, setPrefs } from './settings.ts';
import { freshIndexedDb, still } from './testing.ts';

const info: VideoInfo = { dateiname: 'IMG.MOV', groesse: 10, dauer: 4 };
let db: IDBDatabase;

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
});

const record = (kennung = 'r1', over = {}) =>
	({ ...baseReport({ kennung }), format: 1 as const, videoVerweis: null, zaehler: 0, ...over });

describe('reports', () => {
	test('save increments the device counter and keeps format 1', async () => {
		await createIfAbsent(db, record(), []);
		const a = await saveReport(db, baseReport({ kennung: 'r1', gesamtbild: 'x' }));
		const b = await saveReport(db, baseReport({ kennung: 'r1', gesamtbild: 'y' }));
		expect([a.zaehler, b.zaehler]).toEqual([1, 2]);
		expect(b.format).toBe(1);
		expect((await getReport(db, 'r1'))?.gesamtbild).toBe('y');
	});

	test('save keeps geaendert unless touch is requested, and keeps the video reference', async () => {
		await createIfAbsent(db, record('r1', { videoVerweis: 'abc.mp4' }), []);
		const plain = await saveReport(db, baseReport({ kennung: 'r1' }));
		expect(plain.geaendert).toBe('2026-12-14T09:00:00.000Z');
		expect(plain.videoVerweis).toBe('abc.mp4');
		const touched = await saveReport(db, baseReport({ kennung: 'r1' }), { touch: true });
		expect(touched.geaendert).not.toBe('2026-12-14T09:00:00.000Z');
		expect(new Date(touched.geaendert).toString()).not.toBe('Invalid Date');
	});

	test('save keeps the stored video pair over a stale video in the caller', async () => {
		await createIfAbsent(db, record('r1'), []);
		await setVideoRef(db, 'r1', 'a.mp4', info);
		const saved = await saveReport(db, baseReport({ kennung: 'r1', video: null, gesamtbild: 'x' }));
		expect([saved.video, saved.videoVerweis]).toEqual([info, 'a.mp4']);
		const stored = await getReport(db, 'r1');
		expect([stored?.video, stored?.videoVerweis, stored?.gesamtbild]).toEqual([info, 'a.mp4', 'x']);
	});

	test('save of a missing report starts the counter at 1 with no video reference', async () => {
		const r = await saveReport(db, baseReport({ kennung: 'neu' }));
		expect([r.zaehler, r.videoVerweis]).toEqual([1, null]);
	});

	test('setVideoRef stores reference and info and counts as a save', async () => {
		await createIfAbsent(db, record('r1', { zaehler: 4 }), []);
		expect(await setVideoRef(db, 'r1', 'a.mp4', info)).toBe('gesetzt');
		const r = await getReport(db, 'r1');
		expect([r?.videoVerweis, r?.video, r?.zaehler]).toEqual(['a.mp4', info, 5]);
	});

	test('setVideoRef does not resurrect a deleted report', async () => {
		await createIfAbsent(db, record(), []);
		await deleteReport(db, 'r1');
		expect(await setVideoRef(db, 'r1', 'a.mp4', info)).toBe('report-fehlt');
		expect(await getReport(db, 'r1')).toBeUndefined();
	});

	test('clearVideoRef clears the reference, keeps the info, counts as a save, and ignores a missing report', async () => {
		await createIfAbsent(db, record('r1', { videoVerweis: 'a.mp4', video: info, zaehler: 2 }), []);
		await clearVideoRef(db, 'r1');
		const r = await getReport(db, 'r1');
		expect([r?.videoVerweis, r?.video, r?.zaehler]).toEqual([null, info, 3]);
		await clearVideoRef(db, 'missing');
		expect(await getReport(db, 'missing')).toBeUndefined();
	});

	test('clearVideoRef with onlyIf drops only that reference and keeps the info', async () => {
		await createIfAbsent(db, record('r1', { videoVerweis: 'neu.mp4', video: info }), []);
		await clearVideoRef(db, 'r1', { onlyIf: 'alt.mp4' });
		let r = await getReport(db, 'r1');
		// Nothing written: the counter stays.
		expect([r?.videoVerweis, r?.zaehler]).toEqual(['neu.mp4', 0]);
		await clearVideoRef(db, 'r1', { onlyIf: 'neu.mp4' });
		r = await getReport(db, 'r1');
		expect([r?.videoVerweis, r?.video, r?.zaehler]).toEqual([null, info, 1]);
	});

	test('createIfAbsent does not overwrite', async () => {
		expect(await createIfAbsent(db, record('r1', { gesamtbild: 'alt' }), [still('r1', 's1')])).toBe('angelegt');
		expect(await createIfAbsent(db, record('r1', { gesamtbild: 'neu' }), [still('r1', 's2')])).toBe('vorhanden');
		expect((await getReport(db, 'r1'))?.gesamtbild).toBe('alt');
		expect((await listStills(db, 'r1')).map((s) => s.kennung)).toEqual(['s1']);
	});

	test('same still ID in two reports is fine', async () => {
		await createIfAbsent(db, record('r1'), [still('r1', 's1')]);
		await createIfAbsent(db, record('r2'), [still('r2', 's1')]);
		expect((await listStills(db, 'r1')).length).toBe(1);
		expect((await listStills(db, 'r2')).length).toBe(1);
		await deleteStill(db, 'r1', 's1');
		expect((await listStills(db, 'r1')).length).toBe(0);
		expect((await listStills(db, 'r2')).length).toBe(1);
	});

	test('stills keep their blob', async () => {
		await addStill(db, still('r1', 's1'));
		const [s] = await listStills(db, 'r1');
		expect(await s.jpeg.text()).toBe('s1');
	});

	test('replaceStill puts the edited still in the place of the old one, or leaves that', async () => {
		await createIfAbsent(db, record('r1'), [still('r1', 'a'), still('r1', 'b')]);
		await replaceStill(db, 'a', still('r1', 'c'));
		expect((await listStills(db, 'r1')).map((s) => s.kennung)).toEqual(['b', 'c']);
		await expect(replaceStill(db, 'b', still('r1', 'c'))).rejects.toThrow();
		expect((await listStills(db, 'r1')).map((s) => s.kennung)).toEqual(['b', 'c']);
	});

	test('deleteReport removes the stills of that report only', async () => {
		await createIfAbsent(db, record('r1'), [still('r1', 's1')]);
		await createIfAbsent(db, record('r2'), [still('r2', 's1')]);
		await deleteReport(db, 'r1');
		expect(await listStills(db, 'r1')).toEqual([]);
		expect((await listStills(db, 'r2')).length).toBe(1);
		expect((await listReports(db)).map((r) => r.kennung)).toEqual(['r2']);
	});

	test('replaceReport swaps report and stills', async () => {
		await createIfAbsent(db, record('r1', { gesamtbild: 'alt' }), [still('r1', 'a')]);
		await replaceReport(db, record('r1', { gesamtbild: 'neu' }), [still('r1', 'b'), still('r1', 'c')]);
		expect((await getReport(db, 'r1'))?.gesamtbild).toBe('neu');
		expect((await listStills(db, 'r1')).map((s) => s.kennung)).toEqual(['b', 'c']);
	});

	test('replaceReport counts on from the stored counter, not the caller', async () => {
		await createIfAbsent(db, record('r1', { zaehler: 7 }), []);
		await replaceReport(db, record('r1', { zaehler: 2 }), []);
		expect((await getReport(db, 'r1'))?.zaehler).toBe(8);
		await replaceReport(db, record('neu', { zaehler: 5 }), []);
		expect((await getReport(db, 'neu'))?.zaehler).toBe(1);
	});

	test('replaceReport writes report and stills in one transaction', async () => {
		await createIfAbsent(db, record('r1', { gesamtbild: 'alt' }), [still('r1', 'a')]);
		const promise = replaceReport(db, record('r1', { gesamtbild: 'neu' }), [still('r1', 'b'), still('r1', 'c'), still('r1', 'b')]);
		expect(promise).rejects.toMatchObject({ name: 'ConstraintError' });
		await promise.catch(() => {});
		expect((await getReport(db, 'r1'))?.gesamtbild).toBe('alt');
		expect((await listStills(db, 'r1')).map((s) => s.kennung)).toEqual(['a']);
	});
});

describe('settings', () => {
	test('prefs round-trip and start empty', async () => {
		expect(await getPrefs(db)).toEqual({});
		await setPrefs(db, { disziplin: 'Ski', fahraufgabe: 'Slalom' });
		expect(await getPrefs(db)).toEqual({ disziplin: 'Ski', fahraufgabe: 'Slalom' });
		await setPrefs(db, { fahraufgabe: 'Riesen' });
		expect(await getPrefs(db)).toEqual({ disziplin: 'Ski', fahraufgabe: 'Riesen' });
	});
});
