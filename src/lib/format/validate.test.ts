import { describe, expect, test } from 'bun:test';
import {
	base64OfBytes, fiftyOneStillsOverManyFeatures, makeReportFile, rankGreen, still, threeStillsOn,
	type MutableFile
} from '../../../tests/fixtures/report-file.ts';
import { isFormatDate, validateReportData, validateReportFile } from './validate.ts';

const ok = () => makeReportFile();
type Mut = (f: MutableFile) => void;

function expectKaputt(f: unknown, detail?: RegExp) {
	const r = validateReportFile(f);
	expect(r).toMatchObject({ ok: false, reason: 'kaputt' });
	if (detail && !r.ok) expect(r.detail).toMatch(detail);
}

describe('validateReportFile', () => {
	test('valid file passes', () => expect(validateReportFile(ok()).ok).toBe(true));
	test('returns the same value on success', () => {
		const f = ok();
		const r = validateReportFile(f);
		expect(r.ok && r.value).toBe(f);
	});

	test.each<[string, Mut]>([
		['too long text', (f) => { f.report.fahrerin = 'x'.repeat(81); }],
		['21st line break in gesamtbild', (f) => { f.report.gesamtbild = 'a\n'.repeat(21); }],
		['9th line break in hinweis', (f) => { f.report.bewertungen[0].hinweis = 'a\n'.repeat(9); }],
		['line break in fahraufgabe', (f) => { f.report.fahraufgabe = 'a\nb'; }],
		['control character', (f) => { f.report.coach = 'a\u0007'; }],
		['51 stills', (f) => { f.standbilder = fiftyOneStillsOverManyFeatures(f); }],
		['3 stills on one feature', (f) => { f.standbilder = threeStillsOn('gb1'); }],
		['still above 300 KB', (f) => { f.standbilder[0].jpeg = base64OfBytes(300_001); }],
		['still above 960 px', (f) => { f.standbilder[0] = still(961, 540); }],
		['size in JSON differs from JPEG header', (f) => { f.standbilder[0] = { ...still(960, 540), breite: 540, hoehe: 960 }; }],
		['broken JPEG header', (f) => { f.standbilder[0].jpeg = btoa('not a jpeg'); }],
		['unknown field at top level', (f) => { f.extra = 1; }],
		['unknown field in report', (f) => { f.report.extra = 1; }],
		['unknown field in catalog feature', (f) => { f.report.katalog.merkmale[0].extra = 1; }],
		['missing field', (f) => { delete f.report.coach; }],
		['non-integer width', (f) => { f.standbilder[0].breite = 959.5; }],
		['negative time', (f) => { f.standbilder[0].zeit = -1; }],
		['missing discipline key in fassungen', (f) => { delete f.report.katalog.merkmale[0].fassungen.Snowboard; }],
		['extra key in fassungen', (f) => { f.report.katalog.merkmale[0].fassungen.Telemark = { fassung: '', kurz: '', fehler: '' }; }],
		['duplicate still ID', (f) => { f.standbilder[1].kennung = f.standbilder[0].kennung; }],
		['ranking with a green feature', (f) => { rankGreen(f); }],
		['date that does not exist', (f) => { f.report.datum = '2026-02-30'; }],
		['data URL instead of plain Base64', (f) => { f.standbilder[0].jpeg = 'data:image/jpeg;base64,' + f.standbilder[0].jpeg; }]
	])('rejects: %s', (_, mutate) => {
		const f = ok();
		mutate(f);
		expectKaputt(f);
	});

	test.each<[string, Mut]>([
		['info not a string', (f) => { f.info = 5; }],
		['format 2', (f) => { f.format = 2; }],
		['format as string', (f) => { f.format = '1'; }],
		['app not a string', (f) => { f.app = null; }],
		['instanz without https', (f) => { f.instanz = 'http://example.org/'; }],
		['instanz too long', (f) => { f.instanz = 'https://' + 'a'.repeat(293); }],
		['erstellt without Z', (f) => { f.erstellt = '2026-12-14T09:30:00+01:00'; }],
		['erstellt a date only', (f) => { f.erstellt = '2026-12-14'; }],
		['erstellt not a real instant', (f) => { f.erstellt = '2026-02-30T09:30:00.000Z'; }],
		['angelegt hour 24', (f) => { f.report.angelegt = '2026-12-14T24:00:00.000Z'; }],
		['geaendert garbage', (f) => { f.report.geaendert = 'gestern'; }],
		['kennung not a UUID', (f) => { f.report.kennung = 'k'; }],
		['kennung upper-case UUID', (f) => { f.report.kennung = f.report.kennung.toUpperCase(); }],
		['datum wrong shape', (f) => { f.report.datum = '13.12.2026'; }],
		['datum year 0099', (f) => { f.report.datum = '0099-01-01'; }],
		['disziplin not in catalog', (f) => { f.report.disziplin = 'Telemark'; }],
		['disziplin inherited key', (f) => { f.report.disziplin = 'constructor'; }],
		['gesamtbild with carriage return', (f) => { f.report.gesamtbild = 'a\r\nb'; }],
		['gesamtbild with DEL', (f) => { f.report.gesamtbild = 'a\u007f'; }],
		['gesamtbild with C1 control', (f) => { f.report.gesamtbild = 'a\u0085'; }],
		['gesamtbild too long', (f) => { f.report.gesamtbild = 'x'.repeat(1501); }],
		['fahraufgabe too long', (f) => { f.report.fahraufgabe = 'x'.repeat(121); }],
		['hinweis too long', (f) => { f.report.bewertungen[0].hinweis = 'x'.repeat(601); }],
		['control character in catalog text', (f) => { f.report.katalog.name = 'a\u0001'; }],
		['control character in dateiname', (f) => { f.report.video.dateiname = 'a\u0000.mp4'; }],
		['catalog broken', (f) => { f.report.katalog.version = 0; }],
		['auswahl duplicate', (f) => { f.report.auswahl.push(f.report.auswahl[0]); }],
		['auswahl unknown id', (f) => { f.report.auswahl.push('zz9'); }],
		['auswahl not a list', (f) => { f.report.auswahl = 'gb1'; }],
		['bewertung twice for one feature', (f) => { f.report.bewertungen.push({ ...f.report.bewertungen[0] }); }],
		['bewertung of unknown feature', (f) => { f.report.bewertungen.push({ merkmal: 'zz9', ampel: null, hinweis: '' }); }],
		['bewertung with bad ampel', (f) => { f.report.bewertungen[0].ampel = 'blau'; }],
		['bewertung with unknown field', (f) => { f.report.bewertungen[0].extra = 1; }],
		['bewertung with missing field', (f) => { delete f.report.bewertungen[0].hinweis; }],
		['bewertung not an object', (f) => { f.report.bewertungen[0] = 'x'; }],
		['rangfolge of 4', (f) => {
			for (const b of f.report.bewertungen) b.ampel = 'rot';
			f.report.bewertungen.push({ merkmal: f.report.auswahl[3], ampel: 'rot', hinweis: '' });
			f.report.rangfolge = f.report.auswahl.slice(0, 4);
		}],
		['rangfolge duplicate', (f) => { f.report.rangfolge = [f.report.rangfolge[0], f.report.rangfolge[0]]; }],
		['rangfolge on an unrated feature', (f) => { f.report.rangfolge = [f.report.bewertungen[2].merkmal]; }],
		['rangfolge on a deselected feature', (f) => { f.report.auswahl = f.report.auswahl.filter((id: string) => id !== f.report.rangfolge[0]); }],
		['rangfolge unknown id', (f) => { f.report.rangfolge = ['zz9']; }],
		['7 korrekturmassnahmen', (f) => { f.report.korrekturmassnahmen = Array(7).fill('x'); }],
		['korrekturmassnahme too long', (f) => { f.report.korrekturmassnahmen = ['x'.repeat(201)]; }],
		['korrekturmassnahme with line break', (f) => { f.report.korrekturmassnahmen = ['a\nb']; }],
		['korrekturmassnahme not a string', (f) => { f.report.korrekturmassnahmen = [1]; }],
		['videoposition negative', (f) => { f.report.videoposition = -0.5; }],
		['videoposition NaN', (f) => { f.report.videoposition = NaN; }],
		['videoposition Infinity', (f) => { f.report.videoposition = Infinity; }],
		['videoposition a string', (f) => { f.report.videoposition = '1'; }],
		['video dauer 0', (f) => { f.report.video.dauer = 0; }],
		['videoposition above 86 400', (f) => { f.report.videoposition = 86_400.5; }],
		['standbild zeit above 86 400', (f) => { f.standbilder[0].zeit = 86_401; }],
		['video dauer above 86 400', (f) => { f.report.video.dauer = 86_401; }],
		['app with 41 characters', (f) => { f.app = 'x'.repeat(41); }],
		['info with 301 characters', (f) => { f.info = 'x'.repeat(301); }],
		['video groesse 0', (f) => { f.report.video.groesse = 0; }],
		['video groesse fractional', (f) => { f.report.video.groesse = 1.5; }],
		['video dateiname empty', (f) => { f.report.video.dateiname = ''; }],
		['video dateiname 256 chars', (f) => { f.report.video.dateiname = 'x'.repeat(256); }],
		['video with unknown field', (f) => { f.report.video.extra = 1; }],
		['video with missing field', (f) => { delete f.report.video.dauer; }],
		['video undefined instead of null', (f) => { f.report.video = undefined; }],
		['standbild unknown merkmal', (f) => { f.standbilder[0].merkmal = 'zz9'; }],
		['standbild kennung not a UUID', (f) => { f.standbilder[0].kennung = 'abc'; }],
		['standbild zeit NaN', (f) => { f.standbilder[0].zeit = NaN; }],
		['standbild breite 15', (f) => { f.standbilder[0] = still(15, 540); }],
		['standbild hoehe 961', (f) => { f.standbilder[0] = still(540, 961); }],
		['standbild with unknown field', (f) => { f.standbilder[0].extra = 1; }],
		['standbild with missing field', (f) => { delete f.standbilder[0].jpeg; }],
		['standbild not an object', (f) => { f.standbilder[0] = null; }],
		['standbilder not a list', (f) => { f.standbilder = {}; }],
		['jpeg with whitespace', (f) => { f.standbilder[0].jpeg = f.standbilder[0].jpeg.slice(0, 8) + '\n' + f.standbilder[0].jpeg.slice(8); }],
		['jpeg without padding', (f) => { f.standbilder[1].jpeg = f.standbilder[1].jpeg.replace(/=+$/, ''); }],
		['jpeg empty', (f) => { f.standbilder[0].jpeg = ''; }],
		['jpeg with a character outside the alphabet', (f) => { f.standbilder[0].jpeg = f.standbilder[0].jpeg.slice(0, 8) + '-' + f.standbilder[0].jpeg.slice(9); }]
	])('rejects: %s', (_, mutate) => {
		const f = ok();
		mutate(f);
		expectKaputt(f);
	});

	test('names the reason for the size check', () => {
		const f = ok();
		f.standbilder[0].jpeg = base64OfBytes(300_001);
		expectKaputt(f, /300/);
	});
	test('names the reason for the mismatching size', () => {
		const f = ok();
		f.standbilder[0] = { ...still(960, 540), breite: 540, hoehe: 960 };
		expectKaputt(f, /Maße|Kopf|breite/);
	});
	test('names the unknown field', () => {
		const f = ok();
		f.report.sonstiges = 1;
		expectKaputt(f, /sonstiges/);
	});

	test('exactly 50 stills over enough features are valid', () => {
		const f = ok();
		f.standbilder = fiftyOneStillsOverManyFeatures(f).slice(0, 50);
		expect(validateReportFile(f).ok).toBe(true);
	});
	test('2 stills on one feature are valid', () => {
		const f = ok();
		f.standbilder = threeStillsOn('gb1').slice(0, 2);
		expect(validateReportFile(f).ok).toBe(true);
	});
	test('a still of exactly 300 000 bytes is valid', () => {
		const f = ok();
		f.standbilder[0] = { ...still(960, 540), jpeg: base64OfBytes(300_000) };
		expect(validateReportFile(f).ok).toBe(true);
	});
	test('boundary values are valid', () => {
		const f = ok();
		f.report.fahrerin = 'x'.repeat(80);
		f.report.coach = 'x'.repeat(80);
		f.report.fahraufgabe = 'x'.repeat(120);
		f.report.gesamtbild = 'a\n'.repeat(20) + 'x'.repeat(100);
		f.report.bewertungen[0].hinweis = 'a\n'.repeat(8) + 'b';
		f.report.korrekturmassnahmen = Array(6).fill('x'.repeat(200));
		f.report.videoposition = 0;
		f.app = 'x'.repeat(40);
		f.info = 'x'.repeat(300);
		f.standbilder = [still(16, 16), still(960, 960)];
		f.erstellt = '2026-12-14T09:30:00Z';
		f.report.datum = '2028-02-29';
		expect(validateReportFile(f)).toMatchObject({ ok: true });
	});
	test('an empty report with no video, no stills and an empty rangfolge is valid', () => {
		const f = ok();
		Object.assign(f.report, { auswahl: [], bewertungen: [], rangfolge: [], korrekturmassnahmen: [], video: null, fahrerin: '', gesamtbild: '' });
		f.standbilder = [];
		expect(validateReportFile(f).ok).toBe(true);
	});

	test('hidden data stays valid', () => {
		const f = ok();
		const [gone, ...rest] = f.report.auswahl as string[];
		// Deselect the rated feature: ampel, hinweis and a still stay hidden. It also leaves the ranking.
		f.report.auswahl = rest;
		f.report.rangfolge = [];
		expect(f.report.bewertungen.some((b: { merkmal: string; ampel: string }) => b.merkmal === gone && b.ampel === 'rot')).toBe(true);
		expect(f.standbilder.some((s: { merkmal: string }) => s.merkmal === gone)).toBe(true);
		expect(validateReportFile(f).ok).toBe(true);
	});
	test('data of a feature missing in the discipline stays valid', () => {
		const f = ok();
		const m = f.report.katalog.merkmale.find((x: { fassungen: Record<string, { fassung: string }> }) => x.fassungen.Snowboard.fassung === '');
		f.report.disziplin = 'Snowboard';
		f.report.bewertungen.push({ merkmal: m.id, ampel: 'orange', hinweis: 'versteckt' });
		f.standbilder.push(still(96, 96, m.id));
		f.report.rangfolge = [];
		expect(validateReportFile(f).ok).toBe(true);
	});

	test('never throws, on any input', () => {
		const inputs: unknown[] = [
			null, undefined, 1, 'x', true, [], [1], {}, () => 1, Symbol('s'), 10n,
			JSON.parse('{"__proto__": {"x": 1}}'),
			JSON.parse('{"info":"","format":1,"app":"","instanz":"https://x","erstellt":"2026-12-14T09:30:00Z","report":{"__proto__":1},"standbilder":[]}'),
			{ ...ok(), report: null }, { ...ok(), report: [] }, { ...ok(), standbilder: [null, 1, 'x'] }
		];
		for (const i of inputs) {
			const r = validateReportFile(i);
			expect(r).toMatchObject({ ok: false, reason: 'kaputt' });
			expect(typeof (r as { detail: string }).detail).toBe('string');
		}
	});
	test.each(['bewertungen', 'auswahl', 'katalog', 'disziplin'])('missing %s gives a clean reason without engine text', (field) => {
		const f = ok();
		delete f.report[field];
		const r = validateReportFile(f);
		expect(r.ok).toBe(false);
		if (!r.ok) {
			expect(r.detail).toContain(field);
			expect(r.detail).not.toMatch(/undefined|evaluating|nicht prüfbar/);
		}
		const reasons = validateReportData(f.report);
		expect(reasons.join(' ')).toContain(field);
		expect(reasons.join(' ')).not.toMatch(/undefined|evaluating|nicht prüfbar/);
	});
	test('other reasons are kept when a report field is missing', () => {
		const f = ok();
		delete f.report.bewertungen;
		f.standbilder[0].breite = 959.5;
		expectKaputt(f, /standbilder\[0\]/);
	});
	test('rejects a __proto__ key at the top level and in the report', () => {
		const top = JSON.parse(JSON.stringify(ok()).replace('{', '{"__proto__":{"a":1},'));
		expectKaputt(top, /__proto__/);
		const rep = JSON.parse(JSON.stringify(ok()).replace('"report":{', '"report":{"__proto__":{"a":1},'));
		expectKaputt(rep, /__proto__/);
	});
	test('a JSON round trip stays valid', () => {
		expect(validateReportFile(JSON.parse(JSON.stringify(ok()))).ok).toBe(true);
	});
	test('does not validate inherited properties as present', () => {
		const base = ok();
		const f = Object.create(base);
		expectKaputt(f);
	});
});

