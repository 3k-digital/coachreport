import { jsPDF } from 'jspdf';

/** The four type roles of the PDF (spec 7.1). */
export type FontKey = 'titel' | 'text' | 'textFett' | 'mono';

/** Measures how many lines `text` takes in the given font, size (pt) and width (mm). */
export type Measure = (text: string, font: FontKey, sizePt: number, widthMm: number) => number;

/** Reads one font file from `schriften/` by name. Browser: fetch from the bundle; tests: readFileSync. */
export type FontReader = (name: string) => Promise<Uint8Array>;

export const FONT_FILES: Record<FontKey, string> = {
	titel: 'Bricolage-SemiBold.ttf',
	text: 'Hanken-Regular.ttf',
	textFett: 'Hanken-SemiBold.ttf',
	mono: 'JetBrainsMono-Regular.ttf'
};

/** Family and style under which each role is registered with jsPDF. */
export const FONT_FACE: Record<FontKey, [string, string]> = {
	titel: ['Bricolage', 'normal'],
	text: ['Hanken', 'normal'],
	textFett: ['Hanken', 'bold'],
	mono: ['Mono', 'normal']
};

const KEYS = Object.keys(FONT_FILES) as FontKey[];

export type FontSet = {
	/** Font files as binary strings, the form jsPDF's virtual file system takes. */
	files: Record<FontKey, string>;
	/** Code points that all four fonts can draw. */
	supported: Set<number>;
};

/** mm per pt. */
export const PT = 25.4 / 72;

// ---------------------------------------------------------------- cmap

/**
 * Code points with a glyph in the font's Unicode cmap (formats 4 and 12, glyph 0 excluded).
 * Only the BMP counts: jsPDF looks glyphs up per UTF-16 unit, so a character outside the BMP
 * could not be drawn even if the font had it.
 */
export function cmapCodePoints(font: Uint8Array): Set<number> {
	const v = new DataView(font.buffer, font.byteOffset, font.byteLength);
	const numTables = v.getUint16(4);
	let cmap = -1;
	for (let i = 0; i < numTables; i++) {
		const rec = 12 + i * 16;
		const tag = String.fromCharCode(font[rec], font[rec + 1], font[rec + 2], font[rec + 3]);
		if (tag === 'cmap') cmap = v.getUint32(rec + 8);
	}
	if (cmap < 0) throw new Error('Font without cmap table');
	const out = new Set<number>();
	const subtables = v.getUint16(cmap + 2);
	for (let i = 0; i < subtables; i++) {
		const rec = cmap + 4 + i * 8;
		const platform = v.getUint16(rec);
		const encoding = v.getUint16(rec + 2);
		const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
		if (!unicode) continue;
		const at = cmap + v.getUint32(rec + 4);
		const format = v.getUint16(at);
		if (format === 4) readFormat4(v, at, out);
		else if (format === 12) readFormat12(v, at, out);
	}
	return out;
}

function readFormat4(v: DataView, at: number, out: Set<number>): void {
	const segCount = v.getUint16(at + 6) / 2;
	const ends = at + 14;
	const starts = ends + segCount * 2 + 2;
	const deltas = starts + segCount * 2;
	const rangeOffsets = deltas + segCount * 2;
	for (let s = 0; s < segCount; s++) {
		const end = v.getUint16(ends + s * 2);
		const start = v.getUint16(starts + s * 2);
		const delta = v.getInt16(deltas + s * 2);
		const ro = v.getUint16(rangeOffsets + s * 2);
		for (let c = start; c <= end && c !== 0xffff; c++) {
			let glyph: number;
			if (ro === 0) glyph = (c + delta) & 0xffff;
			else {
				const g = v.getUint16(rangeOffsets + s * 2 + ro + (c - start) * 2);
				glyph = g === 0 ? 0 : (g + delta) & 0xffff;
			}
			if (glyph !== 0) out.add(c);
		}
	}
}

