/**
 * The open report of this window (spec 4.5): every change is saved without a button, a new report from the
 * start (spec 2, 5.3). Inputs that cannot be saved stay in the window and are listed in `saveState`.
 */
import type { Catalog, ReportData, ReportRecord, VideoInfo } from '#lib/format/types.ts';
import { limitText, type TextField } from '#lib/format/text.ts';
import { applyRankingRules, newReport } from '#lib/rules.ts';
import { broadcast } from '#lib/storage/channel.ts';
import { persistAfterCreate } from '#lib/storage/persistence.svelte.ts';
import { isClosed } from '#lib/storage/db.ts';
import { acquireReportLock, holdsReportLock, releaseReportLock } from '#lib/storage/locks.ts';
import { getReport, saveReport } from '#lib/storage/reports.ts';
import { getPrefs, setPrefs, type Prefs } from '#lib/storage/settings.ts';
import { startSelection } from './choice.ts';
import { hasUnsaved, isQuota, markSaved, markUnsaved, onRetry, type UnsavedEntry } from './save-state.svelte.ts';

/** Free texts are saved this long after the last key. */
export const SAVE_DELAY = 400;

export type FreeTextField =
	| 'fahrerin' | 'coach' | 'fahraufgabe' | 'gesamtbild' | `hinweis:${string}` | `korrekturmassnahme:${number}`;

/** Names of the fields from spec 4.2; `null` marks values that are no input (they never raise `geaendert`). */
const LABELS: Record<keyof ReportData, string | null> = {
	kennung: null, angelegt: null, geaendert: null, katalog: null, videoposition: null,
	fahrerin: 'Fahrer*in', coach: 'Coach', datum: 'Datum', disziplin: 'Disziplin', fahraufgabe: 'Fahraufgabe',
	gesamtbild: 'Gesamtbild', auswahl: 'Auswahl', bewertungen: 'Bewertungen', rangfolge: 'Rangfolge',
	korrekturmassnahmen: 'Korrekturmaßnahmen', video: 'Angaben zum Video'
};

/**
 * Whether the window has this report open, so its lock belongs to the open report (spec 4.8). current.svelte.ts
 * registers it; this module cannot import that one (it imports this one).
 */
let reportOpen: (id: string) => boolean = () => false;

/**
 * Registers the check whether the window has a report open; current.svelte.ts calls it once at load.
 * Returns the check it replaces, so a test can put it back.
 */
export function setReportOpenCheck(check: (id: string) => boolean): (id: string) => boolean {
	const previous = reportOpen;
	reportOpen = check;
	return previous;
}

/** Disposed sessions whose input is not saved yet, by report ID. They keep retrying (spec 4.5). */
const parked = new Map<string, ReportSession>();

/** Ends every parked session without saving, when the window yields to another version (spec 10.4). */
export async function endParkedSessions(): Promise<void> {
	await Promise.all([...parked.values()].map((session) => session.end()));
}

/** What every parked session has not saved yet, keyed as in `saveState.unsaved` (spec 10.4). */
export function parkedUnsavedEntries(): Map<string, UnsavedEntry> {
	return new Map([...parked.values()].flatMap((session) => [...session.unsavedEntries()]));
}

/** `ReportSession.open` for a report that is not on this device. */
export class ReportNotFound extends Error {}

export class ReportSession {
	report = $state<ReportData>() as ReportData;
	/** True once the report has a record in IndexedDB. */
	persisted = $state(false);
	/** Set by the change that takes errors out of the ranking, by hand too; cleared by the next change. */
	droppedNotice = $state<string | null>(null);
	/** The record `open` continued with; null for a report that was not stored yet. */
	opened: ReportRecord | null = null;

