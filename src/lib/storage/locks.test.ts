import { afterAll, beforeAll, expect, test } from 'bun:test';

// happy-dom has no Web Locks. The stand-in grants every lock on the next microtask and records releases.
const released: string[] = [];
const original = Object.getOwnPropertyDescriptor(navigator, 'locks');
beforeAll(() => {
	Object.defineProperty(navigator, 'locks', {
		configurable: true,
		value: {
			request: (name: string, _opts: unknown, cb: (lock: object) => Promise<void>) =>
				Promise.resolve().then(() => cb({}).then(() => void released.push(name)))
		}
	});
});
afterAll(() => {
	if (original) Object.defineProperty(navigator, 'locks', original);
	else delete (navigator as { locks?: unknown }).locks;
});

// A fresh copy of the module: closing the register is for good, other test files share the cached one.
const fresh = () => import(`./locks.ts?closed=${Math.random()}`) as Promise<typeof import('./locks.ts')>;

test('a report lock granted after the window let go of its locks is released at once (spec 10.4)', async () => {
	const locks = await fresh();
	expect(await locks.acquireReportLock('a')).toBe(true);
	const late = locks.acquireReportLock('b');
	locks.closeReportLocks();
	expect(locks.holdsReportLock('a')).toBe(false);
	expect(await late).toBe(false);
	expect(locks.holdsReportLock('b')).toBe(false);
	await Promise.resolve();
	expect(released).toContain(locks.reportLock('b'));
	expect(await locks.acquireReportLock('c')).toBe(false);
	expect(locks.heldReportLocks()).toEqual([]);
});
