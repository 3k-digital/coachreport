import type { jsPDF } from 'jspdf';
import { FONT_FACE, measurer, newPdfDoc, PT, textWidth, type FontKey, type FontSet } from './fonts.ts';
import { LAYOUT, planLayout, type PdfInput } from './layout.ts';
import { drawPlan, pdfFonts, safeInput } from './render.ts';
import type { DrawTarget } from './target.ts';

const KEYS = Object.keys(FONT_FACE) as FontKey[];

/** Name of a font of the PDF in CSS: its own, so that no font of the page or the device stands in for it. */
const cssName = (font: FontKey) => `PDF-${font}`;

let registered: Promise<unknown> | null = null;

/** Makes the four fonts known to the browser, from the very bytes the PDF embeds. */
function registerFonts(fonts: FontSet): Promise<unknown> {
	registered ??= Promise.all(KEYS.map((k) => new FontFace(cssName(k), Uint8Array.from(fonts.files[k], (c) => c.charCodeAt(0))).load()))
		// All or none: the next try would otherwise add some of them a second time.
		.then((faces) => faces.forEach((face) => document.fonts.add(face)))
		.catch((error) => {
			registered = null;
			throw error;
		});
	return registered;
}

/**
 * One canvas per page, `breite` pixels wide, drawn on like a jsPDF document (spec 2, 9). `metrics` has the
 * fonts registered and gives every width; `stills` holds the decoded picture for each JPEG.
 */
export function canvasTarget(metrics: jsPDF, breite: number, stills: Map<Uint8Array, ImageBitmap>): DrawTarget & { pages: HTMLCanvasElement[] } {
	const px = (mm: number) => (mm * breite) / LAYOUT.W;
	const rgb = (r: number, g: number, b: number) => `rgb(${r},${g},${b})`;
	const pages: HTMLCanvasElement[] = [];
	let ctx: CanvasRenderingContext2D;
	// Kept here and set with each drawing: a canvas has a state of its own, jsPDF one for all pages.
	let font: FontKey = 'text';
	let size = 0;
	let charSpace = 0;
	let lineWidth = 0;
	let textColor = '';
	let drawColor = '';
	let fillColor = '';

	const setPage = (n: number) => {
		const context = pages[n - 1].getContext('2d');
		if (!context) throw new Error('The browser gives no canvas for the preview');
		ctx = context;
	};
	const addPage = () => {
		const canvas = document.createElement('canvas');
		canvas.width = breite;
		canvas.height = Math.round(px(LAYOUT.H));
		pages.push(canvas);
		setPage(pages.length);
		ctx.imageSmoothingQuality = 'high';
		// Paper is white in the dark scheme too.
		ctx.fillStyle = '#fff';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
	};
	const strokeStyle = () => {
		ctx.strokeStyle = drawColor;
		ctx.lineWidth = px(lineWidth);
	};
	/**
	 * The width jsPDF aligns by. It counts the character spacing, given in mm, as pt, so it is asked from jsPDF
	 * and not added up here: aligned text stands where the file has it.
	 */
	const alignWidth = (s: string) => {
		metrics.setFont(...FONT_FACE[font]);
		return metrics.getStringUnitWidth(s, { fontSize: size, charSpace }) * size * PT;
	};

	addPage();
	return {
		pages,
		addPage,
		setPage,
		setFont: (family, style) => (font = KEYS.find((k) => FONT_FACE[k][0] === family && FONT_FACE[k][1] === style)!),
		setFontSize: (pt) => (size = pt),
		setCharSpace: (mm) => (charSpace = mm),
		setTextColor: (r, g, b) => (textColor = rgb(r, g, b)),
		setDrawColor: (r, g, b) => (drawColor = rgb(r, g, b)),
		setFillColor: (r, g, b) => (fillColor = rgb(r, g, b)),
		setLineWidth: (mm) => (lineWidth = mm),
		text(s, x, y, o) {
			ctx.font = `${px(size * PT)}px ${cssName(font)}`;
			ctx.fillStyle = textColor;
			let at = o?.align ? x - alignWidth(s) / (o.align === 'center' ? 2 : 1) : x;
			// Character by character with the advances of jsPDF, which knows neither kerning nor ligatures.
			for (const ch of s) {
				ctx.fillText(ch, px(at), px(y));
				at += textWidth(metrics, ch, font, size) + charSpace;
			}
		},
		line(x1, y1, x2, y2) {
			strokeStyle();
			ctx.beginPath();
			ctx.moveTo(px(x1), px(y1));
			ctx.lineTo(px(x2), px(y2));
			ctx.stroke();
		},
		rect(x, y, w, h, style) {
			ctx.fillStyle = fillColor;
			ctx.fillRect(px(x), px(y), px(w), px(h));
			if (style === 'F') return;
			strokeStyle();
			ctx.strokeRect(px(x), px(y), px(w), px(h));
		},
		addImage: (jpeg, _format, x, y, w, h) => ctx.drawImage(stills.get(jpeg)!, px(x), px(y), px(w), px(h))
	};
}

/**
 * The pages of the PDF as pictures (spec 2, 9), `breitePx` CSS pixels wide, drawn with at most two pixels per
 * CSS pixel. The caller gives the memory back by setting width and height of each canvas to 0. `ready` runs right
 * before the first canvas, in the task that draws: older pages given back there leave no gap on the screen. If it
 * throws, nothing is drawn.
 */
export async function renderPreview(input: PdfInput, breitePx: number, ready?: () => void): Promise<HTMLCanvasElement[]> {
	const fonts = await pdfFonts();
	await registerFonts(fonts);
	const safe = safeInput(input);
	const metrics = newPdfDoc(fonts);
	const plan = planLayout(safe, measurer(metrics));
	const stills = new Map<Uint8Array, ImageBitmap>();
	let pages: HTMLCanvasElement[] = [];
	try {
		for (const { still } of plan.pages.flat().flatMap((b) => b.bilder ?? [])) {
			const { jpeg } = safe.stills[still];
			if (!stills.has(jpeg)) stills.set(jpeg, await createImageBitmap(new Blob([jpeg as BlobPart], { type: 'image/jpeg' })));
		}
		ready?.();
		const target = canvasTarget(metrics, Math.round(breitePx * Math.min(devicePixelRatio, 2)), stills);
		pages = target.pages;
		drawPlan(target, metrics, safe, plan);
		return pages;
	} catch (error) {
		// iOS keeps the memory of a dropped canvas for a while, and sharing the PDF still needs some.
		for (const canvas of pages) canvas.width = canvas.height = 0;
		throw error;
	} finally {
		for (const bild of stills.values()) bild.close();
	}
}
