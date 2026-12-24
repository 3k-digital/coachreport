// One finger or the mouse drags an element (spec 2, 7.4). What the way means is up to the caller; here lies
// what every gesture shares: when it begins, that it keeps its direction, how fast it is, how it ends, and that it
// is no tap any more.
import type { Attachment } from 'svelte/attachments';
import { isSecondTap, noTap } from '#lib/app/double-tap.ts';
import { atEdge, axisOf, WEG, type Axis } from '#lib/app/gestures.ts';
import { layout } from '#lib/app/layout.svelte.ts';
import { onTop, sheets } from '#lib/app/nav.svelte.ts';

/** Ways and places in px, speeds in px per ms. */
export type DragMove = {
	/** The way since the finger came down. */
	dx: number;
	dy: number;
	/** The same without the way that began the gesture, for what moves with the finger: it does not jump. */
	wegX: number;
	wegY: number;
	vx: number;
	vy: number;
	/** The place in the window. */
	x: number;
	y: number;
};

type Options = {
	/** Only this direction begins a gesture; without it both do. */
	axis?: Axis;
	/** The gesture begins with the press and goes in any direction, like on the time bar. */
	press?: boolean;
	/** A horizontal gesture does not begin at the sides of the window, where Android goes back. */
	edge?: boolean;
	/** The browser rolls what lies here, so a vertical way is left to it. */
	readonly rolls?: boolean;
	/** What lies in elements that match this selector keeps its own input, like a text field. */
	except?: string;
	/** Reads what the gesture works on. When that changes, a running gesture is cancelled. */
	on?: () => unknown;
	/** A gesture begins, `axis` is null for one that begins with the press; `false` refuses it. */
	onstart?: (axis: Axis | null, m: DragMove) => boolean | void;
	onmove: (m: DragMove) => void;
	/** Called once for every gesture that began. `cancelled`: it counts for nothing, everything goes back. */
	onend: (m: DragMove, cancelled: boolean) => void;
	/** The press is over and was no tap, also when no gesture came of it. */
	onnotap?: () => void;
};

/** The speed comes from this many moves. */
const MOVES = 6;
/** After this rest the finger had stopped before it lifted. */
const REST_MS = 100;

/**
 * `{@attach drag({ … })}`. The element also needs a `touch-action` that leaves the direction to the page, or
 * the browser scrolls and cancels the gesture.
 */
