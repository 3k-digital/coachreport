import { describe, expect, mock, test } from 'bun:test';
import type { Catalog, ReportRecord, StillRecord } from '#lib/format/types.ts';
import { headerOnlyJpeg, uuid } from '../../../tests/fixtures/report-file.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: { adresse: 'https://coachreport.example.org', appVersion: '9.8.7' } }));
const { createReportFile } = await import('./write.ts');
const { readReportFile } = await import('./read.ts');

const now = new Date('2026-12-17T10:00:00.000Z');

/** A catalog at its limits: 60 features, every text as long as allowed. */
function makeCatalog60(): Catalog {
	const x = (n: number) => 'x'.repeat(n);
	return {
		name: x(120), version: 1, urheber: x(200), einrichtung: x(200), jahr: 2026,
		lizenz: { name: x(80), link: 'https://example.org/lizenz' }, quelle: 'https://example.org/quelle',
		disziplinen: [{ name: 'Ski', schluessel: 'Ski' }],
		merkmale: Array.from({ length: 60 }, (_, i) => ({
			id: `m${i}`, gruppe: x(80), fassungen: { Ski: { fassung: x(400), kurz: x(80), fehler: x(400) } }
		}))
	};
}
const catalog60 = makeCatalog60();

/** Every text at its limit, with two-byte characters, every feature rated. */
function bigReport(katalog: Catalog): ReportRecord {
	const ids = katalog.merkmale.map((m) => m.id);
	const lines = (n: number, max: number) => (('ä'.repeat(Math.floor(max / (n + 1)) - 1) + '\n').repeat(n) + 'ä').slice(0, max);
	return {
		kennung: uuid(), angelegt: '2026-12-01T08:00:00.000Z', geaendert: '2026-12-02T09:00:00.000Z',
		fahrerin: 'ä'.repeat(80), coach: 'ä'.repeat(80), datum: '2026-12-01', disziplin: 'Ski',
		fahraufgabe: 'ä'.repeat(120), gesamtbild: lines(20, 1500), auswahl: ids,
		bewertungen: ids.map((merkmal) => ({ merkmal, ampel: 'rot' as const, hinweis: lines(8, 600) })),
		rangfolge: ids.slice(0, 3), korrekturmassnahmen: Array.from({ length: 6 }, () => 'ä'.repeat(200)),
		videoposition: 12.5, video: { dateiname: 'IMG_2041.MOV', groesse: 123_456_789, dauer: 42.25 },
		katalog, format: 1, videoVerweis: 'abc.mp4', zaehler: 9
	};
}

/** A JPEG header padded to `bytes`; enough for the header check, the decoder is stubbed. */
function stillOf(report: string, merkmal: string, bytes = 1000): StillRecord {
	const data = new Uint8Array(bytes);
	data.set(headerOnlyJpeg(960, 540));
	return { reportKennung: report, kennung: uuid(), merkmal, zeit: 3.5, breite: 960, hoehe: 540, jpeg: new Blob([data], { type: 'image/jpeg' }) };
}

const big = bigReport(catalog60);
const stills50x300k = Array.from({ length: 50 }, (_, i) => stillOf(big.kennung, `m${Math.floor(i / 2)}`, 300_000));

function smallReport(): ReportRecord {
	return { ...bigReport(catalog60), fahrerin: 'Jona Muster', datum: '2026-12-14' };
}

