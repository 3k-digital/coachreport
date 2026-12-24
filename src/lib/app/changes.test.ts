import { afterEach, beforeEach, expect, test } from 'bun:test';
import { broadcast } from '#lib/storage/channel.ts';
import { onReportsChanged } from './changes.ts';

let readings = 0;
/** Ends the reading that runs, if it does not end by itself. */
let end: (() => void) | null = null;
let slow = false;
const read = () => {
	readings++;
	return slow ? new Promise<void>((resolve) => (end = resolve)) : Promise.resolve();
};

const pause = () => new Promise((resolve) => setTimeout(resolve, 5));
const change = () => broadcast({ kind: 'reports-geaendert' });
function seen(yes: boolean): void {
	Object.defineProperty(document, 'visibilityState', { value: yes ? 'visible' : 'hidden', configurable: true });
	document.dispatchEvent(new Event('visibilitychange'));
}
const focus = () => window.dispatchEvent(new Event('focus'));

let off = () => {};
beforeEach(() => {
	seen(true);
	readings = 0;
	slow = false;
	end = null;
});
afterEach(() => {
	off();
	seen(true);
});

test('a window that is seen reads after every change', async () => {
	off = onReportsChanged(read);
	expect(readings).toBe(0);
	change();
	await pause();
	change();
	await pause();
	expect(readings).toBe(2);
});

test('a hidden window reads nothing, however much changes, and once when it is seen again', async () => {
	off = onReportsChanged(read, { focus: true });
	seen(false);
	for (let i = 0; i < 5; i++) change();
	await pause();
	expect(readings).toBe(0);

	slow = true;
	seen(true);
	focus();
	await pause();
	end!();
	await pause();
	expect(readings).toBe(1);
});

test('it reads on the return without a message, too: a browser may have none', async () => {
	off = onReportsChanged(read);
	seen(false);
	seen(true);
	await pause();
	expect(readings).toBe(1);
});

test('the focus alone counts only where it is asked for', async () => {
	off = onReportsChanged(read);
	focus();
	await pause();
	expect(readings).toBe(0);
	off();
	off = onReportsChanged(read, { focus: true });
	focus();
	await pause();
	expect(readings).toBe(1);
});

test('messages that come while it reads, like those a frozen window hears as it wakes, make one more reading', async () => {
	off = onReportsChanged(read);
	slow = true;
	change();
	await pause();
	for (let i = 0; i < 5; i++) change();
	await pause();
	expect(readings).toBe(1);
	slow = false;
	end!();
	await pause();
	expect(readings).toBe(2);
});

test('hidden while it reads: what changes from then on is read on the return, also if that reading still runs', async () => {
	off = onReportsChanged(read);
	slow = true;
	change();
	await pause();
	seen(false);
	change();
	await pause();
	slow = false;
	seen(true);
	await pause();
	expect(readings).toBe(2);
	end!();
	await pause();
	expect(readings).toBe(2);

	// The same, but it ends before the return.
	slow = true;
	change();
	await pause();
	seen(false);
	change();
	await pause();
	slow = false;
	end!();
	await pause();
	expect(readings).toBe(3);
	seen(true);
	await pause();
	expect(readings).toBe(4);
});

test('a reading that never ends does not keep the next return from reading', async () => {
	off = onReportsChanged(read);
	slow = true;
	change();
	await pause();
	seen(false);
	slow = false;
	seen(true);
	await pause();
	expect(readings).toBe(2);
	change();
	await pause();
	expect(readings).toBe(3);
});

test('a reading that fails does not end the listening', async () => {
	let tries = 0;
	off = onReportsChanged(async () => {
		tries++;
		if (tries === 1) throw new DOMException('Simulated', 'UnknownError');
	});
	const errors: unknown[] = [];
	const real = globalThis.reportError;
	globalThis.reportError = (error) => void errors.push(error);
	change();
	await pause();
	change();
	await pause();
	globalThis.reportError = real;
	expect(tries).toBe(2);
	expect(errors).toHaveLength(1);
});

test('after the end nothing is read any more, not even what came during the last reading', async () => {
	off = onReportsChanged(read, { focus: true });
	slow = true;
	change();
	await pause();
	change();
	await pause();
	off();
	end!();
	await pause();
	change();
	focus();
	seen(false);
	seen(true);
	await pause();
	expect(readings).toBe(1);
});
