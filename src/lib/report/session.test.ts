import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, setSystemTime, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { IDBObjectStore } from 'fake-indexeddb';
import { parseCatalog } from '#lib/catalog/parse.ts';
import type { Ampel } from '#lib/format/types.ts';
import { applyRankingRules, todayLocal } from '#lib/rules.ts';
import { onLostConnection, openDb } from '#lib/storage/db.ts';
import { holdLock, holdsReportLock, releaseReportLock, reportLock } from '#lib/storage/locks.ts';
import { clearVideoRef, deleteReport, getReport, listReports, saveReport, setVideoRef } from '#lib/storage/reports.ts';
import * as settings from '#lib/storage/settings.ts';
import { getPrefs, setPrefs } from '#lib/storage/settings.ts';
import { freshIndexedDb } from '#lib/storage/testing.ts';
import { retryAll, saveState } from './save-state.svelte.ts';
import { parkedUnsavedEntries, ReportSession, SAVE_DELAY, setReportOpenCheck } from './session.svelte.ts';

/**
 * happy-dom has no Web Locks. This stand-in covers what `holdLock` uses: `request` with `ifAvailable`,
 * one set of held names for all "windows". A lock taken with `holdLock` directly (outside the report
 * lock register) plays another window.
 */
const heldLocks = new Set<string>();
const fakeLocks = {
	request(name: string, opts: { ifAvailable?: boolean }, cb: (lock: { name: string } | null) => unknown): Promise<unknown> {
		if (heldLocks.has(name)) {
			if (!opts.ifAvailable) return Promise.reject(new Error('The stand-in does not wait for locks'));
			return Promise.resolve(cb(null));
		}
		heldLocks.add(name);
		return Promise.resolve(cb({ name })).finally(() => heldLocks.delete(name));
	}
};

beforeAll(() => Object.defineProperty(navigator, 'locks', { configurable: true, value: fakeLocks }));
afterAll(() => delete (navigator as { locks?: unknown }).locks);

const catalog = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
let db: IDBDatabase;
const sessions: ReportSession[] = [];

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function hiddenVisibilityChange(): Event {
	Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
	return new Event('visibilitychange');
}

/** Leaves the page open: true if the browser would ask before closing. */
function asksBeforeUnload(): boolean {
	const event = new Event('beforeunload', { cancelable: true });
	window.dispatchEvent(event);
	return event.defaultPrevented;
}

const realPut = IDBObjectStore.prototype.put;
const quotaError = () => new DOMException('The quota has been exceeded.', 'QuotaExceededError');
function storageFull(full: boolean): void {
	IDBObjectStore.prototype.put = full ? () => { throw quotaError(); } : realPut;
}

/** Only writes to `einstellungen` (the prefs) fail. */
function prefsFull(): void {
	IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
		if (this.name === 'einstellungen') throw quotaError();
		return realPut.apply(this, args);
	} as IDBObjectStore['put'];
}

/** A session with one stored input, whose next input `gesamtbild: 'abc'` failed on a full storage before dispose. */
async function parkedSession(): Promise<ReportSession> {
	const s = fresh();
	s.edit('fahrerin', 'Anna');
	await s.flush();
	storageFull(true);
	s.edit('gesamtbild', 'abc');
	await s.dispose();
	return s;
}

const unsaved = () => [...saveState.unsaved.values()];

/** A new report with all features of its discipline, not saved yet. */
function fresh(disziplin = 'Ski'): ReportSession {
	const s = ReportSession.create(catalog, {}, db, { disziplin, auswahl: [] });
	sessions.push(s);
	return s;
}

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
	saveState.full = saveState.failed = false;
	saveState.unsaved = new Map();
	Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
});

afterEach(async () => {
	storageFull(false);
	setSystemTime();
	// Parked sessions of this test save now, so they do not retry against the next test's database.
	await retryAll();
	for (const s of sessions.splice(0)) await s.dispose();
	db.close();
});

