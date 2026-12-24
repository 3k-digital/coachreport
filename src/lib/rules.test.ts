import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Ampel, ReportData } from '#lib/format/types.ts';
import { baseReport, rate, testCatalog } from './rules.fixtures.ts';
import {
	applyRankingRules, counts, inDiscipline, missingOnSwitch, newReport, rankable, rankingEmptyState,
	rated, selected, todayLocal
} from './rules.ts';

const setSelected = (r: ReportData, id: string, on: boolean): ReportData => ({
	...r, auswahl: on ? [...r.auswahl, id] : r.auswahl.filter((x) => x !== id)
});
const setAmpel = (r: ReportData, id: string, ampel: Ampel | null): ReportData => ({
	...r, bewertungen: r.bewertungen.map((b) => (b.merkmal === id ? { ...b, ampel } : b))
});
const reportWithRanking = (ids: string[]) =>
	baseReport({ bewertungen: rate({ gb1: 'rot', gb2: 'orange', gb3: 'gelb', gb4: 'gruen' }), rangfolge: ids });
const allGreen = () => baseReport({ bewertungen: rate({ gb1: 'gruen', gb3: 'gruen' }) });
const unrated = () => baseReport();
const uuid = () => 'uuid-1';
const now = new Date(2026, 11, 14, 10);

describe('selectors', () => {
	test('inDiscipline keeps catalog order and skips empty wording', () => {
		expect(inDiscipline(baseReport({ disziplin: 'Snowboard' })).map((m) => m.id)).toEqual(['gb1', 'gb3', 'gb4']);
		expect(inDiscipline(baseReport()).map((m) => m.id)).toEqual(['gb1', 'gb2', 'gb3', 'gb4']);
	});
	test('selected and rated respect selection, discipline and light', () => {
		const r = baseReport({ auswahl: ['gb1', 'gb2', 'gb3'], disziplin: 'Snowboard', bewertungen: rate({ gb1: 'rot', gb2: 'rot', gb3: null, gb4: 'gelb' }) });
		expect(selected(r).map((m) => m.id)).toEqual(['gb1', 'gb3']);
		expect(rated(r).map((m) => m.id)).toEqual(['gb1']);
	});
	test('rankable needs all four conditions', () => {
		const r = reportWithRanking([]);
		expect(rankable(r, 'gb1')).toBe(true);
		expect(rankable(r, 'gb4')).toBe(false);
		expect(rankable(setSelected(r, 'gb1', false), 'gb1')).toBe(false);
		expect(rankable(setAmpel(r, 'gb1', null), 'gb1')).toBe(false);
		expect(rankable({ ...r, disziplin: 'Snowboard' }, 'gb2')).toBe(false);
		expect(rankable(r, 'unknown')).toBe(false);
	});
});

describe('ranking rules', () => {
	test.each([
		['deselect', (r: ReportData) => setSelected(r, 'gb2', false), { gewaehlt: 3, bewertet: 3, offen: 0 }],
		['clear light', (r: ReportData) => setAmpel(r, 'gb2', null), { gewaehlt: 4, bewertet: 3, offen: 1 }],
		['set to green', (r: ReportData) => setAmpel(r, 'gb2', 'gruen'), { gewaehlt: 4, bewertet: 4, offen: 0 }],
		['switch to a discipline without the feature', (r: ReportData) => ({ ...r, disziplin: 'Snowboard' }), { gewaehlt: 3, bewertet: 3, offen: 0 }]
	])('%s drops the error from the ranking and counts stay right', (_, change, expectedCounts) => {
		const before = reportWithRanking(['gb1', 'gb2', 'gb3']);
		const { report, dropped } = applyRankingRules(change(before));
		expect(dropped).toEqual(['gb2']);
		expect(report.rangfolge).toEqual(['gb1', 'gb3']);
		expect(counts(report)).toEqual(expectedCounts);
	});
	test('nothing dropped keeps the same ranking', () => {
		const r = reportWithRanking(['gb3', 'gb1']);
		const out = applyRankingRules(r);
		expect(out.dropped).toEqual([]);
		expect(out.report.rangfolge).toEqual(['gb3', 'gb1']);
	});
	test('an id missing from the catalog is dropped', () => {
		const { report, dropped } = applyRankingRules(reportWithRanking(['gb1', 'zz9', 'gb3']));
		expect(dropped).toEqual(['zz9']);
		expect(report.rangfolge).toEqual(['gb1', 'gb3']);
	});
	test('deselect and reselect brings light and hint back', () => {
		const before = reportWithRanking(['gb1', 'gb2']);
		const off = applyRankingRules(setSelected(before, 'gb2', false)).report;
		const on = setSelected(off, 'gb2', true);
		expect(on.bewertungen.find((b) => b.merkmal === 'gb2')).toEqual({ merkmal: 'gb2', ampel: 'orange', hinweis: 'h-gb2' });
		expect(rated(on).map((m) => m.id)).toContain('gb2');
	});
	test('dropped error does not come back on its own', () => {
		const dropped = applyRankingRules(setAmpel(reportWithRanking(['gb1', 'gb2']), 'gb2', 'gruen')).report;
		const red = applyRankingRules(setAmpel(dropped, 'gb2', 'rot')).report;
		expect(red.rangfolge).toEqual(['gb1']);
	});
	test('discipline switch keeps hidden data', () => {
		const sb = applyRankingRules({ ...reportWithRanking(['gb2']), disziplin: 'Snowboard' }).report;
		expect(sb.bewertungen.length).toBe(4);
		expect(sb.auswahl).toContain('gb2');
	});
});

