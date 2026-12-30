import { beforeEach, describe, expect, test } from 'bun:test';
import type { Ampel } from '../format/types.ts';
import { naechstesOffene, Weiter, type Eintrag, type Uhr } from './weiter.ts';

/** A clock that only moves when the test says so. */
function stellUhr() {
	let zeit = 0;
	let nr = 0;
	const wecker = new Map<number, { um: number; f: () => void }>();
	return {
		jetzt: () => zeit,
		spaeter(f: () => void, ms: number) {
			wecker.set(++nr, { um: zeit + ms, f });
			return nr;
		},
		verwerfen(t: unknown) {
			wecker.delete(t as number);
		},
		vor(ms: number) {
			const ziel = zeit + ms;
			for (;;) {
				const [id, w] = [...wecker].filter(([, w]) => w.um <= ziel).sort((a, b) => a[1].um - b[1].um)[0] ?? [];
				if (id === undefined) break;
				wecker.delete(id);
				zeit = w!.um;
				w!.f();
			}
			zeit = ziel;
		}
	} satisfies Uhr & { vor(ms: number): void };
}

/** 'a+ b c': a is rated, b and c are open. */
const L = (kurz: string): Eintrag[] =>
	kurz.split(' ').map((w) => ({ id: w.replace('+', ''), ampel: w.endsWith('+') ? 'gelb' : null }));

let uhr: ReturnType<typeof stellUhr>;
let ev: string[];
let w: Weiter;

beforeEach(() => {
	uhr = stellUhr();
	ev = [];
	w = new Weiter(uhr, {
		laeuft: (an) => ev.push(`laeuft ${an ? 'an' : 'aus'}`),
		weiter: (nach, von) => ev.push(`weiter ${nach} von ${von}`),
		angebot: (an) => ev.push(`angebot ${an ? 'an' : 'aus'}`)
	});
});

const rate = (merkmal: string, liste: string, over: { vorher?: Ampel | null; wert?: Ampel | null; gross?: boolean; vonSelbst?: boolean } = {}) =>
	w.bewertet({ merkmal, vorher: null, wert: 'gelb', gross: false, liste: L(liste), ...over });

/** The first choice at `a`, run to the end: the advance to `b` happens now. */
const advance = () => {
	rate('a', 'a+ b c');
	uhr.vor(500);
	ev.length = 0;
};

const RAN = ['laeuft an', 'laeuft aus', 'weiter b von a'];

describe('the next open feature', () => {
	test('after the current one, then from the start, never itself', () => {
		expect(naechstesOffene(L('a b+ c'), 'a')).toBe('c');
		expect(naechstesOffene(L('a b+ c+'), 'c')).toBe('a');
		expect(naechstesOffene(L('a b+'), 'a')).toBeNull();
		expect(naechstesOffene(L('a+ b+'), 'b')).toBeNull();
		expect(naechstesOffene(L('a b'), 'x')).toBe('a');
	});
});

