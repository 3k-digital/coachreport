import { describe, expect, test } from 'bun:test';
import type { ReportRecord, StillRecord } from '#lib/format/types.ts';
import { baseReport } from '../rules.fixtures.ts';
import { totalUsage, usageOf } from './usage.ts';

const video = { dateiname: 'IMG_1.MOV', groesse: 1_000_000, dauer: 12 };

const record = (over: Partial<ReportRecord> = {}): ReportRecord => ({
	...baseReport({ kennung: 'r1' }),
	format: 1,
	videoVerweis: null,
	zaehler: 1,
	...over
});

const still = (kennung: string, merkmal: string, bytes: number): StillRecord => ({
	reportKennung: 'r1', kennung, merkmal, zeit: 1, breite: 960, hoehe: 540,
	jpeg: new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' })
});

const recordBytes = (r: ReportRecord) => new TextEncoder().encode(JSON.stringify(r)).length;

describe('usageOf', () => {
	test('counts the video only while the report points to it', () => {
		const withRef = record({ video, videoVerweis: 'abc.mov' });
		const removed = record({ video, videoVerweis: null });
		expect(usageOf(withRef, [])).toBe(1_000_000 + recordBytes(withRef));
		expect(usageOf(removed, [])).toBe(recordBytes(removed));
	});

	test('counts the stills of deselected features as well', () => {
		const r = record({ auswahl: ['gb1'] });
		const stills = [still('s1', 'gb1', 3000), still('s2', 'gb2', 5000)];
		expect(usageOf(r, stills)).toBe(8000 + recordBytes(r));
	});

	test('counts the whole frame a still was made of', () => {
		const r = record();
		const quelle = { bild: new Blob([new Uint8Array(9000)]), bearbeitung: { ausschnitt: { x: 0, y: 0, zoom: 1 }, markierungen: [] } };
		expect(usageOf(r, [{ ...still('s1', 'gb1', 3000), quelle }])).toBe(12_000 + recordBytes(r));
	});

	test('counts the record as JSON in bytes, not in characters', () => {
		const plain = record({ gesamtbild: 'a' });
		const umlaut = record({ gesamtbild: 'ä' });
		expect(usageOf(umlaut, []) - usageOf(plain, [])).toBe(1);
	});
});

describe('totalUsage', () => {
	test('adds up every report', () => {
		const a = { report: record({ video, videoVerweis: 'abc.mov' }), stills: [still('s1', 'gb1', 100)] };
		const b = { report: record({ kennung: 'r2' }), stills: [] };
		expect(totalUsage([a, b])).toBe(usageOf(a.report, a.stills) + usageOf(b.report, b.stills));
		expect(totalUsage([])).toBe(0);
	});
});