describe('create', () => {
	test('create makes a report with discipline, choice and the last task, stored with the first save', async () => {
		const s = ReportSession.create(catalog, { disziplin: 'Ski', fahraufgabe: 'S5' }, db, { disziplin: 'Snowboard', auswahl: ['gb1', 'gb2'] });
		sessions.push(s);
		expect(await listReports(db)).toEqual([]);
		await s.flush();
		const [r, ...rest] = await listReports(db);
		expect(rest).toEqual([]);
		expect([r.kennung, r.disziplin, r.fahraufgabe]).toEqual([s.report.kennung, 'Snowboard', 'S5']);
		expect(r.auswahl).toEqual(['gb1', 'gb2']);
		expect(s.persisted).toBe(true);
		expect(await getPrefs(db)).toEqual({ disziplin: 'Snowboard', fahraufgabe: 'S5' });
	});

	test('a new report that cannot be saved lists discipline and choice as unsaved', async () => {
		storageFull(true);
		const s = ReportSession.create(catalog, {}, db, { disziplin: 'Ski', auswahl: ['gb1'] });
		sessions.push(s);
		await s.flush();
		expect(unsaved().map((e) => e.label)).toEqual(['Disziplin', 'Auswahl']);
		storageFull(false);
		await s.flush();
		expect(unsaved()).toEqual([]);
	});
});

