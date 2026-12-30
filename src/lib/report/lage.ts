// Where video, sheet and traffic light stand in the frame of a report (spec 2, 3.3 and 6.2 to 6.6).
// Pure: the frame measures the window and draws exactly what comes back. Every place counts in CSS px
// from the top left corner of the area below the test band; the header with its band is part of that area.
import type { StationKey } from './route.ts';

export type Anordnung = 'handy' | 'quer' | 'pc';
/** `hoch`: taller than wide; a square video counts as `quer`. */
export type VideoArt = 'hoch' | 'quer' | 'ohne';

export type LageInput = {
	anordnung: Anordnung;
	station: StationKey;
	/** The open half of Fahrt and Fazit. */
	haelfte: 1 | 2;
	/** The area below test band and strip; on the phone the column of at most 640 px. */
	breite: number;
	hoehe: number;
	/** `hoehe` without a keyboard. */
	volleHoehe: number;
	/** Height of the header, 0 on a phone held sideways. */
	kopf: number;
	video: VideoArt;
	/** Width / height of the video; without one it does not count. */
	ratio: number;
	tastatur: boolean;
	/** The font size the user has set at the device: 1 is the usual one, 2 the double. */
	schrift: number;
	/** What the title line of the phone needs for the longest title, or for the names of the two halves. */
	titelzeile: number;
	/** The safe areas of the device. */
	rand: { rechts: number; unten: number; links: number };
};

export type Rect = { x: number; y: number; b: number; h: number };

/** `video`: its top left corner and the scale of `mass`; `blatt`: the upper edge of the sheet. */
export type Stellung = { video: { x: number; y: number; k: number } | null; blatt: number; ampel: Rect | null };

export type Lage = {
	/** The `<video>` before scaling. */
	mass: { b: number; h: number };
	/** Small and large sheet; equal unless `zweiGroessen`. */
	klein: Stellung;
	gross: Stellung;
	zweiGroessen: boolean;
	/** `spalte`: four fields on top of each other fill `ampel`. `reihe`: side by side, 48 px high in the middle of it. */
	ampelForm: 'spalte' | 'reihe';
	/**
	 * The bars of the sheet and its rolling part as they stand in `gross`; in another `Stellung` they move
	 * along with `blatt`. On the PC `zeit` is the whole row below the stage with the tools in it, so
	 * `werkzeug` is null; `titel` is empty there and `koerper` is the column.
	 */
	zeit: Rect | null;
	titel: Rect;
	werkzeug: Rect | null;
	koerper: Rect;
	/** PC: the column at the right and the list of all features beside it. */
	spalte: Rect | null;
	liste: Rect | null;
};

const ZEIT = 36;
const WERKZEUG = 44;
/** The strip that says why there is no video. */
const OHNE_VIDEO = 60;
/** The rail of the traffic light on the phone. */
const REIHE = 60;
/** Held sideways: what the longest short title needs beside the level (SidewaysTitle.svelte), more than its share in half a split screen. */
const TITEL_QUER = 186;
/** The least height of a field of the traffic light (spec 2, 3.2), and what the column needs with 4 px above and below. */
const FELD = 44;
const SPALTE = 4 * FELD + 8;
/** What stays to write in, above a keyboard and in a low window. */
const SCHREIBEN = 80;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function lage(e: LageInput): Lage {
	if (e.anordnung === 'pc') return pc(e);
	return e.anordnung === 'quer' ? quer(e) : handy(e);
}

/** Between the two sizes of the sheet: 0 is `klein`, 1 is `gross`. */
export function zwischen({ klein, gross }: Lage, p: number): Stellung {
	const mix = (a: number, b: number) => a * (1 - p) + b * p;
	return {
		video: klein.video && gross.video && {
			x: mix(klein.video.x, gross.video.x),
			y: mix(klein.video.y, gross.video.y),
			k: mix(klein.video.k, gross.video.k)
		},
		blatt: mix(klein.blatt, gross.blatt),
		// Only its height on the screen differs.
		ampel: klein.ampel && gross.ampel && { ...gross.ampel, y: mix(klein.ampel.y, gross.ampel.y) }
	};
}

/** In „Teilen“ the preview takes the stage. */
const showsVideo = (e: LageInput) => e.video !== 'ohne' && e.station !== 'teilen';

