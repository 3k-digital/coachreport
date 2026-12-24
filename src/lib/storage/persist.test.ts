import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { openDb } from './db.ts';
import { PERSIST_KEY, persistAnswer, persistOnCreate, persistOnStart, requestPersistence } from './persist.ts';
import { freshIndexedDb } from './testing.ts';

let db: IDBDatabase;
let answers: (boolean | Error)[];
let calls: number;
const original = Object.getOwnPropertyDescriptor(navigator, 'storage');

/** `navigator.storage.persist` answers from `answers`, one per call; `undefined` removes it. */
function fakePersist(list: (boolean | Error)[] | undefined): void {
	answers = list ?? [];
	calls = 0;
	const persist = async () => {
		const next = answers[calls++];
		if (next instanceof Error) throw next;
		return next ?? false;
	};
	Object.defineProperty(navigator, 'storage', { configurable: true, value: list ? { persist } : {} });
}

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
});

afterEach(() => {
	if (original) Object.defineProperty(navigator, 'storage', original);
	else delete (navigator as { storage?: unknown }).storage;
});

describe('requestPersistence', () => {
	test('returns the answer of persist()', async () => {
		fakePersist([true, false]);
		expect(await requestPersistence()).toBe(true);
		expect(await requestPersistence()).toBe(false);
	});

	test('is null without persist() and silent on errors', async () => {
		fakePersist(undefined);
		expect(await requestPersistence()).toBeNull();
		fakePersist([new Error('denied')]);
		expect(await requestPersistence()).toBeNull();
	});
});

describe('the rule of spec 4.7', () => {
	test('a start before the first report asks nothing', async () => {
		fakePersist([true]);
		expect(await persistOnStart(db, false)).toBeNull();
		expect(calls).toBe(0);
	});

	test('a start with reports but no remembered answer asks and remembers it', async () => {
		// E.g. the answer of the first report could not be written, or the reports came before this rule.
		fakePersist([false, true]);
		expect(await persistOnStart(db, true)).toBe(false);
		expect(await persistAnswer(db)).toBe(false);
		expect(await persistOnStart(db, true)).toBe(true);
		expect(calls).toBe(2);
	});

	test('the first report asks and remembers the answer; later reports do not ask', async () => {
		fakePersist([false, true]);
		expect(await persistOnCreate(db)).toBe(false);
		expect(await persistAnswer(db)).toBe(false);
		expect(await persistOnCreate(db)).toBe(false);
		expect(calls).toBe(1);
	});

	test('every start asks again while the answer is no, and stops after a yes', async () => {
		fakePersist([false, false, true]);
		await persistOnCreate(db);
		expect(await persistOnStart(db, true)).toBe(false);
		expect(await persistOnStart(db, true)).toBe(true);
		expect(await persistOnStart(db, true)).toBe(true);
		expect(calls).toBe(3);
		expect(await persistAnswer(db)).toBe(true);
	});

	test('without persist() nothing is remembered', async () => {
		fakePersist(undefined);
		expect(await persistOnCreate(db)).toBeNull();
		expect(await persistAnswer(db)).toBeNull();
		const keys = await new Promise<IDBValidKey[]>((resolve) => {
			const req = db.transaction('einstellungen').objectStore('einstellungen').getAllKeys();
			req.onsuccess = () => resolve(req.result);
		});
		expect(keys).not.toContain(PERSIST_KEY);
	});

	test('a failing write of the answer stays silent', async () => {
		fakePersist([false]);
		db.close();
		expect(await persistOnCreate(db)).toBe(false);
	});
});
