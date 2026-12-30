// Whether the next open feature follows by itself after a rating (spec 2, 7.2). Who needs more time switches it off in the
// menu. As the vibration it belongs to the device.

/** Key in localStorage; only „by a tap“ has an entry. */
export const ADVANCE_KEY = 'coachreport-weiter';

/** Storage may be blocked, and prerendering has none; it is on then. */
function stored(): boolean {
	try {
		return localStorage.getItem(ADVANCE_KEY) !== 'tipp';
	} catch {
		return true;
	}
}

export const advance = $state({ on: stored() });

export function setAdvance(on: boolean): void {
	advance.on = on;
	try {
		if (on) localStorage.removeItem(ADVANCE_KEY);
		else localStorage.setItem(ADVANCE_KEY, 'tipp');
	} catch {
		// Not stored: the choice holds until the next load.
	}
}
