import type { ReportRecord } from '#lib/format/types.ts';
import { testHooks } from '#lib/testing/hooks.ts';
import { broadcast } from './channel.ts';
import { copyLock, holdLock, PROBE_LOCK, reportLock } from './locks.ts';
import { deleteFolder, deleteVideo, getVideo, listEntries, type OpfsEntry } from './opfs.ts';
import { clearVideoRef, getReport, listReports } from './reports.ts';

/**
 * Pauses before the retries of a delete that failed because an old worker still held the file
 * (spec 4.9, ruling R12). After the last one the rest waits for the next cleanup run.
 */
export const RETRY_DELAYS = [500, 2000, 8000, 30000];

export type CleanupOptions = {
	retryDelays?: number[];
	/** Once aborted, cleanup starts no further delete, ends a running pause at once and returns (spec 10.4). */
	signal?: AbortSignal;
};

/** Errors that go away once the other holder lets go: an open handle, or a folder whose file is still held. */
const RETRYABLE = new Set(['NoModificationAllowedError', 'InvalidModificationError']);

/** Waits `ms`, or less if `signal` aborts first. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise<void>((resolve) => {
		if (signal?.aborted) return resolve();
		const done = () => {
			clearTimeout(timer);
			signal?.removeEventListener('abort', done);
			resolve();
		};
		const timer = setTimeout(done, ms);
		signal?.addEventListener('abort', done, { once: true });
	});
}

/** Nothing points to the entry: no report for the folder, or the report points to another file. */
function isRest(entry: OpfsEntry, report: ReportRecord | undefined): boolean {
	if (entry.name === null) return !report;
	return !report || report.videoVerweis !== entry.name;
}

/**
 * Deletes one rest under the copy lock of its report, taken without waiting. Busy lock: a copy runs
 * in another window and the entry stays. Otherwise the references are read again first, so a copy
 * that finished since the listing keeps its file.
 */
async function removeRest(db: IDBDatabase, entry: OpfsEntry): Promise<'erledigt' | 'nochmal'> {
	if (import.meta.env.MODE === 'test') await testHooks.beforeCleanupDelete?.();
	const lock = await holdLock(entry.reportId ? copyLock(entry.reportId) : PROBE_LOCK, { ifAvailable: true });
	if (!lock) return 'erledigt';
	try {
		if (!isRest(entry, await getReport(db, entry.reportId))) return 'erledigt';
		if (import.meta.env.MODE === 'test' && testHooks.failNextDelete) {
			testHooks.failNextDelete = false;
			throw new DOMException('Simulated by failNextDelete', 'NoModificationAllowedError');
		}
		if (entry.name === null) await deleteFolder(entry.reportId);
		else await deleteVideo(entry.reportId, entry.name);
		return 'erledigt';
	} catch (error) {
		// Retryable errors come back below; any other one leaves the entry for the next cleanup run.
		return error instanceof DOMException && RETRYABLE.has(error.name) ? 'nochmal' : 'erledigt';
	} finally {
		lock.release();
	}
}

/**
 * The report points to a file that is missing: drop the reference, but only under the report lock
 * taken without waiting, and after reading report and folder again. The video info stays, so the
 * report shows "Video fehlt" (spec 4.9).
 */
async function resetMissing(db: IDBDatabase, id: string, name: string): Promise<boolean> {
	const lock = await holdLock(reportLock(id), { ifAvailable: true });
	if (!lock) return false;
	try {
		if ((await getReport(db, id))?.videoVerweis !== name) return false;
		if (await getVideo(id, name)) return false;
		await clearVideoRef(db, id, { onlyIf: name });
		return true;
	} catch {
		return false;
	} finally {
		lock.release();
	}
}

/**
 * Removes every file and folder under reports/ that no report points to, and drops references to
 * missing files (spec 4.9). Runs at start and after every finished or failed copy. Deletes that fail
 * while another worker still holds the file are retried after `retryDelays`; the promise resolves
 * once all retries are done, which can take about 40 s in production, or at once after `signal` aborts.
 */
export async function cleanup(db: IDBDatabase, opts: CleanupOptions = {}): Promise<void> {
	const { signal } = opts;
	if (signal?.aborted) return;
	const [entries, reports] = await Promise.all([listEntries(), listReports(db)]);
	const byId = new Map(reports.map((r) => [r.kennung, r]));

	// Files before folders: a folder can only go once it is empty.
	const rests = entries
		.filter((e) => isRest(e, byId.get(e.reportId)))
		.sort((a, b) => Number(a.name === null) - Number(b.name === null));
	let pending: OpfsEntry[] = [];
	for (const entry of rests) {
		if (signal?.aborted) return;
		if ((await removeRest(db, entry)) === 'nochmal') pending.push(entry);
	}

	let changed = false;
	for (const r of reports) {
		if (signal?.aborted) break;
		const name = r.videoVerweis;
		if (name !== null && !entries.some((e) => e.reportId === r.kennung && e.name === name)) {
			if (await resetMissing(db, r.kennung, name)) changed = true;
		}
	}
	if (changed) broadcast({ kind: 'reports-geaendert' });

	for (const delay of opts.retryDelays ?? RETRY_DELAYS) {
		if (pending.length === 0) break;
		await sleep(delay, signal);
		const next: OpfsEntry[] = [];
		for (const entry of pending) {
			if (signal?.aborted) return;
			if ((await removeRest(db, entry)) === 'nochmal') next.push(entry);
		}
		pending = next;
	}
}
