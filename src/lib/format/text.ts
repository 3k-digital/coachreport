import { LIMITS } from '#lib/format/limits.ts';

export type TextField = 'fahrerin' | 'coach' | 'fahraufgabe' | 'hinweis' | 'korrekturmassnahme' | 'gesamtbild';

const MAX: Record<TextField, number> = {
	fahrerin: LIMITS.fahrerin, coach: LIMITS.coach, fahraufgabe: LIMITS.fahraufgabe,
	hinweis: LIMITS.hinweis, korrekturmassnahme: LIMITS.korrekturmassnahme, gesamtbild: LIMITS.gesamtbild
};
const LINES: Record<TextField, number> = {
	fahrerin: 0, coach: 0, fahraufgabe: 0, hinweis: LIMITS.zeilenHinweis, korrekturmassnahme: 0, gesamtbild: LIMITS.zeilenGesamtbild
};

/** Cuts an input to the field limits: UTF-16 units and number of line breaks (spec 4.2). */
export function limitText(field: TextField, value: string): string {
	let kept = 0;
	let out = '';
	// Line breaks first (CRLF and lone CR become LF), then drop every character the validator rejects.
	const clean = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, '');
	for (const ch of clean) {
		if (ch === '\n') {
			if (kept >= LINES[field]) continue;
			kept++;
		}
		out += ch;
	}
	if (out.length > MAX[field]) {
		out = out.slice(0, MAX[field]);
		const last = out.charCodeAt(out.length - 1);
		if (last >= 0xd800 && last <= 0xdbff) out = out.slice(0, -1); // never leave half a surrogate pair
	}
	return out;
}

/**
 * The video's file name as the report keeps it (format 1, `video.dateiname`): every control character
 * removed, cut to the limit in UTF-16 units without splitting a surrogate pair, `Video` if nothing is left.
 */
export function videoFileName(name: string): string {
	let out = name.replace(/[\u0000-\u001f\u007f-\u009f]/g, '');
	if (out.length > LIMITS.dateiname) {
		out = out.slice(0, LIMITS.dateiname);
		const last = out.charCodeAt(out.length - 1);
		if (last >= 0xd800 && last <= 0xdbff) out = out.slice(0, -1);
	}
	return out === '' ? 'Video' : out;
}
