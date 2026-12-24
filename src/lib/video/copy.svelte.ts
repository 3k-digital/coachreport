// Copying a video into the device storage in the background (spec 5.2) and replacing a report's video
// (spec 5.3), under the copy lock of the report, which this window holds for the whole copy (spec 4.8).
import type { VideoInfo } from '#lib/format/types.ts';
import { broadcast } from '#lib/storage/channel.ts';
import { cleanup } from '#lib/storage/cleanup.ts';
import { copyLock, isHeld } from '#lib/storage/locks.ts';
import { deleteVideo, writeVideo } from '#lib/storage/opfs.ts';
import { getReport } from '#lib/storage/reports.ts';
import { setVideoRefOrDiscard } from '#lib/storage/remove.ts';

/**
 * How a copy ended.
 * - `gespeichert`: the report points to the new video; an old one is deleted.
 * - `abgebrochen`: `abort()` came before the reference was set; the report is as before, the new file is gone.
 * - `zurueck-zum-alten`: the copy failed, for whatever reason, and the report keeps its old video (spec 5.3).
 * - `voll`: the copy failed with QuotaExceededError (while writing, or when entering the reference) and the
 *   report had no video: „Video passt nicht“ (spec 4.5). The new video plays from the chosen file for this
 *   session only (spec 5.2).
 * - `nur-sitzung`: the copy failed otherwise and the report had no video, or the report has no record
 *   (not saved yet, or deleted meanwhile; its file is a rest for the cleanup). The new video plays from
 *   the chosen file for this session only, and the message does not speak of space (spec 5.2).
 */
export type CopyResult = 'gespeichert' | 'nur-sitzung' | 'zurueck-zum-alten' | 'abgebrochen' | 'voll';

export type CopyJob = {
	/** 0..1, reactive. */
	readonly progress: number;
	/** The copy failed for want of space, also where the report keeps its old video. Known once `result` is. */
	readonly voll: boolean;
	/** Resolves once the copy lock is released; the cleanup that follows runs on without being awaited. */
	readonly result: Promise<CopyResult>;
	/** Stops the copy and resolves once this window has released the copy lock (removeVideo and deleteReportFully take it next). */
	abort(): Promise<void>;
};

/** Difference in seconds above which the stills may stem from another video (spec 5.3, 8.4). */
const DURATION_TOLERANCE = 0.5;

/** True if the new video's duration differs from the stored one by more than half a second (spec 5.3). */
export function durationMismatch(alt: number, neu: number): boolean {
	return Math.abs(alt - neu) > DURATION_TOLERANCE;
}

const isQuota = (error: unknown) => (error as { name?: string } | null)?.name === 'QuotaExceededError';

/** Reports this window copies into while it holds their copy lock, with the number of such copies. */
const ownCopies = new Map<string, number>();

function countOwn(id: string, by: 1 | -1): void {
	const n = (ownCopies.get(id) ?? 0) + by;
	if (n > 0) ownCopies.set(id, n);
	else ownCopies.delete(id);
}

/**
 * Waits for a Web Lock until granted or `signal` aborts (then rejects with AbortError). `release()`
 * resolves once the lock manager has let go, so a request made afterwards can get the lock.
 */
function acquire(name: string, signal: AbortSignal): Promise<{ release(): Promise<void> }> {
	return new Promise((resolve, reject) => {
		let free!: () => void;
		const done = navigator.locks.request(name, { signal }, () => {
			const held = new Promise<void>((r) => (free = r));
			resolve({
				release: () => {
					free();
					return done.then(() => {}, () => {});
				}
			});
			return held;
		});
		done.catch(reject);
	});
}

/** Copies of this window that have not released their copy lock yet, by report ID. */
const runningJobs = new Map<string, Set<Job>>();

/** How many there are. A new version waits for them (spec 9.5): its takeover reloads the window. */
export const copies = $state({ running: 0 });

/**
 * Aborts every copy of this window into the report and resolves once their copy locks are free. Pass it
 * as `abortCopy` to `removeVideo` and `deleteReportFully` where the page holds no job of its own (spec 4.4).
 */
export async function abortOwnCopies(reportId: string): Promise<void> {
	await Promise.all([...(runningJobs.get(reportId) ?? [])].map((job) => job.abort()));
}

/** Aborts every copy of this window, e.g. when it yields to another version (spec 10.4). */
export async function abortAllOwnCopies(): Promise<void> {
	await Promise.all([...runningJobs.keys()].map(abortOwnCopies));
}

class Job implements CopyJob {
	progress = $state(0);
	voll = false;
	readonly result: Promise<CopyResult>;
	#controller = new AbortController();
	#lockFree: Promise<void>;

