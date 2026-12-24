import { readFileSync } from 'node:fs';
import { parseCatalog } from '#lib/catalog/parse.ts';
import type { ReportFile, StillEntry } from '#lib/format/types.ts';

// Fixtures are plain mutable objects: tests poke at them with arbitrary mutations.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MutableFile = any;

const catalogMd = readFileSync('katalog/merkmale.md', 'utf8');
const quer = readFileSync('tests/fixtures/quer.jpg'); // 960 x 540, synthetic
const hoch = readFileSync('tests/fixtures/hoch.jpg'); // 540 x 960, synthetic

let counter = 0;
/** Deterministic, valid UUID (8-4-4-4-12, lower-case hex). Always holds a letter, so toUpperCase() changes it whatever the counter. */
export function uuid(): string {
	counter++;
	return `00000000-0000-4000-8000-a${counter.toString(16).padStart(11, '0')}`;
}

/** Minimal JPEG with only SOI, SOF0 (w x h) and EOI. Enough for header validation, not decodable. */
export function headerOnlyJpeg(w: number, h: number): Uint8Array {
	return Uint8Array.from([
		0xff, 0xd8,
		0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 0xff, w >> 8, w & 0xff, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
		0xff, 0xd9
	]);
}

export function toBase64(bytes: Uint8Array): string {
	return Buffer.from(bytes).toString('base64');
}

/** A still whose JPEG header names w x h and whose JSON agrees. */
export function still(w: number, h: number, merkmal = 'gb1'): StillEntry {
	return { kennung: uuid(), merkmal, zeit: 1.5, breite: w, hoehe: h, jpeg: toBase64(headerOnlyJpeg(w, h)) };
}

/** Valid 960x540 JPEG header padded with zero bytes after EOI to exactly n bytes (n >= 24). */
export function base64OfBytes(n: number): string {
	const bytes = new Uint8Array(n);
	bytes.set(headerOnlyJpeg(960, 540));
	return toBase64(bytes);
}

/** 51 stills, at most 2 per feature. Adds catalog features to the file so that only the count is wrong. */
export function fiftyOneStillsOverManyFeatures(f?: MutableFile): StillEntry[] {
	const ids: string[] = f ? f.report.katalog.merkmale.map((m: { id: string }) => m.id) : [];
	if (f) {
		const template = f.report.katalog.merkmale[0];
		for (let i = ids.length; ids.length < 26; i++) {
			const id = `gx${i}`;
			f.report.katalog.merkmale.push({ ...structuredClone(template), id });
			ids.push(id);
		}
	}
	const out: StillEntry[] = [];
	for (let i = 0; i < 51; i++) out.push(still(96, 96, ids.length ? ids[Math.floor(i / 2)] : 'gb1'));
	return out;
}

export function threeStillsOn(id: string): StillEntry[] {
	return [still(96, 96, id), still(96, 96, id), still(96, 96, id)];
}

/** Puts a green feature into the ranking. */
export function rankGreen(f: MutableFile): void {
	const green = f.report.bewertungen.find((b: { ampel: string | null }) => b.ampel === 'gruen');
	f.report.rangfolge = [green.merkmal];
}

/** A valid format 1 file: shipped catalog, discipline Ski, two real stills (landscape and portrait). */
export function makeReportFile(): MutableFile & ReportFile {
	const katalog = parseCatalog(catalogMd);
	const ids = katalog.merkmale.filter((m) => m.fassungen.Ski.fassung !== '').map((m) => m.id);
	const file: ReportFile = {
		info: 'Dies ist eine Coachreport-Datei (Format 1). Öffnen unter https://coachreport.example.org/.',
		format: 1,
		app: '0.1.0',
		instanz: 'https://coachreport.example.org/',
		erstellt: '2026-12-14T09:30:00.000Z',
		report: {
			kennung: uuid(),
			angelegt: '2026-12-14T09:00:00.000Z',
			geaendert: '2026-12-14T09:20:00.000Z',
			fahrerin: 'Anna Beispiel',
			coach: 'Chris Muster',
			datum: '2026-12-13',
			disziplin: 'Ski',
			fahraufgabe: 'Mittlere Kurven',
			gesamtbild: 'Gutes Tempo.\nDie Hüfte bleibt zu spät innen.',
			auswahl: ids,
			bewertungen: [
				{ merkmal: ids[0], ampel: 'rot', hinweis: 'Zu spät eingeleitet.\nGrobe Bewegung.' },
				{ merkmal: ids[1], ampel: 'gruen', hinweis: '' },
				{ merkmal: ids[2], ampel: null, hinweis: 'noch offen' }
			],
			rangfolge: [ids[0]],
			korrekturmassnahmen: ['Früher kanten', 'Oberkörper ruhig halten'],
			videoposition: 12.5,
			video: { dateiname: 'fahrt.mp4', groesse: 12_345_678, dauer: 42.25 },
			katalog
		},
		standbilder: [
			{ kennung: uuid(), merkmal: ids[0], zeit: 3.2, breite: 960, hoehe: 540, jpeg: toBase64(quer) },
			{ kennung: uuid(), merkmal: ids[1], zeit: 10, breite: 540, hoehe: 960, jpeg: toBase64(hoch) }
		]
	};
	return file;
}
