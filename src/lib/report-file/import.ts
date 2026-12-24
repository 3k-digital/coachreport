import type { ReportData, ReportFile, ReportRecord, StillRecord } from '#lib/format/types.ts';
import { broadcast } from '#lib/storage/channel.ts';
import { copyLock, holdLock, holdsReportLock, reportLock } from '#lib/storage/locks.ts';
import { persistAfterCreate } from '#lib/storage/persistence.svelte.ts';
import { createIfAbsent, getReport, replaceReport } from '#lib/storage/reports.ts';
import { jpegBlob } from './read.ts';

export type ImportResult =
	| { status: 'angelegt'; id: string }
	| { status: 'konflikt'; vorhanden: ReportRecord; datei: ReportData; aelter: boolean }
	| { status: 'voll' };

export type ResolveResult =
	/** `warnDuration`: the replaced report kept the device's video, whose duration differs from the file's by more than 0.5 s (spec 8.4). */
	| { status: 'fertig'; id: string; warnDuration: boolean }
	| { status: 'gesperrt' }
	/** The report changed since the question showed (its counter moved): ask again with these data (spec 8.4). */
	| { status: 'erneut-fragen'; vorhanden: ReportRecord }
	| { status: 'voll' };

/** Difference in seconds above which the stills may stem from another video (spec 8.4). */
const DURATION_TOLERANCE = 0.5;

const isQuota = (error: unknown) => (error as { name?: string } | null)?.name === 'QuotaExceededError';

/** Runs a write; a full storage becomes `'voll'` (spec 8.5), any other error reaches the caller. */
async function orFull<T>(write: () => Promise<T>): Promise<T | { status: 'voll' }> {
	try {
		return await write();
	} catch (error) {
		if (isQuota(error)) return { status: 'voll' };
		throw error;
	}
}

/** A loaded report has no video on the device; the video info from the file stays as a search aid (spec 8.3). */
function recordOf(report: ReportData, kennung: string): ReportRecord {
	return { ...report, kennung, format: 1, videoVerweis: null, zaehler: 1 };
}

function stillsOf(f: ReportFile, kennung: string): StillRecord[] {
	return f.standbilder.map((s) => ({
		reportKennung: kennung, kennung: s.kennung, merkmal: s.merkmal, zeit: s.zeit, breite: s.breite, hoehe: s.hoehe, jpeg: jpegBlob(s.jpeg)
	}));
}

/**
 * Stores a checked report file (spec 8.4). An unknown ID is created without asking and without a lock
 * („anlegen, wenn nicht vorhanden“); if the report exists, also because another window was faster,
 * the result carries both versions for the question. `aelter`: the file was changed before the report
 * on the device.
 */
export async function importReport(db: IDBDatabase, f: ReportFile): Promise<ImportResult> {
	const id = f.report.kennung;
	for (;;) {
		const created = await orFull(() => createIfAbsent(db, recordOf(f.report, id), stillsOf(f, id)));
		if (typeof created === 'object') return created;
		if (created === 'angelegt') {
			persistAfterCreate(db);
			broadcast({ kind: 'reports-geaendert' });
			return { status: 'angelegt', id };
		}
		const vorhanden = await getReport(db, id);
		// Deleted in between: try to create it again.
		if (!vorhanden) continue;
		return { status: 'konflikt', vorhanden, datei: f.report, aelter: Date.parse(f.report.geaendert) < Date.parse(vorhanden.geaendert) };
	}
}

/** „Als Kopie anlegen“: a new ID, the still IDs stay (spec 8.4). */
async function asCopy(db: IDBDatabase, f: ReportFile): Promise<ResolveResult> {
	const id = crypto.randomUUID();
	const created = await orFull(() => createIfAbsent(db, recordOf(f.report, id), stillsOf(f, id)));
	if (typeof created === 'object') return created;
	if (created === 'vorhanden') throw new Error(`Kennung ${id} ist schon vergeben`);
	persistAfterCreate(db);
	broadcast({ kind: 'reports-geaendert' });
	return { status: 'fertig', id, warnDuration: false };
}

/**
 * „Ersetzen“ (spec 8.4, 4.8): takes the report lock only now and without waiting, then the copy lock, and
 * reads the report again. Has its counter moved away from `shownZaehler`, the one the question showed, it
 * changes nothing and gives `'erneut-fragen'` with the report as it is now; the counter, not „geändert“,
 * because a loaded report takes „geändert“ from its file. A video on the device stays with the device's
 * file name, size, duration and last position; the file's video info is dropped. A report that is gone is
 * created anew. `'gesperrt'` while the report is open in another window, a video is being copied into it,
 * or this window keeps it locked for unsaved inputs (whose later save would overwrite the loaded report).
 */
async function replace(db: IDBDatabase, f: ReportFile, shownZaehler: number): Promise<ResolveResult> {
	const id = f.report.kennung;
	if (holdsReportLock(id)) return { status: 'gesperrt' };
	const report = await holdLock(reportLock(id), { ifAvailable: true });
	if (!report) return { status: 'gesperrt' };
	try {
		const copy = await holdLock(copyLock(id), { ifAvailable: true });
		if (!copy) return { status: 'gesperrt' };
		try {
			const old = await getReport(db, id);
			if (old && old.zaehler !== shownZaehler) return { status: 'erneut-fragen', vorhanden: old };
			const next = recordOf(f.report, id);
			let warnDuration = false;
			if (old?.videoVerweis) {
				const fileDuration = f.report.video?.dauer;
				const deviceDuration = old.video?.dauer;
				warnDuration = fileDuration !== undefined && deviceDuration !== undefined && Math.abs(fileDuration - deviceDuration) > DURATION_TOLERANCE;
				next.videoVerweis = old.videoVerweis;
				next.video = old.video;
				next.videoposition = old.videoposition;
			}
			const done = await orFull(() => replaceReport(db, next, stillsOf(f, id)));
			if (done) return done;
			if (!old) persistAfterCreate(db);
			broadcast({ kind: 'reports-geaendert' });
			return { status: 'fertig', id, warnDuration };
		} finally {
			copy.release();
		}
	} finally {
		report.release();
	}
}

/**
 * Answers the question „Diesen Report gibt es schon“ (spec 8.4). `shownZaehler`: the counter of the report
 * the question showed; only „Ersetzen“ checks it, a copy leaves the report alone.
 */
export function resolveConflict(db: IDBDatabase, f: ReportFile, choice: 'kopie' | 'ersetzen', shownZaehler: number): Promise<ResolveResult> {
	return choice === 'kopie' ? asCopy(db, f) : replace(db, f, shownZaehler);
}