function handy(e: LageInput): Lage {
	const { station, breite, hoehe, kopf, tastatur } = e;
	const bewerten = station === 'bewerten';
	const titelH = Math.max(breite < 340 ? 56 : 40, e.titelzeile);
	const zeitH = showsVideo(e) && !tastatur ? ZEIT : 0;
	const werkH = tastatur ? 0 : (station === 'teilen' ? Math.max(64, Math.ceil(24 + 37 * e.schrift)) : WERKZEUG) + e.rand.unten;
	const mass = massHandy(e, titelH);

	// In a flat window or half a split screen the stage gives way: the bars keep their height and the input
	// its 80 px. Too low for the column, the traffic light stands as the rail; only a keyboard takes it away.
	const frei = hoehe - kopf - zeitH - titelH - werkH;
	const spalte = bewerten && e.video === 'hoch' && (tastatur || frei - SCHREIBEN >= SPALTE);
	const reiheH = bewerten && !spalte && !tastatur ? REIHE : 0;
	const platz = tastatur ? frei : frei - reiheH - SCHREIBEN;
	const sGross = Math.max(0, Math.min(platz, buehne(e, mass.h, titelH)));
	// Only beside an upright video the sheet has a smaller size, which leaves the whole height to the stage.
	const sKlein = spalte && !tastatur ? frei : sGross;

	const ampelB = spalte && sGross >= SPALTE ? clamp(breite - mass.b, 64, 78) : 0;
	// The fields fit beside the shrunk video, and with the small sheet into the lower half of the screen.
	const feld = Math.floor(clamp(Math.min(sGross - 8, kopf + sKlein - 4 - hoehe / 2) / 4, FELD, 50));

	const stellung = (s: number, links: boolean): Stellung => {
		const k = Math.min(1, s / mass.h);
		return {
			video: showsVideo(e) && s > 0 ? { x: links ? 0 : (breite - ampelB - mass.b * k) / 2, y: kopf + s - mass.h * k, k } : null,
			blatt: kopf + s,
			ampel: ampelB
				? { x: breite - ampelB, y: kopf + s - 4 - 4 * feld, b: ampelB, h: 4 * feld }
				: reiheH
					? { x: 0, y: hoehe - werkH - REIHE, b: breite, h: REIHE }
					: null
		};
	};
	const zweiGroessen = sKlein > sGross;
	const gross = stellung(sGross, false);
	const titelY = kopf + sGross + zeitH;
	const koerperY = titelY + titelH;
	return {
		mass,
		klein: zweiGroessen ? stellung(sKlein, true) : gross,
		gross,
		zweiGroessen,
		ampelForm: spalte ? 'spalte' : 'reihe',
		zeit: zeitH ? { x: 0, y: kopf + sGross, b: breite, h: zeitH } : null,
		titel: { x: 0, y: titelY, b: breite, h: titelH },
		werkzeug: werkH ? { x: 0, y: hoehe - werkH, b: breite, h: werkH } : null,
		koerper: { x: 0, y: koerperY, b: breite, h: Math.max(0, hoehe - werkH - reiheH - koerperY) },
		spalte: null,
		liste: null
	};
}

/** The size of the video while rating without a keyboard; every other place on the phone only scales it. */
function massHandy(e: LageInput, titelH: number): Lage['mass'] {
	if (e.video === 'ohne') return { b: 0, h: 0 };
	if (e.video === 'hoch') {
		const voll = e.volleHoehe - e.kopf - ZEIT - titelH - WERKZEUG - e.rand.unten;
		const h = Math.max(0, Math.min(voll, (e.breite - 64) / e.ratio));
		return { b: h * e.ratio, h };
	}
	const b = Math.min(e.breite, 0.42 * e.volleHoehe * e.ratio);
	return { b, h: b / e.ratio };
}