describe('isFormatDate', () => {
	test('takes a real calendar date from the year 1000 on, as the file check does (spec 8.6)', () => {
		expect(isFormatDate('2026-12-14')).toBe(true);
		expect(isFormatDate('1000-01-01')).toBe(true);
		expect(isFormatDate('0999-12-31')).toBe(false);
		expect(isFormatDate('2026-02-30')).toBe(false);
		expect(isFormatDate('26-12-14')).toBe(false);
	});
});

describe('validateReportData', () => {
	test('valid report has no reasons', () => expect(validateReportData(ok().report)).toEqual([]));
	test('reports every reason', () => {
		const r = ok().report;
		r.fahrerin = 'x'.repeat(81);
		r.coach = 'x'.repeat(81);
		expect(validateReportData(r).length).toBeGreaterThanOrEqual(2);
	});
	test('unknown field in the report', () => {
		const r = ok().report;
		r.extra = 1;
		expect(validateReportData(r).join(' ')).toMatch(/extra/);
	});
	test('does not require file-level fields', () => expect(validateReportData(ok().report)).toEqual([]));
	test('not an object', () => {
		for (const x of [null, 1, 'x', [], undefined]) expect(validateReportData(x).length).toBeGreaterThan(0);
	});
	test('relations use the given catalog', () => {
		const f = ok();
		const other = structuredClone(f.report.katalog);
		other.merkmale = other.merkmale.filter((m: { id: string }) => m.id !== f.report.auswahl[0]);
		expect(validateReportData(f.report, other).length).toBeGreaterThan(0);
	});
	test('defaults the catalog to the report copy', () => {
		const f = ok();
		expect(validateReportData(f.report, f.report.katalog)).toEqual([]);
	});
});

describe('format 1 bounds at 86 400 seconds', () => {
	test('86 400 stays valid in videoposition, zeit and video.dauer', () => {
		const f = ok();
		f.report.videoposition = 86_400;
		f.report.video.dauer = 86_400;
		f.standbilder[0].zeit = 86_400;
		expect(validateReportFile(f).ok).toBe(true);
		expect(validateReportData(f.report)).toEqual([]);
	});
	test('validateReportData, the input and save check, shares the bounds', () => {
		const a = ok();
		a.report.videoposition = 86_400.5;
		expect(validateReportData(a.report).join()).toMatch(/videoposition/);
		const b = ok();
		b.report.video.dauer = 86_401;
		expect(validateReportData(b.report).join()).toMatch(/video.dauer/);
	});
});
