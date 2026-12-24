// Stills (spec 4.2, 5.5): the shown frame as JPEG, at most 960 px on the long edge (never larger than the video), at most 300 KB.
import { LIMITS } from '#lib/format/limits.ts';
import { frameReady } from './frame.ts';

/** `zeit`: the position of the drawn frame in the video, read at the moment of drawing (spec 5.5). */
export type Still = { blob: Blob; breite: number; hoehe: number; zeit: number };
/**
 * The outcome of „Standbild“: `kein-bild` if no frame came in time (or none could be encoded within the
 * limits), `zu-klein` if the video is too small for a still the format accepts (Ruling R51).
 */
export type Capture = { ok: true; still: Still } | { ok: false; grund: 'kein-bild' | 'zu-klein' };
export type CaptureCheck = { ok: true } | { ok: false; grund: 'merkmal-voll' | 'report-voll'; verborgene: boolean };

/** JPEG qualities in order: 0.85, then down in steps of 0.1 to 0.4. */
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45, 0.4];
/** Once the lowest quality is still too large, the long edge shrinks by 10 % per step. */
const EDGE_FACTOR = 0.9;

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

/**
 * Takes the frame on screen as JPEG with at most 960 px on the long edge (never above the video's own), upright for portrait videos (the
 * browser draws the frame in display orientation) and at most 300 KB. Before the first play and after a
 * jump it waits for the frame first. A video whose still would have an edge below 16 px gives none.
 */
export async function captureStill(video: HTMLVideoElement): Promise<Capture> {
	const keinBild = { ok: false, grund: 'kein-bild' } as const;
	if (!(await frameReady(video))) return keinBild;
	const w = video.videoWidth;
	const h = video.videoHeight;
	if (!w || !h) return keinBild;
	const [breite, hoehe] = fit(w, h, Math.min(LIMITS.standbildKante, Math.max(w, h)));
	if (Math.min(breite, hoehe) < LIMITS.standbildMinKante) return { ok: false, grund: 'zu-klein' };
	// Drawn once, so a playing video cannot change the picture between the attempts below.
	const full = canvasOf(breite, hoehe);
	if (!full) return keinBild;
	// The time of exactly this frame: a playing video moves on while the JPEG is encoded below.
	const zeit = Math.max(0, video.currentTime);
	full[1].drawImage(video, 0, 0, breite, hoehe);
	for (const quality of QUALITIES) {
		const blob = await toJpeg(full[0], quality);
		if (!blob) return keinBild;
		if (blob.size <= LIMITS.standbildBytes) return { ok: true, still: { blob, breite, hoehe, zeit } };
	}
	const lowest = QUALITIES[QUALITIES.length - 1];
	for (let edge = LIMITS.standbildKante * EDGE_FACTOR; ; edge *= EDGE_FACTOR) {
		const [b, h2] = fit(breite, hoehe, edge);
		if (Math.min(b, h2) < LIMITS.standbildMinKante) return keinBild;
		const small = canvasOf(b, h2);
		if (!small) return keinBild;
		small[1].drawImage(full[0], 0, 0, b, h2);
		const blob = await toJpeg(small[0], lowest);
		if (!blob) return keinBild;
		if (blob.size <= LIMITS.standbildBytes) return { ok: true, still: { blob, breite: b, hoehe: h2, zeit } };
	}
}
