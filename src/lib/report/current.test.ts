import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { IDBObjectStore } from 'fake-indexeddb';
import { parseCatalog } from '#lib/catalog/parse.ts';
import { onBroadcast } from '#lib/storage/channel.ts';
import { openDb } from '#lib/storage/db.ts';
import * as locks from '#lib/storage/locks.ts';
import { copyLock, holdsReportLock, releaseReportLock, reportLock } from '#lib/storage/locks.ts';
import * as reports from '#lib/storage/reports.ts';
import * as settings from '#lib/storage/settings.ts';
import { freshIndexedDb } from '#lib/storage/testing.ts';
import { hasUnsaved, retryAll, saveState } from './save-state.svelte.ts';
import { ReportSession } from './session.svelte.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: { testinstanz: false, appVersion: '9.8.7', commit: 'abc1234' } }));
const { app } = await import('#lib/app/startup.svelte.ts');
const { current, closeReport, createReport, deleteOpenReport, openReport, removeOpenVideo, removeVideoOf, retryWithoutOld } =
	await import('./current.svelte.ts');
const { retryVideo, shownReport, takeVideo, videoNote, videos, videoView } = await import('./current.svelte.ts');
const copy = await import('#lib/video/copy.svelte.ts');
const remove = await import('#lib/storage/remove.ts');

/**
 * happy-dom has no Web Locks. The stand-in covers `request` with `ifAvailable` and `query`; a name put into
 * `others` is held by another window (here: the copy lock of a copy running elsewhere).
 */
const held = new Set<string>();
const others = new Set<string>();
const fakeLocks = {
	request(name: string, opts: { ifAvailable?: boolean }, cb: (lock: { name: string } | null) => unknown): Promise<unknown> {
		if (held.has(name) || others.has(name)) {
			if (!opts.ifAvailable) return new Promise(() => {}); // waits in the queue for good
			return Promise.resolve(cb(null));
		}
		held.add(name);
		return Promise.resolve(cb({ name })).finally(() => held.delete(name));
	},
	query: async () => ({ held: [...held, ...others].map((name) => ({ name })) })
};
beforeAll(() => Object.defineProperty(navigator, 'locks', { configurable: true, value: fakeLocks }));
afterAll(() => delete (navigator as { locks?: unknown }).locks);

const catalog = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
let db: IDBDatabase;
const start = { disziplin: 'Ski', auswahl: ['gb1', 'gb2'] };

const realPut = IDBObjectStore.prototype.put;
function storageFull(full: boolean): void {
	IDBObjectStore.prototype.put = full
		? () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }
		: realPut;
}

/** A stored report; the session that made it is gone and its lock given back. */
async function storedReport(): Promise<string> {
	const s = ReportSession.create(catalog, {}, db, start);
	s.edit('fahrerin', 'Anna');
	await s.flush();
	await s.dispose();
	releaseReportLock(s.report.kennung);
	return s.report.kennung;
}

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
	app.db = db;
	saveState.full = saveState.failed = false;
	saveState.unsaved = new Map();
	others.clear();
});

afterEach(async () => {
	storageFull(false);
	await closeReport();
	await retryAll();
	// A save broadcasts, and a read-only report re-attaches on it: let such an attach end before the
	// connection closes (it is superseded by closeReport and only settles).
	await new Promise((resolve) => setTimeout(resolve, 150));
	await closeReport();
	for (const id of [...held]) if (id.startsWith('report:')) releaseReportLock(id.slice('report:'.length));
	app.db = null;
	db.close();
});

describe('attach decides read-only before reading the record (ruling R55)', () => {
	test('a superseded attach leaves the state of a report created meanwhile alone', async () => {
		const id = await storedReport();
		others.add(copyLock(id));
		const opening = openReport(id);
		// While attach looks twice at the copy lock, the user creates a new report.
		await new Promise((resolve) => setTimeout(resolve, 20));
		await createReport(catalog, start);
		await opening;
		expect(current.id).not.toBe(id);
		expect(current.readOnly).toBeNull();
		expect(current.session).not.toBeNull();
		expect(holdsReportLock(id)).toBe(false);
	});

	test('a re-attach after the copy elsewhere ended is no longer „kopie“ while it reads the record', async () => {
		const id = await storedReport();
		others.add(copyLock(id));
		await openReport(id);
		expect(current.readOnly).toBe('kopie');

		// The copy ends; focus re-attaches. The record read hangs until the test lets it go.
		others.clear();
		let release!: () => void;
		const gate = new Promise<void>((resolve) => (release = resolve));
		const real = reports.getReport;
		const spy = spyOn(reports, 'getReport').mockImplementation(async (d, x) => {
			await gate;
			return real(d, x);
		});
		try {
			window.dispatchEvent(new Event('focus'));
			for (let i = 0; i < 20 && spy.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 5));
			expect(spy.mock.calls.length).toBeGreaterThan(0);
			expect(current.readOnly).toBeNull();
		} finally {
			release();
			spy.mockRestore();
		}
		for (let i = 0; i < 50 && !current.session; i++) await new Promise((r) => setTimeout(r, 5));
		expect(current.session).not.toBeNull();
	});
});

