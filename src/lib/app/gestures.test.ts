import { describe, expect, test } from 'bun:test';
import { atEdge, axisOf, closesSheet, damped, levelAt, outside, RAND, sheetAfter, SPULEN, swipe } from './gestures.ts';

test('a gesture starts at 12 px; it is horizontal above 1.5 times the vertical way', () => {
	expect(axisOf(11, 0)).toBeNull();
	expect(axisOf(12, 0)).toBe('waagerecht');
	expect(axisOf(-30, 19)).toBe('waagerecht');
	expect(axisOf(30, 20)).toBe('senkrecht');
	expect(axisOf(0, 12)).toBe('senkrecht');
});

test('300 px on the picture are four seconds', () => {
	expect(300 * SPULEN).toBeCloseTo(4, 10);
	expect(150 * SPULEN).toBeCloseTo(2, 10);
});

test('a swipe counts from a quarter of the width, or from 24 px with more than 0.3 px per ms', () => {
	expect(swipe({ dx: -90, vx: 0, breite: 360 })).toBe(1);
	expect(swipe({ dx: -89, vx: 0, breite: 360 })).toBe(0);
	expect(swipe({ dx: 90, vx: 0, breite: 360 })).toBe(-1);
	expect(swipe({ dx: 25, vx: 0.31, breite: 360 })).toBe(-1);
	expect(swipe({ dx: 24, vx: 0.31, breite: 360 })).toBe(0);
	expect(swipe({ dx: -25, vx: -0.31, breite: 360 })).toBe(1);
	expect(swipe({ dx: -25, vx: -0.3, breite: 360 })).toBe(0);
	expect(swipe({ dx: -60, vx: 0.5, breite: 360 })).toBe(0); // swung back
	expect(swipe({ dx: 0, vx: 0, breite: 360 })).toBe(0);
});

test('the outer 24 px belong to the system', () => {
	expect(RAND).toBe(24);
	expect([0, 23, 24, 180].map((x) => atEdge(x, 360))).toEqual([true, true, false, false]);
	expect([360 - 24, 360 - 23, 360].map((x) => atEdge(x, 360))).toEqual([false, true, true]);
});

test('the sheet follows the swing, otherwise the nearer size', () => {
	expect(sheetAfter({ p: 0.1, vy: -0.31 })).toBe(true);
	expect(sheetAfter({ p: 0.9, vy: 0.31 })).toBe(false);
	// No swing yet at 0.3 px per ms.
	expect(sheetAfter({ p: 0.9, vy: 0.3 })).toBe(true);
	expect(sheetAfter({ p: 0.1, vy: -0.3 })).toBe(false);
	expect(sheetAfter({ p: 0.51, vy: 0 })).toBe(true);
	expect(sheetAfter({ p: 0.49, vy: 0 })).toBe(false);
});

test('closesSheet: from 80 px down on, or thrown more than 24 px', () => {
	expect(closesSheet({ dy: 80, vy: 0 })).toBe(true);
	expect(closesSheet({ dy: 79, vy: 0.3 })).toBe(false);
	expect(closesSheet({ dy: 79, vy: 0.31 })).toBe(true);
	expect(closesSheet({ dy: 25, vy: 0.31 })).toBe(true);
	expect(closesSheet({ dy: 24, vy: 2 })).toBe(false);
	// Thrown back up, or never down.
	expect(closesSheet({ dy: 60, vy: -1 })).toBe(false);
	expect(closesSheet({ dy: -100, vy: -2 })).toBe(false);
});

test('damped never exceeds 12 % of the width', () => {
	expect(damped(0)).toBe(0);
	let before = 0;
	for (const w of [0.01, 0.05, 0.1, 0.25, 0.5, 1, 3]) {
		const d = damped(w);
		expect(d).toBeGreaterThan(before);
		expect(d).toBeLessThan(w);
		expect(d).toBeLessThanOrEqual(0.12);
		expect(damped(-w)).toBe(-d);
		before = d;
	}
});

const rect = (left: number, top: number, width: number, height: number) =>
	({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRectReadOnly;

test('outside begins more than 56 px beside the area, on every side', () => {
	const r = rect(0, 500, 360, 132);
	for (const [x, y] of [[180, 560], [416, 560], [-56, 560], [180, 444], [180, 688]]) expect(outside({ x, y }, r)).toBe(false);
	for (const [x, y] of [[417, 560], [-57, 560], [180, 443], [180, 689]]) expect(outside({ x, y }, r)).toBe(true);
});

describe('levelAt: the field under the finger, null more than 56 px beside the rail', () => {
	test('a column', () => {
		const r = rect(290, 356, 70, 200);
		const at = (x: number, y: number) => levelAt({ x, y }, r, 'spalte');
		expect([356, 405, 406, 455, 456, 505, 506, 556].map((y) => at(325, y))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
		// Beside it the height decides, up to 56 px.
		expect([234, 416].map((x) => at(x, 480))).toEqual([2, 2]);
		expect([233, 417].map((x) => at(x, 480))).toEqual([null, null]);
		// Above and below it the nearest field.
		expect([300, 612].map((y) => at(325, y))).toEqual([0, 3]);
		expect([299, 613].map((y) => at(325, y))).toEqual([null, null]);
	});

	test('a row', () => {
		const r = rect(12, 576, 336, 60);
		const at = (x: number, y: number) => levelAt({ x, y }, r, 'reihe');
		expect([12, 95, 96, 179, 180, 263, 264, 348].map((x) => at(x, 600))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
		expect([0, 360].map((x) => at(x, 600))).toEqual([0, 3]);
		expect([520, 692].map((y) => at(200, y))).toEqual([2, 2]);
		expect([519, 693].map((y) => at(200, y))).toEqual([null, null]);
	});
});
