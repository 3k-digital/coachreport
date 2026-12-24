/// <reference lib="webworker" />
// Writes videos to OPFS with a sync access handle, in chunks (spec 4.1), and runs the startup probe (spec 4.10).
// Self-contained on purpose: the worker bundle pulls in nothing from the main thread.

/** Must equal REPORTS_DIR in opfs.ts. */
const REPORTS_DIR = 'reports';
const PROBE_FILE = '.startprobe';
const CHUNK = 4 * 1024 * 1024;

export type WorkerRequest =
	| { type: 'write'; reportId: string; name: string; file: File; pauseAt?: number }
	| { type: 'probe' }
	| { type: 'abort' }
	| { type: 'resume' };

export type WorkerReply =
	| { type: 'progress'; p: number }
	| { type: 'paused' }
	| { type: 'done' }
	| { type: 'error'; name: string; message: string };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (msg: WorkerReply) => scope.postMessage(msg);

const PROBE_SIZE = 1024;

let aborted = false;
/** Test builds only (pauseCopyAt): wakes a paused copy. Production bundles contain none of the pause code. */
let wake: (() => void) | null = null;

scope.onmessage = (event: MessageEvent<WorkerRequest>) => {
	const msg = event.data;
	if (msg.type === 'abort') {
		aborted = true;
		if (import.meta.env.MODE === 'test') wake?.();
	} else if (msg.type === 'write') void write(msg);
	else if (msg.type === 'probe') void probe();
	else if (import.meta.env.MODE === 'test' && msg.type === 'resume') wake?.();
};

async function reportsDir(): Promise<FileSystemDirectoryHandle> {
	const root = await navigator.storage.getDirectory();
	return root.getDirectoryHandle(REPORTS_DIR, { create: true });
}

function fail(error: unknown): void {
	const e = error instanceof DOMException || error instanceof Error ? error : new Error(String(error));
	post({ type: 'error', name: e.name, message: e.message });
}

async function removeQuietly(dir: FileSystemDirectoryHandle, name: string): Promise<void> {
	try {
		await dir.removeEntry(name);
	} catch {
		// Left as a rest; the next cleanup removes it (spec 4.9).
	}
}

function checkAbort(): void {
	if (aborted) throw new DOMException('Copy aborted', 'AbortError');
}

/** Writes all of `bytes` at `at`; a write that takes nothing is an error. */
function writeAll(handle: FileSystemSyncAccessHandle, bytes: Uint8Array, at: number): void {
	for (let off = 0; off < bytes.length; ) {
		const n = handle.write(bytes.subarray(off), { at: at + off });
		if (n <= 0) throw new DOMException('Nothing was written', 'InvalidStateError');
		off += n;
	}
}

async function write(msg: Extract<WorkerRequest, { type: 'write' }>): Promise<void> {
	const { file } = msg;
	// Test hook only: the byte count after which the copy waits once (undefined in production).
	let holdAt = import.meta.env.MODE === 'test' ? msg.pauseAt : undefined;
	let dir: FileSystemDirectoryHandle | undefined;
	let handle: FileSystemSyncAccessHandle | undefined;
	try {
		dir = await (await reportsDir()).getDirectoryHandle(msg.reportId, { create: true });
		const fileHandle = await dir.getFileHandle(msg.name, { create: true });
		handle = await fileHandle.createSyncAccessHandle();
		let at = 0;
		while (at < file.size) {
			checkAbort();
			let end = Math.min(at + CHUNK, file.size);
			if (import.meta.env.MODE === 'test' && holdAt !== undefined && holdAt > at) end = Math.min(end, holdAt);
			const bytes = new Uint8Array(await file.slice(at, end).arrayBuffer());
			checkAbort();
			writeAll(handle, bytes, at);
			at += bytes.length;
			post({ type: 'progress', p: at / file.size });
			if (import.meta.env.MODE === 'test' && holdAt !== undefined && at >= holdAt && at < file.size) {
				// Wait until the test releases the copy or aborts it.
				holdAt = undefined;
				post({ type: 'paused' });
				await new Promise<void>((r) => (wake = r));
				wake = null;
			}
		}
		handle.flush();
		const size = handle.getSize();
		handle.close();
		handle = undefined;
		if (size !== file.size) throw new DOMException(`Wrote ${size} of ${file.size} bytes`, 'InvalidStateError');
		if (file.size === 0) post({ type: 'progress', p: 1 });
		post({ type: 'done' });
	} catch (error) {
		try {
			handle?.close();
		} catch {
			// Already closed.
		}
		if (dir) await removeQuietly(dir, msg.name);
		fail(error);
	}
}

async function probe(): Promise<void> {
	let dir: FileSystemDirectoryHandle | undefined;
	let handle: FileSystemSyncAccessHandle | undefined;
	try {
		dir = await reportsDir();
		handle = await (await dir.getFileHandle(PROBE_FILE, { create: true })).createSyncAccessHandle();
		writeAll(handle, new Uint8Array(PROBE_SIZE), 0);
		handle.flush();
		const size = handle.getSize();
		if (size !== PROBE_SIZE) throw new DOMException(`Wrote ${size} of ${PROBE_SIZE} bytes`, 'InvalidStateError');
		handle.close();
		handle = undefined;
		await dir.removeEntry(PROBE_FILE);
		post({ type: 'done' });
	} catch (error) {
		try {
			handle?.close();
		} catch {
			// Already closed.
		}
		if (dir) await removeQuietly(dir, PROBE_FILE);
		fail(error);
	}
}