describe('saving', () => {
	test('free text is saved when the page goes to the background', async () => {
		const s = fresh();
		s.edit('gesamtbild', 'abc');
		document.dispatchEvent(hiddenVisibilityChange());
		await tick();
		expect((await getReport(db, s.report.kennung))?.gesamtbild).toBe('abc');
	});

	test('free text is saved on pagehide', async () => {
		const s = fresh();
		s.edit('fahraufgabe', 'S5');
		window.dispatchEvent(new Event('pagehide'));
		await tick();
		expect((await getReport(db, s.report.kennung))?.fahraufgabe).toBe('S5');
	});

	test(`free text is saved ${SAVE_DELAY} ms after the last input`, async () => {
		const s = fresh();
		s.edit('gesamtbild', 'a');
		await wait(SAVE_DELAY / 2);
		s.edit('gesamtbild', 'ab');
		await wait(SAVE_DELAY / 2 + 50);
		expect(await getReport(db, s.report.kennung)).toBeUndefined();
		await wait(SAVE_DELAY / 2 + 50);
		expect((await getReport(db, s.report.kennung))?.gesamtbild).toBe('ab');
	});

	test('edit keeps to the text limits', async () => {
		const s = fresh();
		s.edit('fahrerin', 'x'.repeat(100));
		s.edit('gesamtbild', 'a\n'.repeat(30));
		expect(s.report.fahrerin).toHaveLength(80);
		expect(s.report.gesamtbild.split('\n')).toHaveLength(21);
	});

	test('edit writes a hint and a corrective measure', async () => {
		const s = fresh();
		s.set((r) => ({ ...r, korrekturmassnahmen: [''] }));
		s.edit(`hinweis:${catalog.merkmale[0].id}`, 'tiefer');
		s.edit('korrekturmassnahme:0', 'Pflugbogen');
		await s.flush();
		const r = await getReport(db, s.report.kennung);
		expect(r?.bewertungen).toEqual([{ merkmal: catalog.merkmale[0].id, ampel: null, hinweis: 'tiefer' }]);
		expect(r?.korrekturmassnahmen).toEqual(['Pflugbogen']);
	});

	test('video position does not change geaendert', async () => {
		setSystemTime(new Date('2026-12-17T10:00:00.000Z'));
		const s = fresh();
		s.edit('coach', 'Ben');
		await s.flush();
		setSystemTime(new Date('2026-12-17T11:00:00.000Z'));
		s.set((r) => ({ ...r, videoposition: 12.5 }));
		await s.flush();
		let r = await getReport(db, s.report.kennung);
		expect(r?.videoposition).toBe(12.5);
		expect(r?.geaendert).toBe('2026-12-17T10:00:00.000Z');
		s.set((r) => ({ ...r, datum: '2026-12-01' }));
		await s.flush();
		r = await getReport(db, s.report.kennung);
		expect(r?.geaendert).toBe('2026-12-17T11:00:00.000Z');
		expect(s.report.geaendert).toBe('2026-12-17T11:00:00.000Z');
	});

	test('adding or removing a still counts as a change: geaendert and the counter rise (spec 4.2)', async () => {
		setSystemTime(new Date('2026-12-17T10:00:00.000Z'));
		const s = fresh();
		s.edit('coach', 'Ben');
		await s.flush();
		const before = (await getReport(db, s.report.kennung))!;
		setSystemTime(new Date('2026-12-17T11:00:00.000Z'));
		s.stillsChanged();
		await s.flush();
		const r = (await getReport(db, s.report.kennung))!;
		expect(r.geaendert).toBe('2026-12-17T11:00:00.000Z');
		expect(r.zaehler).toBe(before.zaehler + 1);
		expect(s.report.geaendert).toBe('2026-12-17T11:00:00.000Z');
	});

	test('open continues a stored report', async () => {
		const a = fresh();
		a.edit('fahrerin', 'Anna');
		await a.flush();
		const b = await ReportSession.open(db, a.report.kennung);
		sessions.push(b);
		expect(b.persisted).toBe(true);
		expect(b.report.fahrerin).toBe('Anna');
		expect(b.report).not.toHaveProperty('zaehler');
		b.edit('fahrerin', 'Anna B.');
		await b.flush();
		expect((await getReport(db, a.report.kennung))?.fahrerin).toBe('Anna B.');
	});

	test('a dropped error names its short title', async () => {
		const s = fresh();
		const [m1, m2] = catalog.merkmale;
		s.set((r) => ({
			...r,
			bewertungen: [{ merkmal: m1.id, ampel: 'rot', hinweis: '' }, { merkmal: m2.id, ampel: 'gelb', hinweis: '' }],
			rangfolge: [m1.id, m2.id]
		}));
		expect(s.droppedNotice).toBeNull();
		s.set((r) => ({ ...r, auswahl: r.auswahl.filter((id) => id !== m1.id) }));
		expect(s.report.rangfolge).toEqual([m2.id]);
		expect(s.droppedNotice).toBe(`${m1.fassungen.Ski.kurz} steht nicht mehr in der Rangfolge.`);
		await s.flush();
		expect((await getReport(db, s.report.kennung))?.rangfolge).toEqual([m2.id]);
	});

	test('open writes the prefs against the stored ones', async () => {
		const a = fresh('Snowboard');
		a.edit('fahrerin', 'Anna');
		await a.flush();
		await setPrefs(db, { disziplin: 'Ski', fahraufgabe: 'S5' });
		const b = await ReportSession.open(db, a.report.kennung);
		sessions.push(b);
		b.edit('fahrerin', 'Anna B.');
		await b.flush();
		expect(await getPrefs(db)).toEqual({ disziplin: 'Snowboard', fahraufgabe: '' });
	});

	test('dispose saves text still waiting for its delay, then ignores input', async () => {
		const s = fresh();
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		expect((await getReport(db, s.report.kennung))?.gesamtbild).toBe('abc');
		s.edit('gesamtbild', 'abcd');
		s.set((r) => ({ ...r, datum: '2026-12-01' }));
		document.dispatchEvent(hiddenVisibilityChange());
		await wait(SAVE_DELAY + 50);
		const r = await getReport(db, s.report.kennung);
		expect([r?.gesamtbild, r?.datum, r?.zaehler]).toEqual(['abc', todayLocal(new Date()), 1]);
		expect(s.report.gesamtbild).toBe('abc');
	});

	test('a failing prefs write leaves the report saved and nothing unsaved', async () => {
		const warn = spyOn(console, 'warn').mockImplementation(() => {});
		try {
			const s = fresh();
			prefsFull();
			s.edit('fahraufgabe', 'S5');
			await s.flush();
			let r = await getReport(db, s.report.kennung);
			expect([r?.fahraufgabe, r?.zaehler]).toEqual(['S5', 1]);
			expect(s.persisted).toBe(true);
			expect(saveState.unsaved.size).toBe(0);
			expect(saveState.full).toBe(false);
			expect(asksBeforeUnload()).toBe(false);
			expect(warn).toHaveBeenCalledTimes(1);
			expect(await getPrefs(db)).toEqual({});

			// The next save tries the prefs again.
			storageFull(false);
			s.edit('coach', 'Ben');
			await s.flush();
			r = await getReport(db, s.report.kennung);
			expect([r?.coach, r?.zaehler]).toEqual(['Ben', 2]);
			expect(await getPrefs(db)).toEqual({ disziplin: 'Ski', fahraufgabe: 'S5' });
		} finally {
			warn.mockRestore();
		}
	});
});

