// Marks on a still: line, arrow and circle. They count in px of the frame, like the part it shows (crop.ts). The
// editor and the finished JPEG draw them with the same code, so the still looks like what was on the screen.
import type { Bild, Feld, Punkt } from './crop.ts';

export type Art = 'linie' | 'pfeil' | 'kreis';
/** `bis` is the tip of an arrow. A circle has its centre at `von` and goes through `bis`. */
export type Markierung = { art: Art; von: Punkt; bis: Punkt };
/** What a finger took hold of. */
export type Griff = { index: number; teil: 'von' | 'bis' | 'ganz' };

/** No colour of the traffic light and none that snow, sky or a forest has; the white edge carries it on dark clothes. */
export const FARBE = '#d4007a';
const KANTE = '#ffffff';
/** Width of the stroke and of its edge, as parts of the long edge of the picture: 0.7 mm on a landscape still in the PDF. */
const STRICH = 0.008;
const RAND = 0.0032;
/** The head of an arrow in widths of its stroke. */
const SPITZE_LANG = 4.6;
const SPITZE_BREIT = 2.3;

const weg = (a: Punkt, b: Punkt) => Math.hypot(b.x - a.x, b.y - a.y);

export const laenge = (m: Markierung): number => weg(m.von, m.bis);

export function imBild(p: Punkt, bild: Bild): Punkt {
	return { x: Math.min(bild.breite, Math.max(0, p.x)), y: Math.min(bild.hoehe, Math.max(0, p.y)) };
}

/** Moves a mark; what matters of it (both ends, or the centre of a circle) stays in the frame. */
export function verschoben(m: Markierung, dx: number, dy: number, bild: Bild): Markierung {
	const fest = m.art === 'kreis' ? [m.von] : [m.von, m.bis];
	const grenze = (d: number, werte: number[], max: number) => Math.min(max - Math.max(...werte), Math.max(-Math.min(...werte), d));
	const x = grenze(dx, fest.map((p) => p.x), bild.breite);
	const y = grenze(dy, fest.map((p) => p.y), bild.hoehe);
	return { ...m, von: { x: m.von.x + x, y: m.von.y + y }, bis: { x: m.bis.x + x, y: m.bis.y + y } };
}

/** The place on a straight mark next to `p`: how far along it (0 to 1), and how far away from `p`. */
function naechster(m: Markierung, p: Punkt): { t: number; abstand: number } {
	const [dx, dy] = [m.bis.x - m.von.x, m.bis.y - m.von.y];
	const lang2 = dx * dx + dy * dy;
	const t = lang2 ? Math.min(1, Math.max(0, ((p.x - m.von.x) * dx + (p.y - m.von.y) * dy) / lang2)) : 0;
	return { t, abstand: weg(p, { x: m.von.x + t * dx, y: m.von.y + t * dy }) };
}

/**
 * What a finger at `p` takes hold of within `radius`, the mark on top first: an end, or the whole mark between them. A
 * circle is resized at its line and moved at its centre.
 */
export function griffBei(marken: Markierung[], p: Punkt, radius: number): Griff | null {
	for (let index = marken.length - 1; index >= 0; index--) {
		const m = marken[index];
		if (m.art === 'kreis') {
			if (Math.abs(weg(m.von, p) - laenge(m)) <= radius) return { index, teil: 'bis' };
			if (weg(m.von, p) <= radius) return { index, teil: 'ganz' };
			continue;
		}
		const { t, abstand } = naechster(m, p);
		if (abstand > radius) continue;
		// Of a short mark the middle third stays free to move it.
		const ende = Math.min(radius / laenge(m), 1 / 3);
		return { index, teil: t <= ende ? 'von' : t >= 1 - ende ? 'bis' : 'ganz' };
	}
	return null;
}

/** Draws the marks over the part `feld` of the frame that fills a picture of `breite` x `hoehe`. */
export function zeichneMarken(ctx: CanvasRenderingContext2D, marken: Markierung[], feld: Feld, breite: number, hoehe: number): void {
	const lang = Math.max(breite, hoehe);
	const strich = lang * STRICH;
	const rand = 2 * lang * RAND;
	const ort = (p: Punkt): Punkt => ({ x: ((p.x - feld.x) * breite) / feld.b, y: ((p.y - feld.y) * hoehe) / feld.h });
	ctx.save();
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	const formen = marken.map((m) => {
		const [a, b] = [ort(m.von), ort(m.bis)];
		const r = weg(a, b);
		const linie = new Path2D();
		const spitze = new Path2D();
		if (m.art === 'kreis') linie.arc(a.x, a.y, r, 0, 2 * Math.PI);
		else {
			let ende = b;
			if (m.art === 'pfeil' && r > 0) {
				const kopf = Math.min(SPITZE_LANG * strich, r);
				const halb = (SPITZE_BREIT / SPITZE_LANG) * kopf;
				const [ux, uy] = [(b.x - a.x) / r, (b.y - a.y) / r];
				ende = { x: b.x - ux * kopf, y: b.y - uy * kopf };
				spitze.moveTo(b.x, b.y);
				spitze.lineTo(ende.x - uy * halb, ende.y + ux * halb);
				spitze.lineTo(ende.x + uy * halb, ende.y - ux * halb);
				spitze.closePath();
			}
			linie.moveTo(a.x, a.y);
			linie.lineTo(ende.x, ende.y);
		}
		return { linie, spitze };
	});
	// The edges of all marks first: they would cut into the colour where two lines meet at a knee, or shaft and head.
	ctx.strokeStyle = KANTE;
	for (const { linie, spitze } of formen) {
		ctx.lineWidth = strich + rand;
		ctx.stroke(linie);
		ctx.lineWidth = rand;
		ctx.stroke(spitze);
	}
	ctx.strokeStyle = ctx.fillStyle = FARBE;
	ctx.lineWidth = strich;
	for (const { linie, spitze } of formen) {
		ctx.stroke(linie);
		ctx.fill(spitze);
	}
	ctx.restore();
}
