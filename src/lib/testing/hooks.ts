// Test hooks and the Playwright API `window.__coachreport`. Everything here is active only when
// `import.meta.env.MODE === 'test'` (`bun run build:test`); in other builds the checks fold to false
// and the bundler drops this module.
import type { Feedback } from '#lib/config-env.ts';
import type { Catalog, ReportRecord } from '#lib/format/types.ts';
import type { StartupResult } from '#lib/storage/startup.ts';

export type TestHooks = {
	/** Awaited by cleanup after it found a rest and before it takes the copy lock to delete it. */
	beforeCleanupDelete?: () => Promise<void>;
	/** The next cleanup delete fails once with NoModificationAllowedError. */
	failNextDelete?: boolean;
	/** The next first write of removeVideo or deleteReportFully fails once with QuotaExceededError. */
	quotaOnNextRemoveWrite?: boolean;
	/** writeVideo pauses after this many bytes until `releaseCopy()` or an abort. */
	pauseCopyAt?: number;
	/** The next createIfAbsent or replaceReport fails once before adding the still at this index (0-based); its transaction aborts. */
	failStillWriteAt?: number;
	/** „Fahrt“ asks before taking a video from this size instead of 1 GB (spec 5.1). */
	largeVideoBytes?: number;
	/** openDb lifts to one schema version more, with an empty step (spec 10.4: a newer version upgrades). */
	raiseSchema?: boolean;
	/** As `raiseSchema`, but the extra step throws; `'quota'` throws QuotaExceededError (spec 10.2, ticket 87). */
	failUpgrade?: boolean | 'quota';
	/** Every saveReport fails, so inputs stay unsaved (spec 10.4). */
	blockSaves?: boolean;
	/** Every saveReport waits and never ends, as a save that hangs (spec 10.4). */
	holdSaves?: boolean;
	/** Switches the feedback button on in the test build (which is a test instance, so it has none). */
	feedback?: Feedback;
};

const STORAGE_KEY = 'coachreport-test-hooks';

/**
 * Plain values are kept in sessionStorage (test builds only), so a hook set before `page.reload()`
 * reaches the startup cleanup of the reloaded page. Functions stay in memory.
 */
function loadHooks(): TestHooks {
	if (typeof sessionStorage === 'undefined') return {};
	const values = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') as TestHooks;
	return new Proxy(values, {
		set(target, key, value) {
			Reflect.set(target, key, value);
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(target));
			return true;
		}
	});
}

export const testHooks: TestHooks = import.meta.env.MODE === 'test' ? loadHooks() : {};

let releasePaused: (() => void) | null = null;

/** Called by writeVideo when the worker paused at `pauseCopyAt`; resolves on `releaseCopy()`. */
export function pausedCopy(): Promise<void> {
	return new Promise((resolve) => (releasePaused = resolve));
}

type Storage = {
	reports: typeof import('#lib/storage/reports.ts');
	opfs: typeof import('#lib/storage/opfs.ts');
	cleanup: typeof import('#lib/storage/cleanup.ts');
	locks: typeof import('#lib/storage/locks.ts');
	startup: typeof import('#lib/storage/startup.ts');
	channel: typeof import('#lib/storage/channel.ts');
	stills: typeof import('#lib/storage/stills.ts');
	remove: typeof import('#lib/storage/remove.ts');
	session: typeof import('#lib/report/session.svelte.ts');
	current: typeof import('#lib/report/current.svelte.ts');
	saveState: typeof import('#lib/report/save-state.svelte.ts');
	write: typeof import('#lib/report-file/write.ts');
	read: typeof import('#lib/report-file/read.ts');
	importer: typeof import('#lib/report-file/import.ts');
	accept: typeof import('#lib/video/accept.ts');
	frame: typeof import('#lib/video/frame.ts');
	still: typeof import('#lib/video/still.ts');
	copy: typeof import('#lib/video/copy.svelte.ts');
	nav: typeof import('#lib/app/nav.svelte.ts');
};

