// The part of a frame that a still shows. Everything counts in px of the frame, so a mark keeps its place on the
// skier whatever part is chosen. The part has the shape of the frame: thumbnails and PDF know no other one.

export type Punkt = { x: number; y: number };
export type Bild = { breite: number; hoehe: number };
/** `x` and `y`: the upper left corner. `zoom` 1 is the whole frame, 2 half its width and height. */
export type Ausschnitt = { x: number; y: number; zoom: number };
export type Feld = { x: number; y: number; b: number; h: number };

export const GANZ: Ausschnitt = { x: 0, y: 0, zoom: 1 };

/** The long edge of the smallest part: 320 px are still 96 dpi on the 85 mm a landscape still has in the PDF. */
const MIN_KANTE = 320;
/** Beyond that even a 4K video shows nothing but a boot. */
const ZOOM_MAX = 8;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** How far one can go into this frame. A small video has less to show. */
export function zoomMax(bild: Bild): number {
	return clamp(Math.max(bild.breite, bild.hoehe) / MIN_KANTE, 1, ZOOM_MAX);
}

export function feldVon(a: Ausschnitt, bild: Bild): Feld {
	return { x: a.x, y: a.y, b: bild.breite / a.zoom, h: bild.hoehe / a.zoom };
}

/** Keeps the part inside the frame. */
function begrenzt(a: Ausschnitt, bild: Bild): Ausschnitt {
	const { b, h } = feldVon(a, bild);
	return { x: clamp(a.x, 0, bild.breite - b), y: clamp(a.y, 0, bild.hoehe - h), zoom: a.zoom };
}

/** Another zoom, with the point `um` of the frame staying where it is on the screen. */
export function zoome(a: Ausschnitt, bild: Bild, zoom: number, um: Punkt): Ausschnitt {
	const neu = clamp(zoom, 1, zoomMax(bild));
	const teil = a.zoom / neu;
	return begrenzt({ x: um.x - (um.x - a.x) * teil, y: um.y - (um.y - a.y) * teil, zoom: neu }, bild);
}

/** Moves the part by a way in px of the frame. */
export function schiebe(a: Ausschnitt, bild: Bild, dx: number, dy: number): Ausschnitt {
	return begrenzt({ x: a.x + dx, y: a.y + dy, zoom: a.zoom }, bild);
}
