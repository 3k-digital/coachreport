import type { VideoInfo } from '#lib/format/types.ts';
import { testHooks } from '#lib/testing/hooks.ts';
import { broadcast } from './channel.ts';
import { transact } from './db.ts';
import { copyLock, holdLock, holdsReportLock, reportLock } from './locks.ts';
import { deleteFolder, deleteVideo } from './opfs.ts';
import { clearVideoRef, deleteReport, getReport, setVideoRef } from './reports.ts';

/**
 * Ends the copy of a video that runs in this window and resolves once it has stopped and its copy lock
 * is released (Task 16). Passing it says: this window may be copying into the report.
 */
export type AbortCopy = () => Promise<void>;

const isQuota = (error: unknown) => (error as { name?: string } | null)?.name === 'QuotaExceededError';

/**
 * Runs `fn` under the report lock and the copy lock of the report (spec 4.4, 4.8). A report lock this
 * window already holds is used and kept; otherwise it is taken without waiting for the run and given
 * back. Then a copy of this window is aborted (`abortCopy`), and the copy lock is taken without
 * waiting, so no copy writes into the folder meanwhile. A lock held elsewhere: `'gesperrt'`.
 */
async function underLocks<T>(id: string, abortCopy: AbortCopy | undefined, fn: () => Promise<T>): Promise<T | 'gesperrt'> {
	const own = holdsReportLock(id);
	const report = own ? null : await holdLock(reportLock(id), { ifAvailable: true });
	if (!own && !report) return 'gesperrt';
	try {
		if (abortCopy) await abortCopy();
		const copy = await holdLock(copyLock(id), { ifAvailable: true });
		if (!copy) return 'gesperrt';
		try {
			return await fn();
		} finally {
			copy.release();
		}
	} finally {
		report?.release();
	}
}

/** Test builds only: simulates a full IndexedDB for the first write (quotaOnNextRemoveWrite). */
function simulatedQuota(): void {
	if (import.meta.env.MODE === 'test' && testHooks.quotaOnNextRemoveWrite) {
		testHooks.quotaOnNextRemoveWrite = false;
		throw new DOMException('Simulated by quotaOnNextRemoveWrite', 'QuotaExceededError');
	}
}

/** A failed delete after the write leaves a rest that the cleanup removes (spec 4.4, 4.9). */
async function leaveToCleanup(remove: Promise<void>): Promise<void> {
	try {
		await remove;
	} catch {
		// The rest stays until the next cleanup.
	}
}

/** How often the write that follows the delete is tried again on a full IndexedDB. */
const RETRIES = 3;

/**
 * The write after the delete (spec 4.5). Chrome can go on counting the bytes of a rejected write, so the
 * freed space does not suffice until another readwrite transaction commits; the rejected write itself
 * aborts every time. So an empty one commits before each new try. Only QuotaExceededError is retried.
 */
async function writeAfterDelete(db: IDBDatabase, write: () => Promise<void>): Promise<void> {
	for (let retries = 0; ; retries++) {
		try {
			return await write();
		} catch (error) {
			if (!isQuota(error) || retries === RETRIES) throw error;
		}
		await transact(db, 'reports', 'readwrite', () => {});
	}
}

/**
 * „Video entfernen“ (spec 4.4): drops the reference, keeps the video info and the stills, then deletes the
 * file. Only if that write fails with QuotaExceededError the file goes first and the write follows
 * (spec 4.5); an error of that second write reaches the caller once the retries are used up, and the
 * cleanup resets the reference to the missing file. A report without a video, or none at all, counts as
 * done.
 */
export async function removeVideo(db: IDBDatabase, id: string, abortCopy?: AbortCopy): Promise<'entfernt' | 'gesperrt'> {
	return underLocks<'entfernt'>(id, abortCopy, async () => {
		const name = (await getReport(db, id))?.videoVerweis ?? null;
		if (name === null) return 'entfernt';
		try {
			simulatedQuota();
			await clearVideoRef(db, id, { onlyIf: name });
		} catch (error) {
			if (!isQuota(error)) throw error;
			await deleteVideo(id, name);
			await writeAfterDelete(db, () => clearVideoRef(db, id, { onlyIf: name }));
			broadcast({ kind: 'reports-geaendert' });
			return 'entfernt';
		}
		broadcast({ kind: 'reports-geaendert' });
		await leaveToCleanup(deleteVideo(id, name));
		return 'entfernt';
	});
}

/**
 * „Report löschen“ (spec 4.4): deletes report and stills in one transaction, then the report's whole
 * folder. Only if that write fails with QuotaExceededError the folder goes first and the write follows
 * (spec 4.5).
 */
export async function deleteReportFully(db: IDBDatabase, id: string, abortCopy?: AbortCopy): Promise<'geloescht' | 'gesperrt'> {
	return underLocks<'geloescht'>(id, abortCopy, async () => {
		try {
			simulatedQuota();
			await deleteReport(db, id);
		} catch (error) {
			if (!isQuota(error)) throw error;
			await deleteFolder(id, { recursive: true });
			await writeAfterDelete(db, () => deleteReport(db, id));
			broadcast({ kind: 'reports-geaendert' });
			return 'geloescht';
		}
		broadcast({ kind: 'reports-geaendert' });
		await leaveToCleanup(deleteFolder(id, { recursive: true }));
		return 'geloescht';
	});
}

/**
 * Enters a finished copy as the report's video (spec 4.8). If IndexedDB is full, the new file is deleted
 * at once so its space is free, and the QuotaExceededError reaches the caller (spec 4.5); an old video
 * stays the report's video (spec 5.3). The caller holds the copy lock. With `'report-fehlt'` the file is
 * a rest for the cleanup that follows every copy (spec 4.9).
 */
export async function setVideoRefOrDiscard(db: IDBDatabase, id: string, name: string, video: VideoInfo): Promise<'gesetzt' | 'report-fehlt'> {
	try {
		return await setVideoRef(db, id, name, video);
	} catch (error) {
		if (isQuota(error)) await leaveToCleanup(deleteVideo(id, name));
		throw error;
	}
}