export type TestApi = {
	hooks: TestHooks;
	/** Resolves with the startup probe result once the startup cleanup has finished. */
	started: Promise<StartupResult>;
	/** Free slots for state a test keeps in the page between `evaluate` calls. */
	scratch: Record<string, unknown>;
	/** One shared connection per page. */
	db(): Promise<IDBDatabase>;
	/** The catalog of the instance; `testRecord` carries the catalog of the fixtures. */
	catalog: Catalog;
	testRecord(id: string, over?: Partial<ReportRecord>): ReportRecord;
	copyPaused(): boolean;
	releaseCopy(): void;
	createIfAbsent: Storage['reports']['createIfAbsent'];
	getReport: Storage['reports']['getReport'];
	listReports: Storage['reports']['listReports'];
	setVideoRef: Storage['reports']['setVideoRef'];
	clearVideoRef: Storage['reports']['clearVideoRef'];
	deleteReport: Storage['reports']['deleteReport'];
	writeVideo: Storage['opfs']['writeVideo'];
	getVideo: Storage['opfs']['getVideo'];
	deleteVideo: Storage['opfs']['deleteVideo'];
	listEntries: Storage['opfs']['listEntries'];
	cleanup: Storage['cleanup']['cleanup'];
	holdLock: Storage['locks']['holdLock'];
	isHeld: Storage['locks']['isHeld'];
	reportLock: Storage['locks']['reportLock'];
	copyLock: Storage['locks']['copyLock'];
	acquireReportLock: Storage['locks']['acquireReportLock'];
	releaseReportLock: Storage['locks']['releaseReportLock'];
	holdsReportLock: Storage['locks']['holdsReportLock'];
	addStill: Storage['stills']['addStill'];
	listStills: Storage['stills']['listStills'];
	removeVideo: Storage['remove']['removeVideo'];
	deleteReportFully: Storage['remove']['deleteReportFully'];
	setVideoRefOrDiscard: Storage['remove']['setVideoRefOrDiscard'];
	ReportSession: Storage['session']['ReportSession'];
	/** The open report; a test turns it read-only under an open sheet. */
	current: Storage['current']['current'];
	saveState: Storage['saveState']['saveState'];
	retryAll: Storage['saveState']['retryAll'];
	checkStartup: Storage['startup']['checkStartup'];
	broadcast: Storage['channel']['broadcast'];
	onBroadcast: Storage['channel']['onBroadcast'];
	createReportFile: Storage['write']['createReportFile'];
	readReportFile: Storage['read']['readReportFile'];
	decodeJpeg: Storage['read']['decodeJpeg'];
	importReport: Storage['importer']['importReport'];
	resolveConflict: Storage['importer']['resolveConflict'];
	probeVideo: Storage['accept']['probeVideo'];
	measureFrameDuration: Storage['frame']['measureFrameDuration'];
	stepFrame: Storage['frame']['stepFrame'];
	seekSeconds: Storage['frame']['seekSeconds'];
	frameReady: Storage['frame']['frameReady'];
	captureStill: Storage['still']['captureStill'];
	canJumpTo: Storage['frame']['canJumpTo'];
	startCopy: Storage['copy']['startCopy'];
	copyRunningElsewhere: Storage['copy']['copyRunningElsewhere'];
	durationMismatch: Storage['copy']['durationMismatch'];
	/** The way between pages and back to the start page (spec 2, 8.4), and the sheets. */
	nav: Pick<Storage['nav'], 'go' | 'goStart' | 'openSheet' | 'closeSheet'>;
};

declare global {
	interface Window {
		__coachreport: TestApi;
	}
}

