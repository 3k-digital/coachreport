// The start of the app (spec 4.7, 4.9, 4.10, 10.2 to 10.4): probe, open the database, then the cleanup and
// the question for persistent storage in the background. The pages wait only for the open database. A connection that
// the browser loses later is opened again here.
import { markSaved, onRetry, retryAll, saveState } from '#lib/report/save-state.svelte.ts';
import type { ReportSession } from '#lib/report/session.svelte.ts';
import { clearBlocked, noteBlocked, versions, watchVersionChanges, yieldToOtherVersion } from './versions.svelte.ts';
import { broadcast } from '#lib/storage/channel.ts';
import { cleanup } from '#lib/storage/cleanup.ts';
import { DB_UPGRADES, isClosed, onLostConnection, openDb, request, transact, type OpenResult } from '#lib/storage/db.ts';
import { persistAtStart } from '#lib/storage/persistence.svelte.ts';
import { checkStartup, type StartupResult } from '#lib/storage/startup.ts';

/**
 * `hinweisseite`: a hard requirement is missing (spec 4.10); `weigerung`: the data is newer than this code
 * (spec 10.3); `anheben-gescheitert`: lifting the data failed (spec 10.2).
 */
export type StartPage = 'bereit' | 'hinweisseite' | 'weigerung' | 'anheben-gescheitert';

export type Missing = Extract<StartupResult, { status: 'fehlt' }>['was'];

export const app = $state<{
	/** Null while the start runs. */
	page: StartPage | null;
	/** The connection of this window, from `bereit` until another version takes over (spec 10.4). */
	db: IDBDatabase | null;
	/** What the notice page names. */
	missing: Missing | null;
	/** Why lifting the data failed, for the error page (a full storage adds a sentence, ticket 87). */
	upgradeError: unknown;
}>({ page: null, db: null, missing: null, upgradeError: null });

/**
 * The probe result and the background cleanup of the last start, for the test API: `cleanup` settles once
 * the cleanup has ended (at once without one) and rejects with its error, if any.
 */
export const startup: { result: StartupResult | null; cleanup: Promise<void> } = { result: null, cleanup: Promise.resolve() };

/** Owner of the retry while the start found the storage full; it has no inputs of its own. */
const FULL_AT_START = 'start';
const PROBE_KEY = '.freigabeprobe';

/** Writes and deletes a key, as the start probe does; rejects with QuotaExceededError while full. */
async function probeWrite(db: IDBDatabase): Promise<void> {
	await transact(db, 'einstellungen', 'readwrite', (tx) => request(tx.objectStore('einstellungen').put(true, PROBE_KEY)));
	await transact(db, 'einstellungen', 'readwrite', (tx) => request(tx.objectStore('einstellungen').delete(PROBE_KEY)));
}

/**
 * The storage was full at the start (spec 4.10): the band shows, and every „Freigeben“ tries a write.
 * The first one that succeeds takes the band away, as a successful save does (spec 4.5).
 */
function watchFullAtStart(db: IDBDatabase): void {
	saveState.full = true;
	const stop = onRetry(async () => {
		await probeWrite(db);
		stop();
		markSaved(FULL_AT_START);
	});
}

const countReports = (db: IDBDatabase) => transact(db, 'reports', 'readonly', (tx) => request(tx.objectStore('reports').count()));

/** Asks for persistent storage when there is something to protect (spec 4.7); a soft help that stays silent. */
async function askPersistence(db: IDBDatabase): Promise<void> {
	try {
		await persistAtStart(db, (await countReports(db)) > 0);
	} catch {
		// Nothing to show: persistent storage is a soft requirement (spec 4.10).
	}
}

/** The connections this window had. Sessions, copies and the cleanup go on with the one they know, however old. */
const own = new WeakSet<IDBDatabase>();
let sessionNow: () => ReportSession | null = () => null;
/** Once another version wants to lift the database, the cleanup of the start stops (spec 10.4). */
const stop = new AbortController();
let connectedAt = 0;
/** One that is lost so soon after it opened gets no other by itself, or that could go on for ever. */
const STEADY_MS = 1000;
/** A save waits this long for a new connection; the browser may never answer. If it does later, that counts, too. */
const REOPEN_MS = 2000;
let reopening: Promise<IDBDatabase | null> | null = null;
/** „Neu laden“ is at work. */
let trying = false;
/** The person has deleted the data of the app meanwhile. */
let deleted = false;

/** The connection of this window from now on. `session` gives the open report's session. */
export function connect(db: IDBDatabase, session: () => ReportSession | null): void {
	own.add(db);
	sessionNow = session;
	deleted = false;
	connectedAt = performance.now();
	watchVersionChanges(db, session);
	// Not after `db.close()`: only the browser itself ends a connection this way.
	db.addEventListener('close', () => {
		if (performance.now() - connectedAt > STEADY_MS) void reopen(db);
	});
	app.db = db;
}