/** The height of the stage on the phone above the large sheet, before the bars claim their room. */
function buehne({ station, haelfte, hoehe, volleHoehe, kopf, video, tastatur, schrift }: LageInput, massH: number, titelH: number): number {
	const bewerten = station === 'bewerten';
	if (station === 'teilen') return tastatur ? 0 : Math.round(0.36 * hoehe);
	if (video === 'ohne') return bewerten && !tastatur ? Math.max(OHNE_VIDEO, Math.ceil(20 + 40 * schrift)) : 0;
	if (tastatur) {
		if (!bewerten && haelfte === 1) return 0;
		const s = Math.min(Math.round(0.27 * volleHoehe), hoehe - kopf - titelH - SCHREIBEN);
		return bewerten && video === 'hoch' ? s : Math.min(massH, s);
	}
	if (bewerten) return video === 'hoch' ? Math.max(188, Math.round(0.36 * hoehe)) : massH;
	return Math.min(massH, Math.round((station === 'fahrt' && haelfte === 2 ? 0.36 : 0.27) * volleHoehe));
}

/** The video as large as it fits, whole and in the middle of `stage`. */
function placed(e: LageInput, stage: Rect): { mass: Lage['mass']; video: Stellung['video'] } {
	if (e.video === 'ohne') return { mass: { b: 0, h: 0 }, video: null };
	const h = Math.min(stage.h, stage.b / e.ratio);
	const b = h * e.ratio;
	return { mass: { b, h }, video: showsVideo(e) ? { x: stage.x + (stage.b - b) / 2, y: stage.y + (stage.h - h) / 2, k: 1 } : null };
}

/** Rating on a phone held sideways (spec 2, 6.4). Every other station lies below the notice to turn it. */
function quer(e: LageInput): Lage {
	const { breite, hoehe, kopf, rand } = e;
	const links = 52 + rand.links;
	const rechts = 54 + rand.rechts;
	const h = Math.max(0, hoehe - kopf - ZEIT - rand.unten);
	const { mass, video } = placed(e, { x: links, y: kopf, b: breite - links - rechts, h });
	const leiste = breite - rand.links - rand.rechts;
	const titelB = showsVideo(e) ? Math.max(Math.round(0.44 * leiste), TITEL_QUER) : leiste;
	const zeitB = leiste - titelB;
	const y = kopf + h;
	const stellung: Stellung = {
		video,
		blatt: y,
		ampel: e.station === 'bewerten' ? { x: breite - rechts, y: kopf, b: rechts, h: 4 * Math.floor(h / 4) } : null
	};
	return {
		mass,
		klein: stellung,
		gross: stellung,
		zweiGroessen: false,
		ampelForm: 'spalte',
		zeit: zeitB ? { x: rand.links, y, b: zeitB, h: ZEIT } : null,
		titel: { x: rand.links + zeitB, y, b: titelB, h: ZEIT },
		werkzeug: { x: 0, y: kopf, b: links, h },
		// Nobody writes here.
		koerper: { x: 0, y, b: 0, h: 0 },
		spalte: null,
		liste: null
	};
}

/**
 * The width of the tools beside the time bar of the PC, in px: enough for the words and key caps of all three in one line,
 * also for „Standbild 1/2“ (ToolBar.svelte; TimeBar.svelte takes the rest).
 */
export const WERKZEUG_PC = 372;

/** Stage, column and, beside an upright video, the list (spec 2, 6.5). */
function pc(e: LageInput): Lage {
	const { station, breite, hoehe, kopf } = e;
	const listeB = station === 'bewerten' && e.video === 'hoch' && breite >= 1200 ? 320 : 0;
	const spalteB = Math.round(clamp(breite / 3, 400, listeB ? 440 : 480));
	const b = breite - spalteB - listeB;
	const zeitH = !showsVideo(e) ? 0 : b < 760 ? 88 : 48;
	const { mass, video } = placed(e, { x: 0, y: kopf, b, h: Math.max(0, hoehe - kopf - zeitH) });
	const spalte = { x: b, y: kopf, b: spalteB, h: hoehe - kopf };
	// The traffic light stands inside the column, below a short title of one or two lines.
	const stellung: Stellung = { video, blatt: kopf, ampel: null };
	return {
		mass,
		klein: stellung,
		gross: stellung,
		zweiGroessen: false,
		ampelForm: 'reihe',
		zeit: zeitH ? { x: 0, y: hoehe - zeitH, b, h: zeitH } : null,
		titel: { x: b, y: kopf, b: 0, h: 0 },
		werkzeug: null,
		koerper: spalte,
		spalte,
		liste: listeB ? { x: b + spalteB, y: kopf, b: listeB, h: hoehe - kopf } : null
	};
}