describe('createReportFile', () => {
	test('the frame a still was made of stays on the device', async () => {
		const s = stillOf(big.kennung, 'm1');
		const quelle = { bild: new Blob(['ganz']), bearbeitung: { ausschnitt: { x: 1, y: 2, zoom: 3 }, markierungen: [] } };
		const { standbilder } = JSON.parse(await (await createReportFile(big, [{ ...s, quelle }], now)).text());
		expect(Object.keys(standbilder[0]).sort()).toEqual(['breite', 'hoehe', 'jpeg', 'kennung', 'merkmal', 'zeit']);
	});

	test('60 features, 50 stills of 300 KB: file stays below 25 MB and loads again', async () => {
		const f = await createReportFile(big, stills50x300k, now);
		expect(f.size).toBeLessThan(25_000_000);
		const back = await readReportFile(f, async () => {});
		expect(back.ok).toBe(true);
	});

	test('names the file after rider and date, as text/plain in UTF-8 without BOM', async () => {
		const f = await createReportFile(smallReport(), [], now);
		expect(f.name).toBe('Report-Jona-Muster-2026-12-14.coachreport.txt');
		// Bun appends ";charset=utf-8" to text types, browsers keep the type as given.
		expect(f.type.split(';')[0]).toBe('text/plain');
		const bytes = new Uint8Array(await f.arrayBuffer());
		expect([bytes[0], bytes[1], bytes[2]]).not.toEqual([0xef, 0xbb, 0xbf]);
		expect(bytes[0]).toBe('{'.charCodeAt(0));
		expect(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).toContain('Jona Muster');
	});

	test('info names format and instance; app, instance and time of creation are set', async () => {
		const json = JSON.parse(await (await createReportFile(smallReport(), [], now)).text());
		expect(Object.keys(json)).toEqual(['info', 'format', 'app', 'instanz', 'erstellt', 'report', 'standbilder']);
		expect(json.info).toContain('Format 1');
		expect(json.info).toContain('https://coachreport.example.org');
		expect(json.info.length).toBeLessThanOrEqual(300);
		expect([json.format, json.app, json.instanz, json.erstellt]).toEqual([1, '9.8.7', 'https://coachreport.example.org', '2026-12-17T10:00:00.000Z']);
	});

	test('an instance address too long for the info sentence still gives a file the validator accepts', async () => {
		const { config } = await import('#lib/config.ts');
		const long = 'https://' + 'a'.repeat(292);
		const saved = config.adresse;
		(config as { adresse: string }).adresse = long;
		try {
			const f = await createReportFile(smallReport(), [], now);
			const json = JSON.parse(await f.text());
			expect(json.instanz).toBe(long);
			expect(json.info.length).toBeLessThanOrEqual(300);
			expect(json.info).toContain('Format 1');
			expect((await readReportFile(f, async () => {})).ok).toBe(true);
		} finally {
			(config as { adresse: string }).adresse = saved;
		}
	});

	// Write-side check (spec 8.6): a file that would fail the check on loading is not created; the sender
	// learns it („ließ sich nicht erstellen“), not the receiver.
	test('an instance address without https:// gives no file', async () => {
		const { config } = await import('#lib/config.ts');
		const saved = config.adresse;
		(config as { adresse: string }).adresse = 'coachreport.example.org';
		try {
			await expect(createReportFile(smallReport(), [], now)).rejects.toThrow('instanz');
		} finally {
			(config as { adresse: string }).adresse = saved;
		}
	});

	test('a video longer than 24 hours gives no file', async () => {
		const r = { ...smallReport(), video: { dateiname: 'lang.mp4', groesse: 1000, dauer: 86_401 } };
		await expect(createReportFile(r, [], now)).rejects.toThrow('dauer');
	});

	test('a date before the year 1000 gives no file', async () => {
		await expect(createReportFile({ ...smallReport(), datum: '0999-12-14' }, [], now)).rejects.toThrow('datum');
	});

	test('report carries every field of format 1 but no video reference, counter or format', async () => {
		const r = smallReport();
		const json = JSON.parse(await (await createReportFile(r, [], now)).text());
		expect(Object.keys(json.report)).toEqual([
			'kennung', 'angelegt', 'geaendert', 'fahrerin', 'coach', 'datum', 'disziplin', 'fahraufgabe', 'gesamtbild',
			'auswahl', 'bewertungen', 'rangfolge', 'korrekturmassnahmen', 'videoposition', 'video', 'katalog'
		]);
		expect(json.report.video).toEqual(r.video);
		expect(json.report.angelegt).toBe(r.angelegt);
		expect(json.report.geaendert).toBe(r.geaendert);
	});

	test('stills travel as plain Base64 of their bytes, without the report ID', async () => {
		const r = smallReport();
		const s = stillOf(r.kennung, 'm0');
		const json = JSON.parse(await (await createReportFile(r, [s], now)).text());
		expect(json.standbilder).toEqual([
			{ kennung: s.kennung, merkmal: 'm0', zeit: 3.5, breite: 960, hoehe: 540, jpeg: Buffer.from(await s.jpeg.arrayBuffer()).toString('base64') }
		]);
	});
});

