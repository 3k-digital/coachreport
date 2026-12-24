export type BroadcastMessage = { kind: 'reports-geaendert' };

const NAME = 'coachreport';
let channel: BroadcastChannel | null | undefined;
/** The own window: a BroadcastChannel never delivers to the object that posted. */
const local = new EventTarget();

/** Lazily opened; `null` where BroadcastChannel is missing (a soft requirement, spec 4.10). */
function open(): BroadcastChannel | null {
	if (channel === undefined) channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(NAME);
	return channel;
}

/**
 * Tells every window of this origin, this one included, e.g. so the overview refreshes (spec 4.8). The
 * own window hears it a moment later, as the others do, never inside the caller's code.
 */
export function broadcast(msg: BroadcastMessage): void {
	open()?.postMessage(msg);
	queueMicrotask(() => local.dispatchEvent(new MessageEvent('message', { data: msg })));
}

/** Calls `fn` for messages from this window and the others; returns the unsubscribe function. */
export function onBroadcast(fn: (msg: BroadcastMessage) => void): () => void {
	const ch = open();
	const handler = (event: Event) => fn((event as MessageEvent<BroadcastMessage>).data);
	ch?.addEventListener('message', handler);
	local.addEventListener('message', handler);
	return () => {
		ch?.removeEventListener('message', handler);
		local.removeEventListener('message', handler);
	};
}
