import { afterEach, beforeEach, expect, mock, test } from 'bun:test';
import type { jsPDF } from 'jspdf';
import { newPdfDoc, PT, textWidth } from '#lib/pdf/fonts.ts';
import { LAYOUT, planLayout, type PdfInput } from '#lib/pdf/layout.ts';
import { canvasTarget, renderPreview } from '#lib/pdf/preview.ts';
import { drawPlan, safeInput } from '#lib/pdf/render.ts';
import type { DrawTarget } from '#lib/pdf/target.ts';
import { fonts, hochJpeg, longestFeature, measureDoc, querJpeg, realMeasure, sample, sampleWith } from '../../../tests/fixtures/pdf.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({
	config: { name: 'Coachreport', adresse: 'https://coachreport.example.org', testinstanz: false, appVersion: '9.8.7', commit: 'abc1234' }
}));
const { pdfInput } = await import('#lib/pdf/input.ts');

const CALLS = ['setFont', 'setFontSize', 'setCharSpace', 'setTextColor', 'setDrawColor', 'setFillColor', 'setLineWidth', 'text', 'line', 'rect', 'addImage', 'addPage', 'setPage'];
type Call = [name: string, ...args: unknown[]];

/** Passes the calls named in `CALLS` on to `target` and notes them; any other name throws. */
function spyOn<T extends DrawTarget>(target: T, after: (call: Call) => void = () => {}) {
	const calls: Call[] = [];
	const spied = new Proxy(target, {
		get(t, name) {
			if (!CALLS.includes(String(name))) throw new Error(`${String(name)} is not part of DrawTarget`);
			return (...args: unknown[]) => {
				// Noted before the call: jsPDF writes into the options it is given.
				const call: Call = [String(name), ...args.map((a) => (a?.constructor === Object ? { ...a } : a))];
				calls.push(call);
				(t[name as keyof T] as (...a: unknown[]) => unknown)(...args);
				after(call);
			};
		}
	});
	return { target: spied as DrawTarget, calls };
}

/** A target that only notes the calls. */
const record = () => spyOn(Object.fromEntries(CALLS.map((name) => [name, () => {}])) as unknown as DrawTarget);

const samples = (): PdfInput[] => [sample('quer'), sample('hoch'), longestFeature(), sampleWith({ gesamtbild: '' })];

// ---------------------------------------------------------------- a canvas that notes what is drawn on it

type Glyph = { ch: string; x: number; y: number; font: string; farbe: string; ausrichtung: string; grundlinie: string };
type FakeCanvas = { width: number; height: number; glyphs: Glyph[]; ops: string[]; getContext: () => unknown };

const canvases: FakeCanvas[] = [];
function fakeCanvas(): FakeCanvas {
	const canvas: FakeCanvas = { width: 0, height: 0, glyphs: [], ops: [], getContext: () => ctx };
	const ctx = {
		// A new context aligns so.
		font: '', fillStyle: '', strokeStyle: '', lineWidth: 0, textAlign: 'start', textBaseline: 'alphabetic',
		fillText: (ch: string, x: number, y: number) =>
			canvas.glyphs.push({ ch, x, y, font: ctx.font, farbe: ctx.fillStyle, ausrichtung: ctx.textAlign, grundlinie: ctx.textBaseline }),
		fillRect: (...r: number[]) => canvas.ops.push(`fill ${ctx.fillStyle} ${r}`),
		strokeRect: (...r: number[]) => canvas.ops.push(`stroke ${ctx.strokeStyle} ${ctx.lineWidth} ${r}`),
		beginPath: () => {},
		moveTo: (...p: number[]) => canvas.ops.push(`from ${p}`),
		lineTo: (...p: number[]) => canvas.ops.push(`to ${p}`),
		stroke: () => canvas.ops.push(`line ${ctx.strokeStyle} ${ctx.lineWidth}`),
		drawImage: (bild: { jpeg: Uint8Array }, ...r: number[]) => canvas.ops.push(`bild ${bild.jpeg.length} ${r}`)
	};
	canvases.push(canvas);
	return canvas;
}

const create = document.createElement;
beforeEach(() => {
	canvases.length = 0;
	document.createElement = ((tag: string) => (tag === 'canvas' ? fakeCanvas() : create.call(document, tag))) as typeof document.createElement;
});
afterEach(() => {
	document.createElement = create;
	broken = null;
});

/** Stand-ins for the decoded stills: the target only passes them on. */
const decoded = (input: PdfInput) => new Map(input.stills.map((s) => [s.jpeg, { jpeg: s.jpeg } as unknown as ImageBitmap]));

// ---------------------------------------------------------------- the calls

