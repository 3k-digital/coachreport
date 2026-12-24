import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { needsRollbackConfirmation, parseReleaseInfo, rollbackWarning } from './release-check.ts';

const NEU = { app: '1.1.0', schema: 2, format: 2, commit: 'b' };
const ALT = { app: '1.0.0', schema: 1, format: 1, commit: 'a' };

test('rolling back below a schema version needs confirmation', () => {
	expect(needsRollbackConfirmation(NEU, ALT)).toBe(true);
});

test('same schema needs none', () => {
	expect(needsRollbackConfirmation({ ...ALT, app: '1.0.1', commit: 'c' }, ALT)).toBe(false);
});

test('a higher schema needs none', () => {
	expect(needsRollbackConfirmation(ALT, NEU)).toBe(false);
});

test('the format number alone decides nothing, the schema version does (spec 10.3)', () => {
	expect(needsRollbackConfirmation({ ...ALT, format: 2 }, ALT)).toBe(false);
	expect(needsRollbackConfirmation({ ...NEU, format: 1 }, { ...ALT, format: 1 })).toBe(true);
});

test('the warning names both releases and the consequence from spec 10.3', () => {
	const text = rollbackWarning(NEU, ALT);
	expect(text).toContain('1.1.0+b');
	expect(text).toContain('Schema 2');
	expect(text).toContain('1.0.0+a');
	expect(text).toContain('Schema 1');
	expect(text).toContain('Weigerungsseite');
	expect(text).toContain('bis eine berichtigte Version kommt');
	expect(text).toContain('verloren geht nichts');
	expect(text).toContain('arbeiten sofort weiter');
	expect(text).toContain('Notausgang');
});

test('parses a release.json', () => {
	expect(parseReleaseInfo(JSON.stringify(ALT))).toEqual(ALT);
});

test('rejects a release.json with a missing or mistyped field', () => {
	expect(() => parseReleaseInfo('{"app":"1.0.0","format":1,"commit":"a"}')).toThrow('schema');
	expect(() => parseReleaseInfo('{"app":"1.0.0","schema":"1","format":1,"commit":"a"}')).toThrow('schema');
	expect(() => parseReleaseInfo('{"app":"1.0.0","schema":1.5,"format":1,"commit":"a"}')).toThrow('schema');
	expect(() => parseReleaseInfo('{"app":1,"schema":1,"format":1,"commit":"a"}')).toThrow('app');
	expect(() => parseReleaseInfo('{"app":"1.0.0","schema":1,"format":1}')).toThrow('commit');
	expect(() => parseReleaseInfo('[]')).toThrow();
	expect(() => parseReleaseInfo('kein json')).toThrow();
});

let dir: string;
beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'release-check-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

/** Runs the command line of release-check.ts on two release.json files. */
function cli(running: unknown, target: unknown) {
	const a = join(dir, 'laufend.json');
	const b = join(dir, 'ziel.json');
	writeFileSync(a, typeof running === 'string' ? running : JSON.stringify(running));
	writeFileSync(b, typeof target === 'string' ? target : JSON.stringify(target));
	const run = Bun.spawnSync(['bun', join(import.meta.dir, 'release-check.ts'), a, b]);
	return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
}

test('the command line ends with 0 when no confirmation is needed', () => {
	const r = cli(ALT, NEU);
	expect(r.code).toBe(0);
	expect(r.out).not.toContain('Weigerungsseite');
});

test('the command line ends with 3 and prints the warning when a confirmation is needed', () => {
	const r = cli(NEU, ALT);
	expect(r.code).toBe(3);
	expect(r.out).toContain(rollbackWarning(NEU, ALT));
});

test('the command line ends with 2 on an unreadable release.json', () => {
	expect(cli('kaputt', ALT).code).toBe(2);
	expect(cli(ALT, '{}').code).toBe(2);
});
