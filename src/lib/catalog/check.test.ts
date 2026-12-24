import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { checkCatalog } from './check.ts';
import { CatalogError, parseCatalog } from './parse.ts';

const SHIPPED = readFileSync('katalog/merkmale.md', 'utf8');
const valid = () => structuredClone(parseCatalog(SHIPPED));
type C = ReturnType<typeof valid>;
const rep = (n: number) => 'a'.repeat(n);

describe('checkCatalog on untrusted input', () => {
	test('an inherited property name as discipline key is not taken as present in fassungen', () => {
		for (const key of ['constructor', 'toString', 'valueOf', 'hasOwnProperty']) {
			const c = valid();
			c.disziplinen = [{ name: 'X', schluessel: key }];
			for (const m of c.merkmale) m.fassungen = {};
			expect(checkCatalog(c).join('\n')).toContain(`Disziplin "${key}" fehlt in fassungen`);
		}
	});

	test('an inherited property name inside fassungen is an unknown discipline only if own', () => {
		const c = valid();
		c.merkmale[0].fassungen = Object.create({ Ski: c.merkmale[0].fassungen.Ski, Snowboard: c.merkmale[0].fassungen.Snowboard });
		expect(checkCatalog(c).join('\n')).toContain('fehlt in fassungen');
	});

	const limitCases: [string, (c: C, n: number) => void, number][] = [
		['fehler', (c, n) => (c.merkmale[0].fassungen.Ski.fehler = rep(n)), 400],
		['gruppe', (c, n) => (c.merkmale[0].gruppe = rep(n)), 80],
		['katalogName', (c, n) => (c.name = rep(n)), 120],
		['urheber', (c, n) => (c.urheber = rep(n)), 200],
		['einrichtung', (c, n) => (c.einrichtung = rep(n)), 200],
		['disziplinName', (c, n) => (c.disziplinen[0].name = rep(n)), 40],
		['lizenzName', (c, n) => (c.lizenz.name = rep(n)), 80],
		[
			'disziplin-Schluessel',
			(c, n) => {
				const old = c.disziplinen[0].schluessel;
				c.disziplinen[0].schluessel = rep(n);
				for (const m of c.merkmale) {
					m.fassungen[rep(n)] = m.fassungen[old];
					delete m.fassungen[old];
				}
			},
			32
		],
		['id', (c, n) => (c.merkmale[0].id = rep(n)), 32]
	];
	for (const [name, set, max] of limitCases) {
		test(`${name}: ${max} passes, ${max + 1} fails`, () => {
			const ok = valid();
			set(ok, max);
			expect(checkCatalog(ok)).toEqual([]);
			const bad = valid();
			set(bad, max + 1);
			expect(checkCatalog(bad)).not.toEqual([]);
		});
	}

	test('a discipline key may have capitals, an ID may not', () => {
		const c = valid();
		c.disziplinen[0].schluessel = 'SkiAlpin';
		for (const m of c.merkmale) {
			m.fassungen.SkiAlpin = m.fassungen.Ski;
			delete m.fassungen.Ski;
		}
		expect(checkCatalog(c)).toEqual([]);
		const d = valid();
		d.merkmale[0].id = 'Gb1';
		expect(checkCatalog(d)).not.toEqual([]);
	});

	test('quelle without https:// fails', () => {
		const c = valid();
		c.quelle = 'http://example.org';
		expect(checkCatalog(c).join()).toContain('quelle');
	});

	test('jahr 2000 and 2100 and version 1 pass, 2101 fails', () => {
		for (const jahr of [2000, 2100]) {
			const c = valid();
			c.jahr = jahr;
			expect(checkCatalog(c)).toEqual([]);
		}
		const c = valid();
		c.jahr = 2101;
		expect(checkCatalog(c).join()).toContain('jahr');
		const d = valid();
		d.version = 1;
		expect(checkCatalog(d)).toEqual([]);
	});

	test('whitespace-only wording, short title, error, group and header text fail', () => {
		const sets: ((c: C) => void)[] = [
			(c) => (c.merkmale[0].fassungen.Ski.fassung = '  '),
			(c) => (c.merkmale[0].fassungen.Ski.kurz = ' '),
			(c) => (c.merkmale[0].fassungen.Ski.fehler = ' '),
			(c) => (c.merkmale[0].gruppe = ' '),
			(c) => (c.name = ' '),
			(c) => (c.urheber = ' '),
			(c) => (c.einrichtung = ' '),
			(c) => (c.lizenz.name = ' '),
			(c) => (c.disziplinen[0].name = ' ')
		];
		for (const set of sets) {
			const c = valid();
			set(c);
			expect(checkCatalog(c)).not.toEqual([]);
		}
		const absent = valid();
		absent.merkmale[0].fassungen.Ski = { fassung: ' ', kurz: '', fehler: '' };
		expect(checkCatalog(absent)).not.toEqual([]);
	});
});

describe('parseCatalog header shapes', () => {
	test('an inline lizenz value is a CatalogError, not a TypeError', () => {
		const md = SHIPPED.replace(/^lizenz:\n {2}name:.*\n {2}link:.*\n/m, 'lizenz: foo\n');
		expect(md).toContain('lizenz: foo');
		expect(() => parseCatalog(md)).toThrow(CatalogError);
		expect(() => parseCatalog(md)).toThrow(/lizenz/);
	});

	test('an inline disziplinen value is a CatalogError', () => {
		const md = SHIPPED.replace(/^disziplinen:\n(( {2}|\s+-).*\n)+/m, 'disziplinen: foo\n');
		expect(md).toContain('disziplinen: foo');
		expect(() => parseCatalog(md)).toThrow(CatalogError);
	});
});
