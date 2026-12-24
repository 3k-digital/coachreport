import { inflateSync } from 'node:zlib';

/**
 * Small reader for the PDFs jsPDF writes: enough to check text and document properties in tests.
 * Text with embedded fonts is glyph-encoded (Identity-H); the reader maps it back through each
 * font's ToUnicode CMap. Not a general PDF parser.
 */
type Pdf = { objects: Map<number, { dict: string; stream: string | null }> };

function latin1(bytes: Uint8Array): string {
	let s = '';
	for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return s;
}

async function parse(file: Blob): Promise<Pdf> {
	const raw = latin1(new Uint8Array(await file.arrayBuffer()));
	const objects: Pdf['objects'] = new Map();
	const re = /(\d+) 0 obj\s*/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(raw))) {
		const start = m.index + m[0].length;
		const streamAt = raw.indexOf('stream', start);
		const endAt = raw.indexOf('endobj', start);
		if (streamAt !== -1 && streamAt < endAt) {
			const dict = raw.slice(start, streamAt);
			const length = Number(/\/Length (\d+)/.exec(dict)?.[1]);
			let dataAt = streamAt + 'stream'.length;
			if (raw[dataAt] === '\r') dataAt++;
			if (raw[dataAt] === '\n') dataAt++;
			let data = raw.slice(dataAt, dataAt + length);
			if (dict.includes('/FlateDecode')) data = latin1(inflateSync(Buffer.from(data, 'latin1')));
			objects.set(Number(m[1]), { dict, stream: data });
			re.lastIndex = dataAt + length;
		} else {
			objects.set(Number(m[1]), { dict: raw.slice(start, endAt), stream: null });
			re.lastIndex = endAt;
		}
	}
	return { objects };
}

/** Decodes a PDF literal string body: escapes and, with a BOM, UTF-16BE. */
function literal(body: string): string {
	const bytes = body.replace(/\\([0-7]{1,3}|.)/gs, (_, e: string) => {
		if (/^[0-7]+$/.test(e)) return String.fromCharCode(parseInt(e, 8));
		return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[e] ?? e;
	});
	if (!bytes.startsWith('\xfe\xff')) return bytes;
	let out = '';
	for (let i = 2; i + 1 < bytes.length; i += 2) out += String.fromCharCode((bytes.charCodeAt(i) << 8) | bytes.charCodeAt(i + 1));
	return out;
}

function toUnicode(cmap: string): Map<number, string> {
	const map = new Map<number, string>();
	for (const section of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
		for (const [, code, uni] of section[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
			let s = '';
			for (let i = 0; i < uni.length; i += 4) s += String.fromCharCode(parseInt(uni.slice(i, i + 4), 16));
			map.set(parseInt(code, 16), s);
		}
	}
	return map;
}

/** Text of all pages in page order, one shown string per line. */
export async function pdfText(file: Blob): Promise<string> {
	const { objects } = await parse(file);
	const ref = (dict: string, key: string) => Number(new RegExp(`/${key} (\\d+) 0 R`).exec(dict)?.[1]);
	// Font resource names (F1, F2, ...) to their ToUnicode maps.
	const fonts = new Map<string, Map<number, string>>();
	for (const { dict } of objects.values()) {
		const res = /\/Font\s*<<([\s\S]*?)>>/.exec(dict);
		if (!res) continue;
		for (const [, name, num] of res[1].matchAll(/\/(\w+) (\d+) 0 R/g)) {
			const cmapRef = ref(objects.get(Number(num))?.dict ?? '', 'ToUnicode');
			const cmap = objects.get(cmapRef)?.stream;
			if (cmap) fonts.set(name, toUnicode(cmap));
		}
	}
	const pagesObj = [...objects.values()].find((o) => /\/Type \/Pages/.test(o.dict))!;
	const kids = [.../\/Kids \[([^\]]*)\]/.exec(pagesObj.dict)![1].matchAll(/(\d+) 0 R/g)].map((k) => Number(k[1]));
	const out: string[] = [];
	for (const kid of kids) {
		const content = objects.get(ref(objects.get(kid)!.dict, 'Contents'))?.stream ?? '';
		let font: Map<number, string> | undefined;
		for (const t of content.matchAll(/\/(\w+) [\d.]+ Tf|<([0-9a-fA-F]*)> Tj|\(((?:\\.|[^\\)])*)\) Tj/g)) {
			if (t[1]) font = fonts.get(t[1]);
			else if (t[2] !== undefined) {
				let s = '';
				for (let i = 0; i < t[2].length; i += 4) s += font?.get(parseInt(t[2].slice(i, i + 4), 16)) ?? '�';
				out.push(s);
			} else out.push(literal(t[3]));
		}
	}
	return out.join('\n');
}

/** Document information (Title, Subject, Author, Creator, ...) and the catalog's /Lang. */
export async function pdfInfo(file: Blob): Promise<Record<string, string>> {
	const { objects } = await parse(file);
	const info: Record<string, string> = {};
	for (const { dict } of objects.values()) {
		if (dict.includes('/Producer') || dict.includes('/Type /Catalog')) {
			for (const [, key, body] of dict.matchAll(/\/(\w+) \(((?:\\.|[^\\)])*)\)/gs)) info[key] = literal(body);
		}
	}
	return info;
}

/** Number of pages. */
export async function pdfPageCount(file: Blob): Promise<number> {
	const { objects } = await parse(file);
	return [...objects.values()].filter((o) => /\/Type \/Page\b(?!s)/.test(o.dict)).length;
}
