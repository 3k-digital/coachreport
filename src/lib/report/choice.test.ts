import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseCatalog } from '#lib/catalog/parse.ts';
import { featuresOf, mergeSelection, startSelection } from './choice.ts';

const catalog = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
const ids = (disziplin: string) => featuresOf(catalog, disziplin).map((m) => m.id);

describe('the choice of features for a new report (spec 2, 5.3)', () => {
	test('counts only features of the discipline: 17 for Ski, 16 for Snowboard', () => {
		expect(featuresOf(catalog, 'Ski')).toHaveLength(17);
		expect(featuresOf(catalog, 'Snowboard')).toHaveLength(16);
	});

	test('a switch of the discipline keeps the choice; if nothing of it is left, all features count', () => {
		const onlySki = ids('Ski').find((id) => !ids('Snowboard').includes(id))!;
		expect(startSelection(catalog, 'Ski', ['gb1', 'gb2'])).toEqual(['gb1', 'gb2']);
		expect(startSelection(catalog, 'Snowboard', [onlySki])).toHaveLength(16);
		expect(startSelection(catalog, 'Snowboard', ['gb1', onlySki])).toEqual(['gb1']);
	});

	test('mergeSelection keeps hidden choices of the other discipline', () => {
		expect(mergeSelection(['a', 'x'], ['a', 'b'], ['b'])).toEqual(['x', 'b']);
	});
});
