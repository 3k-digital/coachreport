import type { StillRecord } from '#lib/format/types.ts';
import { request, transact } from './db.ts';

export function addStill(db: IDBDatabase, s: StillRecord): Promise<void> {
	return transact(db, 'standbilder', 'readwrite', (tx) => {
		tx.objectStore('standbilder').add(s);
	});
}

/** An edited still is another one: with its own ID nobody who knows the old one takes the two for the same picture. */
export function replaceStill(db: IDBDatabase, old: string, s: StillRecord): Promise<void> {
	return transact(db, 'standbilder', 'readwrite', (tx) => {
		const store = tx.objectStore('standbilder');
		store.delete([s.reportKennung, old]);
		store.add(s);
	});
}

export function deleteStill(db: IDBDatabase, reportId: string, id: string): Promise<void> {
	return transact(db, 'standbilder', 'readwrite', (tx) => {
		tx.objectStore('standbilder').delete([reportId, id]);
	});
}

export function listStills(db: IDBDatabase, reportId: string): Promise<StillRecord[]> {
	return transact(db, 'standbilder', 'readonly', (tx) =>
		request(tx.objectStore('standbilder').index('reportKennung').getAll(reportId))
	);
}
