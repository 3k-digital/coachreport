import type { Catalog, CatalogMerkmal, Fassung } from '#lib/format/types.ts';
import { checkCatalog } from './check.ts';

export class CatalogError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CatalogError';
	}
}

function splitHeader(md: string): { header: string[]; body: string[] } {
	const lines = md.replace(/^﻿/, '').split(/\r?\n/);
	if (lines[0]?.trim() !== '---') throw new CatalogError('Kopfblock fehlt: Die Datei beginnt nicht mit "---"');
	const end = lines.indexOf('---', 1);
	if (end === -1) throw new CatalogError('Kopfblock ist nicht geschlossen: zweites "---" fehlt');
	return { header: lines.slice(1, end), body: lines.slice(end + 1) };
}

function unquote(v: string): string {
	const t = v.trim();
	return t.length >= 2 && /^(".*"|'.*')$/.test(t) ? t.slice(1, -1) : t;
}

/** Reads exactly the shapes of the header: `key: value`, one `lizenz` block, one `disziplinen` list. */
function parseHeader(lines: string[]): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	let section: 'lizenz' | 'disziplinen' | null = null;
	let current: Record<string, string> | null = null;
	for (const raw of lines) {
		if (raw.trim() === '' || raw.trim().startsWith('#')) continue;
		if (!/^\s/.test(raw)) {
			const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
			if (!m) throw new CatalogError(`Kopfblock: Zeile nicht lesbar: "${raw}"`);
			const [, key, value] = m;
			section = null;
			if (value === '' && key === 'lizenz') {
				out.lizenz = {};
				section = 'lizenz';
			} else if (value === '' && key === 'disziplinen') {
				out.disziplinen = [];
				section = 'disziplinen';
			} else out[key] = unquote(value);
			continue;
		}
		if (section === 'lizenz') {
			const m = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
			if (!m) throw new CatalogError(`Kopfblock: Zeile in "lizenz" nicht lesbar: "${raw}"`);
			(out.lizenz as Record<string, string>)[m[1]] = unquote(m[2]);
		} else if (section === 'disziplinen') {
			const item = /^\s+-\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
			const cont = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
			if (item) {
				current = { [item[1]]: unquote(item[2]) };
				(out.disziplinen as Record<string, string>[]).push(current);
			} else if (cont && current) current[cont[1]] = unquote(cont[2]);
			else throw new CatalogError(`Kopfblock: Zeile in "disziplinen" nicht lesbar: "${raw}"`);
		} else throw new CatalogError(`Kopfblock: eingerückte Zeile ohne Block: "${raw}"`);
	}
	return out;
}

/** Entries start at `## `; fields are `- **Name:** value`. Comments and other text are ignored. */
function parseEntries(lines: string[]): { title: string; fields: Map<string, string> }[] {
	const entries: { title: string; fields: Map<string, string> }[] = [];
	let cur: { title: string; fields: Map<string, string> } | null = null;
	for (const line of lines) {
		if (line.startsWith('## ')) {
			cur = { title: line.slice(3).trim(), fields: new Map() };
			entries.push(cur);
			continue;
		}
		if (!cur) continue;
		const m = /^- \*\*(.+?):\*\*\s*(.*)$/.exec(line);
		if (m) cur.fields.set(m[1].trim(), m[2].trim());
	}
	return entries;
}

function intOrNaN(v: unknown): number {
	return typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : NaN;
}

/** Parses the catalog Markdown and validates it. Throws CatalogError with all reasons. */
export function parseCatalog(md: string): Catalog {
	const { header, body } = splitHeader(md);
	const h = parseHeader(header);
	const errors: string[] = [];
	for (const k of ['name', 'version', 'urheber', 'einrichtung', 'jahr', 'lizenz', 'quelle', 'disziplinen']) {
		if (!Object.hasOwn(h, k)) errors.push(`Kopfblock unvollständig: "${k}" fehlt`);
	}
	if (Object.hasOwn(h, 'lizenz') && (typeof h.lizenz !== 'object' || h.lizenz === null)) {
		errors.push('Kopfblock: "lizenz" muss ein Block aus "name" und "link" sein, kein einzelner Wert');
	}
	if (Object.hasOwn(h, 'disziplinen') && !Array.isArray(h.disziplinen)) {
		errors.push('Kopfblock: "disziplinen" muss eine Liste aus "name" und "schluessel" sein, kein einzelner Wert');
	}
	if (errors.length) throw new CatalogError(errors.join('\n'));
	const liz = h.lizenz as Record<string, string>;
	for (const k of ['name', 'link']) if (!Object.hasOwn(liz, k)) errors.push(`Kopfblock unvollständig: "lizenz.${k}" fehlt`);
	const dis = h.disziplinen as Record<string, string>[];
	for (const d of dis) for (const k of ['name', 'schluessel']) if (!Object.hasOwn(d, k)) errors.push(`Kopfblock unvollständig: Disziplin ohne "${k}"`);
	if (errors.length) throw new CatalogError(errors.join('\n'));

	const keys = dis.map((d) => d.schluessel);
	const merkmale: CatalogMerkmal[] = parseEntries(body).map((e, i) => {
		const where = `Eintrag ${i + 1} "${e.title}"`;
		for (const req of ['ID', 'Gruppe']) if (!e.fields.has(req)) errors.push(`${where}: Pflichtfeld "${req}" fehlt`);
		const id = e.fields.get('ID') ?? '';
		const label = id ? `Merkmal ${id}` : where;
		const fassungen: Record<string, Fassung> = {};
		for (const k of keys) {
			const fassung = e.fields.get(k) ?? '';
			if (fassung === '') {
				fassungen[k] = { fassung: '', kurz: '', fehler: '' };
				continue;
			}
			const fehler = e.fields.get(`Fehler ${k}`) ?? '';
			if (fehler === '') errors.push(`${label}: Pflichtfeld "Fehler ${k}" fehlt`);
			fassungen[k] = { fassung, kurz: e.fields.get(`Kurz ${k}`) || fassung, fehler };
		}
		return { id, gruppe: e.fields.get('Gruppe') ?? '', fassungen };
	});

	const catalog: Catalog = {
		name: String(h.name),
		version: intOrNaN(h.version),
		urheber: String(h.urheber),
		einrichtung: String(h.einrichtung),
		jahr: intOrNaN(h.jahr),
		lizenz: { name: liz.name, link: liz.link },
		quelle: String(h.quelle),
		disziplinen: dis.map((d) => ({ name: d.name, schluessel: d.schluessel })),
		merkmale
	};
	// The checker repeats a few of the findings above; keep each reason once.
	for (const r of checkCatalog(catalog)) if (!errors.includes(r)) errors.push(r);
	if (errors.length) throw new CatalogError(errors.join('\n'));
	return catalog;
}
