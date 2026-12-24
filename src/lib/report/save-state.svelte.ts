/**
 * What could not be saved in this window (spec 4.5). The last failure says why: `full` drives the band „Änderungen
 * werden nicht gespeichert. Der Speicher ist voll.“, `failed`, for every other reason, the one with „Neu laden“.
 * `unsaved` names every field whose input lives only in the window.
 */
export type UnsavedEntry = { label: string; text: string };

export const saveState = $state<{ full: boolean; failed: boolean; unsaved: Map<string, UnsavedEntry> }>({
	full: false,
	failed: false,
	unsaved: new Map()
});

const retries = new Set<() => Promise<void>>();

export const isQuota = (error: unknown): boolean => (error as { name?: string } | null)?.name === 'QuotaExceededError';

/** Registers a save attempt for `retryAll`; returns the function that removes it. */
export function onRetry(attempt: () => Promise<void>): () => void {
	retries.add(attempt);
	return () => retries.delete(attempt);
}

/** Tries to save everything unsaved, e.g. after freeing space or with a new connection. Failures stay in `saveState`. */
export async function retryAll(): Promise<void> {
	await Promise.allSettled([...retries].map((attempt) => attempt()));
}

/** A save of `owner` failed: its entries replace the ones it had. */
export function markUnsaved(owner: string, entries: Map<string, UnsavedEntry>, quota: boolean): void {
	const next = withoutOwner(owner);
	for (const [key, entry] of entries) next.set(`${owner}/${key}`, entry);
	saveState.unsaved = next;
	saveState.full = quota;
	saveState.failed = !quota;
}

/** A save of `owner` succeeded: everything it had is stored, and the storage takes writes again. */
export function markSaved(owner: string): void {
	const { failed } = saveState;
	saveState.unsaved = withoutOwner(owner);
	saveState.full = saveState.failed = false;
	// No band tells of the others any more, and nothing else would try them again.
	if (failed && saveState.unsaved.size) void retryAll();
}

export function hasUnsaved(owner: string): boolean {
	return [...saveState.unsaved.keys()].some((key) => key.startsWith(`${owner}/`));
}

function withoutOwner(owner: string): Map<string, UnsavedEntry> {
	return new Map([...saveState.unsaved].filter(([key]) => !key.startsWith(`${owner}/`)));
}