describe('the automatic advance', () => {
	test('the first level runs 500 ms, then the next open feature follows', () => {
		rate('a', 'a+ b c');
		uhr.vor(499);
		expect(ev).toEqual(['laeuft an']);
		uhr.vor(1);
		expect(ev).toEqual(RAN);
	});

	test('switched off, nothing follows by itself, but „Zum Fazit“ still comes after the last one', () => {
		rate('a', 'a+ b', { vonSelbst: false });
		uhr.vor(2000);
		expect(ev).toEqual([]);
		rate('b', 'a+ b+', { vonSelbst: false });
		expect(ev).toEqual(['angebot an']);
	});

	test('after the last feature the first open one before it follows', () => {
		rate('c', 'a b+ c+');
		uhr.vor(500);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', 'weiter a von c']);
	});

	test('a touch stops; a correction right after it starts the 500 ms anew', () => {
		rate('a', 'a+ b c');
		uhr.vor(400);
		w.beruehrt();
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);
		uhr.vor(1000);
		rate('a', 'a+ b c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(499);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', 'laeuft an']);
		uhr.vor(1);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', ...RAN]);
	});

	test('a touch that is no correction ends it for good', () => {
		rate('a', 'a+ b c');
		w.beruehrt();
		w.beruehrt();
		rate('a', 'a+ b c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(5000);
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);
	});

	test('a touch that stopped one feature makes no correction of another', () => {
		rate('a', 'a+ b+ c');
		w.beruehrt();
		rate('b', 'a+ b+ c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(5000);
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);
	});

	test('a rating that arrives while it runs, without a touch before it, is a correction', () => {
		rate('a', 'a+ b c');
		uhr.vor(300);
		rate('a', 'a+ b c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(499);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', 'laeuft an']);
		uhr.vor(1);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', ...RAN]);
	});

	test('lifting the level ends it; choosing again counts as a first choice', () => {
		rate('a', 'a+ b c');
		w.beruehrt();
		rate('a', 'a b c', { vorher: 'gelb', wert: null });
		uhr.vor(5000);
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);
		w.beruehrt();
		rate('a', 'a+ b c');
		uhr.vor(500);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', ...RAN]);
	});

	test('changing an older rating, clearing one and a large sheet do not advance', () => {
		rate('a', 'a+ b c', { vorher: 'rot' });
		rate('a', 'a b c', { vorher: 'gelb', wert: null });
		rate('a', 'a+ b c', { gross: true });
		uhr.vor(5000);
		w.verkleinert();
		expect(ev).toEqual([]);
	});
});

describe('the offer of the verdict', () => {
	test('the last open feature offers "Zum Fazit"; with a large sheet once it becomes small', () => {
		rate('c', 'a+ b+ c+');
		expect(ev).toEqual(['angebot an']);
		w.ende();
		ev.length = 0;
		rate('c', 'a+ b+ c+', { gross: true });
		w.beruehrt();
		uhr.vor(5000);
		expect(ev).toEqual([]);
		w.verkleinert();
		w.verkleinert();
		expect(ev).toEqual(['angebot an']);
	});

	test('one feature only: the offer comes, nothing advances', () => {
		rate('a', 'a+');
		uhr.vor(5000);
		expect(ev).toEqual(['angebot an']);
	});

	test('a touch and a change of an older rating leave it standing', () => {
		rate('b', 'a+ b+');
		w.beruehrt();
		rate('b', 'a+ b+', { vorher: 'gelb', wert: 'rot' });
		expect(ev).toEqual(['angebot an']);
	});

	test('a feature that is open again takes it back, standing or waiting', () => {
		rate('b', 'a+ b+');
		rate('b', 'a+ b', { vorher: 'gelb', wert: null });
		expect(ev).toEqual(['angebot an', 'angebot aus']);
		ev.length = 0;
		rate('b', 'a+ b+', { gross: true });
		rate('b', 'a+ b', { vorher: 'gelb', wert: null, gross: true });
		w.verkleinert();
		expect(ev).toEqual([]);
	});
});