	constructor(db: IDBDatabase, id: string, file: File, meta: VideoInfo) {
		let markFree!: () => void;
		this.#lockFree = new Promise<void>((r) => (markFree = r));
		this.result = this.#run(db, id, file, meta, markFree);
		const jobs = runningJobs.get(id) ?? new Set<Job>();
		runningJobs.set(id, jobs.add(this));
		copies.running++;
		void this.#lockFree.then(() => {
			copies.running--;
			jobs.delete(this);
			if (jobs.size === 0 && runningJobs.get(id) === jobs) runningJobs.delete(id);
		});
	}

	abort(): Promise<void> {
		this.#controller.abort();
		return this.#lockFree;
	}

	async #run(db: IDBDatabase, id: string, file: File, meta: VideoInfo, markFree: () => void): Promise<CopyResult> {
		const signal = this.#controller.signal;
		let outcome: CopyResult;
		try {
			const lock = await acquire(copyLock(id), signal);
			countOwn(id, 1);
			try {
				outcome = await this.#copy(db, id, file, meta, signal);
			} finally {
				countOwn(id, -1);
				await lock.release();
			}
		} catch (error) {
			// Only the lock request gets here: aborted while waiting, or no Web Locks at all.
			outcome = signal.aborted ? 'abgebrochen' : await this.#failed(db, id, error, signal);
		} finally {
			markFree();
		}
		// Every end of a copy, also without success, and only now that the copy lock is free: the overviews
		// follow, and a window that shows the report read-only for this copy looks again (spec 4.8).
		broadcast({ kind: 'reports-geaendert' });
		// After every finished or failed copy, and only now that the copy lock is free (spec 4.9).
		void cleanup(db).catch(() => {});
		return outcome;
	}

	/** Runs under the copy lock. */
	async #copy(db: IDBDatabase, id: string, file: File, meta: VideoInfo, signal: AbortSignal): Promise<CopyResult> {
		let name: string;
		try {
			name = await writeVideo(id, file, (p) => (this.progress = p), signal);
		} catch (error) {
			return this.#failed(db, id, error, signal);
		}
		if (signal.aborted) {
			// Aborted between the last byte and here: the file is not wanted; a failed delete leaves a rest.
			await deleteVideo(id, name).catch(() => {});
			return 'abgebrochen';
		}
		let old: string | null;
		try {
			old = (await getReport(db, id))?.videoVerweis ?? null;
			// The reference only now, after all bytes, the size check and the close (spec 4.1).
			if ((await setVideoRefOrDiscard(db, id, name, meta)) === 'report-fehlt') return 'nur-sitzung';
		} catch (error) {
			// Full: the new file is gone already (spec 4.5). Otherwise it is a rest for the cleanup.
			return this.#failed(db, id, error, signal);
		}
		// The old video goes only now (spec 5.3); a failed delete leaves a rest for the cleanup.
		if (old !== null && old !== name) await deleteVideo(id, old).catch(() => {});
		return 'gespeichert';
	}

	/** The result of a copy that did not get its reference set. Read under the copy lock where there is one. */
	async #failed(db: IDBDatabase, id: string, error: unknown, signal: AbortSignal): Promise<CopyResult> {
		if (signal.aborted) return 'abgebrochen';
		this.voll = isQuota(error);
		const hasOld = await getReport(db, id).then(
			(r) => (r?.videoVerweis ?? null) !== null,
			() => false
		);
		if (hasOld) return 'zurueck-zum-alten';
		return this.voll ? 'voll' : 'nur-sitzung';
	}
}

/**
 * Copies `file` into the report's folder in the background (spec 5.2). Holds `copyLock(reportId)` in this
 * window for the whole copy, waiting for it if needed; sets the reference only once the copy is complete
 * and verified, then deletes the old video (spec 4.1, 5.3); runs the cleanup after the lock is released
 * (spec 4.9). The report must already have its record (a new one is saved first), or the result is
 * `'nur-sitzung'`. A session open on the report has to take over the new `video` and `zaehler` after
 * `'gespeichert'`.
 */
export function startCopy(db: IDBDatabase, reportId: string, file: File, meta: VideoInfo): CopyJob {
	return new Job(db, reportId, file, meta);
}

/** Cleanup holds a report's copy lock for a moment while it deletes a rest; a second look after this filters that out. */
const CLEANUP_BLIP_MS = 100;

/**
 * True while another window copies a video into the report (spec 4.8): the report is read-only here.
 * A copy of this window gives false, so the copying window may open and change the report. A cleanup that
 * briefly holds the copy lock to delete a rest is told apart by a second look after `CLEANUP_BLIP_MS`;
 * only a lock that is held both times counts.
 */
export async function copyRunningElsewhere(reportId: string): Promise<boolean> {
	const name = copyLock(reportId);
	if (ownCopies.has(reportId) || !(await isHeld(name))) return false;
	await new Promise((resolve) => setTimeout(resolve, CLEANUP_BLIP_MS));
	return !ownCopies.has(reportId) && (await isHeld(name));
}
