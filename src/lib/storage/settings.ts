import { request, transact } from './db.ts';

export type Prefs = { disziplin?: string; fahraufgabe?: string };
const KEYS = ['disziplin', 'fahraufgabe'] as const;

export function getPrefs(db: IDBDatabase): Promise<Prefs> {
	return transact(db, 'einstellungen', 'readonly', async (tx) => {
		const store = tx.objectStore('einstellungen');
		const prefs: Prefs = {};
		for (const key of KEYS) {
			const value = await request(store.get(key));
			if (typeof value === 'string') prefs[key] = value;
		}
		return prefs;
	});
}

export function setPrefs(db: IDBDatabase, p: Prefs): Promise<void> {
	return transact(db, 'einstellungen', 'readwrite', (tx) => {
		const store = tx.objectStore('einstellungen');
		for (const key of KEYS) if (p[key] !== undefined) store.put(p[key], key);
	});
}
