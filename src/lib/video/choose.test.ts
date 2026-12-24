import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test';
import * as accept from './accept.ts';
import type { ProbeResult } from './accept.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: { testinstanz: false, appVersion: '9.8.7', commit: 'abc1234' } }));
const { VideoChoice } = await import('./choose.svelte.ts');

const PLAYS: ProbeResult = { ok: true, dauer: 2, breite: 16, hoehe: 9 };
const small = new File([], 'a.mp4');
const other = new File([], 'b.mp4');
/** 2 GB without the bytes. */
const huge = Object.defineProperty(new File([], 'c.mp4'), 'size', { value: 2_000_000_000 });

/** Ends the check of a file. */
let answer: Map<File, (result: ProbeResult) => void>;
let probe: ReturnType<typeof spyOn>;
beforeEach(() => {
	answer = new Map();
	probe = spyOn(accept, 'probeVideo').mockImplementation((file: File) => new Promise((resolve) => answer.set(file, resolve)));
});
afterEach(() => probe.mockRestore());

test('a video that plays goes on, one without a picture leaves its message', async () => {
	const ready = mock();
	const choice = new VideoChoice(ready);
	const first = choice.check(small);
	expect(choice.checking).toBe(true);
	answer.get(small)!(PLAYS);
	await first;
	expect(choice.checking).toBe(false);
	expect(ready.mock.calls).toEqual([[{ file: small, dauer: 2 }]]);

	const second = choice.check(other);
	answer.get(other)!({ ok: false, grund: 'camcorder' });
	await second;
	expect(choice.note).toEqual({ art: 'spielt-nicht', camcorder: true });
	expect(ready).toHaveBeenCalledTimes(1);
});

test('a large video waits for „Trotzdem nehmen“', async () => {
	const ready = mock();
	const choice = new VideoChoice(ready);
	const check = choice.check(huge);
	answer.get(huge)!(PLAYS);
	await check;
	expect(choice.note).toEqual({ art: 'gross', groesse: huge.size });
	expect(ready).not.toHaveBeenCalled();
	choice.acceptLarge();
	expect(ready.mock.calls).toEqual([[{ file: huge, dauer: 2 }]]);
	expect([choice.note, choice.large]).toEqual([null, null]);
});

test('the newer file wins, whichever check ends first', async () => {
	const ready = mock();
	const choice = new VideoChoice(ready);
	const [first, second] = [choice.check(small), choice.check(other)];
	answer.get(small)!({ ok: false, grund: 'kein-bild' });
	await first;
	expect([choice.checking, choice.note]).toEqual([true, null]);
	answer.get(other)!(PLAYS);
	await second;
	expect(ready.mock.calls).toEqual([[{ file: other, dauer: 2 }]]);
});

test('clear drops a check that still runs', async () => {
	const ready = mock();
	const choice = new VideoChoice(ready);
	const check = choice.check(small);
	const signal: AbortSignal = probe.mock.calls[0][1];
	expect(signal.aborted).toBe(false);
	choice.clear();
	expect(signal.aborted).toBe(true);
	expect(choice.checking).toBe(false);
	answer.get(small)!(PLAYS);
	await check;
	expect(ready).not.toHaveBeenCalled();
	expect(choice.note).toBeNull();
});
