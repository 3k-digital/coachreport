import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { LIMITS } from '#lib/format/limits.ts';
import { checkCatalog } from './check.ts';
import { CatalogError, parseCatalog } from './parse.ts';

const SHIPPED = readFileSync('katalog/merkmale.md', 'utf8');

/** Removes every line that contains the marker. */
function without(marker: string, md = SHIPPED): string {
	return md
		.split('\n')
		.filter((l) => !l.includes(marker))
		.join('\n');
}

function withoutHeaderField(key: string): string {
	return SHIPPED.split('\n')
		.filter((l) => !l.startsWith(`${key}:`))
		.join('\n');
}

/** Replaces the first occurrence of a line. */
function swap(from: string, to: string, md = SHIPPED): string {
	expect(md).toContain(from);
	return md.replace(from, to);
}

/** Builds a small catalog with n features and the given header lines. */
function small(opts: { n?: number; disziplinen?: string[]; extra?: string; fassung?: string; kurz?: string; link?: string; id?: string } = {}): string {
	const dis = opts.disziplinen ?? ['Ski'];
	const head = [
		'---',
		'name: T',
		'version: 1',
		'urheber: U',
		'einrichtung: E',
		'jahr: 2026',
		'lizenz:',
		'  name: L',
		`  link: ${opts.link ?? 'https://example.org/l'}`,
		'quelle: https://example.org/q',
		'disziplinen:',
		...dis.flatMap((k) => [`  - name: D${k}`, `    schluessel: ${k}`]),
		'---',
		''
	];
	const body: string[] = [];
	for (let i = 0; i < (opts.n ?? 1); i++) {
		body.push(`## ${i}`, '', `- **ID:** ${opts.id ?? `m${i}`}`, '- **Gruppe:** G');
		for (const k of dis) {
			body.push(`- **${k}:** ${opts.fassung ?? 'Text'}`, `- **Kurz ${k}:** ${opts.kurz ?? 'K'}`, `- **Fehler ${k}:** F`);
		}
		body.push('- **Anmerkung:** x', '');
	}
	return head.join('\n') + body.join('\n') + (opts.extra ?? '');
}

describe('parseCatalog', () => {
	test('reads the shipped catalog', () => {
		const c = parseCatalog(SHIPPED);
		expect(c.name).toBe('Merkmale hochwertiger Kurven');
		expect(c.merkmale).toHaveLength(17);
		expect(c.disziplinen.map((d) => d.schluessel)).toEqual(['Ski', 'Snowboard']);
		expect(c.merkmale.filter((m) => m.fassungen.Snowboard.fassung === '')).toHaveLength(1);
		expect(checkCatalog(c)).toEqual([]);
	});

	test('a feature missing in one discipline has empty fassung, kurz and fehler there', () => {
		const m = parseCatalog(SHIPPED).merkmale.find((x) => x.id === 'rgp4')!;
		expect(m.fassungen.Snowboard).toEqual({ fassung: '', kurz: '', fehler: '' });
		expect(m.fassungen.Ski.fassung).not.toBe('');
	});

	test('missing short title falls back to the full wording', () => {
		const md = swap('- **Kurz Ski:** Rhythmisch und kurvenangepasst', '- **Kurz Ski:**');
		const m = parseCatalog(md).merkmale[0];
		expect(m.fassungen.Ski.kurz).toBe(m.fassungen.Ski.fassung);
		expect(m.fassungen.Snowboard.kurz).toBe('Rhythmisch und kurvenangepasst');
	});

	test('build fails on a missing required field', () => {
		expect(() => parseCatalog(without('**Gruppe:**'))).toThrow(CatalogError);
	});

	test('build fails on a missing Fehler field when the wording exists', () => {
		expect(() => parseCatalog(without('**Fehler Ski:**'))).toThrow(/Fehler Ski/);
	});

	test('build fails on a duplicate ID', () => {
		expect(() => parseCatalog(swap('- **ID:** gb2', '- **ID:** gb1'))).toThrow(/gb1/);
	});

	test('build fails on a duplicate discipline key', () => {
		expect(() => parseCatalog(small({ disziplinen: ['Ski', 'Ski'] }))).toThrow(/Ski/);
	});

	test('build fails on an incomplete header block', () => {
		expect(() => parseCatalog(withoutHeaderField('urheber'))).toThrow(/urheber/);
	});

	test('build fails without a header block', () => {
		expect(() => parseCatalog('# Merkmale\n')).toThrow(CatalogError);
	});

	test('groups keep file order and Anmerkung is ignored', () => {
		const c = parseCatalog(SHIPPED);
		const groups = c.merkmale.map((m) => m.gruppe).filter((g, i, a) => a.indexOf(g) === i);
		expect(groups[0]).toBe('Gesamtbild und hochwertige Kurven');
		expect(groups).toEqual(
			SHIPPED.split('\n')
				.filter((l) => l.startsWith('- **Gruppe:**'))
				.map((l) => l.replace('- **Gruppe:**', '').trim())
				.filter((g, i, a) => a.indexOf(g) === i)
		);
		expect(c.merkmale.map((m) => m.id)[0]).toBe('gb1');
		expect(JSON.stringify(c)).not.toContain('Snowboard bleibt leer');
		expect(JSON.stringify(c)).not.toContain('Anmerkung');
	});
});

