import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { forceCloseDatabase as lose, IDBVersionChangeEvent } from 'fake-indexeddb';
import type { ReportSession } from '#lib/report/session.svelte.ts';
import { markSaved, markUnsaved, onRetry, saveState } from '#lib/report/save-state.svelte.ts';
import { DB_NAME, openDb } from '#lib/storage/db.ts';
import * as locks from '#lib/storage/locks.ts';
import { listReports } from '#lib/storage/reports.ts';
import { freshIndexedDb } from '#lib/storage/testing.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: { testinstanz: false, appVersion: '9.8.7', commit: 'abc1234' } }));
const { app, connect, openOrReload } = await import('./startup.svelte.ts');
const { versions } = await import('./versions.svelte.ts');

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Another window wants to lift the database. */
const lift = (db: IDBDatabase) => db.dispatchEvent(new IDBVersionChangeEvent('versionchange') as unknown as Event);

/** Opening the database fails, at once or only as the test gives it back. */
function breakOpening(how: 'fails' | 'hangs'): () => void {
	const waiting: (() => void)[] = [];
	const spy = spyOn(indexedDB, 'open').mockImplementation(() => {
		const req = { error: new DOMException('Connection lost', 'UnknownError') } as unknown as IDBOpenDBRequest;
		const fail = () => req.onerror?.(new Event('error'));
		if (how === 'fails') setTimeout(fail);
		else waiting.push(fail);
		return req;
	});
	return () => {
		spy.mockRestore();
		for (const fail of waiting) fail();
	};
}

let first: IDBDatabase;
/** How often what could not be saved was tried again. */
let tries = 0;
let stopTries: () => void;
let reload: ReturnType<typeof spyOn>;
let closeLocks: ReturnType<typeof spyOn>;

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	first = r.db;
	connect(first, () => null as ReportSession | null);
	tries = 0;
	stopTries = onRetry(async () => void tries++);
	reload = spyOn(location, 'reload').mockImplementation(() => {});
	// Closing the lock register is for good, and other test files share the module.
	closeLocks = spyOn(locks, 'closeReportLocks').mockImplementation(() => {});
});

afterEach(() => {
	stopTries();
	app.db?.close();
	app.db = null;
	versions.yielded = null;
	saveState.full = saveState.failed = false;
	saveState.unsaved = new Map();
	reload.mockRestore();
	closeLocks.mockRestore();
});

describe('a connection the browser has lost (spec 4.5)', () => {
	test('it opens again by itself after `close`, and what is unsaved is tried again', async () => {
		await wait(1100);
		lose(first as never);
		await wait(50);
		expect(app.db).not.toBe(first);
		expect(tries).toBe(1);
		expect(await listReports(app.db!)).toEqual([]);
	});

	test('the next transaction opens it, also for who still holds the old one', async () => {
		first.close();
		expect(await listReports(first)).toEqual([]);
		const second = app.db!;
		expect(second).not.toBe(first);
		expect(await listReports(first)).toEqual([]);
		expect(app.db).toBe(second);
	});

	test('it opens again every time it is lost, for one who holds the first as long as the report stays open', async () => {
		first.close();
		await listReports(first);
		for (let i = 0; i < 3; i++) {
			const before = app.db!;
			before.close();
			expect(await listReports(first)).toEqual([]);
			expect(app.db).not.toBe(before);
		}
	});

	test('several at once open it once', async () => {
		const open = spyOn(indexedDB, 'open');
		first.close();
		await Promise.all([listReports(first), listReports(first), listReports(first)]);
		expect(open).toHaveBeenCalledTimes(1);
		open.mockRestore();
	});

	test('one that is lost again at once is not opened over and over', async () => {
		const open = spyOn(indexedDB, 'open');
		await wait(1100);
		for (let i = 0; i < 5; i++) {
			lose(app.db as never);
			await wait(20);
		}
		expect(open).toHaveBeenCalledTimes(1);
		open.mockRestore();
	});

	test('if it does not open, the transaction fails with its own error; the next one tries anew', async () => {
		const heal = breakOpening('fails');
		first.close();
		await expect(listReports(first)).rejects.toMatchObject({ name: 'InvalidStateError' });
		heal();
		expect(await listReports(first)).toEqual([]);
	});

	test('an opening that never answers holds a save up for two seconds, no longer', async () => {
		const heal = breakOpening('hangs');
		first.close();
		const before = performance.now();
		await expect(listReports(first)).rejects.toMatchObject({ name: 'InvalidStateError' });
		expect(performance.now() - before).toBeLessThan(2500);
		heal();
	});

	test('the person has deleted the data meanwhile: nothing is written back, the start page loads', async () => {
		const leave = spyOn(location, 'replace').mockImplementation(() => {});
		first.close();
		await new Promise((resolve) => (indexedDB.deleteDatabase(DB_NAME).onsuccess = resolve));
		for (let i = 0; i < 2; i++) await expect(listReports(first)).rejects.toMatchObject({ name: 'InvalidStateError' });
		expect(leave.mock.calls).toEqual([['/']]);
		expect(await indexedDB.databases()).toEqual([]);
		leave.mockRestore();
	});

	test('a connection of somebody else stays closed', async () => {
		const other = await openDb();
		if (other.status !== 'ok') throw new Error(other.status);
		other.db.close();
		await expect(listReports(other.db)).rejects.toMatchObject({ name: 'InvalidStateError' });
	});
});

