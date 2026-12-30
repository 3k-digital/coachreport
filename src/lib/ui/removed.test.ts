import { expect, test } from 'bun:test';
import { broughtBack, removed, takenOut, type Entfernt } from './removed.ts';

/** Takes measures out of a list and brings them back, as `Measures` does. */
function play(texts: string[]) {
	let da = [...texts];
	let weg: Entfernt[] = [];
	let key = 0;
	const shown = () => {
		const at = (i: number) => weg.filter((e) => e.i === i).map((e) => `(${e.text})`);
		return [...da.flatMap((t, i) => [...at(i), t]), ...at(da.length)].join(' ');
	};
	return {
		out(text: string) {
			const i = da.indexOf(text);
			da = da.filter((_, j) => j !== i);
			weg = takenOut(weg, i, { key: ++key, text });
			return shown();
		},
		empty(i: number) {
			da = da.filter((_, j) => j !== i);
			weg = takenOut(weg, i, null);
			return shown();
		},
		back(text: string) {
			const { key, i } = weg.find((e) => e.text === text)!;
			da = [...da.slice(0, i), text, ...da.slice(i)];
			weg = broughtBack(weg, key);
			return shown();
		}
	};
}

test('every one stays at its place, whatever the order they go in', () => {
	for (const order of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) {
		const list = play(['a', 'b', 'c', 'd']);
		const last = [...order].map((t) => list.out(t)).at(-1);
		expect(last).toBe('(a) (b) (c) d');
	}
});

test('they come back to their places in any order', () => {
	for (const order of ['abc', 'acb', 'bac', 'bca', 'cab', 'cba']) {
		const list = play(['a', 'b', 'c', 'd']);
		for (const t of 'cab') list.out(t);
		const last = [...order].map((t) => list.back(t)).at(-1);
		expect(last).toBe('a b c d');
	}
});

test('an empty one that goes leaves the others where they are', () => {
	const list = play(['a', '', 'b', 'c']);
	list.out('b');
	expect(list.empty(1)).toBe('a (b) c');
	expect(list.back('b')).toBe('a b c');
});

test('the sentence names the measure, a long one by its beginning', () => {
	expect(removed('Hände vor dem Körper halten')).toBe('„Hände vor dem Körper halten“ entfernt.');
	expect(removed('Stockeinsatz auf jede Kurve laut ansagen')).toBe('„Stockeinsatz auf jede Kurve …“ entfernt.');
});
