import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseCatalog } from '#lib/catalog/parse.ts';
import type { ReportData } from '#lib/format/types.ts';
import { newReport } from '#lib/rules.ts';
import { formatDauer, formatZeit, forward, reportIdFromHash, resumeHref, resumeStation, stationHref, STATIONS, stationStatus } from './route.ts';

const catalog = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
const ID = '0b6c3c1e-5d2a-4f7e-9a1b-2c3d4e5f6a7b';

function report(over: Partial<ReportData> = {}): ReportData {
	return { ...(newReport(catalog, { disziplin: 'Ski' }, new Date('2026-12-14T10:00:00Z'), () => ID) as ReportData), ...over };
}

describe('addresses (spec 6.9)', () => {
	test('the ID lives in the fragment only', () => {
		for (const station of STATIONS) {
			const url = new URL(stationHref(station.key, ID), 'https://example.org');
			expect(url.pathname).toBe(`/report/${station.key}`);
			expect(url.search).toBe('');
			expect(url.hash).toBe(`#${ID}`);
			expect(url.pathname).not.toContain(ID);
		}
	});

	test('reportIdFromHash reads what stationHref wrote', () => {
		expect(reportIdFromHash(new URL(stationHref('fahrt', ID), 'https://example.org').hash)).toBe(ID);
		expect(reportIdFromHash(`#${ID}`)).toBe(ID);
		expect(reportIdFromHash('#r1')).toBe('r1');
	});

	test('an empty or broken fragment has no ID', () => {
		expect(reportIdFromHash('')).toBeNull();
		expect(reportIdFromHash('#')).toBeNull();
		expect(reportIdFromHash('#  ')).toBeNull();
		expect(reportIdFromHash('#%E0%A4%A')).toBeNull();
	});

	test('an ID with characters outside a URL fragment survives the round trip', () => {
		const odd = 'a b#c';
		expect(reportIdFromHash(new URL(stationHref('fazit', odd), 'https://example.org').hash)).toBe(odd);
	});
});

describe('stations (spec 2, 6.1)', () => {
	test('four stations in their order and with their names', () => {
		expect(STATIONS.map((s) => s.name)).toEqual(['Fahrt', 'Bewerten', 'Fazit', 'Teilen']);
	});

	test('the state of each station', () => {
		expect(stationStatus(report(), { ohne: 'Kein Video', dauer: 0 })).toEqual({
			fahrt: 'Name fehlt',
			bewerten: '0 von 17',
			fazit: 'leer',
			teilen: 'PDF, Datei'
		});
		const worked = report({
			fahrerin: 'Mara K.',
			auswahl: ['gb1', 'gb2', 'gb3'],
			bewertungen: [
				{ merkmal: 'gb1', ampel: 'rot', hinweis: '' },
				{ merkmal: 'gb2', ampel: 'gelb', hinweis: '' },
				{ merkmal: 'gb4', ampel: 'rot', hinweis: '' }
			],
			rangfolge: ['gb1', 'gb2']
		});
		expect(stationStatus(worked, { ohne: null, dauer: 21.3 })).toEqual({ fahrt: 'Video 0:21', bewerten: '2 von 3', fazit: '2 Fehler', teilen: 'PDF, Datei' });
	});

	test('„Fahrt“ says of a missing video what the stage says', () => {
		const fahrt = (ohne: string) => stationStatus(report({ fahrerin: 'Mara K.' }), { ohne, dauer: 21 }).fahrt;
		expect(fahrt('Kein Video')).toBe('kein Video');
		expect(fahrt('Video fehlt')).toBe('Video fehlt');
		expect(fahrt('Video entfernt')).toBe('Video entfernt');
		expect(fahrt('Video lässt sich nicht abspielen')).toBe('Video lässt sich nicht abspielen');
	});
});

/** A report with `selected` features chosen, all without it, the first ones rated red and ranked. */
function worked({ selected, rated = 0, ranked = 0 }: { selected?: number; rated?: number; ranked?: number }): ReportData {
	const all = report().auswahl;
	return report({
		auswahl: all.slice(0, selected ?? all.length),
		bewertungen: all.slice(0, rated).map((merkmal) => ({ merkmal, ampel: 'rot' as const, hinweis: '' })),
		rangfolge: all.slice(0, ranked)
	});
}
const allRated = worked({ rated: 17 });

test('resumeHref: open features, then the verdict, then share (spec 2, 5.1)', () => {
	expect(resumeHref(worked({ rated: 3 }))).toBe(`/report/bewerten#${ID}`);
	expect(resumeHref(allRated)).toBe(`/report/fazit#${ID}`);
	expect(resumeHref(worked({ rated: 17, ranked: 1 }))).toBe(`/report/teilen#${ID}`);
	expect(resumeHref(worked({ selected: 0 }))).toBe(`/report/bewerten#${ID}`);
	expect(resumeStation(allRated)).toBe('fazit');
});

test('old addresses lead to their station and half (spec 6.1)', () => {
	expect(forward('angaben', null)).toEqual({ station: 'fahrt', haelfte: 1 });
	expect(forward('gesamtbild', null)).toEqual({ station: 'fahrt', haelfte: 2 });
	expect(forward('merkmale', null)).toEqual({ station: 'bewerten', haelfte: 1 });
	expect(forward('fehler', null)).toEqual({ station: 'fazit', haelfte: 1 });
	expect(forward('korrekturmassnahmen', null)).toEqual({ station: 'fazit', haelfte: 2 });
	expect(forward('weitergeben', null)).toEqual({ station: 'teilen', haelfte: 1 });
	expect(forward('report', allRated)).toEqual({ station: 'fazit', haelfte: 1 });
});

test('formatDauer rounds to whole seconds as m:ss', () => {
	expect(formatDauer(2.04)).toBe('0:02');
	expect(formatDauer(20.97)).toBe('0:21');
	expect(formatDauer(59.6)).toBe('1:00');
	expect(formatDauer(754)).toBe('12:34');
});

test('formatZeit shows hundredths', () => {
	expect([0, 6.824, 59.999, 66.82].map(formatZeit)).toEqual(['0,00', '6,82', '1:00,00', '1:06,82']);
	expect(formatZeit(754.256)).toBe('12:34,26');
	expect(formatZeit(Number.NaN)).toBe('0,00');
});
