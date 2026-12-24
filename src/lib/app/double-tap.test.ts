import { beforeEach, expect, test } from 'bun:test';
import { dropSecondTap, isSecondTap, noTap, notePointer } from './double-tap.ts';

type Over = { x?: number; y?: number; detail?: number; pointerType?: string };

/** One event at `time` while `top` is the sheet on top; says what became of it. */
function send(time: number, top: string | null, { x = 100, y = 100, detail = 1, pointerType = 'touch' }: Over = {}) {
	const event = {
		...{ timeStamp: time, clientX: x, clientY: y, detail, pointerType },
		prevented: false,
		stopped: false,
		preventDefault: () => void (event.prevented = true),
		stopPropagation: () => void (event.stopped = true)
	};
	dropSecondTap(event, top);
	return event;
}
const counts = { prevented: false, stopped: false };
const dropped = { prevented: true, stopped: true };

beforeEach(noTap);

test('the second tap does nothing once the first has opened, replaced or closed a sheet', () => {
	for (const [before, after] of [[null, 'menue'], ['inhalt', 'loeschen'], ['inhalt', null]]) {
		noTap();
		expect(send(1000, before)).toMatchObject(counts);
		expect(send(1200, after)).toMatchObject(dropped);
	}
});

test('it counts where the sheets stay as they are, also when one has gone again by Back or Esc', () => {
	send(1000, null);
	expect(send(1100, null)).toMatchObject(counts);
	expect(send(1200, 'menue')).toMatchObject(dropped);
	expect(send(1300, null)).toMatchObject(counts);
});

test('350 ms and 24 px belong to it, more is a tap of its own', () => {
	send(1000, null);
	expect(send(1350, 'menue')).toMatchObject(dropped);
	noTap();
	send(1000, null);
	expect(send(1351, 'menue')).toMatchObject(counts);
	noTap();
	send(1000, null);
	expect(send(1100, 'menue', { x: 124 })).toMatchObject(dropped);
	noTap();
	send(1000, null);
	expect(send(1100, 'menue', { x: 118, y: 118 })).toMatchObject(counts);
});

test('every tap carries the chain on, the ones that did nothing too', () => {
	send(1000, null);
	for (const time of [1300, 1600, 1900]) expect(send(time, 'menue')).toMatchObject(dropped);
	expect(send(2251, 'menue')).toMatchObject(counts);
	noTap();
	// The first one was in vain, the second opened the sheet.
	send(1000, null);
	send(1300, null);
	expect(send(1600, 'menue')).toMatchObject(dropped);
});

test('a slower double click of the mouse is one as well, by the count of the browser; a finger is not that slow', () => {
	send(1000, null, { pointerType: 'mouse' });
	expect(send(1450, 'menue', { pointerType: 'mouse', detail: 2 })).toMatchObject(dropped);
	noTap();
	send(1000, null);
	expect(send(1450, 'menue', { detail: 2 })).toMatchObject(counts);
	noTap();
	// Another place is another click, whatever the browser counts.
	send(1000, null, { pointerType: 'mouse' });
	expect(send(1100, 'menue', { pointerType: 'mouse', detail: 2, x: 200 })).toMatchObject(counts);
});

test('an event that does not name its pointer, like `mousedown`, has the one of the last press', () => {
	const press = (pointerType: string) => {
		notePointer({ pointerType });
		return isSecondTap({ timeStamp: 1420, clientX: 100, clientY: 100, detail: 2 }, 'menue');
	};
	send(1000, null, { pointerType: 'mouse' });
	expect(press('mouse')).toBe(true);
	expect(press('touch')).toBe(false);
});

test('a click by key or by code always counts and is no tap itself', () => {
	send(1000, null);
	expect(send(1100, 'menue', { detail: 0 })).toMatchObject(counts);
	expect(send(1200, 'menue')).toMatchObject(dropped);
	noTap();
	send(1000, null, { detail: 0 });
	expect(send(1100, 'menue')).toMatchObject(counts);
});

test('what acts on the press can ask before the click; asking changes nothing', () => {
	const press = (timeStamp: number, top: string | null) => isSecondTap({ timeStamp, clientX: 100, clientY: 100, detail: 0, pointerType: 'touch' }, top);
	expect(press(1000, 'inhalt')).toBe(false);
	send(1050, 'inhalt');
	expect(press(1200, 'inhalt')).toBe(false);
	expect(press(1200, null)).toBe(true);
	expect(press(1400, null)).toBe(true);
	expect(press(1401, null)).toBe(false);
	expect(send(1401, null)).toMatchObject(counts);
});

test('a press has no count: there the mouse has the time that Windows gives a double click', () => {
	const press = (timeStamp: number, pointerType: string) => isSecondTap({ timeStamp, clientX: 100, clientY: 100, detail: 0, pointerType }, null);
	send(1000, 'inhalt', { pointerType: 'mouse' });
	expect(press(1500, 'mouse')).toBe(true);
	expect(press(1501, 'mouse')).toBe(false);
	expect(press(1500, 'touch')).toBe(false);
	// The count of a click says that it is none.
	expect(send(1450, null, { pointerType: 'mouse' })).toMatchObject(counts);
});
