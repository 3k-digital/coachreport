// Thresholds and decisions of the gestures (spec 2, 7.4), in one place so every zone tells them apart alike.
// Ways and places count in px, speeds in px per ms.

/** A gesture begins after this way. */
export const WEG = 12;
/** It is horizontal if its horizontal way is more than this many times the vertical one. */
export const ACHSE = 1.5;
/** So far from the sides of the window begins no horizontal gesture: Android goes back from there. */
export const RAND = 24;
/** Dragging the picture: seconds per px, 300 px are 4 seconds whatever the length of the video. */
export const SPULEN = 4 / 300;

/** A finger faster than this throws what it holds. */
const SCHWUNG = 0.3;
/** What is thrown, a swipe or the head of a sheet, goes further than this. */
const WURF = 24;
/** From this way down on a sheet closes, however slow the finger is. */
const ZUZIEHEN = 80;
/** Beside the traffic light and the ranks the finger still counts up to here. */
const DANEBEN = 56;
/** The most the row of features gives way at its ends, as a part of its width. */
const AUSSCHLAG = 0.12;

export type Axis = 'waagerecht' | 'senkrecht';

/** The direction of a gesture from its way since the finger came down; null while it has not begun. */
export function axisOf(dx: number, dy: number): Axis | null {
	if (Math.hypot(dx, dy) < WEG) return null;
	return Math.abs(dx) > ACHSE * Math.abs(dy) ? 'waagerecht' : 'senkrecht';
}

/** Whether a finger comes down in the outer 24 px of a window as wide as `breite`. */
export function atEdge(x: number, breite: number): boolean {
	return x < RAND || x > breite - RAND;
}

/** Where a swipe over a sheet as wide as `breite` leads: 1 to the next feature, -1 to the one before, 0 nowhere. */
export function swipe({ dx, vx, breite }: { dx: number; vx: number; breite: number }): -1 | 0 | 1 {
	const far = Math.abs(dx) >= breite / 4;
	const thrown = Math.abs(dx) > WURF && Math.abs(vx) > SCHWUNG && Math.sign(vx) === Math.sign(dx);
	if (!far && !thrown) return 0;
	return dx < 0 ? 1 : -1;
}

/** Whether the sheet is large after the finger let go of it at `p`, between 0 (small) and 1 (large). */
export function sheetAfter({ p, vy }: { p: number; vy: number }): boolean {
	return Math.abs(vy) > SCHWUNG ? vy < 0 : p > 0.5;
}

/** Whether a sheet closes after the finger let go of its head, `dy` below where it came down. */
export function closesSheet({ dy, vy }: { dy: number; vy: number }): boolean {
	return dy >= ZUZIEHEN || (dy > WURF && vy > SCHWUNG);
}

/** What the row of features gives way at the first and at the last one; like `w` a part of its width. */
export function damped(w: number): number {
	return Math.sign(w) * AUSSCHLAG * (1 - Math.exp(-4 * Math.abs(w)));
}

/** Whether a finger at `p` is more than 56 px beside `r`, so it means nothing in there. */
export function outside(p: { x: number; y: number }, r: DOMRectReadOnly): boolean {
	return p.x < r.left - DANEBEN || p.x > r.right + DANEBEN || p.y < r.top - DANEBEN || p.y > r.bottom + DANEBEN;
}

/** The field of the traffic light in `r` a finger at `p` stands for, 0 to 3; null more than 56 px beside it. */
export function levelAt(p: { x: number; y: number }, r: DOMRectReadOnly, form: 'spalte' | 'reihe'): number | null {
	if (outside(p, r)) return null;
	const along = form === 'spalte' ? (p.y - r.top) / r.height : (p.x - r.left) / r.width;
	return Math.min(3, Math.max(0, Math.floor(4 * along)));
}
