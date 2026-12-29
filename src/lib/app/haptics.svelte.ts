// The phone vibrates as an answer for the finger (spec 2, 7.6): shortly for a choice, a little longer for something
// finished, for nothing else. The iPhone cannot, so it is never the only answer.

/** Key in localStorage; only „off“ has an entry. */
export const HAPTICS_KEY = 'coachreport-vibration';

const CHOICE_MS = 8;
const DONE_MS = 14;

/** Storage may be blocked, and prerendering has none; it is on then. */
function stored(): boolean {
	try {
		return localStorage.getItem(HAPTICS_KEY) !== 'aus';
	} catch {
		return true;
	}
}

export const haptics = $state({ on: stored() });

export function setHaptics(on: boolean): void {
	haptics.on = on;
	try {
		if (on) localStorage.removeItem(HAPTICS_KEY);
		else localStorage.setItem(HAPTICS_KEY, 'aus');
	} catch {
		// Not stored: the choice holds until the next load.
	}
}

/** Whether there is a finger to feel it. Chrome on the PC has the interface too, but nothing that would vibrate. */
export const canVibrate = (): boolean => typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

function vibrate(ms: number): void {
	if (haptics.on && canVibrate()) navigator.vibrate(ms);
}

/** A level, a rank, a discipline, a feature, a tool. */
export const feelChoice = (): void => vibrate(CHOICE_MS);
/** All features rated, a still taken, a file handed out, feedback sent, a report or a video deleted. */
export const feelDone = (): void => vibrate(DONE_MS);
