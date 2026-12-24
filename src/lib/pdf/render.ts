import type { jsPDF } from 'jspdf';
import { pdfFilename } from '#lib/files/names.ts';
import type { Ampel, Catalog, ReportData } from '#lib/format/types.ts';
import { FONT_FACE, loadedFonts, loadFonts, measurer, newPdfDoc, pdfSafeText, PT, textWidth, wrap, type FontKey, type FontSet } from './fonts.ts';
import {
	AMPEL_NAME,
	ERKLAERUNG,
	HEADING_H,
	kopfGeometry,
	LAYOUT,
	LEGENDE_LEISTE,
	LEGENDE_TEXT_W,
	lh,
	pdfContent,
	planLayout,
	RAENGE,
	SIZE,
	STUFEN,
	type Block,
	type PagePlan,
	type PdfContent,
	type PdfInput
} from './layout.ts';
import type { DrawTarget } from './target.ts';

type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

// Colours of spec 14.
const FARBE = {
	stark: hex('#14181c'),
	text: hex('#2a3138'),
	gedaempft: hex('#56606b'),
	leise: hex('#626c77'),
	trenner: hex('#efe6de'),
	flaeche: hex('#faf6f2'),
	kupferText: hex('#a65422'),
	weiss: hex('#ffffff')
};

const AMPEL: Record<Ampel, { fill: RGB; schrift: RGB; kante?: RGB }> = {
	gruen: { fill: hex('#157f3b'), schrift: FARBE.weiss },
	gelb: { fill: hex('#ffcc00'), schrift: FARBE.stark, kante: hex('#a88600') },
	orange: { fill: hex('#f5820a'), schrift: FARBE.stark, kante: hex('#a35500') },
	rot: { fill: hex('#d0281c'), schrift: FARBE.weiss }
};

// ---------------------------------------------------------------- safe text

function safeCatalog(k: Catalog): Catalog {
	return {
		...k,
		name: pdfSafeText(k.name),
		urheber: pdfSafeText(k.urheber),
		lizenz: { name: pdfSafeText(k.lizenz.name), link: pdfSafeText(k.lizenz.link) },
		disziplinen: k.disziplinen.map((d) => ({ ...d, name: pdfSafeText(d.name) })),
		merkmale: k.merkmale.map((m) => ({
			...m,
			gruppe: pdfSafeText(m.gruppe),
			fassungen: Object.fromEntries(
				Object.entries(m.fassungen).map(([d, f]) => [d, { fassung: pdfSafeText(f.fassung), kurz: pdfSafeText(f.kurz), fehler: pdfSafeText(f.fehler) }])
			)
		}))
	};
}

/** The instance address as the PDF shows it (spec 7.1, approved sample): without `https://` and a closing slash. */
export function shownAddress(adresse: string): string {
	return adresse.replace(/^https:[/][/]/, '').replace(/[/]$/, '');
}

/** The input with every user, catalog and instance text the PDF draws passed through `pdfSafeText`. */
export function safeInput(input: PdfInput): PdfInput {
	const r = input.report;
	const report: ReportData = {
		...r,
		fahrerin: pdfSafeText(r.fahrerin),
		coach: pdfSafeText(r.coach),
		fahraufgabe: pdfSafeText(r.fahraufgabe),
		gesamtbild: pdfSafeText(r.gesamtbild),
		bewertungen: r.bewertungen.map((b) => ({ ...b, hinweis: pdfSafeText(b.hinweis) })),
		korrekturmassnahmen: r.korrekturmassnahmen.map(pdfSafeText),
		katalog: safeCatalog(r.katalog)
	};
	const instanz = { ...input.instanz, name: pdfSafeText(input.instanz.name), adresse: pdfSafeText(shownAddress(input.instanz.adresse)) };
	return { report, stills: input.stills, instanz };
}

// ---------------------------------------------------------------- drawing

