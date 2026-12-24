import { expect, test } from 'bun:test';
import { textWidth, wrap } from '#lib/pdf/fonts.ts';
import { blocksOf, LAYOUT, pdfContent, planLayout, type Block, type PagePlan } from '#lib/pdf/layout.ts';
import {
	HOCH,
	QUER,
	featureTallerThanAPage,
	hochJpeg,
	longestFeature,
	measureDoc,
	oneFeature,
	ordinaryText,
	realMeasure,
	sample,
	wideHint
} from '../../../tests/fixtures/pdf.ts';

const all = (plan: PagePlan): Block[] => plan.pages.flat();
const one = (plan: PagePlan, id: string, kind: Block['kind']): Block => {
	const b = blocksOf(plan, id).find((x) => x.kind === kind);
	if (!b) throw new Error(`no ${kind} block for ${id}`);
	return b;
};
/** Bottom edge of a block, relative to its page. */
const bottom = (b: Block) => b.y + b.h;

test('usable page height is 257 mm (A4 minus margins)', () => {
	expect(LAYOUT.H - LAYOUT.TOP - LAYOUT.BOTTOM).toBe(257);
	expect(LAYOUT.USABLE).toBe(257);
});

test('longest allowed feature fits on one page', () => {
	const plan = planLayout(longestFeature(), realMeasure); // 400 Zeichen Fassung, 600 Zeichen Hinweis, 2 Standbilder
	const blocks = blocksOf(plan, 'gb1');
	expect(blocks.length).toBeGreaterThanOrEqual(3);
	expect(blocks.every((b) => b.page === blocks[0].page)).toBe(true);
	const text = one(plan, 'gb1', 'merkmal-text');
	const pics = one(plan, 'gb1', 'merkmal-bilder');
	expect(bottom(pics) - text.y).toBeLessThanOrEqual(LAYOUT.USABLE);
	expect(bottom(pics)).toBeLessThanOrEqual(LAYOUT.TOP + LAYOUT.USABLE);
});

test('two stills of different orientation stand below the hint, 40 and 85 mm wide', () => {
	const plan = planLayout(oneFeature('Kurz', 'Ein Hinweis.', [HOCH, QUER]), realMeasure);
	const text = one(plan, 'gb1', 'merkmal-text');
	const pics = one(plan, 'gb1', 'merkmal-bilder');
	expect(pics.page).toBe(text.page);
	expect(pics.y).toBeGreaterThanOrEqual(bottom(text));
	expect(text.hinweis!.w).toBe(LAYOUT.TEXT_W);
	const [hoch, quer] = pics.bilder!;
	expect(hoch.w).toBe(40);
	expect(hoch.h).toBeCloseTo((40 * 16) / 9, 5);
	expect(quer.w).toBe(85);
	expect(quer.h).toBeCloseTo((85 * 9) / 16, 5);
	expect(hoch.x).toBe(LAYOUT.M);
	expect(quer.x).toBeGreaterThanOrEqual(hoch.x + hoch.w);
	expect(quer.x + quer.w).toBeLessThanOrEqual(LAYOUT.M + LAYOUT.B);
	expect(hoch.y).toBeGreaterThanOrEqual(pics.y);
	expect(hoch.y + hoch.h).toBeLessThanOrEqual(bottom(pics));
});

test('two landscape stills stand side by side below the hint, 85 mm wide', () => {
	const plan = planLayout(oneFeature('Kurz', 'Ein Hinweis.', [QUER, QUER]), realMeasure);
	const text = one(plan, 'gb1', 'merkmal-text');
	const pics = one(plan, 'gb1', 'merkmal-bilder');
	expect(pics.y).toBeGreaterThanOrEqual(bottom(text));
	expect(pics.bilder!.map((b) => b.w)).toEqual([85, 85]);
	expect(pics.bilder![1].x + 85).toBeLessThanOrEqual(LAYOUT.M + LAYOUT.B);
});

