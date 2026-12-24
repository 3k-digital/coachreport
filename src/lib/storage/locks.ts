/** Held by the window that has the report open (spec 4.8). */
export const reportLock = (id: string) => 'report:' + id;

/** Held by the window that copies a video into the report's folder, for the whole copy (spec 4.8). */
export const copyLock = (id: string) => 'kopie:' + id;

/** Serialises the startup probe across windows; cleanup takes it before deleting a loose file in reports/. */
export const PROBE_LOCK = 'startprobe';

export type HeldLock = { release(): void };

/**
 * Acquires a Web Lock and keeps it until `release()`. With `ifAvailable` it does not wait and
 * resolves with `null` if the lock is taken. A `signal` ends a wait that has not been granted yet; it
 * rejects with the signal's reason.
 */
export function holdLock(name: string, opts: { ifAvailable?: boolean; signal?: AbortSignal } = {}): Promise<HeldLock | null> {
	// The Web Locks API refuses a signal together with `ifAvailable`.
	const options: LockOptions = opts.signal ? { signal: opts.signal } : { ifAvailable: opts.ifAvailable ?? false };
	return new Promise((resolve, reject) => {
		navigator.locks
			.request(name, options, (lock) => {
				if (!lock) {
					resolve(null);
					return;
				}
				return new Promise<void>((release) => resolve({ release: () => release() }));
			})
			.catch(reject);
	});
}

/** Report locks this window holds, by report ID: one register for the sessions and the pages. */
const reportLocks = new Map<string, HeldLock>();
const acquiring = new Map<string, Promise<boolean>>();
/** The window yielded to another version (spec 10.4): it holds no report lock from then on. */
let closed = false;

/**
 * True once this window holds the report lock: kept if it already does, otherwise taken without
 * waiting (spec 4.8). False if another window holds it.
 */
export function acquireReportLock(id: string): Promise<boolean> {
	if (closed) return Promise.resolve(false);
	if (reportLocks.has(id)) return Promise.resolve(true);
	let pending = acquiring.get(id);
	if (!pending) {
		pending = holdLock(reportLock(id), { ifAvailable: true })
			.then((lock) => {
				// Granted after the window let go of its locks: given back at once.
				if (lock && closed) lock.release();
				else if (lock) reportLocks.set(id, lock);
				return lock !== null && !closed;
			})
			.finally(() => acquiring.delete(id));
		acquiring.set(id, pending);
	}
	return pending;
}

/**
 * Waits in the lock's queue until the report lock is free and keeps it (spec 4.8, ticket 93): a window that
 * shows the report read-only becomes editable once the other window lets go. False if the signal ended the
 * wait or the window yielded meanwhile.
 */
export async function waitForReportLock(id: string, signal: AbortSignal): Promise<boolean> {
	if (closed || signal.aborted) return false;
	if (reportLocks.has(id)) return true;
	const lock = await holdLock(reportLock(id), { signal }).catch(() => null);
	if (!lock) return false;
	if (closed || signal.aborted || reportLocks.has(id)) {
		// Granted at the moment the wait ended, or taken twice: the extra hold goes back at once.
		lock.release();
		return !closed && !signal.aborted;
	}
	reportLocks.set(id, lock);
	return true;
}

/** Lets go of the report lock if this window holds it. */
export function releaseReportLock(id: string): void {
	reportLocks.get(id)?.release();
	reportLocks.delete(id);
}

/** Lets go of every report lock for good, also of one still being granted (spec 10.4, the window yields). */
export function closeReportLocks(): void {
	closed = true;
	for (const id of [...reportLocks.keys()]) releaseReportLock(id);
}

export function holdsReportLock(id: string): boolean {
	return reportLocks.has(id);
}

/** IDs of the reports whose lock this window holds. */
export function heldReportLocks(): string[] {
	return [...reportLocks.keys()];
}

/** True if any window or worker of this origin holds the lock. */
export async function isHeld(name: string): Promise<boolean> {
	const state = await navigator.locks.query();
	return (state.held ?? []).some((lock) => lock.name === name);
}
