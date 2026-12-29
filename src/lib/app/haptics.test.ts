import { afterEach, beforeEach, expect, test } from 'bun:test';
import { feelChoice, feelDone, haptics, HAPTICS_KEY, setHaptics } from './haptics.svelte.ts';

const felt: number[] = [];
beforeEach(() => {
	felt.length = 0;
	Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (ms: number) => felt.push(ms) > 0 });
});
afterEach(() => {
	setHaptics(true);
	localStorage.clear();
});

test('a choice is felt for 8 ms, something finished for 14 ms', () => {
	feelChoice();
	feelDone();
	expect(felt).toEqual([8, 14]);
});

test('switched off nothing is felt; only „off“ is stored', () => {
	setHaptics(false);
	feelChoice();
	feelDone();
	expect(felt).toEqual([]);
	expect([haptics.on, localStorage.getItem(HAPTICS_KEY)]).toEqual([false, 'aus']);
	setHaptics(true);
	feelChoice();
	expect(felt).toEqual([8]);
	expect(localStorage.getItem(HAPTICS_KEY)).toBeNull();
});

test('a device that cannot vibrate does not mind', () => {
	Object.defineProperty(navigator, 'vibrate', { configurable: true, value: undefined });
	expect(() => feelDone()).not.toThrow();
});
