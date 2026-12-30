// The frame around the four stations of a report (spec 2, 6.2). It lives as long as the report is on the screen,
// so what belongs to no single station is kept here: the video, the current feature, the open half, and where
// everything stands. `Frame.svelte` creates it, its parts and the stations reach it with `useFrame`.
import { createContext, onMount, tick, untrack, type Snippet } from 'svelte';
import { page } from '$app/state';
import { damped, sheetAfter } from '#lib/app/gestures.ts';
import { feelChoice, feelDone } from '#lib/app/haptics.svelte.ts';
import { NACHLAUF_MS } from '#lib/app/keyboard.ts';
import { isTextField, keyAction, type KeyAction } from '#lib/app/keys.ts';
import { layout } from '#lib/app/layout.svelte.ts';
import { go, goOnce } from '#lib/app/nav.svelte.ts';
import type { Ampel, ReportData } from '#lib/format/types.ts';
import { selected } from '#lib/rules.ts';
import { ReportPlayer, targetOf } from '#lib/video/player.svelte.ts';
import { current, openReport, shownReport } from './current.svelte.ts';
import { lage, zwischen, type Anordnung, type Lage, type Rect, type Stellung } from './lage.ts';
import { reportIdFromHash, stationHref, STATIONS, type StationKey } from './route.ts';
import { advance } from '#lib/app/advance.svelte.ts';
import { leftBy } from '#lib/app/start-place.ts';
import { Weiter } from './weiter.ts';

export type FeatureEntry = { id: string; kurz: string; ampel: Ampel | null };

/** „Standbild“ in the tool bar. It belongs to a feature, so „Bewerten“ brings it. */
export type StillTool = {
	take: () => Promise<void>;
	/** How many the current feature has. */
	readonly anzahl: number;
	readonly gesperrt: boolean;
	/** ID of the sentence that says why it is blocked. */
	readonly grund: string | undefined;
	/** Times of the stills of the current feature, marked in the time bar. */
	readonly marken: number[];
	/** What the lower bar of a phone held sideways says of a still for a moment; null at rest (spec 2, 6.4). */
	readonly meldung: string | null;
};

/** The way to a video for the report. `VideoSheet` brings it. */
export type VideoPicker = {
	/** Opens the file chooser, in the same task as the tap. */
	open: () => void;
	/** A chosen or dropped video is being checked. */
	readonly prueft: boolean;
	/** There is something to say or to ask about a video, and nobody has answered it yet. */
	readonly wartet: boolean;
};

/** A feature in the row of title line and input: `platz` counts on along the row, so nothing already there moves. */
type Seite = { id: string | null; platz: number };

/** The preview of the PDF. `Preview` brings it while „Teilen“ is open. */
export type PdfPreview = {
	/** What stands on the stage. */
	readonly buehne: Snippet;
	/** There are pages to look at. Not before the first drawing, and not if it failed. */
	readonly bereit: boolean;
};

/** What an arrow leads to: another feature or the neighbour station. */
export type Nachbar = { merkmal: string } | { station: StationKey };

/** What the next station to open starts with; every other one with the half it was left at, the first time with its first. */
let nextHalf: 1 | 2 | null = null;
/** The next station opened starts with this half (old addresses). */
export function openHalf(h: 1 | 2): void {
	nextHalf = h;
}
function takeHalf(before: 1 | 2 = 1): 1 | 2 {
	const h = nextHalf ?? before;
	nextHalf = null;
	return h;
}

/** Where the user was in the report that is open: the half of each station, how far each half is rolled, the feature, and what is unfolded. */
type Ort = { id: string; haelften: Partial<Record<StationKey, 1 | 2>>; gerollt: Record<string, number>; merkmal: string | null; angaben: boolean };
/** It outlives the frame, for the way back from a legal page. On the start page the report is left, and it opens where it goes on. */
let ort: Ort | null = null;
export function leaveReport(): void {
	ort = null;
}

let arriving: string | null = null;
/** A report has just come into being with a video: in its frame the video plays by itself (spec 2, 5.3). Null ends that. */
export function playOnArrival(id: string | null): void {
	arriving = id;
}

