import { describe, expect, test } from 'bun:test';
import { feldVon, GANZ, schiebe, zoome, zoomMax } from './crop.ts';

const HD = { breite: 1920, hoehe: 1080 };

describe('part of a frame', () => {
	test('the whole frame at first', () => {
		expect(feldVon(GANZ, HD)).toEqual({ x: 0, y: 0, b: 1920, h: 1080 });
	});
	test('the point under the finger stays where it is', () => {
		const um = { x: 1200, y: 700 };
		const f = feldVon(zoome(GANZ, HD, 3, um), HD);
		expect(f.b).toBeCloseTo(640);
		expect(f.h).toBeCloseTo(360);
		expect((um.x - f.x) / f.b).toBeCloseTo(1200 / 1920);
		expect((um.y - f.y) / f.h).toBeCloseTo(700 / 1080);
	});
	test('no part reaches out of the frame', () => {
		const a = zoome(GANZ, HD, 2, { x: 1920, y: 1080 });
		expect(schiebe(a, HD, 500, 500)).toEqual({ x: 960, y: 540, zoom: 2 });
		expect(schiebe(a, HD, -5000, -5000)).toEqual({ x: 0, y: 0, zoom: 2 });
		// Going out again at an edge leaves nothing empty beside the frame.
		expect(zoome(a, HD, 1, { x: 1900, y: 1000 })).toEqual(GANZ);
	});
	test('zoom ends where too little is left, for a small video earlier', () => {
		expect(zoomMax(HD)).toBe(6);
		expect(zoomMax({ breite: 720, hoehe: 1280 })).toBe(4);
		expect(zoomMax({ breite: 3840, hoehe: 2160 })).toBe(8);
		expect(zoomMax({ breite: 240, hoehe: 160 })).toBe(1);
		expect(zoome(GANZ, HD, 99, { x: 0, y: 0 }).zoom).toBe(6);
		expect(zoome(GANZ, HD, 0.2, { x: 0, y: 0 })).toEqual(GANZ);
	});
});
