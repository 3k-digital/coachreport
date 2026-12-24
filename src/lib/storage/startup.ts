import { openDb, request, transact } from './db.ts';
import { PROBE_LOCK } from './locks.ts';
import { probeOpfs } from './opfs.ts';

/**
 * `neuer`: the stored schema is newer than this code, which then reads and writes nothing (spec 10.3).
 * `anheben-gescheitert`: lifting the schema failed and the data stays as it was (spec 10.2).
 */
export type StartupResult =
	| { status: 'ok' }
	| { status: 'voll' }
	| { status: 'fehlt'; was: 'indexeddb' | 'opfs' | 'locks' }
	| { status: 'neuer' }
	| { status: 'anheben-gescheitert'; error: unknown };

const PROBE_KEY = '.startprobe';

const isQuota = (error: unknown) => error instanceof DOMException && error.name === 'QuotaExceededError';

/** Writes and deletes a key in `einstellungen`. A newer schema and a failed upgrade pass through as they are. */
async function probeIndexedDb(onBlocked?: () => void): Promise<StartupResult> {
	const missing: StartupResult = { status: 'fehlt', was: 'indexeddb' };
	if (typeof indexedDB === 'undefined') return missing;
	let opened;
	try {
		opened = await openDb({ onBlocked });
	} catch {
		return missing;
	}
	if (opened.status !== 'ok') return opened;
	const db = opened.db;
	try {
		await transact(db, 'einstellungen', 'readwrite', (tx) => request(tx.objectStore('einstellungen').put(true, PROBE_KEY)));
		await transact(db, 'einstellungen', 'readwrite', (tx) => request(tx.objectStore('einstellungen').delete(PROBE_KEY)));
		return { status: 'ok' };
	} catch (error) {
		return isQuota(error) ? { status: 'voll' } : missing;
	} finally {
		db.close();
	}
}

/** One probe at a time across windows, so two starting windows do not collide on reports/.startprobe. */
async function probeWorker(timeoutMs?: number): Promise<StartupResult> {
	if (typeof Worker === 'undefined' || typeof navigator.storage?.getDirectory !== 'function') {
		return { status: 'fehlt', was: 'opfs' };
	}
	return navigator.locks.request(PROBE_LOCK, async () => {
		try {
			// A worker that never answers would keep PROBE_LOCK for good; after the timeout OPFS counts as missing.
			await probeOpfs(timeoutMs);
			return { status: 'ok' } as const;
		} catch (error) {
			return isQuota(error) ? ({ status: 'voll' } as const) : ({ status: 'fehlt', was: 'opfs' } as const);
		}
	});
}

/**
 * Checks the hard requirements by function (spec 4.10): Web Locks, a write to IndexedDB and a write
 * to OPFS through a sync access handle in the worker. A full storage is `voll`, not a missing feature.
 * A newer schema or a failed upgrade ends the probe before OPFS is touched (spec 10.2, 10.3). `onBlocked`
 * hears that the upgrade waits for a connection of another window (spec 10.4).
 */
export async function checkStartup(opts: { onBlocked?: () => void; opfsTimeoutMs?: number } = {}): Promise<StartupResult> {
	if (typeof navigator === 'undefined' || !navigator.locks) return { status: 'fehlt', was: 'locks' };
	const idb = await probeIndexedDb(opts.onBlocked);
	if (idb.status !== 'ok' && idb.status !== 'voll') return idb;
	const opfs = await probeWorker(opts.opfsTimeoutMs);
	if (opfs.status === 'fehlt') return opfs;
	return idb.status === 'voll' || opfs.status === 'voll' ? { status: 'voll' } : { status: 'ok' };
}
