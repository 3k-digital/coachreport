import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import type { ReportRecord, StillRecord } from '#lib/format/types.ts';
import { baseReport, rate, testCatalog } from '#lib/rules.fixtures.ts';
import { acquireReportLock, holdsReportLock, releaseReportLock } from '#lib/storage/locks.ts';
import { markSaved, markUnsaved } from '#lib/report/save-state.svelte.ts';
import { datumDe, formatBytes, releaseSettledLocks, rowView, storageLine, videoRows, type OverviewEntry, zeitgruppe } from './overview.ts';

const record = (over: Partial<ReportRecord> = {}): ReportRecord => ({
	...baseReport({ kennung: over.kennung ?? 'r1' }),
	format: 1,
	videoVerweis: null,
	zaehler: 1,
	...over
});

const entry = (over: Partial<ReportRecord> = {}, bytes = 10_000): OverviewEntry => ({ report: record(over), stills: [] as StillRecord[], bytes });

const INSTANCE = { name: testCatalog.name, version: testCatalog.version };
const VIDEO = { dateiname: 'IMG_1.MOV', groesse: 413_000_000, dauer: 21 };

describe('formatBytes', () => {
	test('decimal units with a German comma', () => {
		expect(formatBytes(1_400_000_000)).toBe('1,4 GB');
		expect(formatBytes(968_400_000)).toBe('968 MB');
		expect(formatBytes(4_250_000)).toBe('4,3 MB');
		expect(formatBytes(24_400)).toBe('24 kB');
		expect(formatBytes(300)).toBe('1 kB');
		expect(formatBytes(0)).toBe('0 kB');
	});
});

test('datumDe turns the ISO date around', () => {
	expect(datumDe('2026-12-14')).toBe('14.12.2026');
});

describe('rowView', () => {
	test('a report with video shows its size, the strip of the chosen features and the count', () => {
		const view = rowView(
			entry({ fahrerin: 'Mara K.', fahraufgabe: 'Kurzschwung', videoVerweis: 'v.mp4', video: VIDEO, auswahl: ['gb1', 'gb3', 'gb4'], bewertungen: rate({ gb1: 'gruen', gb4: 'rot', gb2: 'gelb' }) }, 413_020_000),
			INSTANCE
		);
		expect(view).toMatchObject({
			id: 'r1',
			fahrerin: 'Mara K.',
			namenlos: false,
			fahraufgabe: 'Kurzschwung',
			disziplin: 'Ski',
			datum: '14.12.2026',
			speicher: '413 MB',
			levels: ['gruen', null, 'rot'],
			bewertet: 2,
			gewaehlt: 3,
			katalog: null
		});
	});

	test('without a name, without a video, and with a video that is missing', () => {
		expect(rowView(entry(), INSTANCE)).toMatchObject({ fahrerin: 'Ohne Namen', namenlos: true, speicher: 'kein Video' });
		expect(rowView(entry({ video: VIDEO }), INSTANCE).speicher).toBe('Video fehlt');
	});

	test('names the catalog of the report only where it differs from the instance (spec 3.2)', () => {
		expect(rowView(entry(), { name: 'Test', version: 2 }).katalog).toBe('Katalog „Test“, Version 1');
		expect(rowView(entry(), { name: 'Anderer', version: 1 }).katalog).toBe('Katalog „Test“, Version 1');
	});
});

test('storageLine sums the bytes of the reports', () => {
	expect(storageLine([entry({}, 1_000_000_000), entry({ kennung: 'r2' }, 400_000_000)])).toBe('1,4 GB belegt');
});

test('videoRows lists only reports that point to a video, the largest first', () => {
	const rows = videoRows([
		entry({ kennung: 'a', videoVerweis: 'a.mp4', video: { ...VIDEO, groesse: 5_000_000 } }),
		entry({ kennung: 'b' }),
		entry({ kennung: 'c', video: VIDEO }),
		entry({ kennung: 'd', fahrerin: 'Jonas T.', videoVerweis: 'd.mp4', video: { ...VIDEO, groesse: 968_000_000 } })
	]);
	expect(rows.map((r) => r.id)).toEqual(['d', 'a']);
	expect(rows[0]).toMatchObject({ fahrerin: 'Jonas T.', datum: '14.12.2026', video: '968 MB' });
});

describe('releaseSettledLocks (ticket 86)', () => {
	// happy-dom has no Web Locks; this stand-in grants every lock at once and frees it on release.
	const original = Object.getOwnPropertyDescriptor(navigator, 'locks');
	beforeAll(() => {
		Object.defineProperty(navigator, 'locks', {
			configurable: true,
			value: { request: (_name: string, _opts: unknown, cb: (lock: object) => unknown) => Promise.resolve(cb({})) }
		});
	});
	afterAll(() => {
		if (original) Object.defineProperty(navigator, 'locks', original);
		else delete (navigator as { locks?: unknown }).locks;
	});
	beforeEach(() => {
		for (const id of ['r1', 'r2']) {
			releaseReportLock(id);
			markSaved(id);
		}
	});

	test('the overview lets go of report locks, but keeps the one with unsaved input', async () => {
		expect(await acquireReportLock('r1')).toBe(true);
		expect(await acquireReportLock('r2')).toBe(true);
		markUnsaved('r2', new Map([['fahrerin', { label: 'Fahrer*in', text: 'Mara' }]]), true);
		releaseSettledLocks();
		expect(holdsReportLock('r1')).toBe(false);
		expect(holdsReportLock('r2')).toBe(true);
	});

	test('the report this window opened meanwhile keeps its lock', async () => {
		expect(await acquireReportLock('r1')).toBe(true);
		expect(await acquireReportLock('r2')).toBe(true);
		releaseSettledLocks('r2');
		expect(holdsReportLock('r1')).toBe(false);
		expect(holdsReportLock('r2')).toBe(true);
	});
});

test('a report stands below the week or the month of its last change', () => {
	// A Wednesday.
	const heute = new Date(2026, 11, 30, 12);
	const at = (...[y, m, d]: [number, number, number]) => zeitgruppe(new Date(y, m, d, 10).toISOString(), heute);
	expect(at(2026, 11, 30)).toBe('Diese Woche');
	expect(at(2026, 11, 28)).toBe('Diese Woche');
	expect(at(2026, 11, 27)).toBe('Letzte Woche');
	expect(at(2026, 11, 21)).toBe('Letzte Woche');
	expect(at(2026, 11, 20)).toBe('Früher im Dezember');
	expect(at(2026, 10, 30)).toBe('November');
	expect(at(2025, 11, 30)).toBe('Dezember 2025');
	// On a Sunday the week began six days ago.
	expect(zeitgruppe(new Date(2026, 11, 21, 10).toISOString(), new Date(2026, 11, 27, 12))).toBe('Diese Woche');
});
