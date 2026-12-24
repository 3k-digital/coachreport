// Dev-only: regenerates src/lib/format/beispiele/format-1.coachreport.txt (spec 8.1, 8.6, 10.5).
// Run: bun scripts/make-example-file.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { parseCatalog } from '../src/lib/catalog/parse.ts';
import type { ReportFile } from '../src/lib/format/types.ts';
import { validateReportFile } from '../src/lib/format/validate.ts';

const INSTANZ = 'https://coachreport.3k-digital.de';
const katalog = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
const ski = katalog.merkmale.filter((m) => m.fassungen.Ski.fassung !== '').map((m) => m.id);

// One feature stays deselected, but keeps its rating: hidden data (spec 4.11).
const abgewaehlt = 'kant2';
const auswahl = ski.filter((id) => id !== abgewaehlt);
const [a, b, c] = ['gb2', 'kant1', 'dreh1'];

const file: ReportFile = {
	info: `Dies ist eine Coachreport-Report-Datei, Format 1. Sie wird in Coachreport (${INSTANZ}) über „Report-Datei laden“ geöffnet.`,
	format: 1,
	app: '0.1.0',
	instanz: INSTANZ,
	erstellt: '2026-12-14T18:00:00.000Z',
	report: {
		kennung: '5d0c2a14-3b7e-4f6a-9c1d-2e8f7a6b4c10',
		angelegt: '2026-12-14T15:10:00.000Z',
		geaendert: '2026-12-14T17:45:00.000Z',
		fahrerin: 'Jona Muster',
		coach: 'Alex Beispiel',
		datum: '2026-12-14',
		disziplin: 'Ski',
		fahraufgabe: 'S5 sportliche Kurven',
		gesamtbild: 'Sicheres Tempo und ruhige Linie.\nIm Steuerphasenwechsel kommt die Hüfte zu spät nach innen.',
		auswahl,
		bewertungen: [
			{ merkmal: a, ampel: 'orange', hinweis: 'Oberkörper bleibt zu lange talwärts gedreht.' },
			{ merkmal: b, ampel: 'rot', hinweis: 'Kanten wird zu spät eingeleitet.\nDer Ski driftet am Kurveneingang.' },
			{ merkmal: c, ampel: 'gruen', hinweis: '' },
			{ merkmal: 'dreh2', ampel: 'gelb', hinweis: 'Noch beobachten.' },
			{ merkmal: abgewaehlt, ampel: 'gelb', hinweis: 'Im Training nicht weiter verfolgt.' }
		],
		rangfolge: [b, a],
		korrekturmassnahmen: ['Früher auf die Kante gehen', 'Oberkörper zum Kurvenausgang ausrichten'],
		videoposition: 7.4,
		video: { dateiname: 'IMG_2041.MOV', groesse: 48_213_504, dauer: 42.0 },
		katalog
	},
	standbilder: [
		{ kennung: '0b8f3c52-6a41-4d97-8e20-7c1a95d3e6f4', merkmal: b, zeit: 7.4, breite: 960, hoehe: 540, jpeg: readFileSync('tests/fixtures/quer.jpg').toString('base64') },
		{ kennung: '9e47d1a8-2c35-4b60-a7f9-31d5c8e0b2a6', merkmal: a, zeit: 12.1, breite: 540, hoehe: 960, jpeg: readFileSync('tests/fixtures/hoch.jpg').toString('base64') }
	]
};

const checked = validateReportFile(file);
if (!checked.ok) throw new Error(`Beispieldatei ungültig: ${checked.detail}`);
writeFileSync('src/lib/format/beispiele/format-1.coachreport.txt', `${JSON.stringify(file, null, 2)}\n`, { encoding: 'utf8' });
