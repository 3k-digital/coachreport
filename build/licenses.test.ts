import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLicenses, licenseGuard, packageDirOf, readPackage } from './licenses';

test('rejects a package outside the allow list', () => {
	expect(checkLicenses([{ name: 'x', version: '1.0.0', license: 'GPL-3.0' }])).toEqual(['x@1.0.0 (GPL-3.0)']);
});

test('accepts MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0, OFL-1.1', () => {
	for (const license of ['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'MPL-2.0', 'OFL-1.1'])
		expect(checkLicenses([{ name: 'x', version: '1.0.0', license }])).toEqual([]);
});

test('accepts an SPDX OR expression when one part is allowed', () => {
	expect(checkLicenses([{ name: 'x', version: '1.0.0', license: '(MIT OR GPL-3.0)' }])).toEqual([]);
});

test('rejects an SPDX AND expression with a forbidden part', () => {
	expect(checkLicenses([{ name: 'x', version: '1.0.0', license: 'MIT AND GPL-3.0' }])).toEqual(['x@1.0.0 (MIT AND GPL-3.0)']);
});

test('rejects an unknown license', () => {
	expect(checkLicenses([{ name: 'x', version: '1.0.0', license: 'UNKNOWN' }])).toEqual(['x@1.0.0 (UNKNOWN)']);
});

test('packageDirOf resolves plain and scoped packages', () => {
	expect(packageDirOf('/p/node_modules/svelte/src/index.js')).toBe('/p/node_modules/svelte');
	expect(packageDirOf('/p/node_modules/@sveltejs/kit/src/runtime/client.js')).toBe('/p/node_modules/@sveltejs/kit');
});

test('packageDirOf takes the innermost node_modules (nested and bun layouts)', () => {
	expect(packageDirOf('/p/node_modules/.bun/svelte@5.1.0/node_modules/svelte/src/a.js')).toBe('/p/node_modules/.bun/svelte@5.1.0/node_modules/svelte');
	expect(packageDirOf('/p/node_modules/a/node_modules/@s/b/x.js')).toBe('/p/node_modules/a/node_modules/@s/b');
});

test('packageDirOf strips query strings and normalizes backslashes', () => {
	expect(packageDirOf('/p/node_modules/svelte/src/a.js?v=123')).toBe('/p/node_modules/svelte');
	expect(packageDirOf('C:\\p\\node_modules\\@sveltejs\\kit\\src\\a.js')).toBe('C:/p/node_modules/@sveltejs/kit');
});

test('packageDirOf ignores app code and bare package directories', () => {
	expect(packageDirOf('/p/src/routes/+page.svelte')).toBeNull();
	expect(packageDirOf('/p/node_modules/svelte')).toBeNull();
	expect(packageDirOf('/p/node_modules/@sveltejs/kit')).toBeNull();
});

let root: string;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'coachreport-lic-'));
});

afterEach(() => {
	rmSync(root, { recursive: true, force: true });
});

/** Creates a package dir with the given package.json and extra files. */
function makePackage(dir: string, json: Record<string, unknown> | null, files: Record<string, string> = {}): string {
	const full = join(root, dir);
	mkdirSync(full, { recursive: true });
	if (json) writeFileSync(join(full, 'package.json'), JSON.stringify(json));
	for (const [name, content] of Object.entries(files)) writeFileSync(join(full, name), content);
	return full;
}

test('readPackage reads license, author and license text', () => {
	const dir = makePackage('a', { name: 'a', version: '1.2.3', license: 'MIT', author: 'Ada <ada@example.invalid>' }, { LICENSE: 'MIT text' });
	expect(readPackage(dir)).toEqual({ name: 'a', version: '1.2.3', license: 'MIT', author: 'Ada <ada@example.invalid>', text: 'MIT text' });
});

test('readPackage reads an author object', () => {
	const dir = makePackage('a', { name: 'a', version: '1.0.0', license: 'ISC', author: { name: 'Ada' } });
	expect(readPackage(dir)?.author).toBe('Ada');
});

test('readPackage falls back to the copyright line when there is no author', () => {
	const dir = makePackage('a', { name: 'a', version: '1.0.0', license: 'MIT' }, { 'LICENSE.md': 'MIT License\n\nCopyright (c) 2026 Ada\n\nPermission' });
	expect(readPackage(dir)?.author).toBe('Copyright (c) 2026 Ada');
});

test('readPackage reads the legacy licenses array', () => {
	const dir = makePackage('a', { name: 'a', version: '1.0.0', licenses: [{ type: 'MIT' }, { type: 'Apache-2.0' }] });
	expect(readPackage(dir)?.license).toBe('MIT OR Apache-2.0');
});

test('readPackage reads a license object', () => {
	const dir = makePackage('a', { name: 'a', version: '1.0.0', license: { type: 'BSD-3-Clause' } });
	expect(readPackage(dir)?.license).toBe('BSD-3-Clause');
});

