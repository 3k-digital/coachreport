import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { IDBObjectStore as FakeIDBObjectStore } from 'fake-indexeddb';
import { baseReport } from '../rules.fixtures.ts';
import { openDb } from './db.ts';
import { deleteReportFully, removeVideo } from './remove.ts';
import { createIfAbsent, getReport, setVideoRef } from './reports.ts';
import { freshIndexedDb } from './testing.ts';

// A full storage as measured in Chrome: after a rejected write its bytes can stay counted, even once the
// report's file is gone, until another readwrite transaction commits. Retrying the rejected write alone
// does not help, because it aborts every time.
const realPut = FakeIDBObjectStore.prototype.put;
const realDelete = FakeIDBObjectStore.prototype.delete;
let db: IDBDatabase;
let removed: string[];

beforeEach(async () => {
	freshIndexedDb();
	const r = await openDb();
	if (r.status !== 'ok') throw new Error(r.status);
	db = r.db;
	await createIfAbsent(db, { ...baseReport({ kennung: 'r1' }), format: 1, videoVerweis: null, zaehler: 0 }, []);
	await setVideoRef(db, 'r1', 'v.mov', { dateiname: 'IMG_1.MOV', groesse: 10, dauer: 12 });

	removed = [];
	const dir = {
		getDirectoryHandle: async () => dir,
		removeEntry: async (name: string) => void removed.push(name)
	};
	Object.defineProperty(navigator, 'storage', { configurable: true, value: { getDirectory: async () => dir } });
	Object.defineProperty(navigator, 'locks', {
		configurable: true,
		value: { request: async (_name: string, _opts: unknown, cb: (lock: object) => unknown) => cb({}) }
	});
});

afterEach(() => {
	FakeIDBObjectStore.prototype.put = realPut;
	FakeIDBObjectStore.prototype.delete = realDelete;
	delete (navigator as { locks?: unknown }).locks;
	delete (navigator as { storage?: unknown }).storage;
});

const quota = () => new DOMException('The quota has been exceeded.', 'QuotaExceededError');

/** Every `put` or `delete` on `reports` fails with what `failure` returns for its number, from 1 on. */
function failWrites(method: 'put' | 'delete', failure: (n: number) => DOMException | null): () => number {
	const real = method === 'put' ? realPut : realDelete;
	let n = 0;
	FakeIDBObjectStore.prototype[method] = function (this: InstanceType<typeof FakeIDBObjectStore>, ...args: never[]) {
		if (this.name !== 'reports') return Reflect.apply(real, this, args);
		const error = failure(++n);
		if (error) throw error;
		return Reflect.apply(real, this, args);
	} as never;
	return () => n;
}

/** Calls `onCommit` after every readwrite transaction that committed. */
function onReadwriteCommit(onCommit: () => void): void {
	const transaction = db.transaction.bind(db);
	db.transaction = (stores, mode, options) => {
		const tx = transaction(stores, mode, options);
		if (mode === 'readwrite') tx.addEventListener('complete', onCommit);
		return tx;
	};
}

describe('removeVideo with a full storage', () => {
	test('the write after the delete succeeds once another transaction committed', async () => {
		let full = true;
		onReadwriteCommit(() => (full = false));
		failWrites('put', () => (full ? quota() : null));

		expect(await removeVideo(db, 'r1')).toBe('entfernt');
		expect(removed).toEqual(['v.mov']);
		expect((await getReport(db, 'r1'))?.videoVerweis).toBeNull();
	});

	test('a storage that stays full reaches the caller after a fixed number of tries', async () => {
		const writes = failWrites('put', () => quota());

		await expect(removeVideo(db, 'r1')).rejects.toMatchObject({ name: 'QuotaExceededError' });
		// The write before the delete, the one after it, and three more.
		expect(writes()).toBe(5);
	});

	test('another error of the write after the delete is not retried', async () => {
		const writes = failWrites('put', (n) => (n === 1 ? quota() : new DOMException('broken', 'UnknownError')));

		await expect(removeVideo(db, 'r1')).rejects.toMatchObject({ name: 'UnknownError' });
		expect(writes()).toBe(2);
	});
});

describe('deleteReportFully with a full storage', () => {
	test('the write after the delete of the folder is tried again', async () => {
		failWrites('delete', (n) => (n <= 2 ? quota() : null));

		expect(await deleteReportFully(db, 'r1')).toBe('geloescht');
		expect(removed).toEqual(['r1']);
		expect(await getReport(db, 'r1')).toBeUndefined();
	});
});
