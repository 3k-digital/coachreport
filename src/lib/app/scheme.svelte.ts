import { isScheme, resolveScheme, SCHEME_KEY, type Scheme, type SchemeChoice } from './scheme.ts';

const DARK = '(prefers-color-scheme: dark)';

/** Storage may be blocked; the app then follows the device. */
function storedChoice(): SchemeChoice {
	try {
		const value = localStorage.getItem(SCHEME_KEY);
		return isScheme(value) ? value : 'geraet';
	} catch {
		return 'geraet';
	}
}

/**
 * `choice` is what was set, `current` the set that shows. In the browser `current` starts with what the head
 * script put on `<html>`; prerendering has no document and holds the light set.
 */
export const scheme = $state<{ choice: SchemeChoice; current: Scheme }>({
	choice: 'geraet',
	current: typeof document !== 'undefined' && document.documentElement.dataset.schema === 'dunkel' ? 'dunkel' : 'hell'
});

/** Puts the set on the page and keeps the one theme-colour meta in step (spec 2, 4.3). */
function apply(): void {
	scheme.current = resolveScheme(scheme.choice, matchMedia(DARK).matches);
	document.documentElement.dataset.schema = scheme.current;
	const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]');
	if (meta) meta.content = meta.dataset[scheme.current]!;
}

export function setScheme(choice: SchemeChoice): void {
	scheme.choice = choice;
	try {
		if (choice === 'geraet') localStorage.removeItem(SCHEME_KEY);
		else localStorage.setItem(SCHEME_KEY, choice);
	} catch {
		// Not stored: the choice holds until the next load.
	}
	apply();
}

/** Follows the device and the choice made in another window; returns the function that stops. */
export function watchScheme(): () => void {
	const follow = () => {
		scheme.choice = storedChoice();
		apply();
	};
	follow();
	const device = matchMedia(DARK);
	// `key` is null when the other window cleared the storage.
	const onStorage = (event: StorageEvent) => {
		if (event.key === SCHEME_KEY || event.key === null) follow();
	};
	// A change on the device keeps the choice as it is, also one that could not be stored.
	device.addEventListener('change', apply);
	addEventListener('storage', onStorage);
	return () => {
		device.removeEventListener('change', apply);
		removeEventListener('storage', onStorage);
	};
}