function readFormat12(v: DataView, at: number, out: Set<number>): void {
	const groups = v.getUint32(at + 12);
	for (let g = 0; g < groups; g++) {
		const rec = at + 16 + g * 12;
		const start = v.getUint32(rec);
		const end = Math.min(v.getUint32(rec + 4), 0xffff);
		const glyph = v.getUint32(rec + 8);
		for (let c = start; c <= end; c++) if (glyph + (c - start) !== 0) out.add(c);
	}
}

// ---------------------------------------------------------------- loading

let current: FontSet | null = null;

function binaryString(bytes: Uint8Array): string {
	let s = '';
	for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return s;
}

/** Loads the four fonts through `read`, keeps them for later PDFs and for `pdfSafeText`. */
export async function loadFonts(read: FontReader): Promise<FontSet> {
	const bytes = await Promise.all(KEYS.map((k) => read(FONT_FILES[k])));
	const sets = bytes.map(cmapCodePoints);
	const supported = new Set([...sets[0]].filter((c) => sets.every((s) => s.has(c))));
	const files = Object.fromEntries(KEYS.map((k, i) => [k, binaryString(bytes[i])])) as Record<FontKey, string>;
	current = { files, supported };
	return current;
}

/** The fonts loaded last, or null before the first `loadFonts`. */
export function loadedFonts(): FontSet | null {
	return current;
}

/**
 * Replaces every code point that one of the four fonts cannot draw with `?`. Newlines stay.
 * Text is NFC-normalized first, so that a decomposed umlaut uses the font's precomposed glyph.
 */
export function pdfSafeText(s: string): string {
	const fonts = current;
	if (!fonts) throw new Error('pdfSafeText needs loaded fonts');
	let out = '';
	for (const ch of s.normalize('NFC')) {
		const cp = ch.codePointAt(0)!;
		out += cp === 0x0a || fonts.supported.has(cp) ? ch : '?';
	}
	return out;
}

// ---------------------------------------------------------------- jsPDF and measuring

/** A new A4 document (mm) with the four fonts registered. */
export function newPdfDoc(fonts: FontSet): jsPDF {
	const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
	for (const k of KEYS) {
		const file = `${k}.ttf`;
		doc.addFileToVFS(file, fonts.files[k]);
		doc.addFont(file, FONT_FACE[k][0], FONT_FACE[k][1], 'Identity-H');
	}
	return doc;
}

/** Width of a single line in mm. */
export function textWidth(doc: jsPDF, text: string, font: FontKey, sizePt: number): number {
	doc.setFont(...FONT_FACE[font]);
	return doc.getStringUnitWidth(text) * sizePt * PT;
}

/**
 * Breaks text into lines no wider than `widthMm`: at spaces, at newlines, and inside a word
 * when the word alone is too wide (spec 7.1, long strings break mid-word).
 */
export function wrap(doc: jsPDF, text: string, font: FontKey, sizePt: number, widthMm: number): string[] {
	const width = (s: string) => textWidth(doc, s, font, sizePt);
	const lines: string[] = [];
	for (const paragraph of text.split('\n')) {
		let line = '';
		for (const word of paragraph.split(' ')) {
			const candidate = line ? `${line} ${word}` : word;
			if (width(candidate) <= widthMm) {
				line = candidate;
				continue;
			}
			if (line) lines.push(line);
			// The word starts a new line; split it while it is too wide on its own.
			let rest = [...word];
			while (rest.length > 1 && width(rest.join('')) > widthMm) {
				let n = 1;
				while (n < rest.length && width(rest.slice(0, n + 1).join('')) <= widthMm) n++;
				lines.push(rest.slice(0, n).join(''));
				rest = rest.slice(n);
			}
			line = rest.join('');
		}
		lines.push(line);
	}
	return lines;
}

/** `measure` for `planLayout`, backed by the fonts registered in `doc`. */
export function measurer(doc: jsPDF): Measure {
	return (text, font, sizePt, widthMm) => wrap(doc, text, font, sizePt, widthMm).length;
}
