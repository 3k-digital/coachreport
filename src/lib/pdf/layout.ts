import type { Ampel, ReportData } from '#lib/format/types.ts';
import { rankable, rated } from '#lib/rules.ts';
import { PT, type FontKey, type Measure } from './fonts.ts';

export type PdfInput = {
	report: ReportData;
	stills: { merkmal: string; jpeg: Uint8Array; breite: number; hoehe: number }[];
	instanz: { name: string; adresse: string; testinstanz: boolean };
};

// ---------------------------------------------------------------- fixed values (spec 7.1, muster.ts)

export const LAYOUT = {
	W: 210,
	H: 297,
	/** Left and right margin. */
	M: 18,
	TOP: 18,
	/** Room for the footer. */
	BOTTOM: 22,
	/** Text width between the margins. */
	B: 174,
	USABLE: 257,
	AMPEL_W: 24,
	AMPEL_H: 7.5,
	/** Width of Fassung and hint (left of the ampel field). */
	TEXT_W: 174 - 24 - 8,
	QUER_W: 85,
	HOCH_W: 40,
	BILD_MAX_H: 72,
	GAP_QUER: 4,
	GAP_HOCH: 3,
	GRUPPE_H: 9,
	/** Between two features of a group: hairline 3 mm below the first, 7 mm in all. */
	TRENNER: 7,
	FEHLER_EINZUG: 36,
	KORREKTUR_EINZUG: 8,
	LEGENDE_ZELLE: 13.5,
	LEGENDE_LUECKE: 1,
	/** Head columns: Fahraufgabe, Disziplin, Datum, Coach. */
	KOPF_SPALTEN: [0, 78, 112, 140],
	KOPF_BREITEN: [74, 30, 26, 174 - 140]
} as const;

export const SIZE = {
	instanz: 9.5,
	titel: 24,
	abschnitt: 14,
	merkmal: 11,
	text: 10.5,
	gesamtbild: 11,
	ampel: 9,
	label: 7.5,
	legende: 9,
	legendeStufe: 8,
	katalog: 8
} as const;

/** Line height in mm. */
export const lh = (sizePt: number, factor = 1.38) => sizePt * PT * factor;

export const HEADING_H = SIZE.abschnitt * PT + 4;
export const LEGENDE_LEISTE = 4 * LAYOUT.LEGENDE_ZELLE + 3 * LAYOUT.LEGENDE_LUECKE;
export const LEGENDE_TEXT_W = LAYOUT.B - LEGENDE_LEISTE - 12;

export const STUFEN: Ampel[] = ['gruen', 'gelb', 'orange', 'rot'];
export const AMPEL_NAME: Record<Ampel, string> = { gruen: 'grün', gelb: 'gelb', orange: 'orange', rot: 'rot' };
export const RAENGE = ['1. Hauptfehler', '2. Fehler', '3. Fehler'];
export const ERKLAERUNG =
	'Ampelsystem (grün, gelb, orange, rot) zur groben Einschätzung der Merkmale. Aufgeführt sind nur bewertete Merkmale. Hinweise konkretisieren die Einschätzung bei roter, oranger und ggf. gelber Markierung.';

// ---------------------------------------------------------------- content

export type PdfFeature = { id: string; gruppe: string; fassung: string; ampel: Ampel; hinweis: string; stills: number[] };

export type PdfContent = {
	fahrerin: string;
	titel: string;
	/** Display date, 14.12.2026. */
	datum: string;
	disziplin: string;
	angaben: [string, string][];
	gesamtbild: string;
	features: PdfFeature[];
	fehler: string[];
	korrektur: string[];
	katalog: string;
};

export const datumDe = (iso: string) => iso.split('-').reverse().join('.');

/** What the PDF shows, in order. The rules of spec 4.11 come from `rules.ts`. */
export function pdfContent(input: PdfInput): PdfContent {
	const r = input.report;
	const k = r.katalog;
	const fahrerin = r.fahrerin.trim();
	const datum = datumDe(r.datum);
	const disziplin = k.disziplinen.find((d) => d.schluessel === r.disziplin)?.name ?? r.disziplin;
	const features = rated(r).map((m): PdfFeature => {
		const b = r.bewertungen.find((x) => x.merkmal === m.id)!;
		const stills = input.stills.flatMap((s, i) => (s.merkmal === m.id ? [i] : [])).slice(0, 2);
		return { id: m.id, gruppe: m.gruppe, fassung: m.fassungen[r.disziplin].fassung, ampel: b.ampel!, hinweis: b.hinweis.trim(), stills };
	});
	const fehler = r.rangfolge
		.filter((id) => rankable(r, id))
		.slice(0, RAENGE.length)
		.map((id) => k.merkmale.find((m) => m.id === id)!.fassungen[r.disziplin].fehler);
	return {
		fahrerin,
		titel: fahrerin ? `Report für ${fahrerin}` : 'Report',
		datum,
		disziplin,
		angaben: [
			['Fahraufgabe', r.fahraufgabe.trim()],
			['Disziplin', disziplin],
			['Datum', datum],
			['Coach', r.coach.trim()]
		],
		gesamtbild: r.gesamtbild.trim(),
		features,
		fehler,
		korrektur: r.korrekturmassnahmen.map((s) => s.trim()).filter(Boolean),
		katalog: `Merkmale aus „${k.name}“, Version ${k.version}, von ${k.urheber}, lizenziert unter ${k.lizenz.name}, ${k.lizenz.link}`
	};
}

