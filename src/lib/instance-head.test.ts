import { expect, test } from 'bun:test';
import { headFor } from './instance-head.ts';

test('real instance: the name as title, white theme colour, ink in the dark scheme, no noindex (spec 12.2, 13.3; spec 2, 4.3)', () => {
	expect(headFor({ name: 'Skischule Nord', testinstanz: false })).toEqual({ title: 'Skischule Nord', themeColor: { hell: '#ffffff', dunkel: '#14181c' }, noindex: false });
});

test('in a report its station stands before the name, after the word of the test instance', () => {
	expect(headFor({ name: 'Skischule Nord', testinstanz: false }, 'Fazit').title).toBe('Fazit · Skischule Nord');
	expect(headFor({ name: 'Skischule Nord', testinstanz: true }, 'Fazit').title).toBe('Test · Fazit · Skischule Nord');
});

test('test instance: „Test ·“ before the title, ink theme colour in both schemes, noindex (spec 12.2; spec 2, 4.3)', () => {
	expect(headFor({ name: 'Coachreport', testinstanz: true })).toEqual({ title: 'Test · Coachreport', themeColor: { hell: '#14181c', dunkel: '#14181c' }, noindex: true });
});
