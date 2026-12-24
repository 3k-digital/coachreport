import { expect, test } from 'bun:test';
import { moved, placeAt } from './ranking.ts';

test('moved puts one entry at another place and keeps the rest in order', () => {
	expect(moved(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
	expect(moved(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
	expect(moved(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
});

test('placeAt names the row under the finger, the first above and the last below the list', () => {
	const rows = [{ top: 100, bottom: 144 }, { top: 144, bottom: 188 }, { top: 188, bottom: 232 }];
	expect([90, 120, 144, 200, 400].map((y) => placeAt(y, rows))).toEqual([0, 0, 1, 2, 2]);
});