describe('a report shows together with its session: what shows as ready takes every input', () => {
	/** A session that opens reads the preferences: here they come once the test releases them. */
	function holdPrefs() {
		let release!: () => void;
		const released = new Promise<void>((resolve) => (release = resolve));
		const real = settings.getPrefs;
		const spy = spyOn(settings, 'getPrefs').mockImplementation(async (d) => {
			await released;
			return real(d);
		});
		return { spy, release: () => (release(), spy.mockRestore()) };
	}
	const pause = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

	test('nothing shows while the session opens', async () => {
		const id = await storedReport();
		const prefs = holdPrefs();
		const opening = openReport(id);
		await pause();
		expect(prefs.spy).toHaveBeenCalled();
		expect(shownReport()).toBeNull();
		// Another window saves, or the user comes back to this one: it reads the record again.
		window.dispatchEvent(new Event('focus'));
		await pause();
		expect(shownReport()).toBeNull();

		prefs.release();
		await opening;
		expect(current.session?.report.fahrerin).toBe('Anna');
		expect(current.stored?.kennung).toBe(id);
	});

	test('its record is the one the session continues with', async () => {
		const id = await storedReport();
		const prefs = holdPrefs();
		const opening = openReport(id);
		await pause();
		await reports.setVideoRef(db, id, 'v1', { dateiname: 'IMG_1.MOV', groesse: 10, dauer: 3 });
		prefs.release();
		await opening;
		expect(current.session?.report.video?.dateiname).toBe('IMG_1.MOV');
		expect(current.stored?.videoVerweis).toBe('v1');
	});

	test('preferences that cannot be read do not keep it closed', async () => {
		const id = await storedReport();
		const spy = spyOn(settings, 'getPrefs').mockRejectedValueOnce(new DOMException('Simulated', 'UnknownError'));
		await openReport(id);
		spy.mockRestore();
		current.session!.edit('coach', 'Jona');
		await current.session!.flush();
		expect((await reports.getReport(db, id))?.coach).toBe('Jona');
	});

	test('one that cannot be opened counts as missing, and the next try opens it', async () => {
		const id = await storedReport();
		const error = new DOMException('Simulated', 'UnknownError');
		const spy = spyOn(ReportSession, 'open').mockRejectedValueOnce(error);
		const reported = spyOn(globalThis, 'reportError').mockImplementation(() => {});
		await openReport(id);
		spy.mockRestore();
		expect(reported.mock.calls).toEqual([[error]]);
		expect(current.missing).toBe(true);
		expect(shownReport()).toBeNull();
		// The page leads to the start page on that, and the report opens from there.
		await closeReport();
		await openReport(id);
		expect(current.missing).toBe(false);
		expect(current.session?.report.fahrerin).toBe('Anna');

		// An address without a report on this device is no fault.
		await openReport(crypto.randomUUID());
		expect(current.missing).toBe(true);
		expect(reported).toHaveBeenCalledTimes(1);
		reported.mockRestore();
	});

	test('a return while the last input is still being saved finds it', async () => {
		const id = await storedReport();
		await openReport(id);
		// The storage is busy: the save of the first input waits, and the one of the second behind it.
		let busy = true;
		const store = db.transaction('reports', 'readwrite').objectStore('reports');
		const hold = () => {
			if (busy) store.get('').onsuccess = hold;
		};
		hold();
		current.session!.set((r) => ({ ...r, datum: '2026-01-31' }));
		await pause();
		current.session!.edit('coach', 'Jona');
		const closing = closeReport();
		const opening = openReport(id);
		await pause();
		busy = false;
		await Promise.all([closing, opening]);
		expect([current.session?.report.datum, current.session?.report.coach]).toEqual(['2026-01-31', 'Jona']);
		current.session!.edit('fahraufgabe', 'Kurzschwung');
		await current.session!.flush();
		const { coach, fahraufgabe } = (await reports.getReport(db, id))!;
		expect([coach, fahraufgabe]).toEqual(['Jona', 'Kurzschwung']);
	});

	test('a return while it was still opening brings back input that could not be saved', async () => {
		const id = await storedReport();
		await openReport(id);
		storageFull(true);
		current.session!.edit('coach', 'Jona');
		await closeReport();
		storageFull(false);
		const prefs = holdPrefs();
		const first = openReport(id);
		await pause();
		const closing = closeReport();
		const second = openReport(id);
		await pause();
		prefs.release();
		await Promise.all([first, closing, second]);
		expect(current.session?.report.coach).toBe('Jona');
		current.session!.edit('fahraufgabe', 'Kurzschwung');
		await current.session!.flush();
		const { coach, fahraufgabe } = (await reports.getReport(db, id))!;
		expect([coach, fahraufgabe]).toEqual(['Jona', 'Kurzschwung']);
	});

	test('input that could not be saved comes back with it, also into a report that was never stored', async () => {
		const id = await storedReport();
		await openReport(id);
		storageFull(true);
		current.session!.edit('coach', 'Jona');
		await closeReport();
		await openReport(id);
		expect(current.session?.report.coach).toBe('Jona');

		const neu = (await createReport(catalog, start))!;
		current.session!.edit('coach', 'Mara');
		await closeReport();
		await openReport(neu);
		expect(current.session?.report.coach).toBe('Mara');
		expect(current.missing).toBe(false);
		storageFull(false);
		await retryAll();
		expect((await reports.getReport(db, id))?.coach).toBe('Jona');
		expect((await reports.getReport(db, neu))?.coach).toBe('Mara');
	});
});

