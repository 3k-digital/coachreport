import { LIMITS } from '#lib/format/limits.ts';
import type { ReportFile } from '#lib/format/types.ts';
import { upgradeFile } from '#lib/format/upgrade.ts';
import { validateReportFile } from '#lib/format/validate.ts';

export type ReadResult = { ok: true; file: ReportFile } | { ok: false; reason: 'kaputt' | 'neuer' | 'zu-gross' };

/** Bytes of plain Base64; the caller has checked the text (validateReportFile). */
export function bytesOfBase64(s: string): Uint8Array<ArrayBuffer> {
	const bin = atob(s);
	const bytes = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
	return bytes;
}

/** The JPEG of a still entry as a Blob. */
export function jpegBlob(base64: string): Blob {
	return new Blob([bytesOfBase64(base64)], { type: 'image/jpeg' });
}

/** Decodes a JPEG in the browser and drops the pixels at once; rejects if it does not decode. */
export async function decodeJpeg(jpeg: Blob): Promise<void> {
	(await createImageBitmap(jpeg)).close();
}

/**
 * Reads a report file as untrusted input, in the order of spec 8.3: size before reading anything,
 * JSON, format number (newer is rejected, older lifted), structure and relations, then every still
 * decoded one after the other. All or nothing; writes nothing.
 */
export async function readReportFile(file: File, decode: (jpeg: Blob) => Promise<void>): Promise<ReadResult> {
	if (file.size > LIMITS.dateiBytes) return { ok: false, reason: 'zu-gross' };
	let parsed: unknown;
	try {
		parsed = JSON.parse(await file.text());
	} catch {
		return { ok: false, reason: 'kaputt' };
	}
	const upgraded = upgradeFile(parsed);
	if (!upgraded.ok) return { ok: false, reason: upgraded.reason };
	const checked = validateReportFile(upgraded.value);
	if (!checked.ok) return { ok: false, reason: 'kaputt' };
	for (const still of checked.value.standbilder) {
		try {
			await decode(jpegBlob(still.jpeg));
		} catch {
			return { ok: false, reason: 'kaputt' };
		}
	}
	return { ok: true, file: checked.value };
}
