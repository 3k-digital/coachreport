import { expect, test } from 'bun:test';
import { bandOf } from './band.ts';

const ruhig = { voll: false, gestoert: false, note: null, readOnly: null };

test('one band at most, in the order of spec 11.1', () => {
	const alles = { voll: true, gestoert: true, note: { art: 'voll', groesse: 1 } as const, readOnly: 'kopie' as const };
	expect(bandOf(alles)).toBe('voll');
	expect(bandOf({ ...alles, voll: false })).toBe('gestoert');
	expect(bandOf({ ...alles, voll: false, gestoert: false })).toBe('video');
	expect(bandOf({ ...ruhig, readOnly: 'kopie' })).toBe('kopie');
	expect(bandOf({ ...ruhig, note: { art: 'dauer', neu: 1, alt: 2 } })).toBeNull();
});

test('every video that is not saved has its band, whatever the reason', () => {
	expect(bandOf({ ...ruhig, note: { art: 'zurueck', voll: true } })).toBe('video');
	expect(bandOf({ ...ruhig, note: { art: 'zurueck', voll: false } })).toBe('video');
	expect(bandOf({ ...ruhig, note: { art: 'ungespeichert' } })).toBe('video');
});

test('a report open elsewhere has its band, one without a state has none', () => {
	expect(bandOf({ ...ruhig, readOnly: 'anderes-fenster' })).toBe('anderes-fenster');
	expect(bandOf(ruhig)).toBeNull();
});