describe('build fails above each limit', () => {
	test('baseline small catalog is valid', () => {
		expect(parseCatalog(small()).merkmale).toHaveLength(1);
	});
	test('60 features pass, 61 fail', () => {
		expect(parseCatalog(small({ n: LIMITS.maxMerkmale })).merkmale).toHaveLength(60);
		expect(() => parseCatalog(small({ n: LIMITS.maxMerkmale + 1 }))).toThrow(/61 Merkmale/);
	});
	test('6 disciplines pass, 7 fail', () => {
		const six = ['A', 'B', 'C', 'D', 'E', 'F'];
		expect(parseCatalog(small({ disziplinen: six })).disziplinen).toHaveLength(6);
		expect(() => parseCatalog(small({ disziplinen: [...six, 'G'] }))).toThrow(/7 Disziplinen/);
	});
	test('wording of 400 characters passes, 401 fail', () => {
		expect(parseCatalog(small({ fassung: 'a'.repeat(400) })).merkmale).toHaveLength(1);
		expect(() => parseCatalog(small({ fassung: 'a'.repeat(401) }))).toThrow(/401 Zeichen/);
	});
	test('short title of 80 characters passes, 81 fail', () => {
		expect(parseCatalog(small({ kurz: 'k'.repeat(80) })).merkmale).toHaveLength(1);
		expect(() => parseCatalog(small({ kurz: 'k'.repeat(81) }))).toThrow(/81 Zeichen/);
	});
	test('an ID with capital letters fails', () => {
		expect(() => parseCatalog(small({ id: 'Gb1' }))).toThrow(/Gb1/);
	});
	test('an ID of 33 characters fails', () => {
		expect(() => parseCatalog(small({ id: 'a'.repeat(33) }))).toThrow(CatalogError);
	});
	test('a link without https:// fails', () => {
		expect(() => parseCatalog(small({ link: 'http://example.org/l' }))).toThrow(/https/);
	});
	test('a link of 301 characters fails', () => {
		expect(() => parseCatalog(small({ link: `https://example.org/${'a'.repeat(281)}` }))).toThrow(/301 Zeichen/);
	});
});

describe('checkCatalog', () => {
	const valid = () => structuredClone(parseCatalog(SHIPPED));

	test('rejects non-objects', () => {
		expect(checkCatalog(null)).not.toEqual([]);
		expect(checkCatalog('x')).not.toEqual([]);
	});
	test('rejects unknown fields on every level', () => {
		const a = valid() as unknown as Record<string, unknown>;
		a.extra = 1;
		expect(checkCatalog(a).join()).toContain('extra');
		const b = valid();
		(b.merkmale[0] as unknown as Record<string, unknown>).anmerkung = 'x';
		expect(checkCatalog(b).join()).toContain('anmerkung');
		const c = valid();
		(c.merkmale[0].fassungen.Ski as unknown as Record<string, unknown>).x = 1;
		expect(checkCatalog(c).join()).toContain('"x"');
	});
	test('rejects fassungen that do not match the discipline keys', () => {
		const a = valid();
		delete a.merkmale[0].fassungen.Snowboard;
		expect(checkCatalog(a).join()).toContain('Snowboard');
		const b = valid();
		b.merkmale[0].fassungen.Telemark = { fassung: 'x', kurz: 'x', fehler: 'x' };
		expect(checkCatalog(b).join()).toContain('Telemark');
	});
	test('rejects jahr and version out of range', () => {
		const a = valid();
		a.jahr = 1999;
		expect(checkCatalog(a).join()).toContain('jahr');
		const b = valid();
		b.version = 0;
		expect(checkCatalog(b).join()).toContain('version');
		const c = valid();
		c.version = 1.5;
		expect(checkCatalog(c).join()).toContain('version');
	});
	test('rejects duplicate IDs and a discipline key with a bad character', () => {
		const a = valid();
		a.merkmale[1].id = a.merkmale[0].id;
		expect(checkCatalog(a).join()).toContain('doppelt');
		const b = valid();
		b.disziplinen[0].schluessel = 'Ski alpin';
		expect(checkCatalog(b).join()).toContain('Ski alpin');
	});
});