test('jsPDF, the canvas and a recorder get the same calls for every sample', () => {
	for (const input of samples()) {
		const safe = safeInput(input);
		const plan = planLayout(safe, realMeasure);
		const doc = spyOn(newPdfDoc(fonts));
		const canvas = spyOn(canvasTarget(measureDoc, 600, decoded(safe)));
		const recorder = record();
		for (const { target } of [doc, canvas, recorder]) drawPlan(target, measureDoc, safe, plan);
		expect(recorder.calls).toEqual(doc.calls);
		expect(canvas.calls).toEqual(doc.calls);
		expect(recorder.calls.filter(([name]) => name === 'addPage')).toHaveLength(plan.pages.length - 1);
		for (const name of CALLS.filter((n) => n !== 'addImage' || input.stills.length)) expect(doc.calls.map(([n]) => n)).toContain(name);
	}
});

test('no draw call reaches jsPDF outside DrawTarget', () => {
	// The spy throws on any other name. The measuring document may only measure.
	const metrics = new Proxy(measureDoc, {
		get(doc, name) {
			if (name !== 'setFont' && name !== 'getStringUnitWidth') throw new Error(`${String(name)} is not measuring`);
			return doc[name].bind(doc);
		}
	}) as jsPDF;
	for (const input of samples()) {
		const safe = safeInput(input);
		expect(() => drawPlan(spyOn(newPdfDoc(fonts)).target, metrics, safe, planLayout(safe, realMeasure))).not.toThrow();
	}
	expect(() => (spyOn(newPdfDoc(fonts)).target as unknown as jsPDF).circle(1, 1, 1)).toThrow('circle is not part of DrawTarget');
});

/** The operators of every page, as jsPDF writes them. */
const operators = (doc: jsPDF) => (doc.internal.pages as unknown as string[][]).slice(1).map((page) => page.join('\n'));

// `createPdf` measures and draws with one document, the preview measures with a document of its own.
test('measuring with the drawn document does not change the page', () => {
	for (const input of samples()) {
		const safe = safeInput(input);
		const plan = planLayout(safe, realMeasure);
		const [one, two] = [newPdfDoc(fonts), newPdfDoc(fonts)];
		drawPlan(one, one, safe, plan);
		drawPlan(two, measureDoc, safe, plan);
		expect(operators(one)).toEqual(operators(two));
	}
});

// jsPDF counts the character spacing of right-aligned text in pt, not in mm: spaced text stood too far right.
test('the date at the top right ends at the margin', () => {
	const safe = safeInput(sample());
	const doc = newPdfDoc(fonts);
	drawPlan(doc, measureDoc, safe, planLayout(safe, realMeasure));
	// The date is the second text of the first page, after the name of the instance.
	const [size, space, x] = [...operators(doc)[0].matchAll(/ ([\d.]+) Tf\n[\s\S]*?([\d.]+) Tc\n([\d.]+) [\d.]+ Td/g)][1].slice(1).map(Number);
	const date = '14.12.2026';
	const end = x * PT + textWidth(measureDoc, date, 'mono', size) + (date.length - 1) * space * PT;
	expect(end).toBeCloseTo(LAYOUT.W - LAYOUT.M, 2);
});

// ---------------------------------------------------------------- the canvas

test('every text starts on the canvas where the PDF has it, with the same character spacing', () => {
	for (const input of samples()) {
		const safe = safeInput(input);
		const plan = planLayout(safe, realMeasure);
		const doc = newPdfDoc(fonts);
		drawPlan(doc, measureDoc, safe, plan);

		canvases.length = 0;
		const breite = 840;
		const proPt = (breite / 210) * PT;
		const texts: { page: FakeCanvas; from: number; s: string }[] = [];
		const target = canvasTarget(measureDoc, breite, decoded(safe));
		const before = new Map<FakeCanvas, number>();
		const canvas = spyOn(target, ([name, s]) => {
			if (name !== 'text') return;
			const page = canvases.find((c) => c.glyphs.length > (before.get(c) ?? 0))!;
			texts.push({ page, from: before.get(page) ?? 0, s: s as string });
			before.set(page, page.glyphs.length);
		});
		drawPlan(canvas.target, measureDoc, safe, plan);
		expect(canvases).toHaveLength(plan.pages.length);

		operators(doc).forEach((ops, n) => {
			// Font size, character spacing and start of each text, all in pt.
			const inPdf = [...ops.matchAll(/ ([\d.]+) Tf\n[\s\S]*?([\d.]+) Tc\n([\d.]+) ([\d.]+) Td/g)].map((m) => m.slice(1).map(Number));
			const onCanvas = texts.filter((t) => t.page === canvases[n]);
			expect(onCanvas.length).toBeGreaterThan(0);
			expect(onCanvas).toHaveLength(inPdf.length);
			onCanvas.forEach(({ page, from, s }, i) => {
				const [size, space, x, y] = inPdf[i];
				const glyphs = page.glyphs.slice(from, from + s.length);
				expect(glyphs.map((g) => g.ch).join('')).toBe(s);
				// jsPDF counts from the left end of the base line.
				for (const g of glyphs) expect([g.ausrichtung, g.grundlinie]).toEqual(['start', 'alphabetic']);
				expect(parseFloat(glyphs[0].font) / proPt).toBeCloseTo(size, 6);
				expect(glyphs[0].x / proPt).toBeCloseTo(x, 3);
				expect(glyphs[0].y / proPt).toBeCloseTo(841.89 - y, 3);
				const font = (['titel', 'text', 'textFett', 'mono'] as const).find((k) => glyphs[0].font.endsWith(`PDF-${k}`))!;
				const end = glyphs.slice(0, -1).reduce((at, g) => at + textWidth(measureDoc, g.ch, font, size) / PT + space, x);
				expect(glyphs.at(-1)!.x / proPt).toBeCloseTo(end, 3);
			});
		});
	}
});