test('two portrait stills stand side by side on the left, 40 mm wide, the hint to their right', () => {
	const plan = planLayout(oneFeature('Kurz', 'Ein Hinweis.', [HOCH, HOCH]), realMeasure);
	const text = one(plan, 'gb1', 'merkmal-text');
	const pics = one(plan, 'gb1', 'merkmal-bilder');
	const [a, b] = pics.bilder!;
	expect([a.w, b.w]).toEqual([40, 40]);
	expect(a.y).toBe(b.y);
	expect(b.x).toBeGreaterThan(a.x + a.w);
	expect(text.hinweis!.x).toBeGreaterThan(b.x + b.w);
	expect(text.hinweis!.y).toBeLessThan(bottom(pics)); // beside the stills, not below them
	expect(text.hinweis!.x + text.hinweis!.w).toBe(LAYOUT.M + LAYOUT.B);
});

test('hint with 8 line breaks and 600 wide characters', () => {
	const hint = wideHint();
	expect(hint.length).toBe(600);
	expect(hint.split('\n').length).toBe(9);
	const plan = planLayout(oneFeature(ordinaryText(400), hint, []), realMeasure);
	const text = one(plan, 'gb1', 'merkmal-text');
	const lines = wrap(measureDoc, hint, 'text', 10.5, text.hinweis!.w);
	expect(lines.length).toBeGreaterThan(9);
	for (const line of lines) expect(textWidth(measureDoc, line, 'text', 10.5)).toBeLessThanOrEqual(text.hinweis!.w);
	expect(blocksOf(plan, 'gb1').every((b) => b.page === 1)).toBe(true);
});

test('text alone always fits on an empty page, even with the widest glyphs of the font', () => {
	for (const ch of ['W', '—', '№']) {
		const plan = planLayout(oneFeature(ch.repeat(400), wideHint(ch), []), realMeasure);
		expect(one(plan, 'gb1', 'merkmal-text').h).toBeLessThan(LAYOUT.USABLE - LAYOUT.GRUPPE_H);
	}
});

test('a feature that fits on a page only without its group name takes the exception as first of its group', () => {
	const plan = planLayout(oneFeature('W'.repeat(400), wideHint('W'), [HOCH, QUER]), realMeasure);
	const text = one(plan, 'gb1', 'merkmal-text');
	const pics = one(plan, 'gb1', 'merkmal-bilder');
	expect(text.h + pics.h).toBeLessThanOrEqual(LAYOUT.USABLE);
	expect(text.h + pics.h + LAYOUT.GRUPPE_H).toBeGreaterThan(LAYOUT.USABLE);
	expect(one(plan, 'gb1', 'gruppe').page).toBe(text.page);
	expect(pics.page).toBe(text.page + 1);
});

test('still of 96 × 960 px is scaled to at most 72 mm height', () => {
	const plan = planLayout(oneFeature('Kurz', '', [{ jpeg: hochJpeg, breite: 96, hoehe: 960 }]), realMeasure);
	const [still] = one(plan, 'gb1', 'merkmal-bilder').bilder!;
	expect(still.h).toBeCloseTo(72, 5);
	expect(still.w).toBeCloseTo(7.2, 5);
});

test('a square still is capped at 72 mm too, a 9:16 portrait still stays 40 × 71 mm', () => {
	const square = planLayout(oneFeature('Kurz', '', [{ jpeg: hochJpeg, breite: 540, hoehe: 540 }]), realMeasure);
	const [s] = one(square, 'gb1', 'merkmal-bilder').bilder!;
	expect([s.w, s.h]).toEqual([72, 72]);
	const portrait = planLayout(oneFeature('Kurz', '', [HOCH]), realMeasure);
	const [p] = one(portrait, 'gb1', 'merkmal-bilder').bilder!;
	expect(p.w).toBe(40);
	expect(p.h).toBeCloseTo(71.11, 2);
});

