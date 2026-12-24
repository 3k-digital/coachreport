import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findPlaceholders } from './placeholder-check.ts';

// Ticket 90: the real instance does not go live while a legal page still carries a placeholder.

let dir: string;
beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'coachreport-platzhalter-'));
	mkdirSync(join(dir, '_app', 'immutable', 'nodes'), { recursive: true });
	writeFileSync(join(dir, 'index.html'), '<p>Coachreport</p>');
	writeFileSync(join(dir, '_app', 'immutable', 'nodes', '1.js'), 'export const x = 1;');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

test('a bundle without placeholders passes', () => {
	expect(findPlaceholders(dir)).toEqual([]);
});

test('each placeholder of the legal pages is found with its file, also in a code chunk', () => {
	writeFileSync(join(dir, 'datenschutz.html'), '<p>[Rechtsgrundlagen: trägt der Betreiber nach rechtlicher Prüfung ein.]</p>');
	writeFileSync(join(dir, '_app', 'immutable', 'nodes', '7.js'), 'const t = "Lizenz anfragen: [Kontaktangabe von 3K]."');
	expect(findPlaceholders(dir).sort()).toEqual([
		`${join('_app', 'immutable', 'nodes', '7.js')}: [Kontaktangabe von 3K]`,
		'datenschutz.html: [Rechtsgrundlagen'
	]);
});