/** A held key goes on with these; every other one acts once. */
const REPEATS = new Set<KeyAction | null>(['frame-back', 'frame-fwd', 'sec-back', 'sec-fwd']);

/** The stand-in until the video tells its size: a landscape one leaves everything else in its place. */
const RATIO = 16 / 9;
/** Below this part of the full height a keyboard is open (spec 2, 6.3). */
const TASTATUR = 0.8;
/** A little longer than `--dur-auftritt`, the slide of the sheet. */
const BEWEGUNG_MS = 320;
/** The same for the row of features. */
const MERKMAL_MS = 320;
/** At most so long a report that opens waits for the size of its video. */
const GROESSE_MS = 400;

export class ReportFrame {
	/** The ID in the address; another one gets a frame of its own. */
	readonly id: string;
	readonly player: ReportPlayer;

	haelfte = $state<1 | 2>(1);
	/** On the phone the user has opened coach, date and discipline in „Fahrt“. */
	angaben = $state(false);
	readonly #ort: Ort;
	merkmal = $state<string | null>(null);
	/** The current feature last, before it the ones that are sliding out. */
	seiten = $state.raw<Seite[]>([{ id: null, platz: 0 }]);
	gleitet = $state(false);
	#gleiten: ReturnType<typeof setTimeout> | undefined;
	/** How far the finger has pulled the row, as a part of its width; 0 at rest. */
	zug = $state(0);
	/** The finger took the row so shortly after an advance that „next“ meant that same step (spec 2, 7.2). */
	#zuFrueh = false;
	/** „Merkmal im Wortlaut“ is open, at every feature until the user closes it (spec 2, 6.3). */
	wortlaut = $state(false);

