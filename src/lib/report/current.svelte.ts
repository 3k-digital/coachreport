// The report this window has open (spec 4.8): one at a time, held through all stations
// and given back on the overview. Copies of a video run on in the background (spec 5.2); they are kept
// here by report, so their progress and their outcome show whenever the report is open.
import { onReportsChanged } from '#lib/app/changes.ts';
import { app } from '#lib/app/startup.svelte.ts';
import { versions } from '#lib/app/versions.svelte.ts';
import { videoFileName } from '#lib/format/text.ts';
import type { Catalog, ReportData, ReportRecord, VideoInfo } from '#lib/format/types.ts';
import { broadcast } from '#lib/storage/channel.ts';
import { acquireReportLock, holdsReportLock, releaseReportLock, waitForReportLock } from '#lib/storage/locks.ts';
import { deleteReportFully, removeVideo } from '#lib/storage/remove.ts';
import { getReport } from '#lib/storage/reports.ts';
import { getPrefs } from '#lib/storage/settings.ts';
import { testHooks } from '#lib/testing/hooks.ts';
import { abortOwnCopies, copyRunningElsewhere, durationMismatch, startCopy, type CopyJob, type CopyResult } from '#lib/video/copy.svelte.ts';
import { hasUnsaved, markSaved, onRetry, retryAll } from './save-state.svelte.ts';
import { ReportNotFound, ReportSession, setReportOpenCheck } from './session.svelte.ts';

/** Why the report is only shown (spec 4.8): another window has it open, or copies a video into it. */
export type ReadOnly = 'anderes-fenster' | 'kopie';

/** The messages of spec 5.1, 5.3 and 4.5 about the video. */
export type VideoNote =
	| { art: 'spielt-nicht'; camcorder: boolean }
	| { art: 'gross'; groesse: number }
	| { art: 'voll'; groesse: number }
	/** Not saved for another reason than a full storage: it plays for this session only, like one that does not fit. */
	| { art: 'ungespeichert' }
	/** The replacement failed, and the report keeps its old video. `voll`: for want of space. */
	| { art: 'zurueck'; voll: boolean }
	| { art: 'dauer'; neu: number; alt: number };

/** What the report shows of its video. */
export type VideoView =
	| { art: 'keins' }
	/** `entfernt`: the user removed it in this window, so nothing is wrong. */
	| { art: 'fehlt'; meta: VideoInfo; entfernt: boolean }
	| { art: 'da'; meta: VideoInfo }
	/** `vonVorn`: it replaces another one, so it starts at 0, also if that one is gone already. */
	| { art: 'kopie'; meta: VideoInfo; progress: number; file: File; vonVorn: boolean }
	| { art: 'sitzung'; meta: VideoInfo; file: File; vonVorn: boolean };

type StoredVideo = { verweis: string; meta: VideoInfo | null };

type VideoState = {
	copy: { job: CopyJob; meta: VideoInfo; file: File; vonVorn: boolean } | null;
	/**
	 * Plays from the chosen file for this window session only, after a failed copy (spec 5.2). `nochmal`: storing may
	 * work again, so it is copied as soon as the report can take it.
	 */
	sitzung: { file: File; meta: VideoInfo; vonVorn: boolean; nochmal?: boolean } | null;
	note: VideoNote | null;
	/**
	 * The new video of a replacement that failed, for „Altes Video entfernen und noch einmal versuchen“ (spec 5.3). `alt`:
	 * the old one, undefined while the report could not be read. The offer and the note „zurueck“ go together and hold
	 * for that one only. `voll` as in the note.
	 */
	retry: (Checked & { alt?: StoredVideo; voll: boolean }) | null;
	/** The user removed the video. */
	entfernt: boolean;
};

export const current = $state<{
	id: string | null;
	/** The session while this window may change the report; null while read-only, missing or loading. */
	session: ReportSession | null;
	/**
	 * The record as last read; null for a new report that is not stored yet. A report this window may change gets it
	 * together with the session: without that, what is typed or tapped would be lost.
	 */
	stored: ReportRecord | null;
	readOnly: ReadOnly | null;
	/** The address names a report that does not exist on this device. */
	missing: boolean;
	/** The video of a report is being removed; until that is over no video is taken. */
	removing: boolean;
}>({ id: null, session: null, stored: null, readOnly: null, missing: false, removing: false });

