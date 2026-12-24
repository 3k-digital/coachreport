import { expect, test } from 'bun:test';
import { covered } from './keyboard.ts';

test('the visual viewport tells what the keyboard covers', () => {
	expect(covered({ innerHeight: 700, height: 400, offsetTop: 0, scale: 1 })).toEqual({ unten: 300, oben: 0 });
	expect(covered({ innerHeight: 700, height: 400, offsetTop: 120, scale: 1 })).toEqual({ unten: 180, oben: 120 });
	expect(covered({ innerHeight: 700, height: 350, offsetTop: 0, scale: 2 })).toEqual({ unten: 0, oben: 0 }); // zoomed, no keyboard
	expect(covered({ innerHeight: 700, height: 640, offsetTop: 0, scale: 1 })).toEqual({ unten: 0, oben: 0 }); // browser bars, below 120 px
});

test('a width that is rounded is no zoom', () => {
	for (const scale of [0.999, 1.001]) expect(covered({ innerHeight: 700, height: 400, offsetTop: 0, scale })).toEqual({ unten: 300, oben: 0 });
});

test('a page that bounces past its ends does not move the app out of the visible part', () => {
	expect(covered({ innerHeight: 700, height: 400, offsetTop: 340, scale: 1 })).toEqual({ unten: 0, oben: 300 });
	expect(covered({ innerHeight: 700, height: 400, offsetTop: -40, scale: 1 })).toEqual({ unten: 300, oben: 0 });
});

test('what iOS leaves behind is no keyboard: 24 px after closing it, a height below 0 after a change of app', () => {
	expect(covered({ innerHeight: 700, height: 676, offsetTop: 24, scale: 1 })).toEqual({ unten: 0, oben: 0 });
	expect(covered({ innerHeight: 793, height: -59, offsetTop: 0, scale: 1 })).toEqual({ unten: 0, oben: 0 });
});
