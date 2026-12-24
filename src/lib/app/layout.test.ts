import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';
import { BREIT_QUERY } from './layout.svelte.ts';

test('every wide media query in src is BREIT_QUERY', () => {
	for (const file of new Glob('src/**/*.{svelte,css}').scanSync('.')) {
		for (const [query] of readFileSync(file, 'utf8').matchAll(/\(min-width: \d+px\) and \(min-height: \d+px\)/g)) {
			expect(`${file} ${query}`).toBe(`${file} (min-width: 900px) and (min-height: 500px)`);
		}
	}
	expect(BREIT_QUERY).toBe('(min-width: 900px) and (min-height: 500px)');
});

// In the installed app on Android `dvh` keeps a stale, too large value after a reload (805 px for 749 px),
// so heights count in percent. A comment may name the unit.
test('no declaration in src uses dvh', () => {
	const found: string[] = [];
	for (const file of new Glob('src/**/*.{svelte,css}').scanSync('.')) {
		const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
		// `[\d-]` also finds the Tailwind classes like `h-dvh`.
		for (const [unit] of code.matchAll(/[\w.]*[\d-]dvh\b/g)) found.push(`${file.replaceAll('\\', '/')} ${unit}`);
	}
	expect(found.sort()).toEqual([]);
});