// ---------------------------------------------------------------- plan

export type BlockKind =
	| 'kopf'
	| 'gesamtbild-zeilen'
	| 'legende'
	| 'gruppe'
	| 'merkmal-text'
	| 'merkmal-bilder'
	| 'fehler'
	| 'korrektur'
	| 'katalog';

export type StillRect = { still: number; x: number; y: number; w: number; h: number };

/** A block on a page. `y` and `h` in mm from the top edge of the page. */
export type Block = {
	kind: BlockKind;
	/** 1-based. */
	page: number;
	y: number;
	h: number;
	/** Feature id; on `gruppe` the group's first feature. */
	merkmal?: string;
	gruppe?: string;
	ampel?: Ampel;
	/** Gesamtbild lines [from, to) of the wrapped text. */
	from?: number;
	to?: number;
	/** Where the hint goes, on `merkmal-text`. */
	hinweis?: { x: number; y: number; w: number } | null;
	bilder?: StillRect[];
	/** Position in the Fehler or Korrekturmaßnahmen list. */
	index?: number;
	/** The block carries the section heading above its first line. */
	heading?: boolean;
	/** y of the hairline after the feature, on its last block. */
	trenner?: number;
};

export type PagePlan = { pages: Block[][] };

/** All blocks belonging to a feature, in plan order. */
export function blocksOf(plan: PagePlan, id: string): Block[] {
	return plan.pages.flat().filter((b) => b.merkmal === id);
}

/** Size of a still in the PDF: landscape 85 mm, portrait 40 mm wide, at most 72 mm high. */
export function stillSize(s: { breite: number; hoehe: number }): { w: number; h: number } {
	const w = s.hoehe > s.breite ? LAYOUT.HOCH_W : LAYOUT.QUER_W;
	const h = (w * s.hoehe) / s.breite;
	return h > LAYOUT.BILD_MAX_H ? { w: (LAYOUT.BILD_MAX_H * s.breite) / s.hoehe, h: LAYOUT.BILD_MAX_H } : { w, h };
}

/** Positions inside the head on page 1, relative to its top. */
export function kopfGeometry(c: PdfContent, measure: Measure) {
	const titelY = 12;
	const angabenY = titelY + measure(c.titel, 'titel', SIZE.titel, LAYOUT.B) * lh(SIZE.titel, 1.15) + 5;
	const angabenH = Math.max(
		0,
		...c.angaben.map(([, v], i) => (v ? measure(v, 'text', SIZE.text, LAYOUT.KOPF_BREITEN[i]) * lh(SIZE.text, 1.3) : 0))
	);
	const linieY = angabenY + 4.5 + angabenH + 5;
	return { titelY, angabenY, linieY, h: linieY + 8 };
}

/** Height of the legend box. */
export function legendeHeight(measure: Measure): number {
	return Math.max(measure(ERKLAERUNG, 'text', SIZE.legende, LEGENDE_TEXT_W) * lh(SIZE.legende), LAYOUT.AMPEL_H) + 8;
}

const lines = (measure: Measure, text: string, font: FontKey, size: number, width: number) =>
	text ? measure(text, font, size, width) : 0;

/**
 * Geometry of one feature relative to its top edge. `budget` is the room on an empty page (less the
 * group name above the first feature); the stills stand beside the hint only if the whole feature
 * fits into it, so that a feature whose stills move to the next page keeps its hint full width.
 */
function featureGeometry(f: PdfFeature, input: PdfInput, measure: Measure, budget: number) {
	const { M, B, TEXT_W, AMPEL_H, GAP_HOCH, GAP_QUER } = LAYOUT;
	const head = Math.max(lines(measure, f.fassung, 'textFett', SIZE.merkmal, TEXT_W) * lh(SIZE.merkmal, 1.32), AMPEL_H) + 3;
	const stills = f.stills.map((i) => ({ i, ...stillSize(input.stills[i]), hoch: input.stills[i].hoehe > input.stills[i].breite }));
	const bilderH = stills.length ? Math.max(...stills.map((s) => s.h)) + 4 : 0;
	const hintH = (w: number) => (f.hinweis ? lines(measure, f.hinweis, 'text', SIZE.text, w) * lh(SIZE.text) + 3 : 0);
	const place = (gap: number) => {
		let x = M;
		return stills.map((s) => {
			const rect = { still: s.i, x, dy: 1, w: s.w, h: s.h };
			x += s.w + gap;
			return rect;
		});
	};

	// Portrait only: stills on the left, the hint beside them.
	if (stills.length && stills.every((s) => s.hoch)) {
		const used = stills.reduce((sum, s) => sum + s.w, 0) + (stills.length - 1) * GAP_HOCH + 6;
		const hh = hintH(B - used);
		const total = head + Math.max(bilderH, hh);
		if (total <= budget)
			return { head, textH: head + hh, hinweis: { x: M + used, w: B - used }, bilderDy: head, bilderH, rects: place(GAP_HOCH), total };
	}
	// Otherwise the hint across the text width, the stills below it.
	const textH = head + hintH(TEXT_W);
	return { head, textH, hinweis: { x: M, w: TEXT_W }, bilderDy: textH, bilderH, rects: place(GAP_QUER), total: textH + bilderH };
}