// A parked session that saves keeps the lock of the report this window has open again (spec 4.8); a report
// shown read-only because another window copies its video is not open for this.
setReportOpenCheck((id) => current.id === id && current.readOnly !== 'kopie');

/** Video state by report ID, for this window. */
export const videos = $state<Record<string, VideoState>>({});

/** From this size the app asks before taking a video (spec 5.1). Test builds can lower it. */
const LARGE_VIDEO = 1e9;

export function isLarge(bytes: number): boolean {
	const limit = import.meta.env.MODE === 'test' && testHooks.largeVideoBytes !== undefined ? testHooks.largeVideoBytes : LARGE_VIDEO;
	return bytes >= limit;
}

/** Every open, new report and close counts up; a step that awaited sees whether it is still the latest. */
let generation = 0;
let listening = false;
/** Settles once the reports opened before have nothing left to do: a last save, or an opening that was overtaken. */
let unfinished: Promise<unknown> = Promise.resolve();
function track<T>(job: Promise<T>): Promise<T> {
	unfinished = Promise.allSettled([unfinished, job]);
	return job;
}

/** Ends the wait for the lock of a report shown read-only (ticket 93). */
let waiting: AbortController | null = null;

function stopWaiting(): void {
	waiting?.abort();
	waiting = null;
}

/**
 * The report is open in another window: this one waits in the lock's queue and, once it gets the lock,
 * opens the report again, read fresh and editable (spec 4.8, ticket 93). Another window does not
 * broadcast when it lets go, so neither focus nor a broadcast would notice. A hidden window keeps the lock and
 * opens the report once it is seen again (`onReportsChanged`): it begins no transaction before that.
 */
function waitForLock(id: string): void {
	stopWaiting();
	const ac = new AbortController();
	waiting = ac;
	void waitForReportLock(id, ac.signal).then((got) => {
		if (waiting === ac) waiting = null;
		if (!got) return;
		if (current.id !== id || current.readOnly !== 'anderes-fenster') settle(id);
		else if (document.visibilityState !== 'hidden') void attach(id, ++generation);
	});
}

function videoOf(id: string): VideoState {
	// Read back through the proxy: the object assigned is not the reactive one.
	videos[id] ??= { copy: null, sitzung: null, note: null, retry: null, entfernt: false };
	return videos[id];
}

/** The report as the pages show it: the session's, or the stored one while read-only. */
export function shownReport(): ReportData | null {
	return current.session?.report ?? current.stored ?? null;
}

export function videoView(): VideoView {
	const r = shownReport();
	if (!r) return { art: 'keins' };
	const v = videos[r.kennung];
	if (v?.copy) return { art: 'kopie', meta: v.copy.meta, progress: v.copy.job.progress, file: v.copy.file, vonVorn: v.copy.vonVorn };
	if (v?.sitzung) return { art: 'sitzung', meta: v.sitzung.meta, file: v.sitzung.file, vonVorn: v.sitzung.vonVorn };
	if (!r.video) return { art: 'keins' };
	return current.stored?.videoVerweis ? { art: 'da', meta: r.video } : { art: 'fehlt', meta: r.video, entfernt: v?.entfernt ?? false };
}

export function videoNote(): VideoNote | null {
	const v = current.id ? videos[current.id] : undefined;
	// The report keeps its old video: only as long as that is the one on the device (`takeRetry`).
	return v?.note?.art === 'zurueck' && current.stored?.videoVerweis !== v.retry?.alt?.verweis ? null : (v?.note ?? null);
}

/** The user has read `note`. Only that the new video is not as long as the one before is over with that (spec 5.3). */
export function noteRead(note: VideoNote): void {
	const v = current.id ? videos[current.id] : undefined;
	if (v?.note === note && note.art === 'dauer') v.note = null;
}

function reset(): void {
	stopWaiting();
	current.id = null;
	current.session = null;
	current.stored = null;
	current.readOnly = null;
	current.missing = false;
}