/** Sets `window.__coachreport` in test builds; does nothing otherwise. */
export async function exposeTestApi(started: Promise<StartupResult>): Promise<void> {
	if (import.meta.env.MODE === 'test') {
		const [dbModule, reports, opfs, cleanup, locks, startup, channel, fixtures, stills, remove, session, saveState, write, read, importer, accept, frame, still, copy, nav, katalog, current] = await Promise.all([
			import('#lib/storage/db.ts'),
			import('#lib/storage/reports.ts'),
			import('#lib/storage/opfs.ts'),
			import('#lib/storage/cleanup.ts'),
			import('#lib/storage/locks.ts'),
			import('#lib/storage/startup.ts'),
			import('#lib/storage/channel.ts'),
			import('#lib/rules.fixtures.ts'),
			import('#lib/storage/stills.ts'),
			import('#lib/storage/remove.ts'),
			import('#lib/report/session.svelte.ts'),
			import('#lib/report/save-state.svelte.ts'),
			import('#lib/report-file/write.ts'),
			import('#lib/report-file/read.ts'),
			import('#lib/report-file/import.ts'),
			import('#lib/video/accept.ts'),
			import('#lib/video/frame.ts'),
			import('#lib/video/still.ts'),
			import('#lib/video/copy.svelte.ts'),
			import('#lib/app/nav.svelte.ts'),
			import('virtual:katalog'),
			import('#lib/report/current.svelte.ts')
		]);
		let db: Promise<IDBDatabase> | undefined;
		window.__coachreport = {
			hooks: testHooks,
			started,
			scratch: {},
			catalog: katalog.default,
			db: () =>
				// Closes for another version as the app's connection does, so it never blocks an upgrade (spec 10.4).
				(db ??= dbModule.openDb({ onVersionChange: () => void db?.then((c) => c.close()) }).then((r) => {
					if (r.status !== 'ok') throw new Error('openDb: ' + r.status);
					return r.db;
				})),
			testRecord: (id, over = {}) => ({
				...fixtures.baseReport({ kennung: id }),
				format: 1,
				videoVerweis: null,
				zaehler: 0,
				...over
			}),
			copyPaused: () => releasePaused !== null,
			releaseCopy: () => {
				const release = releasePaused;
				releasePaused = null;
				release?.();
			},
			createIfAbsent: reports.createIfAbsent,
			getReport: reports.getReport,
			listReports: reports.listReports,
			setVideoRef: reports.setVideoRef,
			clearVideoRef: reports.clearVideoRef,
			deleteReport: reports.deleteReport,
			writeVideo: opfs.writeVideo,
			getVideo: opfs.getVideo,
			deleteVideo: opfs.deleteVideo,
			listEntries: opfs.listEntries,
			cleanup: cleanup.cleanup,
			holdLock: locks.holdLock,
			isHeld: locks.isHeld,
			reportLock: locks.reportLock,
			copyLock: locks.copyLock,
			acquireReportLock: locks.acquireReportLock,
			releaseReportLock: locks.releaseReportLock,
			holdsReportLock: locks.holdsReportLock,
			addStill: stills.addStill,
			listStills: stills.listStills,
			removeVideo: remove.removeVideo,
			deleteReportFully: remove.deleteReportFully,
			setVideoRefOrDiscard: remove.setVideoRefOrDiscard,
			ReportSession: session.ReportSession,
			current: current.current,
			saveState: saveState.saveState,
			retryAll: saveState.retryAll,
			checkStartup: startup.checkStartup,
			broadcast: channel.broadcast,
			onBroadcast: channel.onBroadcast,
			createReportFile: write.createReportFile,
			readReportFile: read.readReportFile,
			decodeJpeg: read.decodeJpeg,
			importReport: importer.importReport,
			resolveConflict: importer.resolveConflict,
			probeVideo: accept.probeVideo,
			measureFrameDuration: frame.measureFrameDuration,
			stepFrame: frame.stepFrame,
			seekSeconds: frame.seekSeconds,
			frameReady: frame.frameReady,
			captureStill: still.captureStill,
			canJumpTo: frame.canJumpTo,
			startCopy: copy.startCopy,
			copyRunningElsewhere: copy.copyRunningElsewhere,
			durationMismatch: copy.durationMismatch,
			nav: { go: nav.go, goStart: nav.goStart, openSheet: nav.openSheet, closeSheet: nav.closeSheet }
		};
	}
}
