import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { manifestFor, manifestPlugin, symbolSet } from './manifest.ts';
import { SYMBOL_FILES } from '../src/lib/symbole.ts';

const REAL = { name: 'Coachreport', kurzname: 'Coachreport', testinstanz: false };
const TEST = { name: 'Coachreport', kurzname: 'Coachreport', testinstanz: true };

type Manifest = Record<string, unknown> & { icons: { src: string; sizes: string; type: string; purpose: string }[] };

test('manifest of the real instance: name, standalone, white theme, ink background (spec 13.3; spec 2, 4.3)', () => {
	const m = manifestFor({ name: 'Skischule Nord', kurzname: 'Nord', testinstanz: false }) as Manifest;
	expect(m.name).toBe('Skischule Nord');
	expect(m.short_name).toBe('Nord');
	expect(m.display).toBe('standalone');
	expect(m.theme_color).toBe('#ffffff');
	expect(m.background_color).toBe('#14181c');
});

test('manifest has no orientation and no file handlers', () => {
	for (const cfg of [REAL, TEST]) {
		const m = manifestFor(cfg) as Manifest;
		expect('orientation' in m).toBe(false);
		expect('file_handlers' in m).toBe(false);
	}
});

test('manifest of the test instance: „Coachreport Test“, „CR Test“, ink theme and background (spec 12.2)', () => {
	const m = manifestFor(TEST) as Manifest;
	expect(m.name).toBe('Coachreport Test');
	expect(m.short_name).toBe('CR Test');
	expect(m.theme_color).toBe('#14181c');
	expect(m.background_color).toBe('#14181c');
});

test('manifest icons: PNG 192 and 512 „any“, 512 „maskable“ in its own entry (spec 13.1)', () => {
	const m = manifestFor(REAL) as Manifest;
	expect(m.icons).toEqual([
		{ src: '/symbole/symbol-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
		{ src: '/symbole/symbol-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
		{ src: '/symbole/symbol-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
	]);
});

test('manifest id is „/“, the id the browser derives from start_url (ticket 97)', () => {
	// `navigator.install()` without arguments refuses a manifest without `id` (DataError).
	for (const cfg of [REAL, TEST]) {
		const m = manifestFor(cfg) as Manifest;
		expect(m.id).toBe('/');
		expect(m.start_url).toBe('/');
	}
});

test('the test instance takes the second set of symbols', () => {
	expect(symbolSet(REAL)).toBe('instanz');
	expect(symbolSet(TEST)).toBe('test');
});

/** Width and height from the IHDR chunk of a PNG. */
function pngSize(bytes: Uint8Array): [number, number] {
	expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
	const view = new DataView(bytes.buffer, bytes.byteOffset);
	return [view.getUint32(16), view.getUint32(20)];
}

/** RGBA of the top left pixel is not readable without decoding; the colour type says whether alpha exists. */
const pngColorType = (bytes: Uint8Array) => bytes[25];

for (const set of ['instanz', 'test'] as const) {
	test(`symbol set „${set}“ has every file in its size`, () => {
		const dir = join('symbole', set);
		const read = (name: string) => new Uint8Array(readFileSync(join(dir, name)));
		expect(pngSize(read('symbol-192.png'))).toEqual([192, 192]);
		expect(pngSize(read('symbol-512.png'))).toEqual([512, 512]);
		expect(pngSize(read('symbol-maskable-512.png'))).toEqual([512, 512]);
		expect(pngSize(read('apple-touch-icon.png'))).toEqual([180, 180]);
		// The apple-touch-icon is opaque (spec 13.1): RGB without alpha.
		expect(pngColorType(read('apple-touch-icon.png'))).toBe(2);
		expect(readFileSync(join(dir, 'favicon.svg'), 'utf8')).toStartWith('<svg');

		// favicon.ico: an icon directory with PNG images of 16, 32 and 48 px.
		const ico = read('favicon.ico');
		const view = new DataView(ico.buffer, ico.byteOffset);
		expect([view.getUint16(0, true), view.getUint16(2, true)]).toEqual([0, 1]);
		const count = view.getUint16(4, true);
		const sizes: number[] = [];
		for (let i = 0; i < count; i++) {
			const entry = 6 + 16 * i;
			const length = view.getUint32(entry + 8, true);
			const offset = view.getUint32(entry + 12, true);
			const [w, h] = pngSize(ico.subarray(offset, offset + length));
			expect(w).toBe(h);
			expect(ico[entry] || 256).toBe(w);
			sizes.push(w);
		}
		expect(sizes).toEqual([16, 32, 48]);
	});
}

test('the two sets differ: copper ground for the instance, ink for the test instance (spec 13.1, 13.2)', () => {
	expect(readFileSync('symbole/instanz/favicon.svg', 'utf8')).toContain('#b65c25');
	expect(readFileSync('symbole/test/favicon.svg', 'utf8')).toContain('#14181c');
	expect(readFileSync('symbole/instanz/symbol-512.png')).not.toEqual(readFileSync('symbole/test/symbol-512.png'));
});

/** Runs the plugin's generateBundle and collects what it emits. */
function emitted(cfg: typeof REAL, environment = 'client') {
	const files: { fileName: string; source: string | Uint8Array }[] = [];
	const context = { environment: { name: environment }, emitFile: (file: (typeof files)[number]) => files.push(file) };
	const hook = manifestPlugin(() => cfg).generateBundle as unknown as (this: typeof context, options: object, bundle: object) => void;
	hook.call(context, {}, {});
	return files;
}

test('the plugin emits the manifest and only the symbols of the active instance', () => {
	for (const cfg of [REAL, TEST]) {
		const files = emitted(cfg);
		const names = files.map((f) => f.fileName).sort();
		expect(names).toEqual(['manifest.webmanifest', ...Object.values(SYMBOL_FILES).map((p) => p.slice(1))].sort());
		const manifest = JSON.parse(String(files.find((f) => f.fileName === 'manifest.webmanifest')!.source));
		expect(manifest).toEqual(manifestFor(cfg));
		const set = symbolSet(cfg);
		for (const [source, path] of Object.entries(SYMBOL_FILES)) {
			const file = files.find((f) => f.fileName === path.slice(1))!;
			expect(new Uint8Array(file.source as Uint8Array)).toEqual(new Uint8Array(readFileSync(join('symbole', set, source))));
		}
	}
});

test('the plugin emits nothing outside the client build', () => {
	expect(emitted(REAL, 'ssr')).toEqual([]);
});
