import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';

// The two colour sets of src/app.css, checked against WCAG 2 (spec 2, 4.1).

const app = readFileSync('src/app.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

type Colors = Record<string, string>;

function block(head: string): Colors {
	const body = app.split(`${head} {`)[1]?.split('}')[0] ?? '';
	return Object.fromEntries([...body.matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
}

const light = block('@theme static');
const dark = block(":root[data-schema='dunkel']");

const colors = (scheme: 'hell' | 'dunkel'): Colors => (scheme === 'hell' ? light : { ...light, ...dark });

function luminance(hex: string | undefined): number {
	if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return NaN;
	const [r, g, b] = [1, 3, 5].map((i) => {
		const v = parseInt(hex!.slice(i, i + 2), 16) / 255;
		return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string | undefined, b: string | undefined): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

const GROUNDS = ['page', 'ground', 'surface', 'surface-2'];
const TEXTS = ['text', 'text-strong', 'text-muted', 'text-faint', 'pulse-text', 'state-error', 'state-warning', 'state-success'];
// Text on a light or coloured fill that is the same in both schemes: ampel steps, the pressed video button, the test band.
const FIXED = [
	['weiss', 'ampel-gruen'],
	['weiss', 'ampel-rot'],
	// The band of the test instance.
	['weiss', 'tinte'],
	['tinte', 'ampel-gelb'],
	['tinte', 'ampel-orange'],
	['tinte', 'footage-control']
] as const;

for (const scheme of ['hell', 'dunkel'] as const) {
	test(`${scheme}: text and focus at least 4.5:1, control edges at least 3:1 on every ground`, () => {
		const c = colors(scheme);
		for (const g of GROUNDS) {
			for (const t of TEXTS) expect(`${t}/${g} ${contrast(c[t], c[g]) >= 4.5}`).toBe(`${t}/${g} true`);
			for (const e of ['border', 'pulse']) expect(`${e}/${g} ${contrast(c[e], c[g]) >= 3}`).toBe(`${e}/${g} true`);
		}
		for (const [t, g] of FIXED) expect(`${t}/${g} ${contrast(c[t], c[g]) >= 4.5}`).toBe(`${t}/${g} true`);
		expect(contrast(c['on-signal'], c.signal)).toBeGreaterThanOrEqual(4.5);
	});
}

test('the dark set overrides exactly the roles of spec 4.1', () => {
	const roles = [
		...['page', 'ground', 'surface', 'surface-2', 'border', 'border-soft', 'divider', 'offen'],
		...['text', 'text-strong', 'text-muted', 'text-faint', 'pulse', 'pulse-text', 'pulse-weak'],
		...['signal', 'on-signal', 'state-error', 'state-warning', 'state-success', 'scrim', 'drop-veil']
	];
	expect(Object.keys(dark).sort()).toEqual(roles.sort());
	expect(colors('hell').page).toBe('#f3ebe4');
	expect(colors('dunkel').page).toBe('#090b0c');
	expect(colors('dunkel')['ampel-rot']).toBe(colors('hell')['ampel-rot']);
	expect(colors('dunkel').footage).toBe('#0d1013');
});

test('components carry no fixed colours', () => {
	for (const file of new Glob('src/**/*.svelte').scanSync('.')) {
		const css = readFileSync(file, 'utf8').split('<style>')[1]?.replace(/\/\*[\s\S]*?\*\//g, '') ?? '';
		expect(`${file}: ${css.match(/#[0-9a-f]{3,8}\b/gi) ?? ''}`).toBe(`${file}: `);
	}
});