/** Changes of this window and the others (spec 4.8): a removal in the sheet „Speicher“, a copy that ended. */
function listen(): void {
	if (listening) return;
	listening = true;
	// What the session needs of a copy or a removal of this window comes to it at their end, not through this.
	onReportsChanged(refresh, { focus: true });
	// Space is free, or the database is back: what plays for this session only is stored, too (spec 4.5).
	onRetry(async () => {
		if (versions.yielded) return;
		for (const { sitzung } of Object.values(videos)) if (sitzung) sitzung.nochmal = true;
		if (current.id) await takeRetry(current.id);
	});
}

/**
 * Opens the report with this ID, unless it is open already: with its lock it is editable, otherwise
 * read-only (spec 4.8). A report open before is closed first.
 */
export async function openReport(id: string): Promise<void> {
	if (current.id === id) return;
	const previous = current.session;
	reset();
	current.id = id;
	const n = ++generation;
	listen();
	await leave(previous);
	// Back in it at once: read before its last input is saved, the report would come without that, and save itself so.
	await unfinished;
	if (n === generation) await attach(id, n);
}

/** A video file the browser has played, with its duration. */
export type Checked = { file: File; dauer: number };

const videoInfo = ({ file, dauer }: Checked): VideoInfo => ({ dateiname: videoFileName(file.name), groesse: file.size, dauer });

type Start = { disziplin: string; auswahl: string[]; video?: Checked };

/** The `createReport` that runs now; a second tap gets its result. */
let creating: Promise<string | null> | null = null;

/**
 * A new report, stored at once (spec 2, 5.3), and its video copied into it. Resolves with its ID once it
 * is open in this window, also when it could not be saved. Null without a database or if
 * another opening of a report came first; then nothing is left of it.
 */
export function createReport(catalog: Catalog, start: Start): Promise<string | null> {
	creating ??= create(catalog, start).finally(() => (creating = null));
	return creating;
}

async function create(catalog: Catalog, { video, ...start }: Start): Promise<string | null> {
	const previous = current.session;
	reset();
	const n = ++generation;
	listen();
	await leave(previous);
	const db = app.db;
	if (!db) return null;
	const prefs = await getPrefs(db).catch(() => ({}));
	if (n !== generation) return null;
	const id = crypto.randomUUID();
	// A fresh ID: no other window holds its lock. Taken before there is a session: one saves itself on
	// `pagehide`, and an opening that overtakes this one would dispose it, which saves it too.
	await acquireReportLock(id);
	if (n !== generation) {
		settle(id);
		return null;
	}
	let session: ReportSession;
	try {
		session = ReportSession.create(catalog, prefs, db, start, id);
	} catch (error) {
		settle(id);
		throw error;
	}
	current.id = id;
	current.session = session;
	// From here on the call ends with the ID: the report is open, and the next input saves it again.
	await session.store().catch(reportError);
	// `takeVideo` works on the open report, which may be another one by now.
	if (video && current.session === session) {
		await takeVideo(video).catch(reportError);
	}
	return id;
}

/** Closes the open report, e.g. on the overview: unsaved input parks in the session (spec 4.5). */
export async function closeReport(): Promise<void> {
	const previous = current.session;
	reset();
	generation++;
	if (previous) await track(previous.dispose());
}

/** Another report opens without the overview in between: the one before gives its lock back as on the overview. */
async function leave(previous: ReportSession | null): Promise<void> {
	if (!previous) return;
	// Input that cannot be saved parks in the session; the error must not stop the next report from opening.
	await track(previous.dispose()).catch(reportError);
	settle(previous.report.kennung);
}

/** Gives the lock back unless input waits unsaved (spec 4.8), for a report this window has not open (any more). */
function settle(id: string): void {
	if (current.id !== id && !hasUnsaved(id)) releaseReportLock(id);
}

/** Takes the lock and shows the report. Whoever opens one next waits for it, also once it is overtaken. */
const attach = (id: string, n: number): Promise<void> => track(attachNow(id, n));

