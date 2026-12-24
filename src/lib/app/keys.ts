// The keys of a report (spec 2, 7.5; spec 1, 6.8). The frame decides whether they may act at all (a sheet is open,
// something covers the app) and what each action does.
import type { Ampel } from '#lib/format/types.ts';
import type { StationKey } from '#lib/report/route.ts';

/** The keys of the video, in every station but „Teilen“, where it rests. */
export type VideoAction = 'play' | 'frame-back' | 'frame-fwd' | 'sec-back' | 'sec-fwd' | 'slow';
export type KeyAction = VideoAction | 'still' | 'leave-field' | Ampel | 'merkmal-zurueck' | 'merkmal-vor' | 'hinweis';

export type KeyInput = {
	key: string;
	/** Place of the key on the keyboard, for the digits. */
	code?: string;
	shiftKey: boolean;
	ctrlKey?: boolean;
	/** Also AltGr, which some systems report as no other key. */
	altKey?: boolean;
	metaKey?: boolean;
	/** The element with the focus (`event.target` of a keydown); `role` is its ARIA role attribute. */
	target: { tagName: string; isContentEditable: boolean; role?: string | null; type?: string | null };
};

const TEXT_TAGS = new Set(['TEXTAREA', 'INPUT', 'SELECT']);
/** Types of `<input>` that take no text. */
export const NO_TEXT = new Set(['button', 'checkbox', 'color', 'file', 'radio', 'range', 'reset', 'submit']);
/** Controls that use the space bar themselves: the focused one wins (spec 1, 6.8). */
const CONTROL_TAGS = new Set(['BUTTON', 'A', 'SUMMARY', 'INPUT']);
const CONTROL_ROLES = new Set(['button', 'link', 'checkbox', 'switch', 'radio', 'menuitem', 'tab', 'option']);

const STUFEN: Partial<Record<string, Ampel>> = { 1: 'gruen', 2: 'gelb', 3: 'orange', 4: 'rot' };

/** A text field: the keys rest while it has the focus, Esc leaves it. */
export function isTextField(target: KeyInput['target']): boolean {
	if (target.tagName === 'INPUT' && NO_TEXT.has(target.type ?? '')) return false;
	return TEXT_TAGS.has(target.tagName) || target.isContentEditable || target.role === 'textbox';
}

/**
 * The digit of a key: the one it writes, else the one that stands on it. So it counts too with Shift, with Caps Lock and
 * on a French keyboard, which writes digits with Shift only.
 */
function digitOf({ key, code }: KeyInput): string {
	return key.length === 1 && !(key >= '0' && key <= '9') && code?.startsWith('Digit') ? code.slice(5) : key;
}

/**
 * What a key does in a station: space plays and pauses unless a control has the focus, the arrows left and right step a
 * frame (with shift a second), Z switches slow motion. In „Bewerten“ also 1 to 4 rate, up and down walk the features, H
 * leads into the hint and S takes a still. Nothing while a text field has the focus, except Esc, which leaves it. The
 * time bar (role slider) has no use for space of its own; its arrows are the frame step anyway (spec 1, 6.8). Keys with
 * Ctrl, Alt or Meta belong to the browser.
 */
export function keyAction(e: KeyInput, station: StationKey): KeyAction | null {
	if (e.ctrlKey || e.altKey || e.metaKey) return null;
	if (isTextField(e.target)) return e.key === 'Escape' ? 'leave-field' : null;
	if (station === 'teilen') return null;
	switch (e.key) {
		case ' ':
			return CONTROL_TAGS.has(e.target.tagName) || CONTROL_ROLES.has(e.target.role ?? '') ? null : 'play';
		case 'ArrowLeft':
			return e.shiftKey ? 'sec-back' : 'frame-back';
		case 'ArrowRight':
			return e.shiftKey ? 'sec-fwd' : 'frame-fwd';
		case 'z':
		case 'Z':
			return 'slow';
	}
	if (station !== 'bewerten') return null;
	switch (e.key) {
		case 'ArrowUp':
			return 'merkmal-zurueck';
		case 'ArrowDown':
			return 'merkmal-vor';
		case 'h':
		case 'H':
			return 'hinweis';
		case 's':
		case 'S':
			return 'still';
		default:
			return STUFEN[digitOf(e)] ?? null;
	}
}
