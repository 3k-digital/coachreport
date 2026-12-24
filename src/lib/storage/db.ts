import { testHooks } from '#lib/testing/hooks.ts';
import { SCHEMA_VERSION } from './schema-version.ts';

export { SCHEMA_VERSION };
export const DB_NAME = 'coachreport';

export type OpenResult =
	| { status: 'ok'; db: IDBDatabase }
	| { status: 'neuer' }
	| { status: 'anheben-gescheitert'; error: unknown };

export type UpgradeStep = (tx: IDBTransaction, from: number) => void;

/** Step i lifts the database from version i to i + 1. Every step runs inside the version change transaction. */
export const DB_UPGRADES: UpgradeStep[] = [
	(tx) => {
		const db = tx.db;
		db.createObjectStore('reports', { keyPath: 'kennung' });
		const stills = db.createObjectStore('standbilder', { keyPath: ['reportKennung', 'kennung'] });
		stills.createIndex('reportKennung', 'reportKennung');
		db.createObjectStore('einstellungen');
	}
];

export type OpenOptions = {
	version?: number;
	onBlocked?: () => void;
	onVersionChange?: () => void;
	/** Injectable for tests; defaults to DB_UPGRADES. */
	upgrades?: UpgradeStep[];
};

/**
 * Opens the database and lifts it to `version` (spec 10.2, 10.3). A higher stored version is `neuer`;
 * a failed upgrade of an existing database (also with QuotaExceededError) is `anheben-gescheitert`
 * with the error unchanged. If IndexedDB is unusable, the promise rejects with the error: opening
 * fails without an upgrade and it is no VersionError, or creating the database (upgrade from
 * version 0) fails.
 */
export function openDb(opts: OpenOptions = {}): Promise<OpenResult> {
	let version = opts.version ?? SCHEMA_VERSION;
	let upgrades = opts.upgrades ?? DB_UPGRADES;
	if (import.meta.env.MODE === 'test' && opts.version === undefined && (testHooks.raiseSchema || testHooks.failUpgrade)) {
		// Test builds only: a newer version of the app with one more step, which may fail (spec 10.2, 10.4).
		const fail = testHooks.failUpgrade;
		version = SCHEMA_VERSION + 1;
		upgrades = [
			...upgrades,
			() => {
				if (fail === 'quota') throw new DOMException('Simulated by failUpgrade', 'QuotaExceededError');
				if (fail) throw new DOMException('Simulated by failUpgrade', 'UnknownError');
			}
		];
	}
	return new Promise((resolve, reject) => {
		let failure: { error: unknown } | undefined;
		/** The version the upgrade started from; undefined while no upgrade ran. */
		let start: number | undefined;
		const req = indexedDB.open(DB_NAME, version);
		req.onblocked = () => opts.onBlocked?.();
		req.onupgradeneeded = (event) => {
			start = event.oldVersion;
			const tx = req.transaction!;
			try {
				for (let from = event.oldVersion; from < version; from++) upgrades[from](tx, from);
			} catch (error) {
				failure = { error };
				tx.abort();
			}
		};
		req.onsuccess = () => {
			const db = req.result;
			db.onversionchange = () => opts.onVersionChange?.();
			resolve({ status: 'ok', db });
		};
		req.onerror = () => {
			const error = failure ? failure.error : req.error;
			if (!failure && req.error?.name === 'VersionError') resolve({ status: 'neuer' });
			else if (start !== undefined && start > 0) resolve({ status: 'anheben-gescheitert', error });
			else reject(error);
		};
	});
}

export function request<T>(req: IDBRequest<T>): Promise<T> {
	return new Promise((resolve, reject) => {
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

type OpenAgain = (lost: IDBDatabase) => Promise<IDBDatabase | null>;
let openAgain: OpenAgain = async () => null;

/**
 * Registers what gives a new connection for one the browser has closed by itself, null if there is none; the app does so
 * for its own (startup.svelte.ts). Returns the one it replaces, so a test can put it back.
 */
export function onLostConnection(open: OpenAgain): OpenAgain {
	const previous = openAgain;
	openAgain = open;
	return previous;
}

/** Nothing begins on this connection any more. An empty transaction, the only way to ask, changes nothing. */
export function isClosed(db: IDBDatabase): boolean {
	try {
		db.transaction('reports');
		return false;
	} catch {
		return true;
	}
}

/**
 * Runs `fn` in one transaction and resolves with its result once the transaction committed.
 * Any error aborts the transaction; the original error (e.g. a QuotaExceededError DOMException) is rethrown unchanged.
 * On a connection the browser has closed nothing begins, so nothing is done twice: then it runs on a new one.
 */
export async function transact<T>(
	db: IDBDatabase,
	stores: string | string[],
	mode: IDBTransactionMode,
	fn: (tx: IDBTransaction) => Promise<T> | T
): Promise<T> {
	let tx: IDBTransaction;
	try {
		tx = db.transaction(stores, mode);
	} catch (error) {
		const next = (error as { name?: string } | null)?.name === 'InvalidStateError' ? await openAgain(db) : null;
		if (!next) throw error;
		tx = next.transaction(stores, mode);
	}
	return settle(tx, fn);
}

function settle<T>(tx: IDBTransaction, fn: (tx: IDBTransaction) => Promise<T> | T): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		let result: T;
		let failed = false;
		const fail = (error: unknown) => {
			if (failed) return;
			failed = true;
			try { tx.abort(); } catch { /* already finished */ }
			reject(error);
		};
		tx.oncomplete = () => resolve(result);
		tx.onabort = () => fail(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
		tx.onerror = () => {};
		Promise.resolve()
			.then(() => fn(tx))
			.then((value) => { result = value; }, fail);
	});
}