describe('createReport (spec 2, 5.3)', () => {
	const file = new File([new Uint8Array(10)], 'IMG_2038.MOV', { type: 'video/quicktime' });
	const reportLocks = () => [...held].filter((name) => name.startsWith('report:'));

	test('createReport stores one record, holds its lock and opens it', async () => {
		const id = (await createReport(catalog, start))!;
		const list = await reports.listReports(db);
		expect(list.map((r) => r.kennung)).toEqual([id]);
		expect(list[0].auswahl).toEqual(start.auswahl);
		expect(holdsReportLock(id)).toBe(true);
		expect(current.id).toBe(id);
		expect(current.session?.persisted).toBe(true);
		expect(current.readOnly).toBeNull();
	});

	test('two calls at once create one report', async () => {
		const [a, b] = await Promise.all([createReport(catalog, start), createReport(catalog, start)]);
		expect(a).toBe(b!);
		expect(await reports.listReports(db)).toHaveLength(1);
	});

	test('a call after the one before has settled creates another report', async () => {
		const a = await createReport(catalog, start);
		const b = await createReport(catalog, start);
		expect(b).not.toBe(a);
		expect(await reports.listReports(db)).toHaveLength(2);
		expect(holdsReportLock(a!)).toBe(false);
	});

	test('a call after a failed one creates a report', async () => {
		const spy = spyOn(ReportSession, 'create').mockImplementationOnce(() => {
			throw new Error('broken');
		});
		try {
			await expect(createReport(catalog, start)).rejects.toThrow('broken');
		} finally {
			spy.mockRestore();
		}
		expect(reportLocks()).toEqual([]);
		expect(await createReport(catalog, start)).not.toBeNull();
	});

	test('without a database there is no report', async () => {
		app.db = null;
		expect(await createReport(catalog, start)).toBeNull();
		expect(current.session).toBeNull();
		expect(reportLocks()).toEqual([]);
	});

	// Before the session is made, and while its lock is requested.
	for (const [when, target, method] of [
		['reads the settings', settings, 'getPrefs'],
		['takes the lock', locks, 'acquireReportLock']
	] as const) {
		test(`another opening while it ${when} leaves no record, no lock and no session`, async () => {
			const other = await storedReport();
			let opening: Promise<void> | undefined;
			const module = target as unknown as Record<string, (...args: unknown[]) => unknown>;
			const real = module[method];
			const spy = spyOn(module, method).mockImplementationOnce((...args: unknown[]) => {
				opening = openReport(other);
				return real(...args);
			});
			try {
				expect(await createReport(catalog, start)).toBeNull();
			} finally {
				spy.mockRestore();
			}
			await opening;
			expect((await reports.listReports(db)).map((r) => r.kennung)).toEqual([other]);
			expect(current.id).toBe(other);
			expect(reportLocks()).toEqual([`report:${other}`]);
		});
	}

	/** Runs `meanwhile` once, before the original of `target[method]` does its work. */
	function before(target: object, method: string, meanwhile: () => void) {
		const module = target as Record<string, (...args: unknown[]) => unknown>;
		const real = module[method];
		return spyOn(module, method).mockImplementationOnce((...args: unknown[]) => {
			meanwhile();
			return real(...args);
		});
	}
	const settled = () => new Promise((resolve) => setTimeout(resolve, 50));

	for (const full of [false, true]) {
		test(`a pagehide while the lock is requested leaves nothing of an overtaken report${full ? ', with a full storage too' : ''}`, async () => {
			const other = await storedReport();
			const real = locks.acquireReportLock;
			let opening: Promise<void> | undefined;
			const spy = spyOn(locks, 'acquireReportLock').mockImplementationOnce(async (id) => {
				storageFull(full);
				window.dispatchEvent(new Event('pagehide'));
				await settled();
				storageFull(false);
				opening = openReport(other);
				return real(id);
			});
			try {
				expect(await createReport(catalog, start)).toBeNull();
			} finally {
				spy.mockRestore();
			}
			await opening;
			await retryAll();
			expect((await reports.listReports(db)).map((r) => r.kennung)).toEqual([other]);
			expect(reportLocks()).toEqual([`report:${other}`]);
			expect(saveState.unsaved.size).toBe(0);
			expect(saveState.full).toBe(false);
		});
	}

	test('if the lock request throws, no session stays behind and the next call works', async () => {
		const spy = spyOn(locks, 'acquireReportLock').mockImplementationOnce(async () => {
			throw new Error('no locks');
		});
		try {
			await expect(createReport(catalog, start)).rejects.toThrow('no locks');
		} finally {
			spy.mockRestore();
		}
		window.dispatchEvent(new Event('pagehide'));
		await settled();
		expect(await reports.listReports(db)).toEqual([]);
		expect(reportLocks()).toEqual([]);
		expect(current.session).toBeNull();
		expect(await createReport(catalog, start)).not.toBeNull();
	});

	test('closing while it reads the settings or takes the lock leaves nothing', async () => {
		for (const [target, method] of [[settings, 'getPrefs'], [locks, 'acquireReportLock']] as const) {
			let closing: Promise<void> | undefined;
			const spy = before(target, method, () => (closing = closeReport()));
			try {
				expect(await createReport(catalog, start)).toBeNull();
			} finally {
				spy.mockRestore();
			}
			await closing;
			expect(await reports.listReports(db)).toEqual([]);
			expect(reportLocks()).toEqual([]);
			expect(current.id).toBeNull();
		}
	});

	test('closing while it saves keeps the report, without its video in the window', async () => {
		const started = spyOn(copy, 'startCopy');
		let closing: Promise<void> | undefined;
		const spy = before(reports, 'saveReport', () => (closing = closeReport()));
		try {
			const id = await createReport(catalog, { ...start, video: { file, dauer: 34 } });
			await closing;
			expect((await reports.listReports(db)).map((r) => r.kennung)).toEqual([id!]);
			expect(current.id).toBeNull();
			expect(started).not.toHaveBeenCalled();
		} finally {
			spy.mockRestore();
			started.mockRestore();
		}
	});

	test('a video does not go into another report that opens while the new one is saved', async () => {
		const other = await storedReport();
		const started = spyOn(copy, 'startCopy');
		let opening: Promise<void> | undefined;
		const spy = before(reports, 'saveReport', () => (opening = openReport(other)));
		try {
			const id = await createReport(catalog, { ...start, video: { file, dauer: 34 } });
			await opening;
			expect(id).not.toBe(other);
			expect(current.id).toBe(other);
			expect(started).not.toHaveBeenCalled();
			expect(videos[other]).toBeUndefined();
			expect((await reports.getReport(db, other))?.video).toBeNull();
		} finally {
			spy.mockRestore();
			started.mockRestore();
		}
	});

	test('a video is copied into the new report', async () => {
		const spy = spyOn(copy, 'startCopy').mockImplementation(() => ({ progress: 0, voll: false, result: new Promise(() => {}), abort: async () => {} }));
		try {
			const id = (await createReport(catalog, { ...start, video: { file, dauer: 34 } }))!;
			const meta = { dateiname: 'IMG_2038.MOV', groesse: 10, dauer: 34 };
			expect(spy.mock.calls).toEqual([[db, id, file, meta]]);
			expect(videoView()).toEqual({ art: 'kopie', meta, progress: 0, file, vonVorn: false });
			delete videos[id];
		} finally {
			spy.mockRestore();
		}
	});

	test('with a full storage the report stays open in the window, unsaved', async () => {
		storageFull(true);
		const id = await createReport(catalog, { ...start, video: { file, dauer: 34 } });
		expect(id).not.toBeNull();
		expect(current.id).toBe(id);
		expect(current.session?.persisted).toBe(false);
		expect(saveState.full).toBe(true);
		expect(holdsReportLock(id!)).toBe(true);
		expect(videoView().art).toBe('sitzung');
		expect(videoNote()).toEqual({ art: 'voll', groesse: 10 });
		expect(await reports.listReports(db)).toEqual([]);
		expect(hasUnsaved(id!)).toBe(true);
		storageFull(false);
		await current.session!.flush();
		expect(hasUnsaved(id!)).toBe(false);
	});

	const broken = () => new DOMException('The transaction failed.', 'UnknownError');

	test('one failed save: the ID comes back, and the next save stores exactly one record', async () => {
		const reported = spyOn(globalThis, 'reportError').mockImplementation(() => {});
		const save = spyOn(reports, 'saveReport').mockRejectedValueOnce(broken());
		try {
			const id = (await createReport(catalog, start))!;
			expect(current.id).toBe(id);
			expect(reportLocks()).toEqual([`report:${id}`]);
			expect(hasUnsaved(id)).toBe(true);
			expect(reported).toHaveBeenCalledTimes(1);
			await current.session!.flush();
			expect((await reports.listReports(db)).map((r) => r.kennung)).toEqual([id]);
			expect(hasUnsaved(id)).toBe(false);
		} finally {
			save.mockRestore();
			reported.mockRestore();
		}
	});

	test('one failed save with a video: the copy starts', async () => {
		const reported = spyOn(globalThis, 'reportError').mockImplementation(() => {});
		const save = spyOn(reports, 'saveReport').mockRejectedValueOnce(broken());
		const started = spyOn(copy, 'startCopy').mockImplementation(() => ({ progress: 0, voll: false, result: new Promise(() => {}), abort: async () => {} }));
		try {
			const id = (await createReport(catalog, { ...start, video: { file, dauer: 34 } }))!;
			expect((await reports.listReports(db)).map((r) => r.kennung)).toEqual([id]);
			expect(started.mock.calls.map((c) => c[1])).toEqual([id]);
			expect(videoView().art).toBe('kopie');
			delete videos[id];
		} finally {
			started.mockRestore();
			save.mockRestore();
			reported.mockRestore();
		}
	});

	test('saving keeps failing: the report stays open and its video plays in this window', async () => {
		const error = broken();
		const reported = spyOn(globalThis, 'reportError').mockImplementation(() => {});
		const save = spyOn(reports, 'saveReport').mockImplementation(async () => {
			throw error;
		});
		try {
			const id = (await createReport(catalog, { ...start, video: { file, dauer: 34 } }))!;
			expect(current.id).toBe(id);
			expect(videoView()).toEqual({ art: 'sitzung', meta: { dateiname: 'IMG_2038.MOV', groesse: 10, dauer: 34 }, file, vonVorn: false });
			expect(videoNote()).toEqual({ art: 'ungespeichert' });
			expect([saveState.failed, saveState.full]).toEqual([true, false]);
			expect(reported).toHaveBeenCalledWith(error);

			// The report before cannot be saved either: it keeps its lock and its input.
			const second = (await createReport(catalog, start))!;
			expect(second).not.toBe(id);
			expect(current.id).toBe(second);
			expect(holdsReportLock(id)).toBe(true);
			expect(hasUnsaved(id)).toBe(true);

			// Both count as unsaved like any other input: once saving works, each is there once.
			save.mockRestore();
			await closeReport();
			await retryAll();
			expect((await reports.listReports(db)).map((r) => r.kennung).sort()).toEqual([id, second].sort());
			expect(hasUnsaved(id) || hasUnsaved(second) || saveState.failed).toBe(false);
		} finally {
			save.mockRestore();
			reported.mockRestore();
		}
	});
});

