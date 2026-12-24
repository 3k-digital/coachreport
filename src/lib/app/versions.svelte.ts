// Offline, a new version and yielding to another one (spec 9.4, 9.5, 10.4). The service worker keeps the
// app of one version; a new one waits until „Jetzt aktualisieren“ or until every window is closed. A window
// whose version is replaced, by a new service worker or by a newer database schema, yields: it saves for at
// most two seconds, closes its connection, frees every lock and shows what it could not save.
import { config } from '#lib/config.ts';
import { retryAll, saveState, type UnsavedEntry } from '#lib/report/save-state.svelte.ts';
import { endParkedSessions, parkedUnsavedEntries, type ReportSession } from '#lib/report/session.svelte.ts';
import { closeReportLocks } from '#lib/storage/locks.ts';
import { abortAllOwnCopies } from '#lib/video/copy.svelte.ts';

/** The three states of the offline line at the top of the menu (spec 9.4; spec 2, 11.2). */
export type OfflineState = 'vorbereiten' | 'bereit' | 'nicht-verfuegbar';

export const versions = $state<{
	offlineState: OfflineState;
	/** A new version is installed and waits (spec 9.5). */
	updateWaiting: boolean;
	/** Set once the window yields; `unsaved` follows after the last attempt to save (spec 10.4). */
	yielded: { unsaved: UnsavedEntry[] | null } | null;
	/** Opening the database waits for another window for longer than `BLOCKED_NOTICE_MS` (spec 10.4). */
	blocked: boolean;
}>({ offlineState: 'vorbereiten', updateWaiting: false, yielded: null, blocked: false });

/** The app version as the pages show it; a test instance adds the commit. */
export const VERSION_LABEL = config.testinstanz ? `${config.appVersion}+${config.commit}` : config.appVersion;

/** How long a yielding window tries to save (spec 10.4). */
export const SAVE_BEFORE_YIELD_MS = 2000;
/** After this long a blocked upgrade says so (spec 10.4). */
export const BLOCKED_NOTICE_MS = 3000;

let registration: ServiceWorkerRegistration | null = null;
/** This window tapped „Jetzt aktualisieren“: the takeover reloads it instead of making it yield. */
let applying = false;
let watched: { db: IDBDatabase; session: () => ReportSession | null } | null = null;

/**
 * Registers the service worker and follows it: the offline line, a waiting version, and a takeover by
 * another version, which makes this window yield. Without service worker the app runs on (spec 4.10).
 */
export function watchServiceWorker(): void {
	if (import.meta.env.DEV || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
		versions.offlineState = 'nicht-verfuegbar';
		return;
	}
	const container = navigator.serviceWorker;
	// Only a window that was controlled by a version sees another one take over.
	let controlled = container.controller !== null;
	container.addEventListener('controllerchange', () => {
		if (applying) location.reload();
		else if (controlled) void yieldToOtherVersion();
		controlled = true;
	});
	container.register('/service-worker.js', { type: 'module', updateViaCache: 'none' }).then(follow, () => {
		versions.offlineState = 'nicht-verfuegbar';
	});
}

function follow(reg: ServiceWorkerRegistration): void {
	registration = reg;
	const refresh = () => {
		versions.offlineState = reg.active ? 'bereit' : reg.installing || reg.waiting ? 'vorbereiten' : 'nicht-verfuegbar';
		versions.updateWaiting = reg.active !== null && reg.waiting !== null;
	};
	const watch = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', refresh);
	watch(reg.installing);
	watch(reg.waiting);
	watch(reg.active);
	reg.addEventListener('updatefound', () => {
		watch(reg.installing);
		refresh();
	});
	refresh();
}

/** „Jetzt aktualisieren“ (spec 9.5): the waiting version takes over every window; this one reloads with it. */
export function applyUpdate(): void {
	const waiting = registration?.waiting;
	if (!waiting) return;
	applying = true;
	// A window the old version did not control sees no takeover; it reloads once the new one is active.
	waiting.addEventListener('statechange', () => {
		if (waiting.state === 'activated') location.reload();
	});
	waiting.postMessage({ kind: 'jetzt-aktualisieren' });
}

/**
 * Follows the database connection of this window: on `versionchange` the window yields (spec 10.4).
 * `session` gives the open report's session at that moment.
 */
export function watchVersionChanges(db: IDBDatabase, session: () => ReportSession | null): void {
	watched = { db, session };
	db.addEventListener('versionchange', () => {
		// Still saving: the yield closes the connection itself at the end of its save window.
		if (versions.yielded?.unsaved === null) return;
		// Already yielded: this connection must not hold up the other version's upgrade.
		if (versions.yielded) db.close();
		else void yieldToOtherVersion();
	});
}

/**
 * Yields to another version (spec 10.4): the page shows at once and takes no more input; saving runs for at
 * most `SAVE_BEFORE_YIELD_MS`, then the sessions end, the connection closes (a running transaction ends
 * first), every report lock is freed and a running copy aborts, which frees its lock. Every field that could
 * not be saved is listed on the page.
 */
export async function yieldToOtherVersion(): Promise<void> {
	if (versions.yielded) return;
	versions.yielded = { unsaved: null };
	// An open sheet is a modal dialog in the top layer: it would cover the page and make it inert.
	for (const dialog of document.querySelectorAll('dialog[open]')) (dialog as HTMLDialogElement).close();
	const session = watched?.session() ?? null;
	const saving = Promise.allSettled([session?.flush(), retryAll()]);
	await Promise.race([saving, new Promise((resolve) => setTimeout(resolve, SAVE_BEFORE_YIELD_MS))]);
	// What failed, and what a save that still runs at the deadline holds or has waiting behind it (spec 10.4);
	// one entry per field, the sessions' newer input winning.
	const unsaved = new Map([...saveState.unsaved].map(([key, entry]) => [key, { ...entry }]));
	for (const [key, entry] of [...parkedUnsavedEntries(), ...(session?.unsavedEntries() ?? [])]) unsaved.set(key, entry);
	versions.yielded.unsaved = [...unsaved.values()];
	void session?.end();
	void endParkedSessions();
	watched?.db.close();
	closeReportLocks();
	await abortAllOwnCopies();
}

let blockedTimer: ReturnType<typeof setTimeout> | undefined;

/** Opening the database waits for another window (`blocked`): the notice shows after three seconds. */
export function noteBlocked(): void {
	blockedTimer ??= setTimeout(() => (versions.blocked = true), BLOCKED_NOTICE_MS);
}

/** The way is free again: the notice goes, the start goes on by itself. */
export function clearBlocked(): void {
	clearTimeout(blockedTimer);
	blockedTimer = undefined;
	versions.blocked = false;
}
