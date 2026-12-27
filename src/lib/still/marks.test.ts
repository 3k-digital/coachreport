import { describe, expect, test } from 'bun:test';
import { griffBei, imBild, verschoben, type Markierung } from './marks.ts';

const BILD = { breite: 1000, hoehe: 600 };
const linie: Markierung = { art: 'linie', von: { x: 100, y: 100 }, bis: { x: 500, y: 100 } };
const kreis: Markierung = { art: 'kreis', von: { x: 300, y: 300 }, bis: { x: 400, y: 300 } };

describe('taking hold of a mark', () => {
	test('a line at its ends and between them', () => {
		expect(griffBei([linie], { x: 110, y: 105 }, 20)).toEqual({ index: 0, teil: 'von' });
		// Also a little beyond the end.
		expect(griffBei([linie], { x: 512, y: 95 }, 20)).toEqual({ index: 0, teil: 'bis' });
		expect(griffBei([linie], { x: 300, y: 115 }, 20)).toEqual({ index: 0, teil: 'ganz' });
		expect(griffBei([linie], { x: 300, y: 125 }, 20)).toBeNull();
	});
	test('a short line can still be moved', () => {
		const kurz: Markierung = { art: 'pfeil', von: { x: 100, y: 100 }, bis: { x: 130, y: 100 } };
		expect(griffBei([kurz], { x: 115, y: 100 }, 40)?.teil).toBe('ganz');
		expect(griffBei([kurz], { x: 128, y: 100 }, 40)?.teil).toBe('bis');
	});
	test('a circle at its line and at its centre, what it surrounds stays free', () => {
		expect(griffBei([kreis], { x: 300, y: 205 }, 20)).toEqual({ index: 0, teil: 'bis' });
		expect(griffBei([kreis], { x: 310, y: 310 }, 20)).toEqual({ index: 0, teil: 'ganz' });
		expect(griffBei([kreis], { x: 350, y: 300 }, 20)).toBeNull();
	});
	test('the mark on top comes first', () => {
		expect(griffBei([linie, { ...linie, art: 'pfeil' }], { x: 300, y: 100 }, 20)?.index).toBe(1);
	});
});

describe('marks stay in the frame', () => {
	test('a moved line stops at the edge without changing its length', () => {
		expect(verschoben(linie, 900, -300, BILD)).toEqual({ art: 'linie', von: { x: 600, y: 0 }, bis: { x: 1000, y: 0 } });
	});
	test('the centre of a circle stays inside, its line may leave', () => {
		expect(verschoben(kreis, 900, 0, BILD).von).toEqual({ x: 1000, y: 300 });
	});
	test('a point is brought back into the frame', () => {
		expect(imBild({ x: -5, y: 700 }, BILD)).toEqual({ x: 0, y: 600 });
	});
});