describe('parked after dispose', () => {
	test('a failed save survives dispose: retryAll saves it once the storage writes again', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);
		expect(holdsReportLock(id)).toBe(true);

		// Input after dispose stays ignored.
		s.edit('coach', 'Ben');
		await retryAll();
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);

		storageFull(false);
		await retryAll();
		const r = await getReport(db, id);
		expect([r?.fahrerin, r?.gesamtbild, r?.coach, r?.zaehler]).toEqual(['Anna', 'abc', '', 2]);
		expect(saveState.unsaved.size).toBe(0);
		expect(saveState.full).toBe(false);
		expect(asksBeforeUnload()).toBe(false);
		expect(holdsReportLock(id)).toBe(false);
		expect(heldLocks.has(reportLock(id))).toBe(false);
	});

	test('a new report that was never stored is saved by the retry', async () => {
		const s = fresh();
		storageFull(true);
		s.edit('fahrerin', 'Anna');
		await s.dispose();
		expect(s.persisted).toBe(false);
		expect(asksBeforeUnload()).toBe(true);
		storageFull(false);
		await retryAll();
		expect((await getReport(db, s.report.kennung))?.fahrerin).toBe('Anna');
		expect(saveState.unsaved.size).toBe(0);
	});

	test('the retry writes nothing while another window holds the report lock', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		const id = s.report.kennung;
		const other = await holdLock(reportLock(id));
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		expect(holdsReportLock(id)).toBe(false);

		storageFull(false);
		await retryAll();
		expect((await getReport(db, id))?.gesamtbild).toBe('');
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);

		other!.release();
		await retryAll();
		expect((await getReport(db, id))?.gesamtbild).toBe('abc');
		expect(saveState.unsaved.size).toBe(0);
		expect(heldLocks.has(reportLock(id))).toBe(false);
	});

	test('a counter moved under the lock held since parking does not block the retry (ruling R29)', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		expect(holdsReportLock(id)).toBe(true);
		// This window changes the report under its own lock, e.g. „Video entfernen“ (spec 4.4).
		storageFull(false);
		await setVideoRef(db, id, 'v.mp4', { dateiname: 'IMG.MOV', groesse: 10, dauer: 4 });
		await clearVideoRef(db, id);

		await retryAll();
		const r = await getReport(db, id);
		expect([r?.fahrerin, r?.gesamtbild, r?.videoVerweis, r?.video?.dateiname, r?.zaehler]).toEqual(['Anna', 'abc', null, 'IMG.MOV', 4]);
		expect(saveState.unsaved.size).toBe(0);
		expect(asksBeforeUnload()).toBe(false);
		expect(holdsReportLock(id)).toBe(false);
	});

	test('the deleted-report guard holds under the lock held since parking', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		storageFull(false);
		await deleteReport(db, id);

		await retryAll();
		expect(await getReport(db, id)).toBeUndefined();
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		saveState.unsaved = new Map();
	});

	test('a retry that took the lock and finds the report changed or deleted gives the lock back', async () => {
		for (const change of ['saved', 'deleted'] as const) {
			const s = fresh();
			s.edit('fahrerin', 'Anna');
			await s.flush();
			const id = s.report.kennung;
			const other = await holdLock(reportLock(id));
			storageFull(true);
			s.edit('gesamtbild', 'abc');
			await s.dispose();
			expect(holdsReportLock(id)).toBe(false);

			// The other window changes the report, then lets go of the lock.
			storageFull(false);
			if (change === 'saved') {
				const { format: _f, videoVerweis: _v, zaehler: _z, ...data } = (await getReport(db, id))!;
				await saveReport(db, { ...data, coach: 'fremd' });
			} else await deleteReport(db, id);
			other!.release();

			await retryAll();
			expect((await getReport(db, id))?.gesamtbild).toBe(change === 'saved' ? '' : undefined);
			expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
			expect(asksBeforeUnload()).toBe(true);
			expect(holdsReportLock(id)).toBe(false);
			expect(heldLocks.has(reportLock(id))).toBe(false);
			saveState.unsaved = new Map();
		}
	});

	test('a retry that saves while the window opens the report again keeps the lock (spec 4.8)', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		expect(holdsReportLock(id)).toBe(true);
		// The window opens the report again: its new session counts on the lock the parked one holds.
		const previous = setReportOpenCheck((open) => open === id);
		try {
			storageFull(false);
			await retryAll();
			expect((await getReport(db, id))?.gesamtbild).toBe('abc');
			expect(saveState.unsaved.size).toBe(0);
			expect(asksBeforeUnload()).toBe(false);
			expect(holdsReportLock(id)).toBe(true);
		} finally {
			setReportOpenCheck(previous);
			releaseReportLock(id);
		}
	});

	test('a retry that took the lock and finds the report changed keeps it while the window opens the report again (spec 4.8)', async () => {
		for (const open of [true, false]) {
			const s = fresh();
			s.edit('fahrerin', 'Anna');
			await s.flush();
			const id = s.report.kennung;
			const other = await holdLock(reportLock(id));
			storageFull(true);
			s.edit('gesamtbild', 'abc');
			await s.dispose();
			expect(holdsReportLock(id)).toBe(false);

			// The other window saves the report (the counter moves), then lets go of the lock.
			storageFull(false);
			const { format: _f, videoVerweis: _v, zaehler: _z, ...data } = (await getReport(db, id))!;
			await saveReport(db, { ...data, coach: 'fremd' });
			other!.release();

			// The window opens the report again while the retry reads it under the lock it just took.
			const reading = retryAll();
			const previous = setReportOpenCheck((x) => open && x === id);
			try {
				await reading;
				expect((await getReport(db, id))?.gesamtbild).toBe('');
				expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
				expect(holdsReportLock(id)).toBe(open);
			} finally {
				setReportOpenCheck(previous);
				releaseReportLock(id);
				saveState.unsaved = new Map();
			}
		}
	});

	test('a retry that saves gives the lock back while the window has the report not open', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		const previous = setReportOpenCheck((open) => open !== id);
		try {
			storageFull(false);
			await retryAll();
			expect((await getReport(db, id))?.gesamtbild).toBe('abc');
			expect(holdsReportLock(id)).toBe(false);
			expect(heldLocks.has(reportLock(id))).toBe(false);
		} finally {
			setReportOpenCheck(previous);
		}
	});

	test('open revives the parked session with its unsaved input', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		storageFull(false);
		const b = await ReportSession.open(db, id);
		expect(b).toBe(s);
		expect(b.report.gesamtbild).toBe('abc');
		expect(holdsReportLock(id)).toBe(true);

		b.edit('coach', 'Ben');
		await b.flush();
		const r = await getReport(db, id);
		expect([r?.gesamtbild, r?.coach]).toEqual(['abc', 'Ben']);
		expect(saveState.unsaved.size).toBe(0);
		// The lock stays with the window; the report page releases it.
		expect(holdsReportLock(id)).toBe(true);
	});

	test('open revives the parked session after a change under the lock held since parking', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		storageFull(false);
		const info = { dateiname: 'IMG.MOV', groesse: 10, dauer: 4 };
		await setVideoRef(db, id, 'v.mp4', info);
		const b = await ReportSession.open(db, id);
		expect(b).toBe(s);
		expect(b.report.gesamtbild).toBe('abc');
		// The revived session knows the video entered while it was parked.
		expect(b.report.video).toEqual(info);
	});

	test('a retry that saves while open runs: open gives a fresh session, not the one that left the register', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		storageFull(false);
		// The retry saves while open reads the prefs, after open has seen the session parked.
		const realGetPrefs = settings.getPrefs;
		const spy = spyOn(settings, 'getPrefs').mockImplementationOnce(async (d) => {
			await retryAll();
			return realGetPrefs(d);
		});
		const b = await ReportSession.open(db, id);
		spy.mockRestore();
		sessions.push(b);
		// The retry saved and unparked `s` (giving back its lock): reviving it would leave a session that the
		// register and the retry no longer know.
		expect(b).not.toBe(s);
		expect(b.report.gesamtbild).toBe('abc');
		expect((await getReport(db, id))?.gesamtbild).toBe('abc');
		b.edit('coach', 'Ben');
		await b.flush();
		expect((await getReport(db, id))?.coach).toBe('Ben');
	});

	test('open after another window saved the report opens it fresh and leaves the parked session', async () => {
		// Parked while another window held the lock, so this window has not held it since parking.
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		const id = s.report.kennung;
		const other = await holdLock(reportLock(id));
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		storageFull(false);
		const { format: _f, videoVerweis: _v, zaehler: _z, ...data } = (await getReport(db, id))!;
		await saveReport(db, { ...data, coach: 'fremd' });
		other!.release();

		const b = await ReportSession.open(db, id);
		sessions.push(b);
		expect(b).not.toBe(s);
		expect([b.report.gesamtbild, b.report.coach]).toEqual(['', 'fremd']);
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);
	});
});

