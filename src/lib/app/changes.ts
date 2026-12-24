// What a window shows of the reports follows every change, made here or in another window (spec 4.8).
import { onBroadcast } from '#lib/storage/channel.ts';

/**
 * Calls `read` after every change of the reports, and on the return to this window: a browser may have no
 * BroadcastChannel. `focus`: also when the window gets the focus while it was in sight all the time.
 *
 * A hidden window reads nothing. Chrome may freeze it between a request and the end of its transaction, and an open
 * transaction holds up every save of the window in front, without an error. So nothing may hang on `read` that cannot
 * wait until the window is seen again; then it reads once, whatever it has missed.
 */
export function onReportsChanged(read: () => Promise<void>, { focus = false } = {}): () => void {
	const hidden = () => document.visibilityState === 'hidden';
	let latest = 0;
	let running = false;
	/** Something has changed since the latest reading began. */
	let changed = false;

	async function run(): Promise<void> {
		const mine = ++latest;
		running = true;
		try {
			do {
				changed = false;
				await read();
			} while (mine === latest && changed && !hidden());
		} catch (error) {
			reportError(error);
		} finally {
			if (mine === latest) running = false;
		}
	}
	const onChange = () => {
		changed = true;
		if (!running && !hidden()) void run();
	};
	// Also if one runs: it began before the window was hidden, and one that lost its connection may never end.
	const onVisible = () => {
		if (!hidden()) void run();
	};
	// The return brings both events, and one reading is enough.
	const onFocus = () => {
		if (!running && !hidden()) void run();
	};

	const off = onBroadcast(onChange);
	document.addEventListener('visibilitychange', onVisible);
	if (focus) window.addEventListener('focus', onFocus);
	return () => {
		latest++;
		off();
		document.removeEventListener('visibilitychange', onVisible);
		window.removeEventListener('focus', onFocus);
	};
}