async function attachNow(id: string, n: number): Promise<void> {
	const db = app.db;
	if (!db) return;
	const own = await acquireReportLock(id);
	const readOnly: ReadOnly | null = !own ? 'anderes-fenster' : (await copyRunningElsewhere(id)) ? 'kopie' : null;
	if (n !== generation) return settle(id);
	// Decided before the record is read: the open check of a parked session that saves meanwhile follows it
	// (spec 4.8, ruling R55).
	current.readOnly = readOnly;
	// The copying window may open and change the report (spec 4.8); it must not find it locked here.
	if (readOnly === 'kopie' && !hasUnsaved(id)) releaseReportLock(id);
	if (readOnly) {
		const record = await getReport(db, id).catch(() => undefined);
		if (n !== generation) return settle(id);
		if (!record) return notFound(id);
		current.stored = record;
		if (readOnly === 'anderes-fenster') waitForLock(id);
		return;
	}
	const session = await ReportSession.open(db, id).catch((error) => {
		if (!(error instanceof ReportNotFound)) reportError(error);
		return undefined;
	});
	if (n !== generation) {
		await session?.dispose();
		return settle(id);
	}
	if (!session) return notFound(id);
	current.stored = session.opened;
	current.session = session;
	void takeRetry(id);
}

/** The report is not on this device, or the storage does not give it: the page leads to the start page. */
function notFound(id: string): void {
	current.missing = true;
	settle(id);
}

/** Reads the record again; a read-only report tries to get its lock (spec 4.8). */
async function refresh(): Promise<void> {
	const db = app.db;
	const id = current.id;
	if (!db || !id) return;
	const n = generation;
	// A new generation: a second refresh (the return while one still runs) supersedes this attach
	// instead of opening a second session beside it.
	if (current.readOnly) return attach(id, ++generation);
	const record = await getReport(db, id).catch(() => undefined);
	// One that does not show yet comes with its session.
	if (n !== generation || !record || !shownReport()) return;
	current.stored = record;
	// Only this window writes the report while it holds the lock: a copy entered its video, or the sheet
	// „Speicher“ removed it (ticket 89).
	if (current.session && holdsReportLock(id)) current.session.syncStored(record);
	void takeRetry(id);
}

async function syncFromStore(id: string): Promise<void> {
	if (current.id === id) await refresh();
}

/**
 * Takes a checked video into the open report (spec 5.2, 5.3): a new one is stored first, then the copy runs
 * in the background. The newer choice wins over a copy of this window that still runs. If the report
 * cannot be stored, whatever the error, the video plays for this session only and a note says so (spec 5.2).
 * `vonVorn`: it replaces another video, so it starts at 0.
 */
export async function takeVideo({ file, dauer }: Checked, vonVorn = false): Promise<void> {
	const db = app.db;
	const s = current.session;
	if (!db || !s) return;
	const meta = videoInfo({ file, dauer });
	const id = s.report.kennung;
	const v = videoOf(id);
	v.note = null;
	v.retry = null;
	v.entfernt = false;
	if (vonVorn) s.set((r) => ({ ...r, videoposition: 0 }));
	let voll = true;
	await s.store().catch((error) => {
		voll = false;
		reportError(error);
	});
	if (v.copy) await v.copy.job.abort();
	// The copy before may have failed meanwhile, and its message is over with it.
	v.note = null;
	v.retry = null;
	if (!s.persisted) return onlyForSession(v, file, meta, vonVorn, voll);
	const before = s.report.video;
	if (before && durationMismatch(before.dauer, meta.dauer)) v.note = { art: 'dauer', neu: meta.dauer, alt: before.dauer };
	const job = startCopy(db, id, file, meta);
	v.copy = { job, meta, file, vonVorn };
	void job.result.then((result) => finished(id, job, result, file, meta));
}