describe('readReportFile', () => {
	const asFile = (value: unknown) => new File([typeof value === 'string' ? value : JSON.stringify(value)], 'x.coachreport.txt', { type: 'text/plain' });
	const valid = async () => JSON.parse(await (await createReportFile(smallReport(), [stillOf('-', 'm0'), stillOf('-', 'm1')], now)).text());

	test('file above 25 MB is rejected before reading', async () => {
		const text = mock(() => Promise.resolve('{}'));
		const arrayBuffer = mock(() => Promise.resolve(new ArrayBuffer(0)));
		const file = { size: 25_000_001, name: 'x.txt', type: 'text/plain', text, arrayBuffer } as unknown as File;
		expect(await readReportFile(file, async () => {})).toEqual({ ok: false, reason: 'zu-gross' });
		expect(text).not.toHaveBeenCalled();
		expect(arrayBuffer).not.toHaveBeenCalled();
	});

	test('returns the checked file', async () => {
		const v = await valid();
		const back = await readReportFile(asFile(v), async () => {});
		expect(back).toEqual({ ok: true, file: v });
	});

	test('accepts a leading BOM', async () => {
		const back = await readReportFile(asFile(String.fromCharCode(0xfeff) + JSON.stringify(await valid())), async () => {});
		expect(back.ok).toBe(true);
	});

	test.each([
		['no JSON', 'not json'],
		['JSON but no object', '[1]'],
		['wrong structure', '{"format":1}']
	])('rejects %s as kaputt', async (_, text) => {
		expect(await readReportFile(asFile(text), async () => {})).toEqual({ ok: false, reason: 'kaputt' });
	});

	test('rejects an unknown field as kaputt', async () => {
		const v = await valid();
		v.report.extra = 1;
		expect(await readReportFile(asFile(v), async () => {})).toEqual({ ok: false, reason: 'kaputt' });
	});

	test('rejects a newer format as neuer, before checking the structure', async () => {
		expect(await readReportFile(asFile({ format: 2, anything: true }), async () => {})).toEqual({ ok: false, reason: 'neuer' });
	});

	test('a still that does not decode rejects the whole file', async () => {
		const v = await valid();
		let n = 0;
		const decode = async () => {
			if (++n === 2) throw new DOMException('broken', 'InvalidStateError');
		};
		expect(await readReportFile(asFile(v), decode)).toEqual({ ok: false, reason: 'kaputt' });
	});

	test('decodes every still once, one after another, as image/jpeg', async () => {
		const v = await valid();
		let running = 0;
		let most = 0;
		const seen: Blob[] = [];
		const decode = async (jpeg: Blob) => {
			running++;
			most = Math.max(most, running);
			seen.push(jpeg);
			await new Promise((r) => setTimeout(r, 5));
			running--;
		};
		expect((await readReportFile(asFile(v), decode)).ok).toBe(true);
		expect(most).toBe(1);
		expect(seen.map((b) => b.type)).toEqual(['image/jpeg', 'image/jpeg']);
		expect(seen[0].size).toBe(1000);
	});

	test('does not decode anything when the structure is broken', async () => {
		const v = await valid();
		v.standbilder[1].kennung = v.standbilder[0].kennung;
		const decode = mock(async () => {});
		expect(await readReportFile(asFile(v), decode)).toEqual({ ok: false, reason: 'kaputt' });
		expect(decode).not.toHaveBeenCalled();
	});
});
