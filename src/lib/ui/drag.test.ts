import { afterEach, beforeEach, expect, mock, test } from 'bun:test';
import { noTap } from '#lib/app/double-tap.ts';
import type { DragMove } from './drag.ts';

// Only SvelteKit has them; the gesture asks for nothing but what is on top.
mock.module('$app/navigation', () => ({ goto: () => {} }));
mock.module('$app/state', () => ({ navigating: { to: null }, page: { state: {}, route: { id: '/' } } }));
const { drag } = await import('./drag.ts');

// How a gesture begins, ends and competes with the browser is up to a real one (tests/e2e/gestures.spec.ts).

// Every press stands for itself, also after the taps of another test file.
beforeEach(noTap);
let end = () => {};
afterEach(() => end());

/** An element with a gesture on it, pressed at 100, 100; gives back a move to a place and what the gesture got of it. */
function press(options: { axis?: 'waagerecht' | 'senkrecht'; press?: boolean }): (x: number, y: number) => Pick<DragMove, 'dx' | 'dy' | 'wegX' | 'wegY'> | null {
	const node = document.body.appendChild(document.createElement('div'));
	node.setPointerCapture = () => {};
	let got: DragMove | null = null;
	const stop = drag({ ...options, onmove: (m) => (got = m), onend() {} })(node);
	end = () => {
		if (stop) stop();
		node.remove();
	};
	const send = (type: string, target: EventTarget, x: number, y: number) =>
		target.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true }));
	send('pointerdown', node, 100, 100);
	return (x, y) => {
		got = null;
		send('pointermove', window, x, y);
		if (!got) return null;
		const { dx, dy, wegX, wegY } = got as DragMove;
		return { dx, dy, wegX, wegY };
	};
}

test('what moves with the finger gets its way without the 12 px that began the gesture, so it does not jump', () => {
	const down = press({ axis: 'senkrecht' });
	expect(down(100, 108)).toBeNull();
	expect(down(101, 114)).toEqual({ dx: 1, dy: 14, wegX: 1, wegY: 2 });
	// The same 12 px on the way back.
	expect(down(101, 95)).toEqual({ dx: 1, dy: -5, wegX: 1, wegY: -17 });
	end();
	const left = press({ axis: 'waagerecht' });
	expect(left(85, 103)).toEqual({ dx: -15, dy: 3, wegX: -3, wegY: 3 });
});

test('a gesture that begins with the press leaves nothing out', () => {
	expect(press({ press: true })(103, 100)).toEqual({ dx: 3, dy: 0, wegX: 3, wegY: 0 });
});
