import { IDBFactory } from 'fake-indexeddb';
import type { StillRecord } from '#lib/format/types.ts';

/** Replaces the global IndexedDB with a fresh in-memory factory (test only). */
export function freshIndexedDb(): void {
	(globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
}

export function still(reportKennung: string, kennung: string, merkmal = 'gb1'): StillRecord {
	return { reportKennung, kennung, merkmal, zeit: 1.5, breite: 960, hoehe: 540, jpeg: new Blob([kennung], { type: 'image/jpeg' }) };
}