describe('right after an advance', () => {
	test('a tap on next is swallowed up to 700 ms after the advance, not later', () => {
		expect(w.schluckt()).toBe(false);
		advance();
		w.beruehrt();
		expect(w.schluckt()).toBe(true);
		uhr.vor(700);
		expect(w.schluckt()).toBe(true);
		uhr.vor(1);
		expect(w.schluckt()).toBe(false);
	});

	test('zurueck names the feature just rated up to 1000 ms, once', () => {
		expect(w.zurueck()).toBeNull();
		advance();
		uhr.vor(1000);
		w.beruehrt();
		expect(w.zurueck()).toBe('a');
		expect(w.zurueck()).toBeNull();
		advance();
		uhr.vor(1001);
		expect(w.zurueck()).toBeNull();
	});

	test('after zurueck a tap on next is no longer swallowed', () => {
		advance();
		w.zurueck();
		expect(w.schluckt()).toBe(false);
	});

	test('a rating of the new feature ends the memory of the advance', () => {
		advance();
		uhr.vor(200);
		w.beruehrt();
		rate('b', 'a+ b+ c');
		expect(w.schluckt()).toBe(false);
		expect(w.zurueck()).toBeNull();
	});

	test('another level corrects the feature just rated up to 250 ms after the advance, not later', () => {
		expect(w.korrigiert('rot')).toBeNull();
		for (const [ms, id] of [[249, 'a'], [250, 'a'], [251, null]] as const) {
			advance();
			uhr.vor(ms);
			w.beruehrt();
			expect(w.korrigiert('rot')).toBe(id);
		}
	});

	test('for a slide over the levels the press counts, however long the finger stays down', () => {
		// The longer one is past the 1000 ms of `zurueck`.
		for (const held of [400, 5000]) {
			for (const [ms, id] of [[250, 'a'], [251, null]] as const) {
				advance();
				uhr.vor(ms);
				w.beruehrt();
				uhr.vor(held);
				expect(w.korrigiert('rot')).toBeNull();
				expect(w.korrigiert('gelb', true)).toBeNull();
				expect(w.korrigiert('rot', true)).toBe(id);
			}
		}
		w.ende();
		expect(w.korrigiert('rot', true)).toBeNull();
	});

	test('a correction uses up the advance', () => {
		for (const gezogen of [false, true]) {
			advance();
			w.beruehrt();
			expect(w.korrigiert('rot', gezogen)).toBe('a');
			expect(w.korrigiert('orange', gezogen)).toBeNull();
			expect(w.zurueck()).toBeNull();
			expect(w.standbild()).toBeNull();
			expect(w.schluckt()).toBe(false);
		}
	});

	test('such a correction starts the 500 ms anew', () => {
		advance();
		w.beruehrt();
		w.korrigiert('rot');
		expect(w.schluckt()).toBe(false);
		rate('a', 'a+ b c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(499);
		expect(ev).toEqual(['laeuft an']);
		uhr.vor(1);
		expect(ev).toEqual(RAN);
		// The level to differ from is now the corrected one.
		expect(w.korrigiert('rot')).toBeNull();
		expect(w.korrigiert('gelb')).toBe('a');
	});

	test('the same level right after the advance means the new feature', () => {
		advance();
		w.beruehrt();
		expect(w.korrigiert('gelb')).toBeNull();
		rate('b', 'a+ b+ c');
		uhr.vor(500);
		expect(ev).toEqual(['laeuft an', 'laeuft aus', 'weiter c von b']);
	});

	test('a still means the feature just rated up to 250 ms after the advance; a later one ends the way back', () => {
		expect(w.standbild()).toBeNull();
		for (const [ms, id] of [[249, 'a'], [250, 'a'], [251, null]] as const) {
			advance();
			uhr.vor(ms);
			w.beruehrt();
			expect(w.standbild()).toBe(id);
			expect(w.schluckt()).toBe(false);
			expect(w.zurueck()).toBeNull();
		}
	});

	test('ende drops a running advance, the offer and the memory', () => {
		rate('a', 'a+ b c');
		w.ende();
		uhr.vor(5000);
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);

		advance();
		w.ende();
		expect(w.schluckt()).toBe(false);
		expect(w.zurueck()).toBeNull();

		ev.length = 0;
		rate('a', 'a+');
		w.ende();
		rate('a', 'a+', { gross: true });
		w.ende();
		w.verkleinert();
		expect(ev).toEqual(['angebot an', 'angebot aus']);
	});

	test('a rating of another feature forgets the stopped advance', () => {
		rate('a', 'a+ b c');
		w.beruehrt();
		rate('b', 'a+ b+ c');
		uhr.vor(500);
		ev.length = 0;
		// Without a touch before it, as a screen reader rates.
		rate('a', 'a+ b+ c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(5000);
		expect(ev).toEqual([]);
	});

	test('the last open feature rated twice offers the verdict once', () => {
		rate('a', 'a+');
		rate('a', 'a+');
		expect(ev).toEqual(['angebot an']);
	});

	test('ende forgets the stopped advance', () => {
		rate('a', 'a+ b c');
		w.beruehrt();
		w.ende();
		rate('a', 'a+ b c', { vorher: 'gelb', wert: 'rot' });
		uhr.vor(5000);
		expect(ev).toEqual(['laeuft an', 'laeuft aus']);
	});
});