async function finished(id: string, job: CopyJob, result: CopyResult, file: File, meta: VideoInfo): Promise<void> {
	const v = videoOf(id);
	// A newer copy took over, or a removal aborted this one.
	if (v.copy?.job !== job) return;
	if (result === 'gespeichert') {
		// The session takes over the new video and the counter of that write (task 16). The copy stays until
		// then, so the video does not vanish for a moment from a page that shows it (Task 21, the player).
		await syncFromStore(id);
		if (v.copy?.job === job) {
			v.copy = null;
			v.sitzung = null;
		}
		return;
	}
	// The old video as the failed copy left it. The report may be closed here, so it comes from the database.
	const alt = result === 'zurueck-zum-alten' ? await storedVideo(id) : null;
	if (v.copy?.job !== job) return;
	const { vonVorn } = v.copy;
	v.copy = null;
	if (alt !== null) {
		v.note = { art: 'zurueck', voll: job.voll };
		v.retry = { file, dauer: meta.dauer, alt, voll: job.voll };
	} else if (result !== 'abgebrochen') onlyForSession(v, file, meta, vonVorn, job.voll);
}

/** The new video is not saved and the report has no other: it plays from the chosen file, and the note says so (spec 5.2). */
function onlyForSession(v: VideoState, file: File, meta: VideoInfo, vonVorn: boolean, voll: boolean): void {
	v.sitzung = { file, meta, vonVorn };
	v.note = voll ? { art: 'voll', groesse: meta.groesse } : { art: 'ungespeichert' };
}

function videoIn(r: ReportRecord | null | undefined): StoredVideo | null {
	return r?.videoVerweis ? { verweis: r.videoVerweis, meta: r.video } : null;
}

function sameVideo(a?: VideoInfo | null, b?: VideoInfo | null): boolean {
	return a?.dateiname === b?.dateiname && a?.groesse === b?.groesse && a?.dauer === b?.dauer;
}

/** The stored video of a report, also of one that is not open. Undefined if it cannot be read: that does not mean there is none. */
async function storedVideo(id: string): Promise<StoredVideo | null | undefined> {
	try {
		return videoIn(app.db && (await getReport(app.db, id)));
	} catch {
		return (current.id === id && videoIn(current.stored)) || undefined;
	}
}

/** A replacement that failed belongs to the old video of that time. Once `stored` is another one, it is over. */
function dropOutdatedRetry(id: string, stored: StoredVideo | null | undefined): void {
	const v = videos[id];
	if (!v?.retry || !stored) return;
	v.retry.alt ??= stored;
	if (stored.verweis !== v.retry.alt.verweis) v.retry = v.note = null;
}

/**
 * After a replacement that failed, the new video takes the place of the old one as soon as this window has removed that
 * (spec 5.3), for the second try or in „Speicher“. If the old one is gone otherwise, another window may have removed it
 * on purpose: then the new one is not stored unasked and counts like one that did not fit into a report without a
 * video. A first video that was not saved is stored once that may work again (`nochmal`). All this needs the report
 * open to change; until then the file waits.
 */
async function takeRetry(id: string): Promise<void> {
	if (current.removing || current.id !== id || !current.session) return;
	const stored = videoIn(current.stored);
	dropOutdatedRetry(id, stored);
	const v = videos[id];
	if (stored || !v) return;
	if (v.sitzung?.nochmal) {
		v.sitzung.nochmal = false;
		return retryVideo();
	}
	if (!v.retry) return;
	const { file, dauer, alt, voll } = v.retry;
	// The record keeps the info of its last video. Not the old one: another window stored one since, and removed it.
	if (v.entfernt && sameVideo(alt?.meta, current.stored?.video)) return takeVideo({ file, dauer }, true).catch(reportError);
	v.retry = null;
	onlyForSession(v, file, videoInfo({ file, dauer }), true, voll);
}

/** „Noch einmal versuchen“: a new video that was not saved once more; an old one stays until the new one is there. */
export async function retryVideo(): Promise<void> {
	const v = current.id ? videos[current.id] : undefined;
	if (v?.sitzung) await takeVideo({ file: v.sitzung.file, dauer: v.sitzung.meta.dauer }, v.sitzung.vonVorn).catch(reportError);
	else if (v?.retry) await takeVideo(v.retry, true).catch(reportError);
}

