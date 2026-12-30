// The places of measures that were taken out and can still come back (spec 2, 6.6). Pure: `Measures` draws them.

/** `i`: it stands before the measure with this index, after the last one if there is none. */
export type Entfernt = { key: number; i: number; text: string };

/**
 * After the measure `i` was taken out. `neu` is null for one that said nothing: it leaves no trace, the others move up.
 * The list stays in the order it stands in, so of two at the same place the upper one comes first.
 */
export function takenOut(liste: Entfernt[], i: number, neu: { key: number; text: string } | null): Entfernt[] {
	const davor = liste.filter((e) => e.i <= i);
	const danach = liste.filter((e) => e.i > i).map((e) => ({ ...e, i: e.i - 1 }));
	return [...davor, ...(neu ? [{ ...neu, i }] : []), ...danach];
}

/** After the one with `key` came back at its place: what stands below it moves down. */
export function broughtBack(liste: Entfernt[], key: number): Entfernt[] {
	const n = liste.findIndex((e) => e.key === key);
	return liste.flatMap((e, m) => (m === n ? [] : [m > n ? { ...e, i: e.i + 1 } : e]));
}

/** Enough to tell one from the other, on one line of a phone. */
const LAENGE = 28;

/** „‚Hände vor dem Körper halten‘ entfernt.“ */
export function removed(text: string): string {
	const eine = text.trim().replace(/\s+/g, ' ');
	const kurz = eine.length > LAENGE ? `${eine.slice(0, LAENGE).replace(/\s+\S*$/, '')} …` : eine;
	return `„${kurz}“ entfernt.`;
}