describe('removing the video of the open report (spec 4.4; spec 2, 6.2)', () => {
	const alt = { dateiname: 'ALT.MOV', groesse: 2000, dauer: 3 };
	const neu = new File([new Uint8Array(10)], 'NEU.MOV');
	/** How the next copy ends; happy-dom has no OPFS. A class, because the state would wrap a plain object. */
	let result: ReturnType<typeof copy.startCopy>['result'];
	class Job {
		progress = 0;
		result = result;
		voll = voll;
		abort = async () => {};
	}
	/** Whether it fails for want of space. */
	let voll = true;
	let copies: ReturnType<typeof spyOn>;
	let removal: ReturnType<typeof spyOn>;
	let id: string;

	beforeEach(async () => {
		result = new Promise(() => {});
		voll = true;
		copies = spyOn(copy, 'startCopy').mockImplementation(() => new Job());
		removal = spyOn(remove, 'removeVideo').mockImplementation(async (db, id) => {
			await reports.clearVideoRef(db, id, { onlyIf: 'alt.mov' });
			return 'entfernt';
		});
		id = await storedReport();
		await reports.setVideoRef(db, id, 'alt.mov', alt);
		await openReport(id);
	});
	afterEach(() => {
		copies.mockRestore();
		removal.mockRestore();
		delete videos[id];
	});

	test('the report says that its video was removed, until it gets another one', async () => {
		expect(videoView()).toEqual({ art: 'da', meta: alt });
		expect(await removeOpenVideo()).toBe('entfernt');
		expect(videoView()).toEqual({ art: 'fehlt', meta: alt, entfernt: true });

		result = Promise.resolve('abgebrochen');
		await takeVideo({ file: neu, dauer: 3 });
		await new Promise((resolve) => setTimeout(resolve));
		expect(videoView()).toEqual({ art: 'fehlt', meta: alt, entfernt: false });
	});

	test('a video removed in the sheet „Speicher“ counts as removed, too', async () => {
		await closeReport();
		expect(await removeVideoOf(id)).toBe('entfernt');
		await openReport(id);
		expect(videoView()).toEqual({ art: 'fehlt', meta: alt, entfernt: true });
	});

	/** The new video could not be saved, and the old one is still there. */
	async function failedReplacement(): Promise<void> {
		result = Promise.resolve('zurueck-zum-alten');
		await takeVideo({ file: neu, dauer: 3 }, true);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(videoNote()).toEqual({ art: 'zurueck', voll });
		result = new Promise(() => {});
		copies.mockClear();
	}
	/** The reports the copies since then went into. */
	const into = () => copies.mock.calls.map((call: unknown[]) => call[1]);

	for (const [when, leave] of [
		['another report has opened', async () => openReport(await storedReport())],
		['the report was closed', closeReport]
	] as const) {
		test(`a second try takes the new video into its own report, also if ${when} meanwhile`, async () => {
			await failedReplacement();
			let removed!: () => void;
			const gate = new Promise<void>((resolve) => (removed = resolve));
			removal.mockImplementationOnce(async (db: IDBDatabase, id: string) => {
				await gate;
				await reports.clearVideoRef(db, id, { onlyIf: 'alt.mov' });
				return 'entfernt';
			});
			const trying = retryWithoutOld();
			await leave();
			removed();
			expect(await trying).toBe(true);
			expect(into()).toEqual([]);

			await openReport(id);
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect(into()).toEqual([id]);
			expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEU.MOV' } });
			expect(videoNote()).toBeNull();
		});
	}

	test('once the old video is removed in „Speicher“, the new one takes its place and starts at 0', async () => {
		current.session!.set((r) => ({ ...r, videoposition: 1.2 }));
		await failedReplacement();
		expect(current.session!.report.videoposition).toBe(0);
		current.session!.set((r) => ({ ...r, videoposition: 1.2 }));

		expect(await removeVideoOf(id)).toBe('entfernt');
		expect(into()).toEqual([id]);
		expect(videoNote()).toBeNull();
		expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEU.MOV' }, vonVorn: true });
		expect(current.session!.report.videoposition).toBe(0);
	});

	/** The old video is gone, and not through this window: the new one is not stored without being asked for. */
	function expectForThisSessionOnly(): void {
		expect(into()).toEqual([]);
		expect(videoNote()).toEqual({ art: 'voll', groesse: 10 });
		expect(videoView()).toMatchObject({ art: 'sitzung', meta: { dateiname: 'NEU.MOV', groesse: 10, dauer: 3 }, vonVorn: true });
	}

	test('an old video that is lost otherwise: the new one plays for this session only', async () => {
		await failedReplacement();
		await reports.clearVideoRef(db, id, { onlyIf: 'alt.mov' });
		window.dispatchEvent(new Event('focus'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expectForThisSessionOnly();
		window.dispatchEvent(new Event('focus'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expectForThisSessionOnly();
	});

	test('an old video another window removed while the report was closed here: the same', async () => {
		await failedReplacement();
		await closeReport();
		await reports.clearVideoRef(db, id, { onlyIf: 'alt.mov' });
		await openReport(id);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expectForThisSessionOnly();
	});

	const dritt = { dateiname: 'DRITT.MOV', groesse: 3000, dauer: 3 };

	test('another window replaced the old video: message and second try are over, and nothing removes the newer one', async () => {
		await failedReplacement();
		await closeReport();
		await reports.setVideoRef(db, id, 'dritt.mov', dritt);
		await openReport(id);
		expect(videoNote()).toBeNull();
		expect(await retryWithoutOld()).toBe(true);
		expect(removal).not.toHaveBeenCalled();
		expect(videoView()).toEqual({ art: 'da', meta: dritt });

		// Nor does the file come back once the newer video goes.
		removal.mockImplementationOnce(async (db: IDBDatabase, id: string) => {
			await reports.clearVideoRef(db, id, { onlyIf: 'dritt.mov' });
			return 'entfernt';
		});
		expect(await removeVideoOf(id)).toBe('entfernt');
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([]);
		expect(videoView()).toEqual({ art: 'fehlt', meta: dritt, entfernt: true });
	});

	test('the newer video of another window is removed in „Speicher“ while the report is closed: the file does not come back', async () => {
		await failedReplacement();
		await closeReport();
		await reports.setVideoRef(db, id, 'dritt.mov', dritt);
		removal.mockImplementationOnce(async (db: IDBDatabase, id: string) => {
			await reports.clearVideoRef(db, id, { onlyIf: 'dritt.mov' });
			return 'entfernt';
		});
		expect(await removeVideoOf(id)).toBe('entfernt');
		await openReport(id);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([]);
		expect(videoNote()).toBeNull();
		expect(videoView()).toEqual({ art: 'fehlt', meta: dritt, entfernt: true });
	});

	test('a newer video of another window that is removed there again: the file does not come back unasked', async () => {
		await failedReplacement();
		await closeReport();
		expect(await removeVideoOf(id)).toBe('entfernt');
		await reports.setVideoRef(db, id, 'dritt.mov', dritt);
		await reports.clearVideoRef(db, id, { onlyIf: 'dritt.mov' });
		await openReport(id);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expectForThisSessionOnly();
	});

	for (const [when, leave] of [
		['is open', async () => {}],
		['was closed meanwhile', closeReport]
	] as const) {
		test(`a replacement failed and the report, which ${when}, cannot be read: the old video still counts`, async () => {
			let fail!: (r: 'zurueck-zum-alten') => void;
			result = new Promise((resolve) => (fail = resolve));
			await takeVideo({ file: neu, dauer: 3 }, true);
			result = new Promise(() => {});
			copies.mockClear();
			await leave();
			const unread = spyOn(reports, 'getReport').mockImplementationOnce(async () => {
				throw new DOMException('Simulated', 'UnknownError');
			});
			fail('zurueck-zum-alten');
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect(unread).toHaveBeenCalledTimes(1);
			unread.mockRestore();

			await openReport(id);
			expect(videoNote()).toEqual({ art: 'zurueck', voll });
			expect(videoView()).toEqual({ art: 'da', meta: alt });
			expect(await retryWithoutOld()).toBe(true);
			expect(into()).toEqual([id]);
		});
	}

	test('a report another window has open: the message goes with the old video', async () => {
		await failedReplacement();
		await closeReport();
		releaseReportLock(id);
		others.add(reportLock(id));
		await openReport(id);
		expect(current.readOnly).toBe('anderes-fenster');
		expect(videoNote()).toEqual({ art: 'zurueck', voll });
		await reports.setVideoRef(db, id, 'dritt.mov', dritt);
		window.dispatchEvent(new Event('focus'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(videoView()).toEqual({ art: 'da', meta: dritt });
		expect(videoNote()).toBeNull();
	});

	test('„Video entfernen“ in „Fahrt“ leaves the report without a video, also after a failed replacement', async () => {
		await failedReplacement();
		expect(await removeOpenVideo()).toBe('entfernt');
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([]);
		expect(videoView()).toEqual({ art: 'fehlt', meta: alt, entfernt: true });
		expect(videoNote()).toBeNull();
	});

	test('a replacement that failed for another reason: a second try leaves the old video alone', async () => {
		voll = false;
		await failedReplacement();
		await retryVideo();
		expect(removal).not.toHaveBeenCalled();
		expect(into()).toEqual([id]);
		expect(videoNote()).toBeNull();
		expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEU.MOV' }, vonVorn: true });
	});

	/** The first video of the report could not be saved and plays for this session only. */
	async function failedFirst(): Promise<void> {
		await reports.clearVideoRef(db, id);
		window.dispatchEvent(new Event('focus'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		result = Promise.resolve(voll ? 'voll' : 'nur-sitzung');
		await takeVideo({ file: neu, dauer: 3 });
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(videoNote()).toEqual(voll ? { art: 'voll', groesse: 10 } : { art: 'ungespeichert' });
		result = new Promise(() => {});
		copies.mockClear();
	}

	test('a first video that was not saved for another reason: the second try copies it', async () => {
		voll = false;
		await failedFirst();
		await retryVideo();
		expect(into()).toEqual([id]);
		expect(videoNote()).toBeNull();
		expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEU.MOV' }, vonVorn: false });
	});

	test('a first video that did not fit is stored once another one was removed, not before', async () => {
		await failedFirst();
		window.dispatchEvent(new Event('focus'));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([]);

		const other = '6c2d9e1f-3a4b-4c5d-8e6f-7a8b9c0d1e2f';
		expect(await removeVideoOf(other)).toBe('entfernt');
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([id]);
		expect(videoNote()).toBeNull();
		delete videos[other];
	});

	test('the same for a report that was closed meanwhile: its video is stored as it opens', async () => {
		await failedFirst();
		await closeReport();
		await retryAll();
		expect(into()).toEqual([]);
		await openReport(id);
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(into()).toEqual([id]);
	});

	test('a copy that fails as a newer video is taken leaves no message behind', async () => {
		let fail!: (r: 'zurueck-zum-alten') => void;
		result = new Promise((resolve) => (fail = resolve));
		await takeVideo({ file: neu, dauer: 3 });
		result = new Promise(() => {});
		const taking = takeVideo({ file: new File([new Uint8Array(10)], 'NEUER.MOV'), dauer: 3 });
		fail('zurueck-zum-alten');
		await taking;
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(videoNote()).toBeNull();
		expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEUER.MOV' } });
	});

	test('a removal that fails keeps the message about the new video and the second try', async () => {
		await failedReplacement();
		const note = { art: 'zurueck', voll: true } as const;

		removal.mockImplementationOnce(async () => 'gesperrt');
		expect(await retryWithoutOld()).toBe(false);
		removal.mockImplementationOnce(async () => {
			throw new DOMException('Simulated', 'UnknownError');
		});
		expect(await retryWithoutOld().catch((error: Error) => error.message)).toBe('Simulated');
		expect(videoNote()).toEqual(note);
		expect(videoView()).toEqual({ art: 'da', meta: alt });

		expect(await retryWithoutOld()).toBe(true);
		expect(videoNote()).toBeNull();
		expect(videoView()).toMatchObject({ art: 'kopie', meta: { dateiname: 'NEU.MOV' }, vonVorn: true });
		expect(into()).toEqual([id]);
	});
});

describe('a deletion that takes its time (spec 4.4)', () => {
	let id: string;
	let deleted: () => void;
	let deletion: ReturnType<typeof spyOn>;
	beforeEach(async () => {
		const gate = new Promise<void>((resolve) => (deleted = resolve));
		// happy-dom has no OPFS; the files of the report take until `deleted`.
		deletion = spyOn(remove, 'deleteReportFully').mockImplementation(async (db, id, endFirst) => {
			await endFirst?.();
			await reports.deleteReport(db, id);
			await gate;
			return 'geloescht';
		});
		id = await storedReport();
		await openReport(id);
	});
	afterEach(() => deletion.mockRestore());

	test('the report closes with it', async () => {
		const deleting = deleteOpenReport();
		deleted();
		expect(await deleting).toBe('geloescht');
		expect(current).toMatchObject({ id: null, session: null, stored: null });
		expect(holdsReportLock(id)).toBe(false);
	});

	test('a report opened meanwhile stays open, with its lock and its input', async () => {
		const other = await storedReport();
		const deleting = deleteOpenReport();
		await openReport(other);
		const { session } = current;
		session!.edit('fahrerin', 'Jona');
		deleted();
		expect(await deleting).toBe('geloescht');
		expect(current.id).toBe(other);
		expect(current.session).toBe(session);
		expect([holdsReportLock(id), holdsReportLock(other)]).toEqual([false, true]);
		await session!.flush();
		expect((await reports.getReport(db, other))?.fahrerin).toBe('Jona');
	});

	for (const [how, end] of [
		['fails', () => { throw new DOMException('Simulated', 'UnknownError'); }],
		['is refused', () => 'gesperrt' as const]
	] as const) {
		test(`one that ${how} after the report was left gives back its lock, and the other windows hear of it`, async () => {
			const other = await storedReport();
			deletion.mockImplementation(async (_db: IDBDatabase, _id: string, endFirst?: () => Promise<void>) => {
				await endFirst?.();
				await new Promise<void>((resolve) => (deleted = resolve));
				return end();
			});
			// Input the storage refused: it was dropped for the deletion and holds nothing any more.
			storageFull(true);
			current.session!.edit('fahrerin', 'Jona');
			await current.session!.flush().catch(() => {});
			expect(hasUnsaved(id)).toBe(true);
			const deleting = deleteOpenReport().catch((error: Error) => error.message);
			await openReport(other);
			storageFull(false);
			let heard = 0;
			const stop = onBroadcast(() => heard++);
			// The second try of a refused deletion waits, too.
			for (let i = 0; i < 2; i++) {
				deleted();
				await new Promise((resolve) => setTimeout(resolve, 10));
			}
			expect(await deleting).toBe(how === 'fails' ? 'Simulated' : 'gesperrt');
			await new Promise((resolve) => setTimeout(resolve, 10));
			stop();
			expect(current.id).toBe(other);
			expect(hasUnsaved(id)).toBe(false);
			expect([holdsReportLock(id), holdsReportLock(other)]).toEqual([false, true]);
			expect(heard).toBeGreaterThan(0);
		});
	}

	test('one that fails leaves the band about the full storage while another report has unsaved input', async () => {
		const other = await storedReport();
		deletion.mockImplementation(async (_db: IDBDatabase, _id: string, endFirst?: () => Promise<void>) => {
			await endFirst?.();
			await new Promise<void>((resolve) => (deleted = resolve));
			throw new DOMException('Simulated', 'UnknownError');
		});
		const deleting = deleteOpenReport().catch((error: Error) => error.message);
		await openReport(other);
		storageFull(true);
		current.session!.edit('fahrerin', 'Jona');
		await current.session!.flush();
		expect(saveState.full).toBe(true);
		deleted();
		expect(await deleting).toBe('Simulated');
		await new Promise((resolve) => setTimeout(resolve, 20));
		expect(hasUnsaved(other)).toBe(true);
		expect(saveState.full).toBe(true);
	});

	test('a report that is just opening opens', async () => {
		const other = await storedReport();
		const deleting = deleteOpenReport();
		const opening = openReport(other);
		deleted();
		await deleting;
		await opening;
		expect(current.id).toBe(other);
		expect(current.session?.report.kennung).toBe(other);
	});
});

describe('the open check current.svelte.ts registers (spec 4.8)', () => {
	/** A parked session of a stored report with unsaved input; it holds the report lock. */
	async function parked(): Promise<string> {
		const s = ReportSession.create(catalog, {}, db, start);
		s.edit('fahrerin', 'Anna');
		await s.flush();
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		storageFull(false);
		expect(holdsReportLock(s.report.kennung)).toBe(true);
		return s.report.kennung;
	}

	test('the report open in the window keeps its lock when the parked retry saves', async () => {
		const id = await parked();
		current.id = id;
		current.readOnly = null;
		await retryAll();
		expect((await reports.getReport(db, id))?.gesamtbild).toBe('abc');
		expect(holdsReportLock(id)).toBe(true);
	});

	test('a report shown read-only for a copy elsewhere does not keep the lock', async () => {
		const id = await parked();
		current.id = id;
		current.readOnly = 'kopie';
		await retryAll();
		expect((await reports.getReport(db, id))?.gesamtbild).toBe('abc');
		expect(holdsReportLock(id)).toBe(false);
	});

	test('a report the window has not open does not keep the lock', async () => {
		const id = await parked();
		current.id = null;
		await retryAll();
		expect(holdsReportLock(id)).toBe(false);
	});
});