test('600 characters without a space break inside the word', () => {
	const word = 'Kurvenwechsel'.repeat(47).slice(0, 600);
	expect(word).not.toContain(' ');
	const plan = planLayout(oneFeature('Kurz', word, []), realMeasure);
	const width = one(plan, 'gb1', 'merkmal-text').hinweis!.w;
	const lines = wrap(measureDoc, word, 'text', 10.5, width);
	expect(lines.length).toBeGreaterThan(3);
	expect(lines.join('')).toBe(word);
	for (const line of lines) expect(textWidth(measureDoc, line, 'text', 10.5)).toBeLessThanOrEqual(width);
	// The Fassung breaks the same way.
	const fassung = wrap(measureDoc, 'W'.repeat(400), 'textFett', 11, LAYOUT.TEXT_W);
	for (const line of fassung) expect(textWidth(measureDoc, line, 'textFett', 11)).toBeLessThanOrEqual(LAYOUT.TEXT_W);
});

test('forced exception: text stays together, stills move to the next page', () => {
	const plan = planLayout(featureTallerThanAPage(), realMeasure);
	const text = blocksOf(plan, 'gb1').find((b) => b.kind === 'merkmal-text')!;
	const pics = blocksOf(plan, 'gb1').find((b) => b.kind === 'merkmal-bilder')!;
	// Precondition: the whole feature is taller than an empty page.
	expect(text.h + pics.h).toBeGreaterThan(LAYOUT.USABLE);
	expect(pics.page).toBe(text.page + 1);
	expect(pics.y).toBe(LAYOUT.TOP);
	expect(blocksOf(plan, 'gb1').filter((b) => b.kind === 'merkmal-text')).toHaveLength(1);
	expect(bottom(text)).toBeLessThanOrEqual(LAYOUT.TOP + LAYOUT.USABLE);
	expect(one(plan, 'gb1', 'gruppe').page).toBe(text.page);
});

test('when the stills move to the next page, the hint runs across the text width', () => {
	const cases = [
		oneFeature('—'.repeat(400), wideHint('—'), [HOCH, HOCH]), // beside layout fits alone, not with the group name
		oneFeature('W'.repeat(400), wideHint('W'), [HOCH, QUER]),
		featureTallerThanAPage()
	];
	let moved = 0;
	for (const input of cases) {
		const plan = planLayout(input, realMeasure);
		const text = one(plan, 'gb1', 'merkmal-text');
		const pics = one(plan, 'gb1', 'merkmal-bilder');
		if (pics.page === text.page) continue;
		moved++;
		expect(text.hinweis!.x).toBe(LAYOUT.M);
		expect(text.hinweis!.w).toBe(LAYOUT.TEXT_W);
		expect(pics.y).toBe(LAYOUT.TOP);
	}
	expect(moved).toBe(cases.length);
});

test('every block stays inside the usable height of its page', () => {
	for (const input of [sample('quer'), sample('hoch'), longestFeature(), featureTallerThanAPage()]) {
		const plan = planLayout(input, realMeasure);
		plan.pages.forEach((blocks, i) => {
			for (const b of blocks) {
				expect(b.page).toBe(i + 1);
				expect(b.y).toBeGreaterThanOrEqual(LAYOUT.TOP);
				expect(bottom(b)).toBeLessThanOrEqual(LAYOUT.TOP + LAYOUT.USABLE + 1e-9);
			}
		});
	}
});

test('group name stays with its first feature; unrated selected feature is left out', () => {
	let moved = 0;
	for (let lines = 0; lines <= 20; lines++) {
		// Push the content down line by line so that every group boundary meets a page break once.
		const input = sample('quer');
		input.report.gesamtbild = Array.from({ length: lines + 1 }, () => 'Zeile').join('\n');
		const plan = planLayout(input, realMeasure);
		for (const g of all(plan).filter((b) => b.kind === 'gruppe')) {
			const first = one(plan, g.merkmal!, 'merkmal-text');
			expect(first.page).toBe(g.page);
			expect(first.y).toBeCloseTo(bottom(g), 9);
			if (g.page > 1 && g.y === LAYOUT.TOP) moved++;
		}
		expect(blocksOf(plan, 'gb3')).toEqual([]); // selected, not rated
	}
	expect(moved).toBeGreaterThan(0);
});