	/**
	 * The ranking as last set by hand (spec 7.3). The report holds what the rules let stand of it; this stays
	 * in the window, so a fault returns to its rank once it can be ranked again.
	 */
	#gemerkt: string[];
	#db: IDBDatabase;
	/** The stored prefs as last read or written; a save writes them when the report differs. */
	#prefs: Prefs;
	#disposed = false;
	/** Disposed with unsaved input: retries under the report lock until it is saved. */
	#parked = false;
	/** Parking got the report lock, and no retry has seen it lost since (ruling R29). */
	#lockSinceParked = false;
	#dirty = false;
	#touch = false;
	/** The stored `zaehler` as this session last knew it; 0 while nothing is stored. */
	#zaehler: number;
	/** Inputs since the last successful save, by field. */
	#pending = new Map<string, UnsavedEntry>();
	/** The inputs of the save that runs now; empty between saves. */
	#inFlight = new Map<string, UnsavedEntry>();
	#queue: Promise<void> = Promise.resolve();
	#timer: ReturnType<typeof setTimeout> | undefined;
	#stopRetry: () => void;

	private constructor(db: IDBDatabase, report: ReportData, prefs: Prefs, zaehler: number | null) {
		this.#db = db;
		this.report = report;
		this.#gemerkt = [...report.rangfolge];
		this.#prefs = prefs;
		this.persisted = zaehler !== null;
		this.#zaehler = zaehler ?? 0;
		this.#stopRetry = onRetry(() => this.flush());
		this.#listen();
	}

	/**
	 * A new report with its discipline and choice of features (spec 2, 5.3). They count as input, so the next
	 * save stores it. `disziplin` is one of the catalog. `kennung`: for the
	 * caller that has to hold the report lock first, because the session saves on `pagehide` from here on.
	 */
	static create(
		catalog: Catalog,
		prefs: Prefs,
		db: IDBDatabase,
		start: { disziplin: string; auswahl: string[] },
		kennung: string = crypto.randomUUID()
	): ReportSession {
		const report = newReport(catalog, { ...prefs, disziplin: start.disziplin }, new Date(), () => kennung) as ReportData;
		report.auswahl = startSelection(catalog, start.disziplin, start.auswahl);
		const session = new ReportSession(db, report, prefs, null);
		session.#changed('disziplin', { label: LABELS.disziplin!, text: start.disziplin });
		session.#changed('auswahl', { label: LABELS.auswahl!, text: textOf(report, 'auswahl') });
		return session;
	}

	/**
	 * Continues a stored report. A parked session of this report comes back with its unsaved input, as
	 * long as nobody saved the report since; otherwise the report opens fresh and the parked session
	 * stays parked.
	 */
	static async open(db: IDBDatabase, id: string): Promise<ReportSession> {
		// The prefs come first: no await may stand between reading the record, seeing the session parked and
		// reviving it, or a retry could save, leave the register and give back the lock in between.
		// They are a convenience, as in `#write`: one that cannot be read does not keep the report closed.
		const prefs = await getPrefs(db).catch((error): Prefs => {
			console.warn('Could not read the last discipline and task', error);
			return {};
		});
		// A retry that runs now ends first, so the counter below is final.
		const running = parked.get(id);
		if (running) await running.#queue;
		const record = await getReport(db, id);
		const waiting = parked.get(id);
		if (waiting && waiting.#mayWrite(record)) {
			waiting.#revive(db, prefs);
			waiting.opened = record ?? null;
			// A copy or „Video entfernen“ of this window may have written the video while it was parked.
			if (record) waiting.syncStored(record);
			return waiting;
		}
		if (!record) throw new ReportNotFound(`Report ${id} not found`);
		const { format: _f, videoVerweis: _v, zaehler, ...report } = record;
		const session = new ReportSession(db, report, prefs, zaehler);
		session.opened = record;
		return session;
	}

	/** Switches the discipline; what drops out of the ranking stands in `droppedNotice` (spec 4.11). */
	chooseDiscipline(key: string): void {
		if (this.report.katalog.disziplinen.some((d) => d.schluessel === key)) this.set((r) => ({ ...r, disziplin: key }));
	}