test('readPackage reports a missing license field as UNKNOWN', () => {
	const dir = makePackage('a', { name: 'a', version: '1.0.0' });
	expect(readPackage(dir)?.license).toBe('UNKNOWN');
});

test('readPackage finds LICENCE and COPYING files and tolerates none', () => {
	expect(readPackage(makePackage('b', { name: 'b', version: '1.0.0', license: 'MIT' }, { LICENCE: 'licence text' }))?.text).toBe('licence text');
	expect(readPackage(makePackage('c', { name: 'c', version: '1.0.0', license: 'MIT' }, { COPYING: 'copying text' }))?.text).toBe('copying text');
	expect(readPackage(makePackage('d', { name: 'd', version: '1.0.0', license: 'MIT' }, { 'README.md': 'x' }))?.text).toBe('');
});

test('readPackage returns null without package.json, with broken JSON or without a name', () => {
	expect(readPackage(makePackage('e', null))).toBeNull();
	expect(readPackage(makePackage('f', null, { 'package.json': '{ nope' }))).toBeNull();
	expect(readPackage(makePackage('g', { version: '1.0.0', license: 'MIT' }))).toBeNull();
});

/** Runs the plugin's generateBundle against a fake bundle and collects what it emits or raises. */
function runGuard(moduleIds: string[], environment = 'client', options?: Parameters<typeof licenseGuard>[0]) {
	const emitted: { fileName: string; source: string }[] = [];
	const context = {
		environment: { name: environment },
		emitFile: (file: { fileName: string; source: string }) => emitted.push(file),
		error: (message: string) => {
			throw new Error(message);
		}
	};
	const bundle = { 'a.js': { type: 'chunk', moduleIds }, 'a.css': { type: 'asset' } };
	const hook = licenseGuard(options).generateBundle as unknown as (this: typeof context, options: object, bundle: object) => void;
	hook.call(context, {}, bundle);
	return emitted;
}

test('licenseGuard writes drittlizenzen.json for the bundled packages', () => {
	const kit = makePackage('node_modules/@sveltejs/kit', { name: '@sveltejs/kit', version: '3.0.0', license: 'MIT' }, { LICENSE: 'kit text' });
	const svelte = makePackage('node_modules/svelte', { name: 'svelte', version: '5.0.0', license: 'MIT' });
	const [file] = runGuard([join(kit, 'src', 'a.js'), join(svelte, 'src', 'b.js'), join(svelte, 'src', 'c.js'), join(root, 'src', 'app.js')]);
	expect(file.fileName).toBe('drittlizenzen.json');
	const list = JSON.parse(file.source);
	expect(list.map((p: { name: string }) => p.name)).toEqual(['@sveltejs/kit', 'svelte']);
	expect(list[0].text).toBe('kit text');
});

test('licenseGuard aborts when a bundled package is outside the allow list', () => {
	const bad = makePackage('node_modules/bad', { name: 'bad', version: '1.0.0', license: 'GPL-3.0' });
	expect(() => runGuard([join(bad, 'index.js')])).toThrow('bad@1.0.0 (GPL-3.0)');
});

test('licenseGuard appends extra entries with their license text', () => {
	const svelte = makePackage('node_modules/svelte', { name: 'svelte', version: '5.0.0', license: 'MIT' });
	const textFile = join(root, 'OFL.txt');
	writeFileSync(textFile, 'OFL text');
	const extraEntries = [
		{ name: 'Zeta Sans', version: '1.0', license: 'OFL-1.1', notice: 'Copyright 2020 Zeta', textFile },
		{ name: 'Alpha Mono', version: '2.0', license: 'OFL-1.1', notice: 'Copyright 2021 Alpha', textFile }
	];
	const [file] = runGuard([join(svelte, 'index.js')], 'client', { extraEntries });
	const list = JSON.parse(file.source);
	expect(list.map((p: { name: string }) => p.name)).toEqual(['svelte', 'Zeta Sans', 'Alpha Mono']);
	expect(list[1]).toEqual({ name: 'Zeta Sans', version: '1.0', license: 'OFL-1.1', author: 'Copyright 2020 Zeta', text: 'OFL text' });
});

test('licenseGuard checks extra entries against the allow list too', () => {
	const textFile = join(root, 'LICENSE');
	writeFileSync(textFile, 'x');
	const extraEntries = [{ name: 'bad font', version: '1', license: 'GPL-3.0', notice: '', textFile }];
	expect(() => runGuard([], 'client', { extraEntries })).toThrow('bad font@1 (GPL-3.0)');
});

test('licenseGuard ignores non-client environments', () => {
	const bad = makePackage('node_modules/bad', { name: 'bad', version: '1.0.0', license: 'GPL-3.0' });
	expect(runGuard([join(bad, 'index.js')], 'ssr')).toEqual([]);
});
