import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkInstanceAddress, checkInstanceConfig, REQUIRED_KEYS } from './config-check';
import { prepareInstanceEnv } from './instance-env';

const full: Record<string, string | undefined> = {
	PUBLIC_INSTANZ_NAME: 'Coachreport Test-Build',
	PUBLIC_INSTANZ_ADRESSE: 'https://example.invalid',
	PUBLIC_BETREIBER_NAME: 'Test-Betreiber',
	PUBLIC_BETREIBER_ANSCHRIFT: 'Teststrasse 1, 00000 Testort',
	PUBLIC_BETREIBER_KONTAKT: 'kontakt@example.invalid',
	PUBLIC_BETREIBER_HOSTER: 'Test-Hoster',
	PUBLIC_BETREIBER_AUFSICHT: 'Test-Aufsicht'
};

test('complete production config passes', () => {
	expect(checkInstanceConfig(full, 'production')).toEqual([]);
});

test('production build without instance name fails', () => {
	expect(checkInstanceConfig({ ...full, PUBLIC_INSTANZ_NAME: '' }, 'production')).toContain('PUBLIC_INSTANZ_NAME');
});

test('production build without instance address fails', () => {
	expect(checkInstanceConfig({ ...full, PUBLIC_INSTANZ_ADRESSE: undefined }, 'production')).toContain('PUBLIC_INSTANZ_ADRESSE');
});

test('production build without operator details fails', () => {
	for (const k of ['PUBLIC_BETREIBER_NAME', 'PUBLIC_BETREIBER_ANSCHRIFT', 'PUBLIC_BETREIBER_KONTAKT', 'PUBLIC_BETREIBER_HOSTER', 'PUBLIC_BETREIBER_AUFSICHT'])
		expect(checkInstanceConfig({ ...full, [k]: '' }, 'production')).toContain(k);
});

test('production build with a whitespace-only value fails', () => {
	for (const k of REQUIRED_KEYS)
		expect(checkInstanceConfig({ ...full, [k]: '   ' }, 'production')).toContain(k);
});

test('the instance address must start with https://, stay within 300 characters and hold no control character (spec 8.6)', () => {
	expect(checkInstanceAddress('https://coachreport.3k-digital.de')).toBeNull();
	expect(checkInstanceAddress('coachreport.3k-digital.de')).toContain('https://');
	expect(checkInstanceAddress('http://coachreport.3k-digital.de')).toContain('https://');
	expect(checkInstanceAddress('https://' + 'a'.repeat(292))).toBeNull();
	expect(checkInstanceAddress('https://' + 'a'.repeat(293))).toContain('300');
	expect(checkInstanceAddress('https://coachreport.3k-digital.de' + String.fromCharCode(9))).toContain('control');
	expect(checkInstanceAddress('https://coachreport.3k-digital.de' + String.fromCharCode(0x85))).toContain('control');
});

test('production build with an address without https:// fails', () => {
	expect(checkInstanceConfig({ ...full, PUBLIC_INSTANZ_ADRESSE: 'coachreport.3k-digital.de' }, 'production')).toContain('PUBLIC_INSTANZ_ADRESSE');
});

test('development build fills placeholders', () => {
	expect(checkInstanceConfig({}, 'development')).toEqual([]);
});

test('test build does not fail on missing values', () => {
	expect(checkInstanceConfig({}, 'test')).toEqual([]);
});

// prepareInstanceEnv mutates process.env, so every PUBLIC_ variable is saved and restored.
let root: string;
let saved: Record<string, string | undefined>;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'coachreport-env-'));
	saved = {};
	for (const key of Object.keys(process.env)) {
		if (key.startsWith('PUBLIC_')) {
			saved[key] = process.env[key];
			delete process.env[key];
		}
	}
});

afterEach(() => {
	for (const key of Object.keys(process.env)) if (key.startsWith('PUBLIC_')) delete process.env[key];
	for (const [key, value] of Object.entries(saved)) if (value !== undefined) process.env[key] = value;
	rmSync(root, { recursive: true, force: true });
});

function writeInstanz(values: Record<string, string | undefined>) {
	const lines = Object.entries(values).map(([k, v]) => `${k}=${v ?? ''}`);
	writeFileSync(join(root, '.env.instanz'), lines.join('\n'));
}

test('production merges .env.instanz into process.env', () => {
	writeInstanz(full);
	prepareInstanceEnv('production', root, true);
	expect(process.env.PUBLIC_BETREIBER_NAME).toBe('Test-Betreiber');
});

test('a real environment variable wins over .env.instanz', () => {
	writeInstanz(full);
	process.env.PUBLIC_INSTANZ_NAME = 'Echt';
	prepareInstanceEnv('production', root, true);
	expect(process.env.PUBLIC_INSTANZ_NAME).toBe('Echt');
});

test('production build throws and names a missing value', () => {
	writeInstanz({ ...full, PUBLIC_BETREIBER_KONTAKT: '' });
	expect(() => prepareInstanceEnv('production', root, true)).toThrow('PUBLIC_BETREIBER_KONTAKT');
});

test('production build throws on an address without https://', () => {
	writeInstanz({ ...full, PUBLIC_INSTANZ_ADRESSE: 'coachreport.3k-digital.de' });
	expect(() => prepareInstanceEnv('production', root, true)).toThrow('https://');
});

test('production build without .env.instanz throws and names the required values', () => {
	expect(() => prepareInstanceEnv('production', root, true)).toThrow(REQUIRED_KEYS.join(', '));
});

test('production without a build command (preview) does not throw', () => {
	expect(() => prepareInstanceEnv('production', root, false)).not.toThrow();
});

test('development fills placeholders without overriding set values', () => {
	process.env.PUBLIC_INSTANZ_NAME = 'Mein Name';
	prepareInstanceEnv('development', root, true);
	expect(process.env.PUBLIC_INSTANZ_NAME).toBe('Mein Name');
	expect(process.env.PUBLIC_BETREIBER_NAME).toBeTruthy();
});