describe('another version (spec 10.4)', () => {
	test('a window that yields does not open the database again', async () => {
		lift(first);
		await wait(20);
		expect(versions.yielded).toEqual({ unsaved: [] });
		const open = spyOn(indexedDB, 'open');
		await expect(listReports(first)).rejects.toMatchObject({ name: 'InvalidStateError' });
		expect(open).not.toHaveBeenCalled();
		open.mockRestore();
	});

	test('the connection opened again yields as the first one did', async () => {
		first.close();
		await listReports(first);
		const second = app.db!;
		lift(second);
		await wait(20);
		expect(versions.yielded).toEqual({ unsaved: [] });
		expect(() => second.transaction('reports')).toThrow();
	});

	test('a newer version lifted the database while the connection was lost: the window yields', async () => {
		first.close();
		await new Promise<void>((resolve) => {
			const req = indexedDB.open(DB_NAME, 9);
			req.onsuccess = () => {
				req.result.close();
				resolve();
			};
		});
		await expect(listReports(first)).rejects.toMatchObject({ name: 'InvalidStateError' });
		await wait(20);
		expect(versions.yielded).toEqual({ unsaved: [] });
	});
});

describe('„Neu laden“', () => {
	const input = new Map([['coach', { label: 'Coach', text: 'Ben' }]]);

	test('opens the database once more and saves; the page stays', async () => {
		markUnsaved('r1', input, false);
		const stop = onRetry(async () => {
			await listReports(first);
			saveState.failed = false;
		});
		await openOrReload();
		stop();
		expect(app.db).not.toBe(first);
		expect(reload).not.toHaveBeenCalled();
	});

	test('after a second loss it saves what waits before it judges', async () => {
		first.close();
		await listReports(first);
		app.db!.close();
		markUnsaved('r1', input, false);
		const stop = onRetry(async () => {
			tries++;
			await listReports(first);
			await wait(50);
			markSaved('r1');
		});
		tries = 0;
		await openOrReload();
		stop();
		expect(reload).not.toHaveBeenCalled();
		expect(saveState.failed).toBe(false);
	});

	test('if opening never answers it loads the page anew within two seconds', async () => {
		const heal = breakOpening('hangs');
		markUnsaved('r1', input, false);
		const stop = onRetry(async () => void (await listReports(first)));
		const before = performance.now();
		await openOrReload();
		expect(performance.now() - before).toBeLessThan(2500);
		expect(reload).toHaveBeenCalledTimes(1);
		stop();
		heal();
	});

	test('loads the page anew if the database does not open', async () => {
		const heal = breakOpening('fails');
		await openOrReload();
		heal();
		expect(reload).toHaveBeenCalledTimes(1);
	});

	test('loads the page anew if the input still cannot be saved', async () => {
		markUnsaved('r1', input, false);
		await openOrReload();
		expect(reload).toHaveBeenCalledTimes(1);
	});
});