	/** The line runs until the next open feature follows by itself, or „Zum Fazit“ stands there (spec 2, 7.2). */
	laeuft = $state(false);
	angebot = $state(false);
	readonly #weiter = new Weiter(
		{ jetzt: () => performance.now(), spaeter: (f, ms) => setTimeout(f, ms), verwerfen: (t) => clearTimeout(t as number) },
		{ laeuft: (an) => (this.laeuft = an), weiter: (nach) => (this.merkmal = nach), angebot: (an) => (this.angebot = an) }
	);

	/** What the open station adds to the tool bar. */
	standbild = $state.raw<StillTool | null>(null);
	/** Puts the focus into the hint of the current feature. */
	schreibe = $state.raw<(() => void) | null>(null);
	aktion = $state.raw<Snippet | null>(null);
	/** The sheet of the open station: outside its fields, which are disabled while read-only, and its hidden half. */
	bogen = $state.raw<Snippet | null>(null);
	videowahl = $state.raw<VideoPicker | null>(null);
	vorschau = $state.raw<PdfPreview | null>(null);
	/** Why the report was not deleted. It shows in the station the user is in, until he leaves it or tries again. */
	loeschfehler = $state<string | null>(null);

	/** A text field has the focus: the keys rest, their caps are pale. */
	schreibt = $state(false);
	/** Video, sheet and bars slide, for a moment after a change of station, half or sheet. */
	bewegt = $state(false);
	#bewegen: ReturnType<typeof setTimeout> | undefined;
	/** The arrangement is known. Until then sheet, traffic light and time bar stay out of sight, or an upright video would flash in the one for a landscape video. */
	steht = $state(false);

	/** As `schreibt`, and a moment longer: what goes with it must not move a button away before its click. */
	#feld = $state(false);
	#flaeche = $state.raw({ breite: 0, hoehe: 0, volleHoehe: 0, kopf: 0, schrift: 1, rand: { rechts: 0, unten: 0, links: 0 } });
	/** A field is written in and the area is low, in every layout; on a PC the window may just have been made lower. */
	readonly tastaturOffen = $derived(this.#feld && this.#flaeche.hoehe < TASTATUR * this.#flaeche.volleHoehe);

	readonly station = $derived<StationKey>(STATIONS.find((s) => page.route.id?.endsWith(`/${s.key}`))?.key ?? 'bewerten');
	readonly report = $derived.by<ReportData | null>(() => (current.id === this.id ? shownReport() : null));
	/** Nothing can be changed: the report is read-only, or it no longer is and its session is still opening. */
	readonly nurLesen = $derived(current.readOnly !== null || (this.report !== null && current.session === null));
	readonly liste = $derived.by<FeatureEntry[]>(() => {
		const r = this.report;
		if (!r) return [];
		return selected(r).map((m) => ({
			id: m.id,
			kurz: m.fassungen[r.disziplin].kurz,
			ampel: r.bewertungen.find((b) => b.merkmal === m.id)?.ampel ?? null
		}));
	});
	/** The place of the current feature in the list; -1 without one. */
	readonly index = $derived(this.liste.findIndex((m) => m.id === this.merkmal));

	/** `quer` in every station, though only „Bewerten“ shows then (spec 2, 6.4). */
	readonly anordnung = $derived<Anordnung>(layout.current === 'breit' ? 'pc' : layout.sideways ? 'quer' : 'handy');
	readonly pc = $derived(this.anordnung === 'pc');
	readonly quer = $derived(this.anordnung === 'quer');
	/** What an automatic advance belongs to. */
	readonly #zusammenhang = $derived([this.pc, this.station, this.report?.disziplin, ...this.liste.map((m) => m.id)].join());
	readonly tastatur = $derived(this.anordnung === 'handy' && this.tastaturOffen);
	/** Set by the title line, which measures it (TitleLine.svelte). */
	titelzeile = $state(0);
	readonly #breite = $derived(this.#flaeche.breite);
	readonly gemessen = $derived(this.#breite > 0);
	readonly lage = $derived.by<Lage>(() => {
		const { breite, hoehe, vorhanden } = this.player;
		const ratio = breite && hoehe ? breite / hoehe : RATIO;
		return lage({
			...this.#flaeche,
			anordnung: this.anordnung,
			station: this.station,
			haelfte: this.haelfte,
			video: !vorhanden ? 'ohne' : ratio < 1 ? 'hoch' : 'quer',
			ratio,
			tastatur: this.tastatur,
			titelzeile: this.titelzeile
		});
	});
	/** The sheet has two sizes; an open keyboard only hides the small one. */
	readonly faltbar = $derived(this.lage.zweiGroessen || (this.tastatur && this.lage.ampelForm === 'spalte'));
	/** What the user chose. It stays while another arrangement or station knows one size only. */
	#gross = $state(false);
	/** The sheet is large. Without a feature it is, because „Merkmale wählen“ stands in it. */
	readonly gross = $derived(this.faltbar && (this.#gross || !this.liste.length));
	/** Where the finger holds the sheet, from 0 (small) to 1 (large); null while it lies in one of its sizes. */
	#gehalten = $state<number | null>(null);
	readonly stellung = $derived<Stellung>(zwischen(this.lage, this.#gehalten ?? (this.gross ? 1 : 0)));
	/** The dark surface between header and sheet, sideways also between tools and traffic light, on the PC between header and time bar. */
	readonly buehne = $derived.by<Rect>(() => {
		const { kopf, breite, hoehe } = this.#flaeche;
		const { spalte, zeit, werkzeug } = this.lage;
		if (this.quer) return { x: werkzeug!.b, y: kopf, b: (this.stellung.ampel?.x ?? breite) - werkzeug!.b, h: this.stellung.blatt - kopf };
		if (!spalte) return { x: 0, y: kopf, b: breite, h: this.stellung.blatt - kopf };
		return { x: 0, y: kopf, b: spalte.x, h: (zeit?.y ?? hoehe) - kopf };
	});

	/** A field is written in, or was until a moment ago. */
	get feld(): boolean {
		return this.#feld;
	}

	constructor(id: string) {
		this.id = id;
		this.player = new ReportPlayer(id, arriving === id);
		arriving = null;
		if (ort?.id !== id) ort = { id, haelften: {}, gerollt: {}, merkmal: null, angaben: false };
		this.#ort = ort;
		leftBy(id);
		this.haelfte = takeHalf(this.#ort.haelften[untrack(() => this.station)]);
		this.merkmal = this.#ort.merkmal;
		this.angaben = this.#ort.angaben;

		$effect(() => untrack(() => void openReport(id)));
		$effect(() => {
			this.#ort.haelften[this.station] = this.haelfte;
			this.#ort.merkmal = this.merkmal;
			this.#ort.angaben = this.angaben;
		});
		// Another station, discipline or choice, or the layout of the PC: nothing follows by itself any more (spec 2, 6.5 and 7.2).
		$effect.pre(() => {
			void this.#zusammenhang;
			untrack(() => this.#weiter.ende());
		});

		$effect.pre(() => {
			// The title line on the phone is as high as its longest title, which it measures first.
			const titel = this.anordnung !== 'handy' || this.titelzeile > 0;
			if (this.report && titel && !(this.player.vorhanden && !this.player.breite)) this.steht = true;
		});
		$effect(() => {
			if (!this.player.vorhanden) return;
			const genug = setTimeout(() => (this.steht = true), GROESSE_MS);
			return () => clearTimeout(genug);
		});

		// An address without a report on this device leads to the start page.
		$effect(() => {
			if (current.missing && current.id === id) void go('/', { replace: true });
		});

		// A report opens at its first open feature; so does one whose current feature is no longer chosen (spec 2, 8.2).
		$effect.pre(() => {
			const { liste } = this;
			if (liste.length && !liste.some((m) => m.id === this.merkmal)) this.merkmal = (liste.find((m) => m.ampel === null) ?? liste[0]).id;
		});

		$effect.pre(() => {
			const { merkmal } = this;
			untrack(() => this.#ruecke(merkmal));
		});

		let before = untrack(() => this.station);
		$effect.pre(() => {
			const { station } = this;
			if (station === before) return;
			before = station;
			untrack(() => {
				this.haelfte = takeHalf(this.#ort.haelften[station]);
				this.loeschfehler = null;
				if (station === 'teilen') this.player.rest();
				// The field goes with its station. Left before that, it still saves and gives the keys back.
				if (isTextField(targetOf(document.activeElement))) (document.activeElement as HTMLElement).blur();
			});
		});

		let placed: { anordnung: Anordnung; breite: number } | null = null;
		$effect.pre(() => {
			void [this.station, this.haelfte, this.gross];
			const last = placed;
			const now = (placed = { anordnung: this.anordnung, breite: this.#breite });
			if (!last) return;
			untrack(() => {
				if (now.anordnung !== last.anordnung) this.#gedreht();
				// In another window everything stands in its place at once, also a sheet that is large again.
				if (now.anordnung === last.anordnung && now.breite === last.breite) this.#bewege();
				else this.#haltAn();
			});
		});

		onMount(() => {
			let after: ReturnType<typeof setTimeout> | undefined;
			// The focus also moves while Svelte moves or removes the element that has it, and no state may be set in there.
			const focusMoved = (to: EventTarget | null) =>
				queueMicrotask(() => {
					this.schreibt = isTextField(targetOf(to));
					clearTimeout(after);
					if (this.schreibt) this.#feld = true;
					else after = setTimeout(() => (this.#feld = false), NACHLAUF_MS);
				});
			const into = (event: FocusEvent) => focusMoved(event.target);
			const out = (event: FocusEvent) => focusMoved(event.relatedTarget);
			addEventListener('focusin', into);
			addEventListener('focusout', out);
			return () => {
				removeEventListener('focusin', into);
				removeEventListener('focusout', out);
				clearTimeout(after);
				clearTimeout(this.#bewegen);
				clearTimeout(this.#gleiten);
				this.#weiter.ende();
			};
		});

		// Where the browser does not bring the field above the keyboard itself (keyboard.ts), the smaller sheet hides it.
		$effect(() => {
			if (!this.tastatur || !this.lage.koerper.h) return;
			if (isTextField(targetOf(document.activeElement))) document.activeElement?.scrollIntoView({ block: 'nearest' });
		});
	}

	/** „Video wählen“, from every station. */
	chooseVideo(): void {
		this.videowahl?.open();
	}

	/** Goes to a feature, also from another station. */
	select(id: string): void {
		if (id !== this.merkmal) this.#wechsle(id);
		if (this.station !== 'bewerten') this.goTo('bewerten');
	}

	/** By hand: what was about to follow by itself is off, and so is „Zum Fazit“. */
	#wechsle(id: string): void {
		this.#weiter.ende();
		this.merkmal = id;
	}

	/** Puts the current feature into the row: it slides in from its side, or just stands there. */
	#ruecke(id: string | null): void {
		const jetzt = this.seiten.at(-1)!;
		if (id === jetzt.id) return;
		clearTimeout(this.#gleiten);
		const [von, nach] = [jetzt.id, id].map((x) => this.liste.findIndex((m) => m.id === x));
		this.gleitet = !this.pc && this.station === 'bewerten' && von >= 0 && nach >= 0;
		if (!this.gleitet) return void (this.seiten = [{ id, platz: jetzt.platz }]);
		const platz = jetzt.platz + (nach > von ? 1 : -1);
		this.seiten = [...this.seiten.filter((s) => s.platz !== platz), { id, platz }];
		this.#gleite();
	}

	/** The row slides to the current feature and then holds nothing else. */
	#gleite(): void {
		clearTimeout(this.#gleiten);
		this.gleitet = true;
		this.#gleiten = setTimeout(() => {
			this.seiten = this.seiten.slice(-1);
			this.gleitet = false;
		}, MERKMAL_MS);
	}

	/** A finger takes the row: the neighbours of the current feature come in beside it. */
	nimmReihe(): void {
		this.#zuFrueh = this.#weiter.schluckt();
		clearTimeout(this.#gleiten);
		this.gleitet = false;
		const jetzt = this.seiten.at(-1)!;
		const daneben = [-1, 1].flatMap((dir) => {
			const m = this.liste[this.index + dir];
			return m ? [{ id: m.id, platz: jetzt.platz + dir }] : [];
		});
		this.seiten = [...daneben, jetzt];
	}

	/** The row follows the finger by `w` of its width. Without a feature on that side it only gives way a little (spec 2, 7.4). */
	zieheReihe(w: number): void {
		this.zug = this.liste[this.index + (w < 0 ? 1 : -1)] ? Math.min(1, Math.max(-1, w)) : damped(w);
	}

	/** The finger lets go of the row: it slides on to the feature in `dir`, on the way of the arrows, or back. */
	lasseReihe(dir: -1 | 0 | 1): void {
		this.zug = 0;
		this.#gleite();
		if (!dir || !this.liste[this.index + dir] || (dir > 0 && this.#zuFrueh)) return;
		// The hint goes out of sight with its feature, so nobody writes in it any more.
		if (this.schreibt) (document.activeElement as HTMLElement | null)?.blur();
		this.step(dir);
	}

	/**
	 * Gives the current feature a level, null takes it away; `gezogen`: by sliding over the levels. On the phone the next
	 * open one may follow (spec 2, 7.2).
	 */
	rate(wert: Ampel | null, gezogen = false): void {
		const { session } = current;
		if (!session || this.nurLesen) return;
		if (wert) this.#bringZurueck(this.#weiter.korrigiert(wert, gezogen));
		const eintrag = this.liste[this.index];
		if (!eintrag) return;
		const { id: merkmal, ampel: vorher } = eintrag;
		session.set((r) => {
			const has = r.bewertungen.some((b) => b.merkmal === merkmal);
			const bewertungen = has
				? r.bewertungen.map((b) => (b.merkmal === merkmal ? { ...b, ampel: wert } : b))
				: [...r.bewertungen, { merkmal, ampel: wert, hinweis: '' }];
			return { ...r, bewertungen };
		});
		if (wert && !vorher && this.liste.every((m) => m.ampel)) feelDone();
		else feelChoice();
		if (!this.pc) this.#weiter.bewertet({ merkmal, vorher, wert, liste: this.liste, gross: this.gross, vonSelbst: advance.on });
	}

	/** The place of the key that acted last, as long as it may still be held. */
	#taste: string | null = null;

	/** A key of spec 2, 7.5. Whether the keys may act at all is up to the one listener (Frame.svelte). */
	key(event: KeyboardEvent): void {
		const action = keyAction(
			{
				key: event.key,
				code: event.code,
				shiftKey: event.shiftKey,
				ctrlKey: event.ctrlKey,
				// Chrome on Windows reports AltGr as neither Ctrl nor Alt. What the browser fills in by itself is a plain event.
				altKey: event.altKey || event.getModifierState?.('AltGraph'),
				metaKey: event.metaKey,
				target: targetOf(event.target)
			},
			this.station
		);
		if (event.repeat && !REPEATS.has(action)) {
			// Held on, H must not write into the field it opened, and an arrow must not roll the next station.
			if (action || event.code === this.#taste) event.preventDefault();
			return;
		}
		this.#taste = action && this.#tue(action, event) ? event.code : null;
		if (this.#taste !== null) event.preventDefault();
	}

	/** False if the key has nothing to do here and stays the browser's. */
	#tue(action: KeyAction, event: KeyboardEvent): boolean {
		switch (action) {
			case 'leave-field':
				(event.target as HTMLElement).blur();
				return true;
			case 'merkmal-zurueck':
				this.step(-1);
				return true;
			case 'merkmal-vor':
				if (!this.schluckt()) this.step(1);
				return true;
			case 'hinweis':
				// Held sideways a phone is not for writing (spec 2, 6.4).
				if (this.quer) return false;
				this.schreibe?.();
				return true;
			case 'still':
				if (!this.player.video) return false;
				void this.takeStill();
				return true;
			case 'gruen':
			case 'gelb':
			case 'orange':
			case 'rot':
				this.rate(this.liste[this.index]?.ampel === action ? null : action);
				return true;
			default:
				if (!this.player.video) return false;
				this.player.key(action);
				return true;
		}
	}

	/** Any touch or key in the window, before it does anything else (spec 2, 7.2). */
	beruehrt(): void {
		this.#weiter.beruehrt();
	}

	/** Whether a tap on the arrow to the next feature still means the step that has just happened by itself. */
	schluckt(): boolean {
		return this.#weiter.schluckt();
	}

	/**
	 * The hint or the sheet is reached for: right after an advance that means the feature just rated, and it is back at
	 * once, in the place of `von`, the feature that was tapped. So a field with the focus keeps it.
	 */
	holeZurueck(von?: string): void {
		this.#bringZurueck(this.#weiter.zurueck(), von);
	}

	#bringZurueck(id: string | null, von: string | null = this.merkmal): void {
		if (id === null) return;
		clearTimeout(this.#gleiten);
		this.gleitet = false;
		this.seiten = [{ id, platz: this.seiten.find((s) => s.id === von)!.platz }];
		this.merkmal = id;
	}

	/** The user makes the sheet large or small. */
	falte(gross: boolean): void {
		if (gross) this.holeZurueck();
		this.#gross = gross;
		if (!gross) this.#weiter.verkleinert();
	}

	/** The finger pulls the sheet, which has two sizes, by `dy` px from the one it has. */
	zieheBlatt(dy: number): void {
		this.#haltAn();
		const { klein, gross } = this.lage;
		this.#gehalten = Math.min(1, Math.max(0, (this.gross ? 1 : 0) - dy / (klein.blatt - gross.blatt)));
	}

	/** The finger lets go of the sheet at `vy` px per ms; null: it goes back. */
	lasseBlatt(vy: number | null): void {
		const p = this.#gehalten;
		if (p === null) return;
		this.#gehalten = null;
		this.#bewege();
		const gross = vy === null ? this.gross : sheetAfter({ p, vy });
		if (gross !== this.gross) this.falte(gross);
	}

	/** Video, sheet and bars slide to where they belong now. */
	#bewege(): void {
		clearTimeout(this.#bewegen);
		this.bewegt = true;
		this.#bewegen = setTimeout(() => (this.bewegt = false), BEWEGUNG_MS);
	}

	/** Nothing slides any more. */
	#haltAn(): void {
		clearTimeout(this.#bewegen);
		this.bewegt = false;
	}

	/**
	 * The phone has been turned: the feature stays, so a running advance stops, and what is being written is saved as the
	 * field loses the focus (spec 2, 6.4).
	 */
	#gedreht(): void {
		this.#weiter.beruehrt();
		if (!this.quer) return;
		if (this.schreibt) (document.activeElement as HTMLElement | null)?.blur();
		// Sideways there is no sheet that „Zum Fazit“ could wait for.
		this.#weiter.verkleinert();
	}

	/** Something in the sheet has to be seen, so the feature it stands at stays. */
	zeigeBlatt(): void {
		this.#weiter.beruehrt();
		if (this.faltbar) this.#gross = true;
	}

	/** „Standbild“, by the tool bar or by key. Right after an advance it still means the feature just rated. */
	async takeStill(): Promise<void> {
		// The button is there while the video is still on its way. There is nothing to take yet, so nobody goes back for it.
		if (!this.player.video) return;
		const von = this.#weiter.standbild();
		if (von !== null) {
			this.#bringZurueck(von);
			// The station has to be there first: its messages belong to the feature on the screen.
			await tick();
		}
		await this.standbild?.take();
	}

	/** Where the arrow leads; null at the first and at the last station. */
	nachbar(dir: 1 | -1): Nachbar | null {
		const next = this.station === 'bewerten' && this.index >= 0 ? this.liste[this.index + dir] : undefined;
		if (next) return { merkmal: next.id };
		const station = STATIONS[STATIONS.findIndex((s) => s.key === this.station) + dir];
		return station ? { station: station.key } : null;
	}

	/** The arrows: the next feature, at the ends of the list and in every other station the neighbour station. */
	step(dir: 1 | -1): void {
		const to = this.nachbar(dir);
		if (!to) return;
		if ('merkmal' in to) this.#wechsle(to.merkmal);
		else this.goTo(to.station);
	}

	goTo(station: StationKey): void {
		goOnce(stationHref(station, this.id));
	}

	/** How far this half of the station was rolled when the user left it; `teil` for what rolls by itself in there. */
	gerollt(teil = ''): number {
		return this.#ort.gerollt[`${this.station} ${this.haelfte} ${teil}`] ?? 0;
	}
	merkeRolle(top: number, teil = ''): void {
		this.#ort.gerollt[`${this.station} ${this.haelfte} ${teil}`] = top;
	}

	/** The half shows: on the PC both do. */
	zeigt(h: 1 | 2): boolean {
		return this.pc || this.haelfte === h;
	}

	/**
	 * Follows the size of the area below the bands and of the header in it. The safe areas are read from the
	 * padding of the area. Returns the call that ends it.
	 */
	measure(area: HTMLElement, head: HTMLElement): () => void {
		const read = () => {
			const before = this.#flaeche;
			const { clientWidth: breite, clientHeight: hoehe } = area;
			const { paddingRight, paddingBottom, paddingLeft } = getComputedStyle(area);
			this.#flaeche = {
				breite,
				hoehe,
				// The keyboard changes only the height.
				volleHoehe: breite === before.breite ? Math.max(before.volleHoehe, hoehe) : hoehe,
				kopf: head.offsetHeight,
				schrift: (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16,
				rand: { rechts: parseFloat(paddingRight), unten: parseFloat(paddingBottom), links: parseFloat(paddingLeft) }
			};
		};
		untrack(read);
		const observer = new ResizeObserver(read);
		observer.observe(area);
		observer.observe(head);
		return () => observer.disconnect();
	}
}

const [useFrame, setFrame] = createContext<ReportFrame>();
export { useFrame };

/** Creates the frame of the report in the address for everything inside the calling component, while it initialises. */
export function provideFrame(): ReportFrame {
	return setFrame(new ReportFrame(untrack(() => reportIdFromHash(page.url.hash)) ?? ''));
}