describe('storage full', () => {
	test('quota error keeps the edit in the window and sets full', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.flush();
		expect(s.report.gesamtbild).toBe('abc');
		expect(saveState.full).toBe(true);
		expect([...saveState.unsaved.values()]).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);
		expect((await getReport(db, s.report.kennung))?.gesamtbild).toBe('');

		s.edit('coach', 'Ben');
		await s.flush();
		expect([...saveState.unsaved.values()]).toEqual([{ label: 'Gesamtbild', text: 'abc' }, { label: 'Coach', text: 'Ben' }]);

		storageFull(false);
		await retryAll();
		const r = await getReport(db, s.report.kennung);
		expect([r?.gesamtbild, r?.coach]).toEqual(['abc', 'Ben']);
		expect(saveState.full).toBe(false);
		expect(saveState.unsaved.size).toBe(0);
		expect(asksBeforeUnload()).toBe(false);
	});

	test('a later save attempt saves everything unsaved', async () => {
		const s = fresh();
		storageFull(true);
		s.edit('fahrerin', 'Anna');
		await s.flush();
		expect(s.persisted).toBe(false);
		expect(saveState.full).toBe(true);
		storageFull(false);
		s.set((r) => ({ ...r, datum: '2026-12-01' }));
		await s.flush();
		const r = await getReport(db, s.report.kennung);
		expect([r?.fahrerin, r?.datum]).toEqual(['Anna', '2026-12-01']);
		expect(s.persisted).toBe(true);
		expect(saveState.full).toBe(false);
	});
});

