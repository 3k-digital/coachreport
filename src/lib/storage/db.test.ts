import { beforeEach, describe, expect, test } from 'bun:test';
import { DB_NAME, DB_UPGRADES, SCHEMA_VERSION, openDb } from './db.ts';
import { freshIndexedDb } from './testing.ts';

function openRaw(name: string, version?: number): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(name, version);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

beforeEach(freshIndexedDb);

describe('openDb', () => {
	test('creates the three object stores in schema version 1', async () => {
		const r = await openDb();
		if (r.status !== 'ok') throw new Error(r.status);
		expect(r.db.version).toBe(SCHEMA_VERSION);
		expect([...r.db.objectStoreNames].sort()).toEqual(['einstellungen', 'reports', 'standbilder']);
		const tx = r.db.transaction(['standbilder', 'reports']);
		expect(tx.objectStore('standbilder').keyPath).toEqual(['reportKennung', 'kennung']);
		expect(tx.objectStore('standbilder').indexNames.contains('reportKennung')).toBe(true);
		expect(tx.objectStore('reports').keyPath).toBe('kennung');
		r.db.close();
	});

	test('opening a database with a higher schema version reports newer', async () => {
		(await openRaw(DB_NAME, 2)).close();
		expect(await openDb()).toEqual({ status: 'neuer' });
	});

	test('failed upgrade leaves data unchanged and reports failure', async () => {
		const first = await openDb();
		if (first.status !== 'ok') throw new Error(first.status);
		first.db.transaction('einstellungen', 'readwrite').objectStore('einstellungen').put('Ski', 'disziplin');
		await new Promise((r) => setTimeout(r, 0));
		first.db.close();

		const boom = new Error('boom');
		const result = await openDb({
			version: 2,
			upgrades: [DB_UPGRADES[0], () => { throw boom; }]
		});
		expect(result).toEqual({ status: 'anheben-gescheitert', error: boom });

		const raw = await openRaw(DB_NAME);
		expect(raw.version).toBe(1);
		const value = await new Promise((resolve) => {
			const req = raw.transaction('einstellungen').objectStore('einstellungen').get('disziplin');
			req.onsuccess = () => resolve(req.result);
		});
		expect(value).toBe('Ski');
		raw.close();
	});

	test('an upgrade of an existing database failing with a full storage stays a failed upgrade', async () => {
		const first = await openDb();
		if (first.status !== 'ok') throw new Error(first.status);
		first.db.close();
		const full = new DOMException('The quota has been exceeded.', 'QuotaExceededError');
		const result = await openDb({ version: 2, upgrades: [DB_UPGRADES[0], () => { throw full; }] });
		expect(result).toEqual({ status: 'anheben-gescheitert', error: full });
	});

	test('a failing first upgrade step on a fresh database rejects: IndexedDB is unusable', async () => {
		const boom = new Error('boom');
		await expect(openDb({ upgrades: [() => { throw boom; }] })).rejects.toBe(boom);
		// The aborted creation left no stores behind.
		const raw = await openRaw(DB_NAME);
		expect(raw.objectStoreNames.length).toBe(0);
		raw.close();
	});

	test('an open that fails before any upgrade ran rejects with the error', async () => {
		// fake-indexeddb cannot fail an open on its own; a stub request fires `error` like a browser
		// that refuses IndexedDB (e.g. some private modes).
		const unknown = new DOMException('Internal error opening backing store', 'UnknownError');
		(globalThis as { indexedDB: unknown }).indexedDB = {
			open() {
				const req = { error: unknown } as { error: DOMException; onerror?: () => void };
				setTimeout(() => req.onerror?.(), 0);
				return req;
			}
		};
		await expect(openDb()).rejects.toBe(unknown);
	});

	test('calls onVersionChange when another connection upgrades', async () => {
		let called = false;
		const r = await openDb({ onVersionChange: () => { called = true; } });
		if (r.status !== 'ok') throw new Error(r.status);
		r.db.onversionchange?.(new Event('versionchange') as IDBVersionChangeEvent);
		expect(called).toBe(true);
		r.db.close();
	});
});