/** `target` takes the drawing, `metrics` (with the fonts registered) only measures. */
function painter(target: DrawTarget, metrics: jsPDF) {
	const { M, W } = LAYOUT;
	const set = (font: FontKey, size: number, farbe: RGB = FARBE.text) => {
		target.setFont(...FONT_FACE[font]);
		target.setFontSize(size);
		target.setTextColor(...farbe);
		target.setCharSpace(0);
	};
	/** Wrapped paragraph whose first line box starts at y. */
	const para = (s: string, x: number, y: number, w: number, font: FontKey, size: number, farbe: RGB, factor = 1.38) => {
		const lines = wrap(metrics, s, font, size, w);
		set(font, size, farbe);
		lines.forEach((line, i) => target.text(line, x, y + size * PT * 0.8 + i * lh(size, factor)));
	};
	const labelWidth = (s: string) => textWidth(metrics, s.toUpperCase(), 'mono', SIZE.label) + 0.25 * s.length;
	/** With `right` the last letter ends at x. Always drawn from its left end: jsPDF aligns spaced text wrongly. */
	const label = (s: string, x: number, y: number, farbe: RGB = FARBE.leise, align?: 'right') => {
		const left = align ? x - labelWidth(s) + 0.25 : x;
		set('mono', SIZE.label, farbe);
		target.setCharSpace(0.25);
		target.text(s.toUpperCase(), left, y);
		target.setCharSpace(0);
	};
	const linie = (y: number, farbe: RGB = FARBE.trenner, w = 0.25) => {
		target.setDrawColor(...farbe);
		target.setLineWidth(w);
		target.line(M, y, W - M, y);
	};
	const ampel = (stufe: Ampel, x: number, y: number, w: number, h: number, size: number) => {
		const a = AMPEL[stufe];
		target.setFillColor(...a.fill);
		if (a.kante) {
			target.setDrawColor(...a.kante);
			target.setLineWidth(0.3);
			target.rect(x, y, w, h, 'FD');
		} else target.rect(x, y, w, h, 'F');
		set('textFett', size, a.schrift);
		target.text(AMPEL_NAME[stufe], x + w / 2, y + h / 2 + size * PT * 0.35, { align: 'center' });
	};
	return { set, para, label, labelWidth, linie, ampel };
}

function drawBlock(target: DrawTarget, metrics: jsPDF, p: ReturnType<typeof painter>, b: Block, c: PdfContent, input: PdfInput): void {
	const { M, W, B, TEXT_W, AMPEL_W, AMPEL_H, KOPF_SPALTEN, KOPF_BREITEN, LEGENDE_ZELLE, LEGENDE_LUECKE } = LAYOUT;
	const y = b.y;
	switch (b.kind) {
		case 'kopf': {
			const g = kopfGeometry(c, measurer(metrics));
			p.set('titel', SIZE.instanz, FARBE.kupferText);
			target.text(input.instanz.name, M, y + 3);
			p.label(c.datum, W - M, y + 3, FARBE.leise, 'right');
			p.para(c.titel, M, y + g.titelY, B, 'titel', SIZE.titel, FARBE.stark, 1.15);
			c.angaben.forEach(([l, v], i) => {
				p.label(l, M + KOPF_SPALTEN[i], y + g.angabenY + 2.5);
				if (v) p.para(v, M + KOPF_SPALTEN[i], y + g.angabenY + 4.5, KOPF_BREITEN[i], 'text', SIZE.text, FARBE.stark, 1.3);
			});
			p.linie(y + g.linieY, FARBE.trenner, 0.3);
			break;
		}
		case 'gesamtbild-zeilen': {
			const lines = wrap(metrics, c.gesamtbild, 'text', SIZE.gesamtbild, B).slice(b.from, b.to);
			p.set('text', SIZE.gesamtbild, FARBE.text);
			lines.forEach((line, i) => target.text(line, M, y + SIZE.gesamtbild * PT * 0.8 + i * lh(SIZE.gesamtbild)));
			break;
		}
		case 'legende': {
			target.setFillColor(...FARBE.flaeche);
			target.rect(M, y, B, b.h, 'F');
			p.para(ERKLAERUNG, M + 4, y + 4, LEGENDE_TEXT_W, 'text', SIZE.legende, FARBE.gedaempft);
			STUFEN.forEach((s, i) =>
				p.ampel(s, W - M - 4 - LEGENDE_LEISTE + i * (LEGENDE_ZELLE + LEGENDE_LUECKE), y + 4, LEGENDE_ZELLE, AMPEL_H, SIZE.legendeStufe)
			);
			break;
		}
		case 'gruppe':
			p.label(b.gruppe!, M, y + 3);
			p.linie(y + 5.2, FARBE.stark, 0.3);
			break;
		case 'merkmal-text': {
			const f = c.features.find((x) => x.id === b.merkmal)!;
			p.para(f.fassung, M, y, TEXT_W, 'textFett', SIZE.merkmal, FARBE.stark, 1.32);
			p.ampel(f.ampel, W - M - AMPEL_W, y - 0.6, AMPEL_W, AMPEL_H, SIZE.ampel);
			if (b.hinweis) p.para(f.hinweis, b.hinweis.x, b.hinweis.y, b.hinweis.w, 'text', SIZE.text, FARBE.text);
			break;
		}
		case 'merkmal-bilder':
			for (const r of b.bilder!) target.addImage(input.stills[r.still].jpeg, 'JPEG', r.x, r.y, r.w, r.h, `standbild-${r.still}`, 'NONE');
			break;
		case 'fehler':
		case 'korrektur': {
			const fehler = b.kind === 'fehler';
			const i = b.index!;
			const row = y + (b.heading ? HEADING_H : 0);
			if (b.heading) {
				p.set('titel', SIZE.abschnitt, FARBE.stark);
				target.text(fehler ? 'Fehler' : 'Korrekturmaßnahmen', M, y + SIZE.abschnitt * PT * 0.8);
			}
			const baseline = row + SIZE.text * PT * 0.8;
			if (fehler) {
				p.set('textFett', SIZE.text, i === 0 ? FARBE.stark : FARBE.text);
				target.text(RAENGE[i], M, baseline);
				p.para(c.fehler[i], M + LAYOUT.FEHLER_EINZUG, row, B - LAYOUT.FEHLER_EINZUG, 'text', SIZE.text, FARBE.text);
			} else {
				p.set('mono', 10, FARBE.leise);
				target.text(`${i + 1}`, M, baseline);
				p.para(c.korrektur[i], M + LAYOUT.KORREKTUR_EINZUG, row, B - LAYOUT.KORREKTUR_EINZUG, 'text', SIZE.text, FARBE.text);
			}
			break;
		}
		case 'katalog':
			p.linie(y);
			p.para(c.katalog, M, y + 5, B, 'text', SIZE.katalog, FARBE.leise);
			break;
	}
	if (b.trenner !== undefined) p.linie(b.trenner);
}