	/** Free text: kept to the limits of spec 4.2 and saved `SAVE_DELAY` ms after the last call or on `flush` (blur). */
	edit(field: FreeTextField, value: string): void {
		if (this.#disposed) return;
		const cut = field.indexOf(':');
		const name = cut < 0 ? field : field.slice(0, cut);
		const arg = field.slice(cut + 1);
		const r = this.report;
		let label: string;
		let text: string;
		if (name === 'hinweis') {
			const merkmal = r.katalog.merkmale.find((m) => m.id === arg);
			if (!merkmal) return;
			text = limitText('hinweis', value);
			const b = r.bewertungen.find((x) => x.merkmal === merkmal.id);
			if (b?.hinweis === text) return;
			if (b) b.hinweis = text;
			else r.bewertungen.push({ merkmal: merkmal.id, ampel: null, hinweis: text });
			label = `Hinweis zu ${this.#shortTitle(merkmal.id, r)}`;
		} else if (name === 'korrekturmassnahme') {
			const i = Number(arg);
			if (!Number.isInteger(i) || i < 0 || i >= r.korrekturmassnahmen.length) return;
			text = limitText('korrekturmassnahme', value);
			if (r.korrekturmassnahmen[i] === text) return;
			r.korrekturmassnahmen[i] = text;
			label = `Korrekturmaßnahme ${i + 1}`;
		} else {
			const key = name as 'fahrerin' | 'coach' | 'fahraufgabe' | 'gesamtbild';
			text = limitText(key satisfies TextField, value);
			if (r[key] === text) return;
			r[key] = text;
			label = LABELS[key]!;
		}
		this.#changed(field, { label, text });
		clearTimeout(this.#timer);
		this.#timer = setTimeout(this.#autosave, SAVE_DELAY);
	}

	/**
	 * Any other change, saved at once. `change` returns a new report and leaves its argument alone.
	 * A ranking `change` sets itself becomes the remembered one; otherwise the remembered one comes back as far
	 * as it can. The ranking rules apply to the result (spec 4.11, spec 7.3).
	 */
	set(change: (r: ReportData) => ReportData): void {
		if (this.#disposed) return;
		const before = $state.snapshot(this.report) as ReportData;
		const changed = change(before);
		if (changed.rangfolge !== before.rangfolge) this.#gemerkt = changed.rangfolge;
		const { report: after } = applyRankingRules({ ...changed, rangfolge: this.#gemerkt });
		const dropped = before.rangfolge.filter((id) => !after.rangfolge.includes(id));
		this.droppedNotice = dropped.length
			? dropped.map((id) => `${this.#shortTitle(id, before)} steht nicht mehr in der Rangfolge.`).join(' ')
			: null;
		this.report = after;
		for (const key of Object.keys(LABELS) as (keyof ReportData)[]) {
			if (before[key] === after[key] || JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
			const label = LABELS[key];
			if (label === null) this.#dirty = true;
			else this.#changed(key, { label, text: textOf(after, key) });
		}
		this.#autosave();
	}

	/**
	 * A still was added or removed: an input like any other (spec 4.2), so the report is saved with a new
	 * „geändert“ and counter. The stills live in their own store; the overview order and the comparison of a
	 * loaded report file (spec 8.4) see the change through the report.
	 */
	stillsChanged(): void {
		if (this.#disposed) return;
		this.#dirty = true;
		this.#touch = true;
		this.#autosave();
	}

	/**
	 * Stores a new report now: it needs its record before a copy can enter the video. Does nothing once the
	 * report is stored. A full storage leaves `persisted` false.
	 */
	async store(): Promise<void> {
		if (!this.#disposed && !this.persisted) await this.flush();
	}

	/**
	 * Takes over what this window wrote outside the session (spec 4.8): the video info after a copy entered
	 * its reference or after „Video entfernen“, and the counter those writes raised. Without it the session
	 * would see its report as changed by another window once it is parked. The counter never goes down,
	 * because a save of the session may already have raised it further.
	 */
	syncStored(stored: { video: VideoInfo | null; zaehler: number }): void {
		this.report.video = stored.video;
		if (stored.zaehler > this.#zaehler) this.#zaehler = stored.zaehler;
	}

	/**
	 * Ends the session without saving what is pending, before its report is deleted (spec 4.4): no further
	 * save, no retry, no prompt before closing; a parked session leaves the register. Resolves once a save
	 * that runs has ended, so nothing writes the report back after its deletion. The report lock and the
	 * entries in `saveState` stay with the caller.
	 */
	async end(): Promise<void> {
		this.#disposed = true;
		this.#dirty = false;
		clearTimeout(this.#timer);
		document.removeEventListener('visibilitychange', this.#onVisibility);
		window.removeEventListener('pagehide', this.#autosave);
		this.#stopRetry();
		await this.#queue;
		// A save that failed meanwhile marked the session dirty again and asked for the prompt.
		this.#dirty = false;
		window.removeEventListener('beforeunload', this.#onBeforeUnload);
		const id = this.report.kennung;
		if (parked.get(id) === this) parked.delete(id);
		this.#parked = false;
		this.#lockSinceParked = false;
	}

	/**
	 * Every input not saved yet, keyed as in `saveState.unsaved` (`‹ID›/‹field›`): those of a save that still
	 * runs and those waiting behind it; a newer input of a field wins. Read when the window yields (spec 10.4).
	 */
	unsavedEntries(): Map<string, UnsavedEntry> {
		const id = this.report.kennung;
		const entries = new Map<string, UnsavedEntry>();
		for (const [key, entry] of [...this.#inFlight, ...this.#pending]) entries.set(`${id}/${key}`, { ...entry });
		return entries;
	}

	/** Saves everything pending now; the fields call it on blur. Rejects only on errors other than a full storage. */
	flush(): Promise<void> {
		clearTimeout(this.#timer);
		const run = this.#queue.then(() => this.#save());
		this.#queue = run.catch(() => {});
		return run;
	}

	/**
	 * Ends the session: saves pending input first, including text still waiting for `SAVE_DELAY`, then removes
	 * the listeners. Afterwards inputs are ignored. Input that still fails to save stays listed in `saveState`,
	 * and the session is parked: it keeps the report lock, its retry and the beforeunload prompt until a
	 * retry saves it (spec 4.5, 4.8).
	 */
	async dispose(): Promise<void> {
		if (this.#disposed) return;
		this.#disposed = true;
		try {
			await this.flush();
		} finally {
			document.removeEventListener('visibilitychange', this.#onVisibility);
			window.removeEventListener('pagehide', this.#autosave);
			if (this.#dirty) await this.#park();
			else {
				this.#stopRetry();
				window.removeEventListener('beforeunload', this.#onBeforeUnload);
			}
		}
	}

	#listen(): void {
		document.addEventListener('visibilitychange', this.#onVisibility);
		window.addEventListener('pagehide', this.#autosave);
	}

	async #park(): Promise<void> {
		this.#parked = true;
		parked.set(this.report.kennung, this);
		window.addEventListener('beforeunload', this.#onBeforeUnload);
		// Without the lock the retry stays unsaved until it gets it.
		this.#lockSinceParked = await acquireReportLock(this.report.kennung).catch(() => false);
	}

	/**
	 * Whether the parked input may overwrite `stored` (spec 4.8). A deleted report never comes back. While
	 * the window has held the report lock since parking, every change since came from this window and
	 * left the session's fields alone (`saveReport` keeps the video pair), so a moved counter does not
	 * count (ruling R29). Otherwise the counter must still be the one this session knows.
	 */
	#mayWrite(stored: { zaehler: number } | undefined): boolean {
		if (!stored) return this.#zaehler === 0;
		if (this.#lockSinceParked && holdsReportLock(this.report.kennung)) return true;
		return stored.zaehler === this.#zaehler;
	}

	#unpark(): void {
		const id = this.report.kennung;
		// A window that opened the report again edits under this lock (spec 4.8); as `settle` in current.svelte.ts.
		if (!reportOpen(id)) releaseReportLock(id);
		if (parked.get(id) === this) parked.delete(id);
		this.#parked = false;
		this.#lockSinceParked = false;
		this.#stopRetry();
		window.removeEventListener('beforeunload', this.#onBeforeUnload);
	}

	/** Back from parking through `open`: takes input again; the report lock stays with the window. */
	#revive(db: IDBDatabase, prefs: Prefs): void {
		parked.delete(this.report.kennung);
		this.#parked = false;
		this.#lockSinceParked = false;
		this.#disposed = false;
		this.#db = db;
		this.#prefs = prefs;
		// The report was closed meanwhile: only what is stored or about to be stored counts (spec 7.3).
		this.#gemerkt = [...this.report.rangfolge];
		this.#listen();
	}

	#changed(key: string, entry: UnsavedEntry): void {
		this.#dirty = true;
		this.#touch = true;
		this.#pending.set(key, entry);
	}

	async #save(): Promise<void> {
		if (!this.#dirty) return;
		if (this.#parked) {
			// Every change to a report needs its lock (spec 4.8). Another window that saved or deleted the
			// report meanwhile moved the counter: then nothing is written and the input stays listed. A lock
			// taken for this attempt goes back at once, so the other window is not blocked for nothing.
			// Under the lock held since parking the counter check is skipped (`#mayWrite`, ruling R29).
			const id = this.report.kennung;
			const heldBefore = holdsReportLock(id);
			if (!heldBefore) this.#lockSinceParked = false;
			if (!(await acquireReportLock(id))) return;
			const stored = await getReport(this.#db, id);
			if (!this.#mayWrite(stored)) {
				// A window that opened the report meanwhile edits under this lock (spec 4.8).
				if (!heldBefore && !reportOpen(id)) releaseReportLock(id);
				return;
			}
		}
		await this.#write();
		if (this.#parked && !this.#dirty) this.#unpark();
	}

	async #write(): Promise<void> {
		const snapshot = $state.snapshot(this.report) as ReportData;
		const pending = new Map(this.#pending);
		const touch = this.#touch;
		this.#dirty = false;
		this.#touch = false;
		this.#pending.clear();
		this.#inFlight = pending;
		let saved;
		try {
			saved = await saveReport(this.#db, snapshot, { touch }).catch((error) => {
				// The browser lost the connection in the middle of it. A second time it runs on a new one (`transact`), and
				// writing the same again does no harm. If it did not even begin, there was no new one.
				if (isQuota(error) || error?.name === 'InvalidStateError' || !isClosed(this.#db)) throw error;
				return saveReport(this.#db, snapshot, { touch });
			});
		} catch (error) {
			this.#inFlight = new Map();
			// Inputs made during the attempt are newer; they win over the ones that failed.
			for (const [key, entry] of pending) if (!this.#pending.has(key)) this.#pending.set(key, entry);
			this.#dirty = true;
			this.#touch ||= touch;
			markUnsaved(this.report.kennung, this.#pending, isQuota(error));
			window.addEventListener('beforeunload', this.#onBeforeUnload);
			if (!isQuota(error)) throw error;
			return;
		}
		this.#inFlight = new Map();
		// The first save of a report creates its record: ask for persistent storage (spec 4.7).
		if (!this.persisted) persistAfterCreate(this.#db);
		this.persisted = true;
		this.#zaehler = saved.zaehler;
		if (touch) this.report.geaendert = saved.geaendert;
		markSaved(this.report.kennung);
		window.removeEventListener('beforeunload', this.#onBeforeUnload);
		// The overview of every other window follows (spec 4.8).
		broadcast({ kind: 'reports-geaendert' });

		// The prefs are a convenience: a failure leaves the known ones, so the next save tries again.
		const prefs = { disziplin: snapshot.disziplin, fahraufgabe: snapshot.fahraufgabe };
		if (prefs.disziplin !== this.#prefs.disziplin || prefs.fahraufgabe !== this.#prefs.fahraufgabe) {
			try {
				await setPrefs(this.#db, prefs);
				this.#prefs = prefs;
			} catch (error) {
				console.warn('Could not save the last discipline and task', error);
			}
		}
	}

	#shortTitle(id: string, r: ReportData): string {
		const m = r.katalog.merkmale.find((x) => x.id === id);
		return m?.fassungen[r.disziplin]?.kurz || id;
	}

	#autosave = (): void => {
		this.flush().catch(reportError);
	};

	#onVisibility = (): void => {
		if (document.visibilityState === 'hidden') this.#autosave();
	};

	#onBeforeUnload = (event: Event): void => {
		if (hasUnsaved(this.report.kennung)) event.preventDefault();
	};
}

function textOf(r: ReportData, key: keyof ReportData): string {
	const value = r[key];
	if (typeof value === 'string') return value;
	return key === 'korrekturmassnahmen' ? r.korrekturmassnahmen.join('\n') : '';
}
