import { pausedCopy, testHooks } from '#lib/testing/hooks.ts';
import type { WorkerReply, WorkerRequest } from './video-writer.worker.ts';

/** Fixed from the first version on (spec 4.1). The app touches nothing in OPFS outside this folder. */
export const REPORTS_DIR = 'reports';

/** `name: null` is a report folder itself; `reportId: ''` is a loose file directly in reports/. */
export type OpfsEntry = { reportId: string; name: string | null };

function startWorker(): Worker {
	return new Worker(new URL('./video-writer.worker.ts', import.meta.url), { type: 'module' });
}

const isNotFound = (error: unknown) => error instanceof DOMException && error.name === 'NotFoundError';

async function reportsDir(): Promise<FileSystemDirectoryHandle | null> {
	try {
		return await (await navigator.storage.getDirectory()).getDirectoryHandle(REPORTS_DIR);
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

async function folder(reportId: string): Promise<FileSystemDirectoryHandle | null> {
	const dir = await reportsDir();
	if (!dir || reportId === '') return dir;
	try {
		return await dir.getDirectoryHandle(reportId);
	} catch (error) {
		if (isNotFound(error)) return null;
		throw error;
	}
}

/** `.mov` from `IMG_1.MOV`; empty if the source has no plain extension. */
function extensionOf(fileName: string): string {
	const match = /\.([A-Za-z0-9]{1,8})$/.exec(fileName);
	return match ? '.' + match[1].toLowerCase() : '';
}

/**
 * Copies `file` into `reports/‹reportId›/‹random name›` in a worker. Resolves with the new name only
 * after all bytes are written, the size matches `file.size` and the handle is closed (spec 4.1).
 * On error or abort the started file is deleted and the promise rejects (abort: `AbortError`).
 * The caller holds `copyLock(reportId)` for the whole copy (spec 4.8).
 */
export function writeVideo(reportId: string, file: File, onProgress: (p: number) => void, signal: AbortSignal): Promise<string> {
	if (signal.aborted) return Promise.reject(new DOMException('Copy aborted', 'AbortError'));
	const name = crypto.randomUUID() + extensionOf(file.name);
	return new Promise<string>((resolve, reject) => {
		let worker: Worker | undefined;
		const send = (msg: WorkerRequest) => worker?.postMessage(msg);
		const onAbort = () => send({ type: 'abort' });
		const finish = () => {
			signal.removeEventListener('abort', onAbort);
			worker?.terminate();
		};
		const died = (message: string) => {
			finish();
			// The worker died; whatever it left is a rest for the next cleanup if this delete fails.
			void deleteVideo(reportId, name).catch(() => {});
			reject(new Error(message));
		};
		try {
			worker = startWorker();
			signal.addEventListener('abort', onAbort, { once: true });
			worker.onmessage = (event: MessageEvent<WorkerReply>) => {
				const msg = event.data;
				if (msg.type === 'progress') onProgress(msg.p);
				else if (msg.type === 'paused') {
					if (import.meta.env.MODE === 'test') void pausedCopy().then(() => send({ type: 'resume' }));
				} else if (msg.type === 'done') {
					finish();
					if (!signal.aborted) resolve(name);
					else {
						// Aborted while the last bytes were written: the file is not wanted.
						void deleteVideo(reportId, name).catch(() => {});
						reject(new DOMException('Copy aborted', 'AbortError'));
					}
				} else if (msg.type === 'error') {
					finish();
					reject(new DOMException(msg.message, msg.name));
				}
			};
			worker.onerror = (event) => {
				event.preventDefault();
				died(event.message || 'Video worker failed');
			};
			worker.onmessageerror = () => died('Video worker sent an unreadable message');
			send({ type: 'write', reportId, name, file, pauseAt: import.meta.env.MODE === 'test' ? testHooks.pauseCopyAt : undefined });
		} catch (error) {
			// Start or first message failed synchronously: nothing was written.
			finish();
			reject(error);
		}
	});
}

/** How long the start waits for the probe worker before OPFS counts as missing (spec 4.10). */
export const PROBE_TIMEOUT_MS = 10_000;

/**
 * Writes and deletes `reports/.startprobe` in the worker (spec 4.10). Rejects with the worker's error, or
 * with a TimeoutError when the worker has not answered after `timeoutMs`.
 */
export function probeOpfs(timeoutMs = PROBE_TIMEOUT_MS): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		let worker: Worker | undefined;
		const timer = setTimeout(() => fail(new DOMException('The OPFS probe worker did not answer', 'TimeoutError')), timeoutMs);
		const fail = (error: unknown) => {
			clearTimeout(timer);
			worker?.terminate();
			reject(error);
		};
		try {
			worker = startWorker();
			worker.onmessage = (event: MessageEvent<WorkerReply>) => {
				const msg = event.data;
				if (msg.type === 'done') {
					clearTimeout(timer);
					worker!.terminate();
					resolve();
				} else if (msg.type === 'error') fail(new DOMException(msg.message, msg.name));
			};
			worker.onerror = (event) => {
				event.preventDefault();
				fail(new Error(event.message || 'Video worker failed'));
			};
			worker.onmessageerror = () => fail(new Error('Video worker sent an unreadable message'));
			worker.postMessage({ type: 'probe' } satisfies WorkerRequest);
		} catch (error) {
			fail(error);
		}
	});
}

/** The stored video, read from disk; `null` if the file or its folder is missing. */
export async function getVideo(reportId: string, name: string): Promise<File | null> {
	const dir = await folder(reportId);
	if (!dir) return null;
	try {
		return await (await dir.getFileHandle(name)).getFile();
	} catch (error) {
		if (isNotFound(error) || (error instanceof DOMException && error.name === 'TypeMismatchError')) return null;
		throw error;
	}
}

/**
 * Deletes one entry in the report's folder (a loose file in reports/ for `reportId: ''`). A missing
 * entry counts as deleted. Other errors, e.g. NoModificationAllowedError while a worker still holds
 * the file, reach the caller.
 */
export async function deleteVideo(reportId: string, name: string): Promise<void> {
	const dir = await folder(reportId);
	if (!dir) return;
	try {
		await dir.removeEntry(name, { recursive: true });
	} catch (error) {
		if (!isNotFound(error)) throw error;
	}
}

/**
 * Deletes a report folder. Without `recursive` only an empty one; a folder with content throws
 * InvalidModificationError. With `recursive` everything in it goes as well ("Report löschen", spec 4.4).
 */
export async function deleteFolder(reportId: string, opts: { recursive?: boolean } = {}): Promise<void> {
	const dir = await reportsDir();
	if (!dir) return;
	try {
		await dir.removeEntry(reportId, { recursive: opts.recursive ?? false });
	} catch (error) {
		if (!isNotFound(error)) throw error;
	}
}

/** Every folder and entry under reports/, nothing outside it. */
export async function listEntries(): Promise<OpfsEntry[]> {
	const dir = await reportsDir();
	if (!dir) return [];
	const entries: OpfsEntry[] = [];
	for await (const handle of dir.values()) {
		if (handle.kind === 'file') {
			entries.push({ reportId: '', name: handle.name });
			continue;
		}
		entries.push({ reportId: handle.name, name: null });
		try {
			for await (const inner of handle.values()) entries.push({ reportId: handle.name, name: inner.name });
		} catch (error) {
			// Deleted meanwhile by a cleanup in another window.
			if (!isNotFound(error)) throw error;
		}
	}
	return entries;
}