/**
 * Splits the PDF into pages (spec 7.1). Pure: `measure` gives the number of lines of a text.
 * A feature is not split, except when it does not fit on an empty page: then its text stays
 * together and its stills move to the next page as a whole.
 */
export function planLayout(input: PdfInput, measure: Measure): PagePlan {
	const { TOP, USABLE, B, GRUPPE_H, TRENNER, FEHLER_EINZUG, KORREKTUR_EINZUG } = LAYOUT;
	const c = pdfContent(input);
	const limit = TOP + USABLE;
	const EPS = 1e-9;
	const pages: Block[][] = [[]];
	let y: number = TOP;
	const newPage = () => {
		pages.push([]);
		y = TOP;
	};
	const ensure = (h: number) => {
		if (y + h > limit + EPS && y > TOP) newPage();
	};
	const add = (b: Omit<Block, 'page'>): Block => {
		const block = { ...b, page: pages.length };
		pages[pages.length - 1].push(block);
		return block;
	};

	const kopf = kopfGeometry(c, measure);
	add({ kind: 'kopf', y, h: kopf.h });
	y += kopf.h;

	// Gesamtbild, line by line.
	if (c.gesamtbild) {
		const n = measure(c.gesamtbild, 'text', SIZE.gesamtbild, B);
		const step = lh(SIZE.gesamtbild);
		for (let from = 0; from < n; ) {
			const fit = Math.min(Math.floor((limit - y + EPS) / step), n - from);
			if (fit < 1) {
				newPage();
				continue;
			}
			add({ kind: 'gesamtbild-zeilen', y, h: fit * step, from, to: from + fit });
			y += fit * step;
			from += fit;
		}
		y += 8;
	}

	const legende = legendeHeight(measure);
	ensure(legende);
	add({ kind: 'legende', y, h: legende });
	y += legende + 10;

	for (const gruppe of [...new Set(c.features.map((f) => f.gruppe))]) {
		const list = c.features.filter((f) => f.gruppe === gruppe);
		list.forEach((f, i) => {
			const kopfH = i === 0 ? GRUPPE_H : 0;
			const g = featureGeometry(f, input, measure, USABLE - kopfH);
			const whole = kopfH + g.total <= USABLE;
			ensure(kopfH + (whole ? g.total : g.textH));
			if (i === 0) {
				add({ kind: 'gruppe', y, h: GRUPPE_H, gruppe, merkmal: f.id });
				y += GRUPPE_H;
			}
			const top = y;
			let last = add({
				kind: 'merkmal-text',
				merkmal: f.id,
				ampel: f.ampel,
				y: top,
				h: g.textH,
				hinweis: f.hinweis ? { x: g.hinweis.x, y: top + g.head, w: g.hinweis.w } : null
			});
			let bottom = top + Math.max(g.textH, g.rects.length ? g.bilderDy + g.bilderH : 0);
			if (g.rects.length) {
				let by = top + g.bilderDy;
				if (!whole) {
					newPage();
					by = TOP;
				}
				last = add({
					kind: 'merkmal-bilder',
					merkmal: f.id,
					y: by,
					h: g.bilderH,
					bilder: g.rects.map(({ dy, ...r }) => ({ ...r, y: by + dy }))
				});
				if (!whole) bottom = by + g.bilderH;
			}
			y = bottom;
			if (i < list.length - 1) {
				last.trenner = y + 3;
				y += TRENNER;
			}
		});
		y += 10;
	}

	const section = (kind: 'fehler' | 'korrektur', items: string[], einzug: number, after: number) => {
		if (!items.length) return;
		items.forEach((t, index) => {
			const heading = index === 0;
			const h = (heading ? HEADING_H : 0) + measure(t, 'text', SIZE.text, B - einzug) * lh(SIZE.text) + 3;
			ensure(h);
			add({ kind, y, h, index, heading });
			y += h;
		});
		y += after;
	};
	section('fehler', c.fehler, FEHLER_EINZUG, 7);
	section('korrektur', c.korrektur, KORREKTUR_EINZUG, 6);

	const katalog = 5 + measure(c.katalog, 'text', SIZE.katalog, B) * lh(SIZE.katalog);
	ensure(katalog);
	add({ kind: 'katalog', y, h: katalog });

	return { pages };
}