describe('a save that fails for another reason', () => {
	const broken = () => new DOMException('Connection to Indexed Database server lost.', 'UnknownError');
	/** Every write of a record fails. */
	function writesFail(): void {
		IDBObjectStore.prototype.put = () => { throw broken(); };
	}

	test('the edit stays in the window, and the band is another one than for a full storage', async () => {
		const s = fresh();
		await s.flush();
		writesFail();
		s.edit('gesamtbild', 'abc');
		await expect(s.flush()).rejects.toMatchObject({ name: 'UnknownError' });
		expect([saveState.failed, saveState.full]).toEqual([true, false]);
		expect(unsaved()).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		expect(asksBeforeUnload()).toBe(true);

		storageFull(false);
		await retryAll();
		expect(saveState.failed).toBe(false);
		expect(unsaved()).toEqual([]);
		expect((await getReport(db, s.report.kennung))?.gesamtbild).toBe('abc');
	});

	test('the last failure says why', async () => {
		const s = fresh();
		await s.flush();
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.flush();
		writesFail();
		s.edit('coach', 'Ben');
		await s.flush().catch(() => {});
		expect([saveState.failed, saveState.full]).toEqual([true, false]);
		storageFull(true);
		await retryAll();
		expect([saveState.failed, saveState.full]).toEqual([false, true]);
	});

	test('once a save works again, the input of the other reports is tried, too', async () => {
		const [a, b] = [fresh(), fresh()];
		await a.flush();
		await b.flush();
		writesFail();
		a.edit('gesamtbild', 'abc');
		await a.dispose().catch(() => {});
		expect(saveState.failed).toBe(true);
		storageFull(false);
		b.edit('gesamtbild', 'def');
		await b.flush();
		await wait(20);
		expect(unsaved()).toEqual([]);
		expect((await getReport(db, a.report.kennung))?.gesamtbild).toBe('abc');
	});

	test('the connection is gone and does not open: the save asks for it once, the band does not wait twice', async () => {
		const s = fresh();
		await s.flush();
		let asked = 0;
		let next: IDBDatabase | null = null;
		const before = onLostConnection(async () => (asked++, next));
		try {
			db.close();
			s.edit('gesamtbild', 'abc');
			await expect(s.flush()).rejects.toMatchObject({ name: 'InvalidStateError' });
			expect([asked, saveState.failed]).toEqual([1, true]);

			const r = await openDb();
			if (r.status === 'ok') db = next = r.db;
			await retryAll();
			expect([saveState.failed, unsaved()]).toEqual([false, []]);
		} finally {
			onLostConnection(before);
		}
	});

	test('the connection goes in the middle of a save: it opens again and nobody hears of it', async () => {
		const s = fresh();
		await s.flush();
		const lost = db;
		const before = onLostConnection(async () => {
			const r = await openDb();
			if (r.status === 'ok') db = r.db;
			return db;
		});
		try {
			IDBObjectStore.prototype.put = () => {
				storageFull(false);
				lost.close();
				throw broken();
			};
			s.edit('gesamtbild', 'abc');
			await s.flush();
			expect(db).not.toBe(lost);
			expect([saveState.failed, unsaved()]).toEqual([false, []]);
			expect((await listReports(db)).map((r) => r.gesamtbild)).toEqual(['abc']);
		} finally {
			onLostConnection(before);
		}
	});
});

