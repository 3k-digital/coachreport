import type { Ampel, Catalog, ReportData } from '#lib/format/types.ts';

const f = (s: string) => ({ fassung: s, kurz: s, fehler: s });
const none = { fassung: '', kurz: '', fehler: '' };

export const testCatalog: Catalog = {
	name: 'Test', version: 1, urheber: 'u', einrichtung: 'e', jahr: 2026,
	lizenz: { name: 'l', link: 'https://example.org' }, quelle: 'q',
	disziplinen: [{ name: 'Ski', schluessel: 'Ski' }, { name: 'Snowboard', schluessel: 'Snowboard' }],
	merkmale: [
		{ id: 'gb1', gruppe: 'G', fassungen: { Ski: f('a1'), Snowboard: f('b1') } },
		{ id: 'gb2', gruppe: 'G', fassungen: { Ski: f('a2'), Snowboard: none } },
		{ id: 'gb3', gruppe: 'G', fassungen: { Ski: f('a3'), Snowboard: f('b3') } },
		{ id: 'gb4', gruppe: 'G', fassungen: { Ski: f('a4'), Snowboard: f('b4') } }
	]
};

export function baseReport(over: Partial<ReportData> = {}): ReportData {
	return {
		kennung: 'k', angelegt: '2026-12-14T09:00:00.000Z', geaendert: '2026-12-14T09:00:00.000Z',
		fahrerin: '', coach: '', datum: '2026-12-14', disziplin: 'Ski', fahraufgabe: '', gesamtbild: '',
		auswahl: ['gb1', 'gb2', 'gb3', 'gb4'], bewertungen: [], rangfolge: [], korrekturmassnahmen: [],
		videoposition: 0, video: null, katalog: structuredClone(testCatalog), ...over
	};
}

export function rate(ids: Record<string, Ampel | null>, hinweis = 'h'): ReportData['bewertungen'] {
	return Object.entries(ids).map(([merkmal, ampel]) => ({ merkmal, ampel, hinweis: `${hinweis}-${merkmal}` }));
}
