import { expect, test } from 'bun:test';
import { isHeldSideways } from './orientation.ts';

test('portrait notice needs all three conditions', () => {
	expect(isHeldSideways({ landscape: true, height: 400, coarse: true })).toBe(true);
	expect(isHeldSideways({ landscape: true, height: 400, coarse: false })).toBe(false);
	expect(isHeldSideways({ landscape: true, height: 600, coarse: true })).toBe(false);
	expect(isHeldSideways({ landscape: false, height: 400, coarse: true })).toBe(false);
	// „unter 500 px hoch“: 500 itself is no longer below.
	expect(isHeldSideways({ landscape: true, height: 499, coarse: true })).toBe(true);
	expect(isHeldSideways({ landscape: true, height: 500, coarse: true })).toBe(false);
});
