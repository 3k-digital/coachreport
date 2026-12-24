/**
 * The keyboard of the device lies over the app instead of panning the page (spec 6.2, ticket 91). Without
 * this, Chrome on Android keeps the layout at full height and scrolls the page so the field shows: the video
 * goes out of sight. With `overlaysContent` the app shrinks its own area by `env(keyboard-inset-height)`
 * (`.app` in +layout.svelte); the window keeps its height, so neither the wide layout nor the notice for a
 * phone held sideways reacts to the keyboard.
 *
 * Browsers without the VirtualKeyboard API, Safari and Firefox, also leave the window as it is and move only the
 * visual viewport up to the field. There the app takes the room of the visual viewport: `--tastatur-unten` and
 * `--tastatur-oben` on `<html>` say how much of the window is out of sight below and above it (spec 2, 6.3).
 */

import { NO_TEXT } from './keys.ts';

type VirtualKeyboard = EventTarget & { overlaysContent: boolean };

function keyboardOf(nav: Navigator): VirtualKeyboard | null {
	return (nav as Navigator & { virtualKeyboard?: VirtualKeyboard }).virtualKeyboard ?? null;
}

/** A field that takes text: the one the keyboard is open for. */
function isTextField(el: EventTarget | null): el is HTMLElement {
	if (!(el instanceof HTMLElement)) return false;
	if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
	return el.tagName === 'INPUT' && !NO_TEXT.has((el as HTMLInputElement).type);
}

/** So long everything stays as it is for writing after a field, so a tapped button does not move away before the click. */
export const NACHLAUF_MS = 250;
/** Less is no keyboard: bars of the browser, or what iOS 26 leaves behind after closing one. */
const MINDESTENS = 120;

/**
 * What the keyboard hides of the window, in px at its lower and its upper edge, from the visual viewport. Zoomed in with
 * two fingers, the viewport is small without a keyboard; `scale` is that zoom, about 1 without it. At the ends of the
 * page iOS lets it bounce beyond the window, and after a change of app its height can be below 0.
 */
export function covered(v: { innerHeight: number; height: number; offsetTop: number; scale: number }): { unten: number; oben: number } {
	const weg = v.innerHeight - v.height;
	if (v.scale > 1.01 || v.height <= 0 || weg < MINDESTENS) return { unten: 0, oben: 0 };
	const oben = Math.min(Math.max(v.offsetTop, 0), weg);
	return { unten: weg - oben, oben };
}

/**
 * Brings the field into view, because the browser no longer does, or did so for the old height. Two frames later: in the
 * first one the app area takes its new height and the frame of a report measures it (frame.svelte.ts).
 */
function showField(): void {
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			const field = document.activeElement;
			if (isTextField(field)) field.scrollIntoView({ block: 'nearest' });
		})
	);
}

/** Starts; returns the function that stops. */
export function watchKeyboard(): () => void {
	const keyboard = keyboardOf(navigator);
	if (!keyboard) return window.visualViewport ? followViewport(window.visualViewport) : () => {};
	keyboard.overlaysContent = true;
	keyboard.addEventListener('geometrychange', showField);
	return () => {
		keyboard.removeEventListener('geometrychange', showField);
		keyboard.overlaysContent = false;
	};
}

function followViewport(viewport: VisualViewport): () => void {
	const root = document.documentElement;
	let writing = isTextField(document.activeElement);
	let after: ReturnType<typeof setTimeout> | undefined;
	let before = 0;

	const read = () => {
		const { width, height, offsetTop } = viewport;
		// By the width, because Safari counts the zoom of the page into `viewport.scale`, which cuts nothing off.
		const scale = root.clientWidth / width;
		// The height of the window as `.app` counts it; `innerHeight` changes in Safari while the page bounces.
		const { unten, oben } = writing ? covered({ innerHeight: root.clientHeight, height, offsetTop, scale }) : { unten: 0, oben: 0 };
		root.style.setProperty('--tastatur-unten', `${unten}px`);
		root.style.setProperty('--tastatur-oben', `${oben}px`);
		// Not when the visible part only moves: that may be the user, who looks at something else.
		const weg = Math.round(unten + oben);
		if (weg && weg !== before) showField();
		before = weg;
	};
	const onFocus = (event: FocusEvent) => {
		clearTimeout(after);
		if (isTextField(event.type === 'focusin' ? event.target : event.relatedTarget)) {
			writing = true;
			read();
		} else {
			after = setTimeout(() => {
				writing = false;
				read();
			}, NACHLAUF_MS);
		}
	};
	viewport.addEventListener('resize', read);
	viewport.addEventListener('scroll', read);
	addEventListener('focusin', onFocus);
	addEventListener('focusout', onFocus);
	return () => {
		clearTimeout(after);
		viewport.removeEventListener('resize', read);
		viewport.removeEventListener('scroll', read);
		removeEventListener('focusin', onFocus);
		removeEventListener('focusout', onFocus);
		root.style.removeProperty('--tastatur-unten');
		root.style.removeProperty('--tastatur-oben');
	};
}