async function openAgain(): Promise<IDBDatabase | null> {
	let opened: OpenResult;
	// A database that has to be made anew: what the person has deleted must not come back out of this window.
	const upgrades = DB_UPGRADES.with(0, () => {
		deleted = true;
		throw new DOMException('The data of the app are gone', 'NotFoundError');
	});
	try {
		opened = await openDb({ upgrades, onVersionChange: () => stop.abort() });
	} catch {
		if (deleted) location.replace('/');
		return null;
	}
	// Another window lifted the database, and without a connection this one did not hear of it (spec 10.4).
	if (opened.status === 'neuer') void yieldToOtherVersion();
	if (opened.status !== 'ok') return null;
	if (versions.yielded) {
		opened.db.close();
		return null;
	}
	const steady = performance.now() - connectedAt > STEADY_MS;
	connect(opened.db, sessionNow);
	if (steady && !trying) {
		void retryAll();
		// What could not be read shows now.
		broadcast({ kind: 'reports-geaendert' });
	}
	return opened.db;
}

/**
 * The connection that takes the place of `lost`, one of this window (spec 4.5): iOS can lose it while the app is in the
 * background. The report locks do not hang on it, so nobody else has written the open report meanwhile. A window that
 * yields gets none, it would stand in the way of the other version.
 */
async function reopen(lost: IDBDatabase): Promise<IDBDatabase | null> {
	if (!own.has(lost) || versions.yielded || deleted) return null;
	// The one after it may be lost, too: every change to another app can cost one.
	if (app.db && app.db !== lost && !isClosed(app.db)) return app.db;
	reopening ??= openAgain().finally(() => (reopening = null));
	return Promise.race([reopening, new Promise<null>((resolve) => setTimeout(resolve, REOPEN_MS, null))]);
}
onLostConnection(reopen);

/**
 * „Neu laden“ where the database gives or takes nothing: opens it once more, saves what waits and reads. The page loads
 * anew only if that fails; with input that would be lost the browser asks first.
 */
export async function openOrReload(): Promise<void> {
	if (trying) return;
	trying = true;
	try {
		app.db?.close();
		const db = app.db && (await reopen(app.db));
		if (db) {
			await retryAll();
			const read = await countReports(db).then(() => true, () => false);
			if (read && !saveState.failed) return broadcast({ kind: 'reports-geaendert' });
		}
	} finally {
		trying = false;
	}
	location.reload();
}

async function run(session: () => ReportSession | null): Promise<StartPage> {
	// A schema raise that waits for another window says so after three seconds (spec 10.4).
	const result = await checkStartup({ onBlocked: noteBlocked })
		.catch((): StartupResult => ({ status: 'fehlt', was: 'indexeddb' }))
		.finally(clearBlocked);
	startup.result = result;
	if (result.status === 'fehlt') {
		app.missing = result.was;
		return 'hinweisseite';
	}
	if (result.status === 'neuer') return 'weigerung';
	if (result.status === 'anheben-gescheitert') {
		app.upgradeError = result.error;
		return 'anheben-gescheitert';
	}

	// Another window with a new schema version: the cleanup stops at once; the window yields, which closes
	// the connection after saving (spec 10.4, versions.svelte.ts).
	let opened;
	try {
		opened = await openDb({ onBlocked: noteBlocked, onVersionChange: () => stop.abort() }).finally(clearBlocked);
	} catch {
		// The database cannot be created on the very first start (ticket 87).
		app.missing = 'indexeddb';
		return 'hinweisseite';
	}
	if (opened.status === 'neuer') return 'weigerung';
	if (opened.status === 'anheben-gescheitert') {
		app.upgradeError = opened.error;
		return 'anheben-gescheitert';
	}
	const db = opened.db;
	// The window yielded while the database opened (a takeover by another version): it closes the connection
	// at once and starts no cleanup.
	if (versions.yielded) {
		db.close();
		return 'bereit';
	}
	connect(db, session);
	if (result.status === 'voll') watchFullAtStart(db);

	// Not awaited: with retries the cleanup takes about 40 s (ruling R12).
	startup.cleanup = cleanup(db, { signal: stop.signal }).catch((error) => {
		// A read on the connection closed for the other version fails; the next start cleans up.
		if (!stop.signal.aborted && !versions.yielded) throw error;
	});
	startup.cleanup.catch(() => {});
	void askPersistence(db);
	return 'bereit';
}

/**
 * Runs the start: `checkStartup`, `openDb`, then `cleanup` and `requestPersistence` (once a report exists)
 * in the background. Resolves with the page to show as soon as the database is open; `app.page` follows.
 * `session` gives the open report's session, which saves once more if the window yields (spec 10.4).
 */
export async function startApp(session: () => ReportSession | null): Promise<StartPage> {
	const page = await run(session);
	app.page = page;
	return page;
}
