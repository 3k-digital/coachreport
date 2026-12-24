import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { IDBDatabase as FakeIDBDatabase } from 'fake-indexeddb';
import { DB_NAME } from './db.ts';
import { checkStartup } from './startup.ts';
import { freshIndexedDb } from './testing.ts';

// happy-dom has neither Web Locks nor OPFS. The fakes only make the probe reach its OPFS step; the
// Worker stand-in records that it was started and fails, so a started probe ends in `fehlt/opfs`.
let workersStarted = 0;
const realWorker = globalThis.Worker;
const realCreateStore = FakeIDBDatabase.prototype.createObjectStore;

beforeEach(() => {
	freshIndexedDb();
	workersStarted = 0;
	Object.defineProperty(navigator, 'locks', {
		configurable: true,
		value: { request: (_name: string, cb: () => Promise<unknown>) => cb() }
	});
	Object.defineProperty(navigator, 'storage', { configurable: true, value: { getDirectory: () => Promise.reject() } });
	globalThis.Worker = class {
		constructor() {
			workersStarted++;
			throw new Error('no worker in unit tests');
		}
	} as unknown as typeof Worker;
});

afterEach(() => {
	delete (navigator as { locks?: unknown }).locks;
	delete (navigator as { storage?: unknown }).storage;
	globalThis.Worker = realWorker;
	FakeIDBDatabase.prototype.createObjectStore = realCreateStore;
});

function openRaw(version: number): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(DB_NAME, version);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

describe('checkStartup', () => {
	test('control: a usable database goes on to the OPFS probe in the worker', async () => {
		expect(await checkStartup()).toEqual({ status: 'fehlt', was: 'opfs' });
		expect(workersStarted).toBe(1);
	});

	test('a worker that never answers: after the timeout OPFS counts as missing, the probe lock is free (spec 4.10)', async () => {
		let terminated = 0;
		let lockFreed = false;
		Object.defineProperty(navigator, 'locks', {
			configurable: true,
			value: { request: (_name: string, cb: () => Promise<unknown>) => cb().finally(() => (lockFreed = true)) }
		});
		globalThis.Worker = class {
			onmessage = null;
			onerror = null;
			onmessageerror = null;
			postMessage() {}
			terminate() {
				terminated++;
			}
		} as unknown as typeof Worker;
		expect(await checkStartup({ opfsTimeoutMs: 50 })).toEqual({ status: 'fehlt', was: 'opfs' });
		expect(terminated).toBe(1);
		expect(lockFreed).toBe(true);
	});

	test('a newer schema is neuer and starts no OPFS probe', async () => {
		(await openRaw(2)).close();
		expect(await checkStartup()).toEqual({ status: 'neuer' });
		expect(workersStarted).toBe(0);
	});

	test('creating the database failing with a full storage is fehlt/indexeddb and starts no OPFS probe', async () => {
		FakeIDBDatabase.prototype.createObjectStore = () => {
			throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
		};
		expect(await checkStartup()).toEqual({ status: 'fehlt', was: 'indexeddb' });
		expect(workersStarted).toBe(0);
	});
});