describe('changes of this window outside the session (task 19)', () => {
	test('store writes a new report at once, before its first video', async () => {
		const s = fresh();
		await s.store();
		const [r] = await listReports(db);
		expect(r.kennung).toBe(s.report.kennung);
		expect(r.auswahl).toHaveLength(17);
		expect(s.persisted).toBe(true);

		// A stored report stays as it is.
		await s.store();
		expect((await getReport(db, s.report.kennung))?.zaehler).toBe(r.zaehler);
	});

	test('syncStored takes over the video and the counter, so a parked retry still writes', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		const id = s.report.kennung;
		const info = { dateiname: 'IMG.MOV', groesse: 10, dauer: 4 };
		await setVideoRef(db, id, 'v.mp4', info);
		s.syncStored((await getReport(db, id))!);
		expect(s.report.video).toEqual(info);

		// Parked while another window holds the lock: the retry checks the counter.
		const other = await holdLock(reportLock(id));
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		storageFull(false);
		other!.release();
		await retryAll();
		const r = await getReport(db, id);
		expect([r?.gesamtbild, r?.videoVerweis, r?.video]).toEqual(['abc', 'v.mp4', info]);
		expect(saveState.unsaved.size).toBe(0);
	});

	test('syncStored never lowers the counter the session knows', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		const id = s.report.kennung;
		const old = (await getReport(db, id))!;
		s.edit('coach', 'Ben');
		await s.flush();
		s.syncStored(old);

		const other = await holdLock(reportLock(id));
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.dispose();
		storageFull(false);
		other!.release();
		await retryAll();
		expect((await getReport(db, id))?.gesamtbild).toBe('abc');
	});

	test('end stops the session without saving, also a parked one, before its report is deleted (spec 4.4)', async () => {
		const s = await parkedSession();
		const id = s.report.kennung;
		await s.end();
		storageFull(false);
		await deleteReport(db, id);
		await retryAll();
		expect(await getReport(db, id)).toBeUndefined();
		expect(asksBeforeUnload()).toBe(false);
		// The lock stays with the caller, who lets go of it after the deletion.
		expect(holdsReportLock(id)).toBe(true);
		saveState.unsaved = new Map();
	});

	test('end drops text that waits for its delay', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		s.edit('coach', 'Ben');
		await s.end();
		await wait(SAVE_DELAY + 50);
		expect((await getReport(db, s.report.kennung))?.coach).toBe('');
		s.edit('coach', 'Cem');
		await s.flush();
		expect((await getReport(db, s.report.kennung))?.coach).toBe('');
	});
});

describe('unsaved entries for a window that yields (spec 10.4)', () => {
	test('input waiting for its save is listed, and nothing once it is saved', async () => {
		const s = fresh();
		await s.flush();
		s.edit('fahrerin', 'Anna');
		expect([...s.unsavedEntries()]).toEqual([[`${s.report.kennung}/fahrerin`, { label: 'Fahrer*in', text: 'Anna' }]]);
		await s.flush();
		expect(s.unsavedEntries().size).toBe(0);
	});

	test('a failed save stays listed under the key of saveState, without a double', async () => {
		const s = fresh();
		s.edit('fahrerin', 'Anna');
		await s.flush();
		storageFull(true);
		s.edit('gesamtbild', 'abc');
		await s.flush();
		expect([...s.unsavedEntries().keys()]).toEqual([...saveState.unsaved.keys()]);
	});

	test('a parked session lists its input', async () => {
		const s = await parkedSession();
		// Parked sessions of earlier tests stay in the module-wide register (Task 12 minor): only this one counts.
		const own = [...parkedUnsavedEntries()].filter(([key]) => key.startsWith(`${s.report.kennung}/`));
		expect(own.map(([, entry]) => entry)).toEqual([{ label: 'Gesamtbild', text: 'abc' }]);
		storageFull(false);
	});
});

