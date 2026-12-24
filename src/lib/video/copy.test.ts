import { describe, expect, test } from 'bun:test';
import { durationMismatch } from './copy.svelte.ts';

describe('duration check after replacing (spec 5.3)', () => {
	test('duration mismatch warns after replacing', () => {
		expect(durationMismatch(2.0, 1.0)).toBe(true);
	});
	test('half a second either way is no mismatch', () => {
		expect(durationMismatch(2.0, 2.5)).toBe(false);
		expect(durationMismatch(2.5, 2.0)).toBe(false);
	});
	test('just above half a second is one', () => {
		expect(durationMismatch(2.0, 2.51)).toBe(true);
		expect(durationMismatch(2.51, 2.0)).toBe(true);
	});
});
