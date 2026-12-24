import { config } from '#lib/config.ts';
import { reportFileName } from '#lib/files/names.ts';
import { LIMITS } from '#lib/format/limits.ts';
import type { ReportData, ReportFile, ReportRecord, StillEntry, StillRecord } from '#lib/format/types.ts';
import { validateReportFile } from '#lib/format/validate.ts';

/** Plain Base64 of the bytes, in chunks so the argument list of fromCharCode stays short. */
function base64OfBytes(bytes: Uint8Array): string {
	let bin = '';
	for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(bin);
}

/** The report fields of format 1 (spec 8.6), without the two that stay on the device. */
function reportData(r: ReportRecord): ReportData {
	return {
		kennung: r.kennung, angelegt: r.angelegt, geaendert: r.geaendert, fahrerin: r.fahrerin, coach: r.coach,
		datum: r.datum, disziplin: r.disziplin, fahraufgabe: r.fahraufgabe, gesamtbild: r.gesamtbild,
		auswahl: r.auswahl, bewertungen: r.bewertungen, rangfolge: r.rangfolge,
		korrekturmassnahmen: r.korrekturmassnahmen, videoposition: r.videoposition, video: r.video, katalog: r.katalog
	};
}

async function stillEntry(s: StillRecord): Promise<StillEntry> {
	const jpeg = base64OfBytes(new Uint8Array(await s.jpeg.arrayBuffer()));
	return { kennung: s.kennung, merkmal: s.merkmal, zeit: s.zeit, breite: s.breite, hoehe: s.hoehe, jpeg };
}

/** The explanation for a person who opens the file as text. A very long address would burst the limit of `info`; `instanz` still carries it. */
function infoSentence(adresse: string): string {
	const full = `Dies ist eine Coachreport-Report-Datei, Format 1. Sie wird in Coachreport (${adresse}) über „Report-Datei laden“ geöffnet.`;
	if (full.length <= LIMITS.info) return full;
	return 'Dies ist eine Coachreport-Report-Datei, Format 1. Sie wird in Coachreport über „Report-Datei laden“ geöffnet. Die Adresse steht im Feld „instanz“.';
}

/**
 * The report file of spec 8.1: JSON in UTF-8 without BOM, typed as text, with the stills embedded.
 * No video, no video reference, no counter. Stills are read one after the other.
 * The file passes the same format 1 check as on loading (spec 8.6) before it is created; otherwise this
 * rejects, so the sender learns it and not the receiver.
 */
export async function createReportFile(r: ReportRecord, stills: StillRecord[], now: Date): Promise<File> {
	const standbilder: StillEntry[] = [];
	for (const s of stills) standbilder.push(await stillEntry(s));
	const file: ReportFile = {
		info: infoSentence(config.adresse),
		format: 1,
		app: config.appVersion,
		instanz: config.adresse,
		erstellt: now.toISOString(),
		report: reportData(r),
		standbilder
	};
	const check = validateReportFile(file);
	if (!check.ok) throw new Error(`Report file fails the format 1 check: ${check.detail}`);
	// A string part of a Blob is encoded as UTF-8 without a BOM.
	return new File([JSON.stringify(file, null, 2)], reportFileName(r.fahrerin, r.datum), { type: 'text/plain' });
}