export function drag(o: Options): Attachment<HTMLElement> {
	return (node) => {
		// Another layout or a sheet that opens takes away what the finger holds. An attachment begins anew when something
		// it has read changes, and that cancels the gesture.
		void [layout.current, layout.sideways, sheets.top, o.on?.()];

		/** Ends the gesture of the finger that is down; null without one. */
		let cancel: (() => void) | null = null;
		/** The finger has gone so far that its way belongs to the page, also if nothing comes of it here. */
		let claimed = false;

		function onpointerdown(down: PointerEvent): void {
			if (!down.isPrimary || down.button !== 0) return;
			if (o.except && (down.target as Element).closest(o.except)) return;

			const { pointerId, clientX: x0, clientY: y0 } = down;
			const second = isSecondTap(down, onTop());
			const moves = [{ t: down.timeStamp, x: x0, y: y0 }];

			/** The way that began the gesture. */
			let vorX = 0;
			let vorY = 0;

			const measure = (e: PointerEvent): DragMove => {
				const [a, b] = [moves[0], moves[moves.length - 1]];
				const dt = e.timeStamp - b.t > REST_MS ? 0 : b.t - a.t;
				const speed = (way: number) => (dt > 0 ? way / dt : 0);
				const [dx, dy] = [e.clientX - x0, e.clientY - y0];
				return { dx, dy, wegX: dx - vorX, wegY: dy - vorY, vx: speed(b.x - a.x), vy: speed(b.y - a.y), x: e.clientX, y: e.clientY };
			};
			let last = measure(down);
			let runs = false;
			/** Here the mouse selects text, or takes along what is selected. Both go before a gesture. */
			const text = down.pointerType === 'mouse' && getComputedStyle(down.target as Element).webkitUserSelect !== 'none';

			const listeners = new AbortController();
			const listen = (type: 'pointermove' | 'pointerup' | 'pointercancel' | 'pointerdown', fn: (e: PointerEvent) => void) =>
				window.addEventListener(type, fn, { signal: listeners.signal, capture: true });
			const end = (cancelled: boolean) => {
				listeners.abort();
				cancel = null;
				const tap = !claimed && !cancelled;
				claimed = false;
				if (runs) o.onend(last, cancelled);
				if (!tap) o.onnotap?.();
			};
			cancel = () => end(true);

			const begin = (axis: Axis | null) => {
				runs = !second && o.onstart?.(axis, last) !== false;
				if (runs) node.setPointerCapture(pointerId);
			};
			/** The mouse is selecting the text it was pressed on. */
			const selects = () => {
				const selection = text ? getSelection() : null;
				return selection !== null && !selection.isCollapsed && selection.containsNode(down.target as Node, true);
			};
			if (o.press) begin(null);

			// A selection may reach over what has no text of its own; the browser would drag it away and cancel the gesture.
			window.addEventListener('dragstart', (e) => !text && e.preventDefault(), { signal: listeners.signal, capture: true });

			listen('pointermove', (e) => {
				if (e.pointerId !== pointerId) return;
				// The mouse was released where nobody told the page.
				if (e.pointerType === 'mouse' && !e.buttons) return end(true);
				moves.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
				if (moves.length > MOVES) moves.shift();
				last = measure(e);
				const axis = claimed ? null : axisOf(last.dx, last.dy);
				if (axis) {
					if ((o.rolls && axis === 'senkrecht') || selects()) return end(true);
					claimed = true;
					noClick(pointerId);
					// It never becomes another gesture later: the finger has to come down again.
					const refused = (o.axis && o.axis !== axis) || (o.edge && axis === 'waagerecht' && atEdge(x0, innerWidth));
					if (!o.press && !refused) {
						if (axis === 'waagerecht') vorX = Math.sign(last.dx) * WEG;
						else vorY = Math.sign(last.dy) * WEG;
						last = measure(e);
						begin(axis);
					}
				}
				if (runs) o.onmove(last);
			});
			listen('pointerup', (e) => {
				if (e.pointerId !== pointerId) return;
				last = measure(e);
				end(false);
			});
			// Its coordinates are 0, so the last move counts.
			listen('pointercancel', (e) => e.pointerId === pointerId && end(true));
			// A second finger, or the same mouse again after its release got lost.
			listen('pointerdown', () => end(true));
		}

		// Chrome on Android otherwise takes the drag for a fling and swallows the next tap, so not passive.
		const ontouchmove = (event: TouchEvent) => {
			if (claimed && event.cancelable) event.preventDefault();
		};

		node.addEventListener('pointerdown', onpointerdown);
		node.addEventListener('touchmove', ontouchmove, { passive: false });
		return () => {
			node.removeEventListener('pointerdown', onpointerdown);
			node.removeEventListener('touchmove', ontouchmove);
			cancel?.();
		};
	};
}

/**
 * The press of `pointerId` has become a drag, so its end is no tap on what lies under it. Holds until that end or, if
 * it gets lost, until the next press, whose click is a new one.
 */
function noClick(pointerId: number): void {
	const listeners = new AbortController();
	const listen = <K extends 'pointerup' | 'pointercancel' | 'pointerdown' | 'touchend' | 'click'>(type: K, fn: (e: WindowEventMap[K]) => void) =>
		window.addEventListener(type, fn, { signal: listeners.signal, capture: true, passive: false });
	const done = () => listeners.abort();

	// The browser makes no click out of a touch whose end is taken.
	listen('touchend', (event) => {
		if (event.cancelable) event.preventDefault();
		if (!event.touches.length) done();
	});
	listen('pointerup', (event) => {
		if (event.pointerId !== pointerId || event.pointerType === 'touch') return;
		listen('click', (click) => {
			click.stopPropagation();
			click.preventDefault();
			noTap();
			done();
		});
		// The click of a mouse follows in the same task.
		setTimeout(done);
	});
	listen('pointercancel', (event) => event.pointerId === pointerId && done());
	listen('pointerdown', (event) => event.isPrimary && done());
}
