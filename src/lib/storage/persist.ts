import { request, transact } from './db.ts';

/**
 * Key in the `einstellungen` store: the last answer of `navigator.storage.persist()` as a boolean.
 * Absent until the first report was created, or where `persist()` is missing (spec 4.7).
 */
export const PERSIST_KEY = 'dauerhaft';

/** Asks the browser silently for persistent storage. `null` where `persist()` is missing or fails (spec 4.10). */
export async function requestPersistence(): Promise<boolean | null> {
	const storage = typeof navigator === 'undefined' ? undefined : navigator.storage;
	if (typeof storage?.persist !== 'function') return null;
	try {
		return await storage.persist();
	} catch {
		return null;
	}
}

/** The remembered answer; `null` if there is none yet or it cannot be read. */
export async function persistAnswer(db: IDBDatabase): Promise<boolean | null> {
	try {
		const value = await transact(db, 'einstellungen', 'readonly', (tx) => request(tx.objectStore('einstellungen').get(PERSIST_KEY)));
		return typeof value === 'boolean' ? value : null;
	} catch {
		return null;
	}
}

/** Asks and remembers the answer; a failing write stays silent, the next start asks again. */
async function askAndRemember(db: IDBDatabase): Promise<boolean | null> {
	const answer = await requestPersistence();
	if (answer === null) return null;
	try {
		await transact(db, 'einstellungen', 'readwrite', (tx) => {
			tx.objectStore('einstellungen').put(answer, PERSIST_KEY);
		});
	} catch {
		// Nothing to show: persistent storage is a soft help (spec 4.10).
	}
	return answer;
}

/**
 * Call after a report was created: asks only while no answer is remembered, i.e. for the first report
 * (spec 4.7). Returns the answer now known; `false` is the cue for the quiet hint in the overview.
 */
export async function persistOnCreate(db: IDBDatabase): Promise<boolean | null> {
	const known = await persistAnswer(db);
	return known !== null ? known : askAndRemember(db);
}

/**
 * Call at every start: asks again while the answer is not yes (spec 4.7). Before the first report there
 * is nothing to protect and nothing is asked; with reports but no remembered answer (the write after the
 * first report failed, or `persist()` was missing then) it asks as well.
 */
export async function persistOnStart(db: IDBDatabase, hasReports: boolean): Promise<boolean | null> {
	const known = await persistAnswer(db);
	if (known === true) return true;
	return known === false || hasReports ? askAndRemember(db) : null;
}