/** Removes the stored video of a report (spec 4.4); a copy of this window into it ends first. */
async function removeStored(id: string, { dropNew }: { dropNew: boolean }): Promise<'entfernt' | 'gesperrt'> {
	const db = app.db;
	if (!db) return 'gesperrt';
	current.removing = true;
	try {
		// The report may be closed here, so nobody has looked yet.
		dropOutdatedRetry(id, await storedVideo(id));
		// Its own broadcast comes before the file is deleted. Another one once the locks are free: a window that found the
		// copy lock held meanwhile looks again, and nothing else would tell it (spec 4.8, ruling R36).
		const removal = removeVideo(db, id, () => abortOwnCopies(id)).finally(() => broadcast({ kind: 'reports-geaendert' }));
		if ((await removal) === 'gesperrt') return 'gesperrt';
		const v = videoOf(id);
		v.entfernt = true;
		await syncFromStore(id);
		if (dropNew) Object.assign(v, { sitzung: null, note: null, retry: null });
	} finally {
		current.removing = false;
	}
	const taken = takeRetry(id);
	// Space is free again: try what could not be saved (spec 4.5).
	void retryAll();
	await taken;
	return 'entfernt';
}

/**
 * „Video entfernen“ in „Fahrt“: the report has no video afterwards, a new one that could not be saved included. If the
 * removal fails, that one and the message about it stay.
 */
export async function removeOpenVideo(): Promise<'entfernt' | 'gesperrt'> {
	const { id, session } = current;
	return id && session ? removeStored(id, { dropNew: true }) : 'gesperrt';
}

/** „Video entfernen“ in „Speicher“, for a report that may be open here. */
export const removeVideoOf = (id: string): Promise<'entfernt' | 'gesperrt'> => removeStored(id, { dropNew: false });

/** „Altes Video entfernen und noch einmal versuchen“ after a failed replacement (spec 5.3). False: the old one is still there. */
export async function retryWithoutOld(): Promise<boolean> {
	const { id } = current;
	if (!id || videoNote()?.art !== 'zurueck') return true;
	return (await removeVideoOf(id)) === 'entfernt';
}

/**
 * After a deletion that did not happen: an ended session is replaced by a fresh one from the store, unless the
 * report was left meanwhile. What it could not save was dropped for the deletion; it no longer counts as unsaved
 * (no strip, no prompt, no kept lock). A session that was not ended stays as it is. The broadcast tells a window
 * that found the locks held to look again, and the retry brings back the band about a full storage if another report
 * still needs it.
 */
async function reopenAfterEnd(id: string, ended: boolean): Promise<void> {
	if (!ended) return;
	markSaved(id);
	if (current.id === id) {
		reset();
		current.id = id;
		await attach(id, ++generation);
	} else settle(id);
	broadcast({ kind: 'reports-geaendert' });
	void retryAll();
}

/**
 * „Report löschen“ (spec 4.4): only in the window that has the report open. Once the deletion holds the
 * report lock, the session ends, so nothing writes the report back, and a copy of this window ends. If the
 * deletion is refused or fails after that, the input the session dropped is gone on purpose, and the report
 * opens again as stored; the error reaches the caller. The page stays usable meanwhile, so another report may be
 * open at the end.
 */
export async function deleteOpenReport(): Promise<'geloescht' | 'gesperrt'> {
	const db = app.db;
	const s = current.session;
	const id = current.id;
	if (!db || !s || !id) return 'gesperrt';
	let ended = false;
	const endFirst = async () => {
		if (!ended) {
			ended = true;
			await s.end();
		}
		await abortOwnCopies(id);
	};
	let result: 'geloescht' | 'gesperrt';
	try {
		result = await deleteReportFully(db, id, endFirst);
		// A cleanup holds the copy lock for a moment while it deletes a rest: one more try.
		if (result === 'gesperrt' && !(await copyRunningElsewhere(id))) result = await deleteReportFully(db, id, endFirst);
	} catch (error) {
		await reopenAfterEnd(id, ended);
		throw error;
	}
	if (result === 'gesperrt') {
		await reopenAfterEnd(id, ended);
		return 'gesperrt';
	}
	delete videos[id];
	// Another report may have opened meanwhile: that one stays as it is.
	if (current.id === id) {
		reset();
		generation++;
	}
	// The deletion was a write the storage took; what the session could not save is gone with the report.
	markSaved(id);
	releaseReportLock(id);
	void retryAll();
	return 'geloescht';
}