test('lengths in mm and sizes in pt become pixels, colours stay', () => {
	const t = canvasTarget(measureDoc, 420, new Map([[querJpeg, { jpeg: querJpeg } as unknown as ImageBitmap]]));
	t.setFillColor(1, 2, 3);
	t.setDrawColor(4, 5, 6);
	t.setLineWidth(0.5);
	t.rect(10, 20, 30, 40, 'F');
	t.rect(10, 20, 30, 40, 'FD');
	t.line(0, 5, 10, 5);
	t.addImage(querJpeg, 'JPEG', 1, 2, 3, 4, 'standbild-0', 'NONE');
	t.addPage();
	t.setTextColor(7, 8, 9);
	t.setFont('Hanken', 'bold');
	t.setFontSize(72);
	t.text('ü', 10, 20);
	t.setPage(1);
	t.text('ö', 10, 20);
	expect(canvases.map((c) => [c.width, c.height])).toEqual([[420, 594], [420, 594]]);
	expect(canvases[0].ops).toEqual([
		'fill #fff 0,0,420,594',
		'fill rgb(1,2,3) 20,40,60,80',
		'fill rgb(1,2,3) 20,40,60,80',
		'stroke rgb(4,5,6) 1 20,40,60,80',
		'from 0,10',
		'to 20,10',
		'line rgb(4,5,6) 1',
		`bild ${querJpeg.length} 2,4,6,8`
	]);
	const glyph = { x: 20, y: 40, font: '50.8px PDF-textFett', farbe: 'rgb(7,8,9)', ausrichtung: 'start', grundlinie: 'alphabetic' };
	expect(canvases[1].glyphs).toEqual([{ ch: 'ü', ...glyph }]);
	expect(canvases[0].glyphs).toEqual([{ ch: 'ö', ...glyph }]);
});

// ---------------------------------------------------------------- renderPreview

/** The fonts the page knows, and the one that does not load. */
const faces: string[] = [];
let broken: string | null = null;

/** Runs `work` with the browser parts Bun lacks; `decode` stands in for createImageBitmap. */
async function inBrowser<T>(dpr: number, decode: (blob: Blob) => Promise<{ close: () => void }>, work: () => Promise<T>): Promise<T> {
	const parts = {
		FontFace: class {
			constructor(public family: string) {}
			load = async () => {
				if (this.family === broken) throw new DOMException('Could not decode the font.', 'SyntaxError');
				return this;
			};
		},
		createImageBitmap: decode,
		devicePixelRatio: dpr
	};
	const g = globalThis as Record<string, unknown>;
	const old = Object.fromEntries(Object.keys(parts).map((k) => [k, g[k]]));
	const oldFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
	Object.assign(g, parts);
	Object.defineProperty(document, 'fonts', { configurable: true, value: { add: (f: { family: string }) => faces.push(f.family) } });
	try {
		return await work();
	} finally {
		Object.assign(g, old);
		if (oldFonts) Object.defineProperty(document, 'fonts', oldFonts);
		else delete (document as unknown as Record<string, unknown>).fonts;
	}
}

const decode = async (blob: Blob) => ({ jpeg: new Uint8Array(await blob.arrayBuffer()), close: () => {} });

