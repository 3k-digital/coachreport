// A sheet that opens, replaces another or closes puts something else under the finger, and so does the way to another
// station. The second half of a double tap would act on that, unasked: untick a feature, rate the first one, start the
// video, share the PDF. So it does nothing (spec 2, 8.3). Within a station every tap counts, however quick.

/** A tap this close to the one before, in time and in place, belongs to it. */
const DOUBLE_MS = 350;
const DOUBLE_PX = 24;
/** The mouse has this long where the browser counts nothing, on the press: the time Windows gives a double click. */
const MOUSE_MS = 500;

type Tap = {
	time: number;
	x: number;
	y: number;
	/** What was on top when the chain of taps began (`onTop`). Something else now: a tap of the chain has changed it. */
	top: string | null;
};
type Place = Pick<MouseEvent, 'timeStamp' | 'clientX' | 'clientY' | 'detail'> & { pointerType?: string };
type Click = Place & Pick<MouseEvent, 'preventDefault' | 'stopPropagation'>;

let last: Tap | null = null;
/** With what the last press was made: `mousedown` does not say so, and neither does the click of an older Safari. */
let pointer: string | undefined;

/** For every `pointerdown` of the window, before anything acts on it. */
export function notePointer(event: Pick<PointerEvent, 'pointerType'>): void {
	pointer = event.pointerType;
}

/**
 * The tap that `event` carries on. Time and place are measured here, because not every phone counts taps. The count
 * of the browser (`detail`) only prolongs the time for the mouse, where the system allows a slower double click.
 */
function tapBefore({ timeStamp, clientX, clientY, detail, pointerType = pointer }: Place): Tap | null {
	if (!last || Math.hypot(clientX - last.x, clientY - last.y) > DOUBLE_PX) return null;
	const ms = timeStamp - last.time;
	return ms <= DOUBLE_MS || (pointerType === 'mouse' && (detail > 1 || (!detail && ms <= MOUSE_MS))) ? last : null;
}

/**
 * Whether `event` is part of a double tap that has changed what is on top, which is `top` now. For what acts on the
 * press already, like the time bar: a press may also begin a drag, so nobody stops it for all.
 */
export function isSecondTap(event: Place, top: string | null): boolean {
	const before = tapBefore(event);
	return before !== null && before.top !== top;
}

/** For every click of the window, before anything acts on it. A click by key or by code (`detail` 0) is no tap. */
export function dropSecondTap(event: Click, top: string | null): void {
	if (!event.detail) return;
	const drop = isSecondTap(event, top);
	last = { time: event.timeStamp, x: event.clientX, y: event.clientY, top: (tapBefore(event) ?? { top }).top };
	if (!drop) return;
	event.preventDefault();
	event.stopPropagation();
}

/** The last click was none: the mouse button that ends a drag. The next tap stands for itself. */
export function noTap(): void {
	last = null;
}
