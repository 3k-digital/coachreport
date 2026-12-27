// Stills (spec 4.2, 5.5): the shown frame as JPEG, at most 960 px on the long edge (never larger than the video), at most 300 KB.
// Between taking and encoding it the editor may choose a part of the frame and put marks on it.
import { LIMITS } from '#lib/format/limits.ts';
import { feldVon, GANZ, type Ausschnitt } from '#lib/still/crop.ts';
import { zeichneMarken, type Markierung } from '#lib/still/marks.ts';
import { frameReady } from './frame.ts';

/** `zeit`: the position of the drawn frame in the video, read at the moment of drawing (spec 5.5). */
export type Still = { blob: Blob; breite: number; hoehe: number; zeit: number };
/** A frame in the full size of the video. */
export type Frame = { bild: HTMLCanvasElement; zeit: number };
/** What the editor makes of a frame. */
export type Bearbeitung = { ausschnitt: Ausschnitt; markierungen: Markierung[] };
export const UNBEARBEITET: Bearbeitung = { ausschnitt: GANZ, markierungen: [] };

/**
 * Why „Standbild“ gives none: `kein-bild` if no frame came in time (or none could be encoded within the
 * limits), `zu-klein` if the video is too small for a still the format accepts (Ruling R51).
 */
type Refused = { ok: false; grund: 'kein-bild' | 'zu-klein' };
export type Capture = { ok: true; still: Still } | Refused;
export type CaptureCheck = { ok: true } | { ok: false; grund: 'merkmal-voll' | 'report-voll'; verborgene: boolean };

/** JPEG qualities in order: 0.85, then down in steps of 0.1 to 0.4. */
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45, 0.4];
/** Of the whole frame kept for editing: a part of it is encoded once more. */
const SOURCE_QUALITY = 0.92;
/** Once the lowest quality is still too large, the long edge shrinks by 10 % per step. */
const EDGE_FACTOR = 0.9;

const KEIN_BILD: Refused = { ok: false, grund: 'kein-bild' };

/**
 * Whether „Standbild“ may take another still: at most 2 per feature and 50 per report, hidden ones
 * counted (`imReport` includes `verborgen`). `verborgene` tells the hint to mention stills of deselected features.
 */
export function canCapture(counts: { amMerkmal: number; imReport: number; verborgen: number }): CaptureCheck {
	const verborgene = counts.verborgen > 0;
	if (counts.amMerkmal >= LIMITS.standbilderJeMerkmal) return { ok: false, grund: 'merkmal-voll', verborgene };
	if (counts.imReport >= LIMITS.standbilderJeReport) return { ok: false, grund: 'report-voll', verborgene };
	return { ok: true };
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
	return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

function canvasOf(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');
	if (!ctx) return null;
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = 'high';
	return [canvas, ctx];
}

/** Scales the long edge of `w` x `h` to `edge`, keeping the aspect ratio. */
function fit(w: number, h: number, edge: number): [number, number] {
	const scale = edge / Math.max(w, h);
	return [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
}

/** The size of a still made of `w` x `h` px of the video: never larger than they are. */
const stillSize = (w: number, h: number) => fit(w, h, Math.min(LIMITS.standbildKante, Math.max(w, h)));

/**
 * Takes the frame on screen in the full size of the video, because a part of it is only as sharp as what is kept here;
 * upright for portrait videos (the browser draws the frame in display orientation). Before the first play and after a
 * jump it waits for the frame first. A video whose still would have an edge below 16 px gives none.
 */
export async function takeFrame(video: HTMLVideoElement): Promise<{ ok: true; frame: Frame } | Refused> {
	if (!(await frameReady(video))) return KEIN_BILD;
	const w = video.videoWidth;
	const h = video.videoHeight;
	if (!w || !h) return KEIN_BILD;
	if (Math.min(...stillSize(w, h)) < LIMITS.standbildMinKante) return { ok: false, grund: 'zu-klein' };
	// Drawn once, so a playing video cannot change the picture later.
	const full = canvasOf(w, h);
	if (!full) return KEIN_BILD;
	// The time of exactly this frame: a playing video moves on.
	const zeit = Math.max(0, video.currentTime);
	full[1].drawImage(video, 0, 0, w, h);
	return { ok: true, frame: { bild: full[0], zeit } };
}

/** The whole frame for editing the still again; null if the browser cannot encode it. */
export function encodeSource({ bild }: Frame): Promise<Blob | null> {
	return toJpeg(bild, SOURCE_QUALITY);
}

/** The frame a still was made of, as `encodeSource` kept it; also a still itself, where there is nothing else. */
export async function frameOf(jpeg: Blob, zeit: number): Promise<Frame> {
	const image = await createImageBitmap(jpeg);
	try {
		const full = canvasOf(image.width, image.height);
		if (!full) throw new Error('no canvas for the still');
		full[1].drawImage(image, 0, 0);
		return { bild: full[0], zeit };
	} finally {
		image.close();
	}
}

/** Gives the memory of a frame back at once: iOS keeps that of a dropped canvas for a while. */
export function releaseFrame({ bild }: Frame): void {
	bild.width = bild.height = 0;
}

/** The still: the chosen part of a frame with its marks, as JPEG with at most 960 px on the long edge and at most 300 KB. */
export async function encodeStill({ bild, zeit }: Frame, { ausschnitt, markierungen }: Bearbeitung = UNBEARBEITET): Promise<Capture> {
	const feld = feldVon(ausschnitt, { breite: bild.width, hoehe: bild.height });
	// A small part has few px. The fine lines of the marks need more, so with them it gets as large as the whole frame would.
	const [breite, hoehe] = markierungen.length ? stillSize(bild.width, bild.height) : stillSize(feld.b, feld.h);
	const full = canvasOf(breite, hoehe);
	if (!full) return KEIN_BILD;
	full[1].imageSmoothingQuality = 'high';
	full[1].drawImage(bild, feld.x, feld.y, feld.b, feld.h, 0, 0, breite, hoehe);
	if (markierungen.length) zeichneMarken(full[1], markierungen, feld, breite, hoehe);
	for (const quality of QUALITIES) {
		const blob = await toJpeg(full[0], quality);
		if (!blob) return KEIN_BILD;
		if (blob.size <= LIMITS.standbildBytes) return { ok: true, still: { blob, breite, hoehe, zeit } };
	}
	const lowest = QUALITIES[QUALITIES.length - 1];
	for (let edge = LIMITS.standbildKante * EDGE_FACTOR; ; edge *= EDGE_FACTOR) {
		const [b, h] = fit(breite, hoehe, edge);
		if (Math.min(b, h) < LIMITS.standbildMinKante) return KEIN_BILD;
		const small = canvasOf(b, h);
		if (!small) return KEIN_BILD;
		small[1].drawImage(full[0], 0, 0, b, h);
		const blob = await toJpeg(small[0], lowest);
		if (!blob) return KEIN_BILD;
		if (blob.size <= LIMITS.standbildBytes) return { ok: true, still: { blob, breite: b, hoehe: h, zeit } };
	}
}

/** The frame on screen as a still, without the editor. */
export async function captureStill(video: HTMLVideoElement): Promise<Capture> {
	const taken = await takeFrame(video);
	if (!taken.ok) return taken;
	try {
		return await encodeStill(taken.frame);
	} finally {
		releaseFrame(taken.frame);
	}
}
