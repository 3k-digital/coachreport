// Marks on a still: line, arrow and circle. They count in px of the frame, like the part it shows (crop.ts). The
// editor and the finished JPEG draw them with the same code, so the still looks like what was on the screen.
import type { Bild, Feld, Punkt } from './crop.ts';

export type Art = 'linie' | 'pfeil' | 'kreis';
/** `bis` is the tip of an arrow. A circle has its centre at `von` and goes through `bis`. */
export type Markierung = { art: Art; von: Punkt; bis: Punkt };
/** What a finger took hold of. */
export type Griff = { index: number; teil: 'von' | 'bis' | 'ganz' };

/** No colour of the traffic light and none that snow, sky or a forest has. */
export const FARBE = '#d4007a';
/** Width of the stroke as a part of the long edge of the picture: 0.35 mm on a landscape still in the PDF. */
const STRICH = 0.004;
/** The head of an arrow in widths of its stroke. */
const SPITZE_LANG = 6;
const SPITZE_BREIT = 2.5;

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
	const strich = Math.max(breite, hoehe) * STRICH;
	const ort = (p: Punkt): Punkt => ({ x: ((p.x - feld.x) * breite) / feld.b, y: ((p.y - feld.y) * hoehe) / feld.h });
	ctx.save();
	ctx.lineCap = 'round';
	ctx.strokeStyle = ctx.fillStyle = FARBE;
	ctx.lineWidth = strich;
	for (const m of marken) {
		const [a, b] = [ort(m.von), ort(m.bis)];
		const r = weg(a, b);
		ctx.beginPath();
		if (m.art === 'kreis') {
			ctx.arc(a.x, a.y, r, 0, 2 * Math.PI);
			ctx.stroke();
			continue;
		}
		const kopf = m.art === 'pfeil' ? Math.min(SPITZE_LANG * strich, r) : 0;
		const [ux, uy] = r > 0 ? [(b.x - a.x) / r, (b.y - a.y) / r] : [0, 0];
		// The shaft ends where the head begins, or its round end would blunt the tip.
		const ende = { x: b.x - ux * kopf, y: b.y - uy * kopf };
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(ende.x, ende.y);
		ctx.stroke();
		if (!kopf) continue;
		const halb = (SPITZE_BREIT / SPITZE_LANG) * kopf;
		ctx.beginPath();
		ctx.moveTo(b.x, b.y);
		ctx.lineTo(ende.x - uy * halb, ende.y + ux * halb);
		ctx.lineTo(ende.x + uy * halb, ende.y - ux * halb);
		ctx.fill();
	}
	ctx.restore();
}
