import { readFileSync } from 'node:fs';
import type { Ampel, ReportData } from '#lib/format/types.ts';
import { loadFonts, measurer, newPdfDoc } from '#lib/pdf/fonts.ts';
import type { PdfInput } from '#lib/pdf/layout.ts';
import { makeReportFile } from './report-file.ts';

/** Reads the shipped fonts from disk, the test counterpart of the browser's fetch. */
export const readFontFromDisk = async (name: string) => new Uint8Array(readFileSync(`src/lib/pdf/schriften/${name}`));

export const fonts = await loadFonts(readFontFromDisk);
/** A document with the fonts registered, for measuring single lines in tests. */
export const measureDoc = newPdfDoc(fonts);
/** measure backed by the real embedded fonts. */
export const realMeasure = measurer(measureDoc);

export const querJpeg = new Uint8Array(readFileSync('tests/fixtures/quer.jpg')); // 960 x 540
export const hochJpeg = new Uint8Array(readFileSync('tests/fixtures/hoch.jpg')); // 540 x 960

export const QUER = { jpeg: querJpeg, breite: 960, hoehe: 540 };
export const HOCH = { jpeg: hochJpeg, breite: 540, hoehe: 960 };

export const INSTANZ = { name: 'Coachreport', adresse: 'https://coachreport.example.org', testinstanz: false };

/** Report of the shipped catalog (Ski) with nothing rated; the base for the PDF fixtures. */
function baseReport(): ReportData {
	const r = makeReportFile().report;
	return {
		...r,
		fahrerin: 'Jona Muster',
		coach: 'Sam Beispiel',
		datum: '2026-12-14',
		fahraufgabe: 'Kurzschwung im mittelsteilen Gelände',
		gesamtbild: '',
		bewertungen: [],
		rangfolge: [],
		korrekturmassnahmen: []
	};
}

function rate(r: ReportData, merkmal: string, ampel: Ampel | null, hinweis = ''): void {
	r.bewertungen = r.bewertungen.filter((b) => b.merkmal !== merkmal).concat({ merkmal, ampel, hinweis });
}

/** The sample report of the approved PDF look (muster.ts), stills landscape or portrait. */
export function sample(format: 'quer' | 'hoch' = 'quer'): PdfInput {
	const r = baseReport();
	r.gesamtbild =
		'Rhythmische, flüssige Fahrt mit gutem Tempo. Die Kurven werden sauber gesteuert, im Steilen wird der Radius aber kürzer und der Druck kommt spät. Die Grundposition ist meist stabil, nur beim Kurvenwechsel geht das Gewicht nach hinten.';
	const ratings: [string, Ampel, string, number][] = [
		['gb1', 'gruen', '', 0],
		['gb2', 'gelb', 'Im Flachen aus den Beinen, im Steilen setzt die Drehung im Oberkörper ein.', 1],
		['gb4', 'rot', 'Beim Kurvenwechsel bleibt der Körper hinten, der Druck auf dem neuen Außenski baut sich erst in der zweiten Kurvenhälfte auf. Gut zu sehen im ersten Standbild: Die Hüfte steht hinter den Fersen.', 2],
		['gb5', 'gelb', 'Knie gehen gut nach innen, das Becken folgt etwas spät.', 0],
		['rgp1', 'orange', 'Wenig Beugung im Sprunggelenk, die Arbeit kommt fast nur aus dem Knie.', 1],
		['rgp2', 'orange', 'Der linke Arm fällt nach jeder Linkskurve hinter den Körper, der Stockeinsatz kommt dadurch zu spät.', 2],
		['rgp4', 'gruen', '', 0],
		['ksp2', 'rot', 'Rücklage beim Auslösen, der Körperschwerpunkt bleibt hinter der Bindung.', 1],
		['kant1', 'gelb', '', 0],
		['dreh1', 'gruen', 'Saubere Drehung aus den Beinen, der Oberkörper bleibt ruhig.', 0],
		['dreh2', 'gelb', '', 0]
	];
	const img = format === 'quer' ? QUER : HOCH;
	const stills: PdfInput['stills'] = [];
	for (const [id, ampel, hinweis, n] of ratings) {
		rate(r, id, ampel, hinweis);
		for (let i = 0; i < n; i++) stills.push({ merkmal: id, ...img });
	}
	r.rangfolge = ['gb4', 'ksp2', 'rgp2'];
	r.korrekturmassnahmen = [
		'Fahren mit Stöcken quer vor dem Körper: Die Hände bleiben sichtbar vor dem Bauch, beide Stöcke zeigen ins Tal.',
		'Kurzschwung mit bewusstem Vorschieben der Hüfte vor jedem Kurvenwechsel, erst im Flachen, dann im Mittelsteilen.',
		'Schuhrandfahren: Druck spürbar vorne am Schuh halten, auch in der Kurvensteuerung.',
		'Stockeinsatz laut ansagen („und jetzt“), damit er vor dem Kurvenwechsel kommt.'
	];
	return { report: r, stills, instanz: { ...INSTANZ } };
}

/** The sample with report fields replaced. */
export function sampleWith(patch: Partial<ReportData>, instanz: Partial<PdfInput['instanz']> = {}): PdfInput {
	const s = sample();
	return { ...s, report: { ...s.report, ...patch }, instanz: { ...s.instanz, ...instanz } };
}

/** Ordinary German text of exactly n UTF-16 units, with `breaks` newlines spread over it. */
export function ordinaryText(n: number, breaks = 0): string {
	const words = 'Die Hüfte bleibt beim Kurvenwechsel hinten und der Druck auf dem Außenski kommt spät im Steilen'.split(' ');
	const parts: string[] = [];
	const segment = Math.floor((n - breaks) / (breaks + 1));
	let i = 0;
	for (let p = 0; p <= breaks; p++) {
		const len = p === breaks ? n - breaks - segment * breaks : segment;
		let s = '';
		while (s.length < len) s += (s ? ' ' : '') + words[i++ % words.length];
		parts.push(s.slice(0, len));
	}
	return parts.join('\n');
}

/** Only gb1 rated: Fassung, hint and stills as given. */
export function oneFeature(fassung: string, hinweis: string, stills: { jpeg: Uint8Array; breite: number; hoehe: number }[]): PdfInput {
	const r = baseReport();
	r.katalog = structuredClone(r.katalog);
	r.katalog.merkmale.find((m) => m.id === 'gb1')!.fassungen.Ski.fassung = fassung;
	rate(r, 'gb1', 'rot', hinweis);
	return { report: r, stills: stills.map((s) => ({ merkmal: 'gb1', ...s })), instanz: { ...INSTANZ } };
}

/** Longest allowed feature with ordinary text: 400 characters Fassung, 600 characters hint with 8 breaks, two stills of different orientation. */
export function longestFeature(): PdfInput {
	return oneFeature(ordinaryText(400), ordinaryText(600, 8), [HOCH, QUER]);
}

/**
 * Hint of 600 characters, 8 of them line breaks, the rest one wide character. Eight one-character
 * paragraphs and one long one give the most lines the limit allows (measured: 23 lines with W).
 */
export function wideHint(ch = 'W'): string {
	return `${ch}\n`.repeat(8) + ch.repeat(584);
}

/**
 * Taller than an empty page on its own: 400 × W as Fassung, the hint of em dashes (wider than W in
 * Hanken Grotesk), two stills of different orientation. With W alone the feature measures 255 mm and
 * only exceeds the page together with its group name.
 */
export function featureTallerThanAPage(): PdfInput {
	return oneFeature('W'.repeat(400), wideHint('—'), [HOCH, QUER]);
}