test('only rated, selected features of the current discipline appear (spec 4.11)', () => {
	const input = sample();
	const r = input.report;
	r.auswahl = r.auswahl.filter((id) => id !== 'gb5'); // rated, then deselected
	r.bewertungen.push({ merkmal: 'gb3', ampel: null, hinweis: 'offen' }); // selected, no ampel
	const plan = planLayout(input, realMeasure);
	const shown = new Set(all(plan).filter((b) => b.kind === 'merkmal-text').map((b) => b.merkmal));
	expect(shown.has('gb5')).toBe(false);
	expect(shown.has('gb3')).toBe(false);
	expect(shown.has('gb4')).toBe(true);

	const missing = r.katalog.merkmale.find((m) => m.fassungen.Snowboard.fassung === '')!;
	r.disziplin = 'Snowboard';
	r.auswahl.push(missing.id);
	r.bewertungen.push({ merkmal: missing.id, ampel: 'rot', hinweis: '' });
	const snow = planLayout(input, realMeasure);
	expect(blocksOf(snow, missing.id)).toEqual([]);
	expect(all(snow).some((b) => b.kind === 'merkmal-text')).toBe(true);
});

test('sections come in the order of spec 7.1; headings stay with their first line', () => {
	const plan = planLayout(sample(), realMeasure);
	const kinds = all(plan).map((b) => b.kind);
	const firstOf = (k: Block['kind']) => kinds.indexOf(k);
	expect(kinds[0]).toBe('kopf');
	expect(firstOf('gesamtbild-zeilen')).toBe(1);
	expect(firstOf('legende')).toBeGreaterThan(firstOf('gesamtbild-zeilen'));
	expect(firstOf('gruppe')).toBeGreaterThan(firstOf('legende'));
	expect(firstOf('fehler')).toBeGreaterThan(kinds.lastIndexOf('merkmal-text'));
	expect(firstOf('korrektur')).toBeGreaterThan(kinds.lastIndexOf('fehler'));
	expect(kinds.at(-1)).toBe('katalog');
	expect(all(plan).filter((b) => b.kind === 'fehler')).toHaveLength(3);
	expect(all(plan).filter((b) => b.kind === 'korrektur')).toHaveLength(4);
	const headed = all(plan).filter((b) => b.heading);
	expect(headed.map((b) => [b.kind, b.index])).toEqual([
		['fehler', 0],
		['korrektur', 0]
	]);
});

test('a ranked feature that lost its ampel is not listed as a Fehler', () => {
	const input = sample();
	input.report.rangfolge = ['gb1', 'gb4']; // gb1 is green
	const plan = planLayout(input, realMeasure);
	expect(all(plan).filter((b) => b.kind === 'fehler').map((b) => b.index)).toEqual([0]);
	expect(pdfContent(input).fehler).toEqual([input.report.katalog.merkmale.find((m) => m.id === 'gb4')!.fassungen.Ski.fehler]);
});

test('without Gesamtbild, Fehler and Korrekturmaßnahmen only head, legend, features and catalog line remain', () => {
	const input = sample();
	Object.assign(input.report, { gesamtbild: '  ', rangfolge: [], korrekturmassnahmen: ['  '] });
	const kinds = new Set<string>(all(planLayout(input, realMeasure)).map((b) => b.kind));
	expect([...kinds].sort()).toEqual(['gruppe', 'katalog', 'kopf', 'legende', 'merkmal-bilder', 'merkmal-text'].sort());
});
