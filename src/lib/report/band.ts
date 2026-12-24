import type { ReadOnly, VideoNote } from './current.svelte.ts';

/** The states of a report in the band above its header (spec 2, 11.1). */
export type BandArt = 'voll' | 'gestoert' | 'video' | 'anderes-fenster' | 'kopie';

/** The one band that shows: the first of the states that hold, in the order of spec 2, 11.1. */
export function bandOf({ voll, gestoert, note, readOnly }: {
	voll: boolean;
	/** Saving fails for another reason than a full storage. */
	gestoert: boolean;
	note: VideoNote | null;
	readOnly: ReadOnly | null;
}): BandArt | null {
	if (voll) return 'voll';
	if (gestoert) return 'gestoert';
	// The other messages answer a choice, so they come as a sheet at once (spec 2, 11.2).
	if (note?.art === 'voll' || note?.art === 'ungespeichert' || note?.art === 'zurueck') return 'video';
	return readOnly;
}