// The first test that draws: the fonts are made known once per page.
test('the page gets the four fonts once, and none while one of them does not load', async () => {
	const draw = () => inBrowser(1, decode, () => renderPreview(sampleWith({ gesamtbild: '' }), 300));
	broken = 'PDF-mono';
	await expect(draw()).rejects.toThrow('Could not decode the font.');
	expect(faces).toEqual([]);
	broken = null;
	await draw();
	expect(faces.toSorted()).toEqual(['PDF-mono', 'PDF-text', 'PDF-textFett', 'PDF-titel']);
	await draw();
	expect(faces).toHaveLength(4);
});

test('the preview has one canvas per page, A4, with at most two pixels per CSS pixel', async () => {
	const input = sample('hoch');
	const pages = planLayout(safeInput(input), realMeasure).pages.length;
	for (const [dpr, breite, hoehe] of [[1, 300, 424], [2, 600, 849], [3, 600, 849]]) {
		const preview = await inBrowser(dpr, decode, () => renderPreview(input, 300));
		expect(preview.map((c) => [c.width, c.height])).toEqual(Array(pages).fill([breite, hoehe]));
	}
});

test('only the stills of the PDF are decoded, and all are closed, also when one cannot be read', async () => {
	const input = sample('quer');
	// Each still has bytes of its own; the last belongs to a feature that is not rated.
	input.stills = [...input.stills, { ...input.stills[0], merkmal: 'gb3' }].map((s) => ({ ...s, jpeg: new Uint8Array(s.jpeg) }));
	let [opened, closed] = [0, 0];
	let failAt = Infinity;
	const decode = async (blob: Blob) => {
		if (opened + 1 === failAt) throw new DOMException('The source image could not be decoded.', 'InvalidStateError');
		opened++;
		return { jpeg: new Uint8Array(await blob.arrayBuffer()), close: () => void closed++ };
	};
	await inBrowser(1, decode, () => renderPreview(input, 300));
	expect([opened, closed]).toEqual([input.stills.length - 1, input.stills.length - 1]);

	[opened, closed, failAt] = [0, 0, 3];
	await expect(inBrowser(1, decode, () => renderPreview(input, 300))).rejects.toThrow('could not be decoded');
	expect([opened, closed]).toEqual([2, 2]);
});

test('a preview that fails while drawing leaves no canvas behind', async () => {
	// iOS gives no context once its memory for canvases is used up.
	const make = document.createElement;
	document.createElement = ((tag: string) => {
		const el = make.call(document, tag) as unknown as FakeCanvas;
		if (tag === 'canvas' && canvases.length === 3) el.getContext = () => null;
		return el;
	}) as unknown as typeof document.createElement;
	await expect(inBrowser(1, decode, () => renderPreview(sample('quer'), 300))).rejects.toThrow();
	expect(canvases.map((c) => [c.width, c.height])).toEqual([[0, 0], [0, 0], [0, 0]]);
});

test('the caller hears when everything is ready, right before the first canvas; if it throws, nothing is drawn', async () => {
	let [decoded, before] = [0, -1];
	const slowly = async (blob: Blob) => {
		decoded++;
		return decode(blob);
	};
	const input = sample('quer');
	await inBrowser(1, slowly, () => renderPreview(input, 300, () => (before = canvases.length)));
	expect([decoded > 0, before]).toEqual([true, 0]);

	canvases.length = 0;
	const superseded = () => {
		throw new Error('superseded');
	};
	await expect(inBrowser(1, decode, () => renderPreview(input, 300, superseded))).rejects.toThrow('superseded');
	expect(canvases).toEqual([]);
});

// ---------------------------------------------------------------- the input of both

test('pdfInput takes the stills in the order of the video and the instance from the config', async () => {
	const { report } = sample();
	const still = (kennung: string, merkmal: string, zeit: number, jpeg: Uint8Array, breite: number, hoehe: number) => ({
		reportKennung: report.kennung, kennung, merkmal, zeit, breite, hoehe, jpeg: new Blob([new Uint8Array(jpeg)], { type: 'image/jpeg' })
	});
	const stills = [still('b', 'gb4', 7.5, querJpeg, 960, 540), still('a', 'gb2', 1.25, hochJpeg, 540, 960)];
	expect(await pdfInput(report, stills)).toEqual({
		report,
		stills: [
			{ merkmal: 'gb2', jpeg: hochJpeg, breite: 540, hoehe: 960 },
			{ merkmal: 'gb4', jpeg: querJpeg, breite: 960, hoehe: 540 }
		],
		instanz: { name: 'Coachreport', adresse: 'https://coachreport.example.org', testinstanz: false }
	});
	expect(stills.map((s) => s.kennung)).toEqual(['b', 'a']);
});
