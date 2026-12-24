import { afterAll, afterEach, describe, expect, mock, spyOn, test } from 'bun:test';
import type { ReportSession } from '#lib/report/session.svelte.ts';
import * as locks from '#lib/storage/locks.ts';

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: { testinstanz: false, appVersion: '9.8.7', commit: 'abc1234' } }));
const { versions, watchVersionChanges, yieldToOtherVersion } = await import('./versions.svelte.ts');

// Closing the lock register is for good, and other test files share the module: the yield here leaves it open.
const closeLocks = spyOn(locks, 'closeReportLocks').mockImplementation(() => {});
afterAll(() => closeLocks.mockRestore());

/** A stand-in for the window's connection: it only fires `versionchange` and counts `close`. */
function fakeDb(): IDBDatabase & { closed: number } {
	const target = new EventTarget() as IDBDatabase & { closed: number };
	target.closed = 0;
	target.close = () => void target.closed++;
	return target;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
	versions.yielded = null;
});

describe('watchVersionChanges', () => {
	test('a versionchange while the yield still saves does not cut the save window', async () => {
		const db = fakeDb();
		let finishFlush!: () => void;
		const flushed = new Promise<void>((resolve) => (finishFlush = resolve));
		const session = { flush: () => flushed, unsavedEntries: () => [], end: async () => {} } as unknown as ReportSession;
		watchVersionChanges(db, () => session);

		// A service worker takeover starts the yield; the session's save is still running.
		const yielding = yieldToOtherVersion();
		await tick();
		expect(versions.yielded).toEqual({ unsaved: null });

		db.dispatchEvent(new Event('versionchange'));
		await tick();
		expect(db.closed).toBe(0);

		finishFlush();
		await yielding;
		expect(db.closed).toBeGreaterThanOrEqual(1);
	});

	test('a versionchange after the yield ended closes the connection', async () => {
		const db = fakeDb();
		const session = { flush: async () => {}, unsavedEntries: () => [], end: async () => {} } as unknown as ReportSession;
		watchVersionChanges(db, () => session);
		await yieldToOtherVersion();
		const before = db.closed;

		db.dispatchEvent(new Event('versionchange'));
		expect(db.closed).toBe(before + 1);
	});
});