/** Footer on every page: instance left, name, date and page number right. */
function drawFooter(
	target: DrawTarget,
	metrics: jsPDF,
	p: ReturnType<typeof painter>,
	c: PdfContent,
	instanz: PdfInput['instanz'],
	page: number,
	pages: number
): void {
	const { M, W, H, B } = LAYOUT;
	const fy = H - 12;
	p.linie(fy - 4.5);
	const nameW = textWidth(metrics, instanz.name, 'titel', 8.5);
	p.set('titel', 8.5, FARBE.kupferText);
	target.text(instanz.name, M, fy);
	const links = `  ·  ${instanz.adresse}${instanz.testinstanz ? '  ·  Testversion' : ''}`;
	p.label(links, M + nameW, fy);
	// A long name is shortened so that both sides keep apart.
	const room = B - nameW - p.labelWidth(links) - 6;
	const tail = `${c.datum} · Seite ${page} von ${pages}`;
	let name = [...c.fahrerin];
	let rechts = name.length ? `${c.fahrerin} · ${tail}` : tail;
	while (name.length > 1 && textWidth(metrics, rechts, 'mono', SIZE.label) > room) {
		name = name.slice(0, -1);
		rechts = `${name.join('').trimEnd()}… · ${tail}`;
	}
	p.set('mono', SIZE.label, FARBE.leise);
	target.text(rechts, W - M, fy, { align: 'right' });
}

/**
 * Draws the plan on `target`, the PDF or its preview (spec 2, 9). `metrics` is a jsPDF document with the
 * fonts registered and gives line breaks and widths; for the PDF it is the document drawn on.
 */
export function drawPlan(target: DrawTarget, metrics: jsPDF, input: PdfInput, plan: PagePlan): void {
	const c = pdfContent(input);
	const p = painter(target, metrics);
	plan.pages.forEach((blocks, i) => {
		if (i > 0) target.addPage();
		for (const b of blocks) drawBlock(target, metrics, p, b, c, input);
	});
	for (let s = 1; s <= plan.pages.length; s++) {
		target.setPage(s);
		drawFooter(target, metrics, p, c, input.instanz, s, plan.pages.length);
	}
}

/** The four fonts, loaded from the app bundle on first use. */
export async function pdfFonts(): Promise<FontSet> {
	return loadedFonts() ?? (await loadFonts((await import('./bundled-fonts.ts')).readBundledFont));
}

/** The report as a PDF file (spec 7.1). Loads the bundled fonts on first use. */
export async function createPdf(input: PdfInput): Promise<File> {
	const fonts = await pdfFonts();
	const safe = safeInput(input);
	const doc = newPdfDoc(fonts);
	drawPlan(doc, doc, safe, planLayout(safe, measurer(doc)));

	// Properties keep the original text: jsPDF writes them as UTF-16 when needed.
	const r = input.report;
	const c = pdfContent(input);
	doc.setProperties({
		title: c.fahrerin ? `Report für ${c.fahrerin}, ${c.datum}` : `Report, ${c.datum}`,
		subject: [r.fahraufgabe.trim(), c.disziplin].filter(Boolean).join(' · '),
		author: r.coach.trim(),
		creator: `${input.instanz.name}, ${shownAddress(input.instanz.adresse)}`
	});
	doc.setLanguage('de-DE');
	return new File([doc.output('arraybuffer')], pdfFilename(r.fahrerin, r.datum), { type: 'application/pdf' });
}