describe('ranking after a slip (spec 7.3)', () => {
	const [a, b, c] = catalog.merkmale.map((m) => m.id);
	let session: ReportSession;

	/** Every change keeps the ranking of the report within the rules (spec 4.11). */
	function change(to: Parameters<ReportSession['set']>[0]): void {
		session.set(to);
		expect(applyRankingRules(session.report).dropped).toEqual([]);
	}
	const rate = (id: string, ampel: Ampel | null) =>
		change((r) => ({ ...r, bewertungen: r.bewertungen.map((x) => (x.merkmal === id ? { ...x, ampel } : x)) }));
	const choose = (auswahl: string[]) => change((r) => ({ ...r, auswahl }));
	const rank = (rangfolge: string[]) => change((r) => ({ ...r, rangfolge }));

	beforeEach(() => {
		session = fresh();
		change((r) => ({
			...r,
			bewertungen: [a, b, c].map((merkmal) => ({ merkmal, ampel: 'rot' as const, hinweis: '' })),
			rangfolge: [a, b, c]
		}));
	});

	test('a slip to green and back returns the fault to its rank', () => {
		rate(b, 'gruen');
		expect(session.report.rangfolge).toEqual([a, c]);
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([a, b, c]);
	});

	test('clearing the level and rating again, deselecting and selecting again do the same', () => {
		rate(b, null);
		expect(session.report.rangfolge).toEqual([a, c]);
		rate(b, 'gelb');
		expect(session.report.rangfolge).toEqual([a, b, c]);

		const all = [...session.report.auswahl];
		choose(all.filter((id) => id !== a && id !== b));
		expect(session.report.rangfolge).toEqual([c]);
		choose(all);
		expect(session.report.rangfolge).toEqual([a, b, c]);
	});

	test('a change by hand replaces what was remembered', () => {
		rate(b, 'gruen');
		rank([c, a]);
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([c, a]);
	});

	test('an emptied ranking is remembered as empty', () => {
		rate(b, 'gruen');
		rank([]);
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([]);
	});

	test('only the valid ranking is stored, and after reopening only that counts', async () => {
		rate(b, 'gruen');
		await session.dispose();
		const id = session.report.kennung;
		expect((await getReport(db, id))?.rangfolge).toEqual([a, c]);
		session = await ReportSession.open(db, id);
		sessions.push(session);
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([a, c]);
	});

	test('a parked session that is opened again forgets the dropped rank', async () => {
		await session.flush();
		storageFull(true);
		rate(b, 'gruen');
		await session.dispose();
		session = await ReportSession.open(db, session.report.kennung);
		storageFull(false);
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([a, c]);
	});

	test('the notice names the fault that dropped out just now, once', () => {
		rate(b, 'gruen');
		expect(session.droppedNotice).toBe(`${catalog.merkmale[1].fassungen.Ski.kurz} steht nicht mehr in der Rangfolge.`);
		rate(a, 'orange');
		expect(session.droppedNotice).toBeNull();
		rate(b, 'rot');
		expect(session.report.rangfolge).toEqual([a, b, c]);
	});

	test('a switch of the discipline there and back returns the former ranks', () => {
		const onlySki = catalog.merkmale.find((m) => !m.fassungen.Snowboard?.fassung)!.id;
		change((r) => ({
			...r,
			bewertungen: [...r.bewertungen, { merkmal: onlySki, ampel: 'rot' as const, hinweis: '' }],
			rangfolge: [a, onlySki, b]
		}));
		session.chooseDiscipline('Snowboard');
		expect(session.report.rangfolge).toEqual([a, b]);
		session.chooseDiscipline('Ski');
		expect(session.report.rangfolge).toEqual([a, onlySki, b]);
	});
});
