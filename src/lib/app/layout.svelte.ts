import { watchSideways } from './orientation.ts';

export type Layout = 'handy' | 'breit';

/**
 * The wide layout from 900 px width and 500 px height of the window area, the phone layout below
 * (spec 2, 3.1). CSS uses the same query (`breit` variant in app.css), so script and styles never disagree.
 */
export const BREIT_QUERY = '(min-width: 900px) and (min-height: 500px)';

/**
 * `layout.current` follows the window area; `layout.sideways` is true while a phone is held sideways: „Bewerten“
 * takes another arrangement then, everything else is covered by the notice (spec 2, 6.4). Before `watchLayout`
 * runs (prerendering), both hold the phone values.
 */
export const layout = $state<{ current: Layout; sideways: boolean }>({ current: 'handy', sideways: false });

/** Starts following the window; returns the function that stops. */
export function watchLayout(): () => void {
	const wide = matchMedia(BREIT_QUERY);
	const update = () => (layout.current = wide.matches ? 'breit' : 'handy');
	update();
	wide.addEventListener('change', update);
	const stopSideways = watchSideways((sideways) => (layout.sideways = sideways));
	return () => {
		wide.removeEventListener('change', update);
		stopSideways();
	};
}
