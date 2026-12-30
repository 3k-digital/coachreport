// When the next open feature follows by itself after a rating (spec 2, 7.2). Pure: time comes from
// `Uhr`, and the page does what `melde` says. Only the phone uses it.
import type { Ampel } from '../format/types.ts';

export type Eintrag = { id: string; ampel: Ampel | null };

/** How long the line runs before the next feature follows. */
const LAUF = 500;
/** Another level or a still this shortly after the advance was still meant for the feature just rated. */
const NACHZUG = 250;
/** A tap on „nächstes Merkmal“ this shortly after the advance meant that same step. */
const SCHLUCKEN = 700;
/** Whoever reaches for the hint or the sheet this shortly after it means the feature just rated. */
const ZURUECK = 1000;

/** The first open feature after `von`, then from the start. */
export function naechstesOffene(liste: Eintrag[], von: string): string | null {
	const i = liste.findIndex((e) => e.id === von);
	const reihe = [...liste.slice(i + 1), ...liste.slice(0, i + 1)];
	return reihe.find((e) => e.ampel === null && e.id !== von)?.id ?? null;
}

export type Uhr = { jetzt(): number; spaeter(f: () => void, ms: number): unknown; verwerfen(t: unknown): void };

type Melde = { laeuft(an: boolean): void; weiter(nach: string, von: string): void; angebot(an: boolean): void };

export class Weiter {
	/** The running advance, the feature it leaves and the level that one got. */
	#lauf: { timer: unknown; von: string; wert: Ampel } | null = null;
	/** The feature whose advance the last touch stopped. */
	#angehalten: string | null = null;
	/** The last advance, until something makes it history. */
	#letzter: { von: string; wert: Ampel; zeit: number } | null = null;
	/** The last touch began early enough after it to mean the feature just rated. */
	#frueh = false;
	/** „Zum Fazit“: `wartet` for the sheet to become small. */
	#angebot: 'keins' | 'wartet' | 'steht' = 'keins';

	constructor(
		private readonly uhr: Uhr,
		private readonly melde: Melde
	) {}

	/** `liste` as it stands after the rating. `vonSelbst`: false if the user has switched the advance off; „Zum Fazit“ still comes. */
	bewertet(e: { merkmal: string; vorher: Ampel | null; wert: Ampel | null; liste: Eintrag[]; gross: boolean; vonSelbst?: boolean }): void {
		// A screen reader may rate without a touch or key before: the rating itself then stops the advance.
		if (this.#lauf) this.beruehrt();
		const korrektur = this.#angehalten === e.merkmal;
		this.#angehalten = null;
		this.#letzter = null;
		if (e.liste.some((m) => m.ampel === null)) this.#nimmAngebot();
		if (e.wert === null || (e.vorher !== null && !korrektur)) return;

		const nach = naechstesOffene(e.liste, e.merkmal);
		if (nach === null) {
			if (this.#angebot === 'steht') return;
			if (e.gross) this.#angebot = 'wartet';
			else this.#biete();
		} else if (!e.gross && e.vonSelbst !== false) {
			const { merkmal: von, wert } = e;
			this.#lauf = { von, wert, timer: this.uhr.spaeter(() => this.#rueckeNach(nach, von, wert), LAUF) };
			this.melde.laeuft(true);
		}
	}

	/** Any touch or key, before its own effect. */
	beruehrt(): void {
		this.#angehalten = this.#lauf?.von ?? null;
		this.#frueh = this.#seit() <= NACHZUG;
		this.#halte();
	}

	/** Whether a tap on „nächstes Merkmal“ comes too soon after an advance to mean a second step. */
	schluckt(): boolean {
		return this.#seit() <= SCHLUCKEN;
	}

	/** The feature to go back to when the hint or the sheet is reached for right after an advance. */
	zurueck(): string | null {
		if (this.#seit() > ZURUECK) return null;
		const { von } = this.#letzter!;
		this.#letzter = null;
		return von;
	}

	/**
	 * The feature just rated, if `wert` came too late to correct it before the advance: its rating then starts the 500 ms
	 * anew. The same level again means the new feature, because whoever rates in a steady beat has gone on. `gezogen`: by
	 * sliding, which takes longer than a tap, so its press counts.
	 */
	korrigiert(wert: Ampel, gezogen = false): string | null {
		const frueh = gezogen ? this.#frueh : this.#seit() <= NACHZUG;
		if (!this.#letzter || !frueh || wert === this.#letzter.wert) return null;
		const { von } = this.#letzter;
		this.#letzter = null;
		this.#angehalten = von;
		return von;
	}

	/** The feature just rated, if a still came right after the advance. A later one means the new feature, for good. */
	standbild(): string | null {
		const von = this.#seit() <= NACHZUG ? this.#letzter!.von : null;
		this.#letzter = null;
		return von;
	}

	/** The sheet became small. */
	verkleinert(): void {
		if (this.#angebot === 'wartet') this.#biete();
	}

	/** Station left, report closed. */
	ende(): void {
		this.#halte();
		this.#nimmAngebot();
		this.#angehalten = null;
		this.#letzter = null;
	}

	#rueckeNach(nach: string, von: string, wert: Ampel) {
		this.#lauf = null;
		this.melde.laeuft(false);
		this.#letzter = { von, wert, zeit: this.uhr.jetzt() };
		this.melde.weiter(nach, von);
	}

	#halte() {
		if (!this.#lauf) return;
		this.uhr.verwerfen(this.#lauf.timer);
		this.#lauf = null;
		this.melde.laeuft(false);
	}

	#biete() {
		this.#angebot = 'steht';
		this.melde.angebot(true);
	}

	#nimmAngebot() {
		const stand = this.#angebot === 'steht';
		this.#angebot = 'keins';
		if (stand) this.melde.angebot(false);
	}

	/** Time since the last advance. */
	#seit(): number {
		return this.#letzter ? this.uhr.jetzt() - this.#letzter.zeit : Infinity;
	}
}
