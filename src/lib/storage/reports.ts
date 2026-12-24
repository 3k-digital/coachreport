import type { ReportData, ReportRecord, StillRecord, VideoInfo } from '#lib/format/types.ts';
import { testHooks } from '#lib/testing/hooks.ts';
import { request, transact } from './db.ts';

const BOTH = ['reports', 'standbilder'];

/** Adds the stills inside the caller's transaction. Test builds: fails once before the still at `failStillWriteAt`. */
function addStills(tx: IDBTransaction, stills: StillRecord[]): void {
	const store = tx.objectStore('standbilder');
	stills.forEach((s, i) => {
		if (import.meta.env.MODE === 'test' && testHooks.failStillWriteAt === i) {
			testHooks.failStillWriteAt = undefined;
			throw new DOMException('Simulated by failStillWriteAt', 'UnknownError');
		}
		store.add(s);
	});
}

export async function getReport(db: IDBDatabase, id: string): Promise<ReportRecord | undefined> {
	return transact(db, 'reports', 'readonly', (tx) => request(tx.objectStore('reports').get(id)));
}

export function listReports(db: IDBDatabase): Promise<ReportRecord[]> {
	return transact(db, 'reports', 'readonly', (tx) => request(tx.objectStore('reports').getAll()));
}

export function createIfAbsent(db: IDBDatabase, r: ReportRecord, stills: StillRecord[]): Promise<'angelegt' | 'vorhanden'> {
	return transact(db, BOTH, 'readwrite', async (tx) => {
		const reports = tx.objectStore('reports');
		if ((await request(reports.getKey(r.kennung))) !== undefined) return 'vorhanden';
		reports.add(r);
		addStills(tx, stills);
		return 'angelegt';
	});
}

/**
 * Counts every save; `geaendert` changes only when the caller reports a real edit (`touch`).
 * `video` and `videoVerweis` stay as stored: only `setVideoRef` and `clearVideoRef` change that pair.
 * A report that is not stored yet takes `video` from the caller and has no video reference.
 */
export function saveReport(db: IDBDatabase, r: ReportData, opts: { touch?: boolean } = {}): Promise<ReportRecord> {
	if (import.meta.env.MODE === 'test' && testHooks.blockSaves) {
		return Promise.reject(new DOMException('Simulated by blockSaves', 'UnknownError'));
	}
	if (import.meta.env.MODE === 'test' && testHooks.holdSaves) return new Promise(() => {});
	return transact(db, 'reports', 'readwrite', async (tx) => {
		const store = tx.objectStore('reports');
		const old = (await request(store.get(r.kennung))) as ReportRecord | undefined;
		const next: ReportRecord = {
			...r,
			geaendert: opts.touch ? new Date().toISOString() : r.geaendert,
			format: 1,
			video: old ? old.video : r.video,
			videoVerweis: old?.videoVerweis ?? null,
			zaehler: (old?.zaehler ?? 0) + 1
		};
		store.put(next);
		return next;
	});
}

/**
 * Reads the report in the same transaction, so a deleted report never comes back (spec 4.8).
 * Counts as a save of the report (spec 4.2). A session open in the same window has to take the
 * new `zaehler` over, or it will see its report as changed by another window.
 */
export function setVideoRef(db: IDBDatabase, id: string, name: string, video: VideoInfo): Promise<'gesetzt' | 'report-fehlt'> {
	return transact(db, 'reports', 'readwrite', async (tx) => {
		const store = tx.objectStore('reports');
		const old = (await request(store.get(id))) as ReportRecord | undefined;
		if (!old) return 'report-fehlt';
		store.put({ ...old, videoVerweis: name, video, zaehler: old.zaehler + 1 });
		return 'gesetzt';
	});
}

/**
 * Drops the video reference and keeps the video info, so the report shows "Video fehlt: ‹Dateiname›,
 * ‹Dauer›" and a new video is checked against that duration (spec 4.4, 5.3). `onlyIf` clears only
 * while the report still points to that file (cleanup of a missing file, spec 4.9). A write counts as
 * a save of the report (spec 4.2).
 */
export function clearVideoRef(db: IDBDatabase, id: string, opts: { onlyIf?: string } = {}): Promise<void> {
	return transact(db, 'reports', 'readwrite', async (tx) => {
		const store = tx.objectStore('reports');
		const old = (await request(store.get(id))) as ReportRecord | undefined;
		if (!old || (opts.onlyIf !== undefined && old.videoVerweis !== opts.onlyIf)) return;
		store.put({ ...old, videoVerweis: null, zaehler: old.zaehler + 1 });
	});
}

async function deleteStillsOf(tx: IDBTransaction, id: string): Promise<void> {
	const store = tx.objectStore('standbilder');
	const keys = await request(store.index('reportKennung').getAllKeys(id));
	for (const key of keys) store.delete(key);
}

export function deleteReport(db: IDBDatabase, id: string): Promise<void> {
	return transact(db, BOTH, 'readwrite', async (tx) => {
		tx.objectStore('reports').delete(id);
		await deleteStillsOf(tx, id);
	});
}

/**
 * Report and stills in one transaction (spec 8.3); an error leaves the old state. The counter goes on
 * from the stored one (1 if there is none), whatever `r.zaehler` says (spec 4.2, 8.4).
 */
export function replaceReport(db: IDBDatabase, r: ReportRecord, stills: StillRecord[]): Promise<void> {
	return transact(db, BOTH, 'readwrite', async (tx) => {
		const reports = tx.objectStore('reports');
		const old = (await request(reports.get(r.kennung))) as ReportRecord | undefined;
		await deleteStillsOf(tx, r.kennung);
		reports.put({ ...r, zaehler: (old?.zaehler ?? 0) + 1 });
		addStills(tx, stills);
	});
}