describe('empty state', () => {
	test('empty state with only green ratings', () => { expect(rankingEmptyState(allGreen())).toBe('alle-gruen'); });
	test('empty state without ratings', () => { expect(rankingEmptyState(unrated())).toBe('keine-bewertung'); });
	test('ratings hidden by deselection do not count', () => {
		const r = baseReport({ auswahl: ['gb1'], bewertungen: rate({ gb2: 'rot' }) });
		expect(rankingEmptyState(r)).toBe('keine-bewertung');
	});
	test('some non-green rating gives null', () => { expect(rankingEmptyState(reportWithRanking([]))).toBeNull(); });
});

describe('missingOnSwitch', () => {
	test('lists selected or rated features absent in the target discipline', () => {
		expect(missingOnSwitch(baseReport(), 'Snowboard')).toEqual(['gb2']);
	});
	test('a rated but deselected feature still counts', () => {
		const r = baseReport({ auswahl: ['gb1'], bewertungen: rate({ gb2: 'rot' }) });
		expect(missingOnSwitch(r, 'Snowboard')).toEqual(['gb2']);
	});
	test('neither selected nor rated is not listed, nor a feature with light null only', () => {
		const r = baseReport({ auswahl: ['gb1'], bewertungen: rate({ gb2: null }) });
		expect(missingOnSwitch(r, 'Snowboard')).toEqual([]);
	});
});

describe('newReport', () => {
	const catalog = testCatalog;
	test('first report needs a discipline', () => { expect(newReport(catalog, {}, now, uuid)).toEqual({ needsDiscipline: true }); });
	test('vanished last discipline counts as first report', () => { expect(newReport(catalog, { disziplin: 'Telemark' }, now, uuid)).toEqual({ needsDiscipline: true }); });
	test('an inherited property name is no discipline', () => { expect(newReport(catalog, { disziplin: 'constructor' }, now, uuid)).toEqual({ needsDiscipline: true }); });
	test('new report starts with all features of the discipline selected and today', () => {
		const r = newReport(catalog, { disziplin: 'Snowboard', fahraufgabe: 'S5' }, new Date(2026, 11, 14, 10), uuid) as ReportData;
		expect(r.auswahl).toEqual(inDiscipline(r).map((m) => m.id));
		expect(r.auswahl).toEqual(['gb1', 'gb3', 'gb4']);
		expect(r.datum).toBe('2026-12-14');
		expect(r.fahraufgabe).toBe('S5');
		expect([r.fahrerin, r.coach, r.gesamtbild, r.rangfolge.length, r.korrekturmassnahmen.length, r.bewertungen.length]).toEqual(['', '', '', 0, 0, 0]);
	});
	test('other initial values and a deep catalog copy', () => {
		const r = newReport(catalog, { disziplin: 'Ski' }, now, uuid) as ReportData;
		expect(r.kennung).toBe('uuid-1');
		expect(r.angelegt).toBe(now.toISOString());
		expect(r.geaendert).toBe(now.toISOString());
		expect(r.fahraufgabe).toBe('');
		expect([r.videoposition, r.video]).toEqual([0, null]);
		expect(r.katalog).toEqual(catalog);
		expect(r.katalog).not.toBe(catalog);
		expect(r.katalog.merkmale[0]).not.toBe(catalog.merkmale[0]);
	});
});

describe('todayLocal', () => {
	// bun test runs in UTC; pin a zone ahead of UTC so a UTC-based implementation fails after local midnight
	const oldTz = process.env.TZ;
	beforeAll(() => { process.env.TZ = 'Europe/Berlin'; });
	afterAll(() => { if (oldTz === undefined) delete process.env.TZ; else process.env.TZ = oldTz; });
	test('today is the local day shortly before midnight', () => {
		expect(todayLocal(new Date(2026, 11, 14, 23, 50))).toBe('2026-12-14');
	});
	test('today is the local day shortly after midnight', () => {
		expect(todayLocal(new Date(2026, 11, 14, 0, 30))).toBe('2026-12-14');
	});
	test('todayLocal pads month and day', () => {
		expect(todayLocal(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
	});
});
