import { expect, test } from 'bun:test';
import { keyAction, type KeyInput } from './keys.ts';

// Spec 2, 7.5 and spec 1, 6.8: the keys of a report.

const on = (tagName: string, extra: Partial<KeyInput['target']> = {}): KeyInput['target'] => ({ tagName, isContentEditable: false, ...extra });
const key = (key: string, extra: Partial<KeyInput> = {}): KeyInput => ({ key, shiftKey: false, target: on('BODY'), ...extra });
const press = (name: string, target = on('BODY'), shiftKey = false) => keyAction(key(name, { target, shiftKey }), 'bewerten');

const FELDER = [on('TEXTAREA'), on('INPUT'), on('INPUT', { type: 'text' }), on('INPUT', { type: 'date' }), on('SELECT'), on('DIV', { isContentEditable: true }), on('DIV', { role: 'textbox' })];
const ALLE = [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '1', '2', '3', '4', 'h', 'H', 's', 'z'];

test('1 to 4 rate, the arrows up and down walk, H writes, only in Bewerten', () => {
	expect(['1', '2', '3', '4', 'ArrowUp', 'ArrowDown', 'h', 'H', 's'].map((k) => keyAction(key(k), 'bewerten'))).toEqual([
		'gruen',
		'gelb',
		'orange',
		'rot',
		'merkmal-zurueck',
		'merkmal-vor',
		'hinweis',
		'hinweis',
		'still'
	]);
	for (const k of ['1', 'ArrowDown', 'h', 's']) expect(keyAction(key(k), 'fazit')).toBeNull();
	for (const station of ['fahrt', 'fazit', 'teilen'] as const) {
		for (const k of ['1', '2', '3', '4', 'ArrowUp', 'ArrowDown', 'h', 'H', 's', 'S']) expect(keyAction(key(k), station)).toBeNull();
		expect(keyAction(key('!', { code: 'Digit1', shiftKey: true }), station)).toBeNull();
	}
});

test('space, Z and the arrows act in every station but Teilen', () => {
	const video = [key(' '), key('z'), key('Z'), key('ArrowLeft'), key('ArrowRight'), key('ArrowLeft', { shiftKey: true }), key('ArrowRight', { shiftKey: true })];
	for (const station of ['fahrt', 'bewerten', 'fazit'] as const) {
		expect(video.map((e) => keyAction(e, station))).toEqual(['play', 'slow', 'slow', 'frame-back', 'frame-fwd', 'sec-back', 'sec-fwd']);
	}
	for (const e of video) expect(keyAction(e, 'teilen')).toBeNull();
});

test('nothing acts in a text field except Esc, nothing with Ctrl, Alt or Meta', () => {
	for (const station of ['fahrt', 'bewerten', 'fazit', 'teilen'] as const) {
		for (const target of FELDER) {
			for (const k of ALLE) {
				expect(keyAction(key(k, { target }), station)).toBeNull();
				expect(keyAction(key(k, { target, shiftKey: true }), station)).toBeNull();
			}
			expect(keyAction(key('Escape', { target }), station)).toBe('leave-field');
		}
	}
	for (const held of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
		for (const k of ALLE) expect(keyAction(key(k, held), 'bewerten')).toBeNull();
		expect(keyAction(key('²', { code: 'Digit2', ...held }), 'bewerten')).toBeNull();
	}
});

test('a digit counts wherever it stands: with Shift, Caps Lock, on a French keyboard and on the number pad', () => {
	const digit = (name: string, code: string, shiftKey = false) => keyAction(key(name, { code, shiftKey }), 'bewerten');
	expect(digit('!', 'Digit1', true)).toBe('gruen');
	expect(digit('"', 'Digit2', true)).toBe('gelb');
	expect(digit('$', 'Digit4')).toBe('rot');
	expect(digit('&', 'Digit1')).toBe('gruen');
	expect(digit('3', 'Digit3', true)).toBe('orange');
	expect(digit('3', 'Numpad3')).toBe('orange');
	// The digit that is written counts before the place of its key.
	expect(digit('5', 'Digit1')).toBeNull();
	expect(digit('5', 'Digit5')).toBeNull();
	expect(digit('0', 'Digit0')).toBeNull();
	// The number pad without Num Lock, and a letter on such a key.
	expect(digit('End', 'Numpad1')).toBeNull();
	expect(digit('Dead', 'Digit1')).toBeNull();
	expect(digit('ArrowDown', 'Numpad2')).toBe('merkmal-vor');
});

test('space on a focused button is not the video', () => {
	expect(press(' ', on('BUTTON'))).toBeNull();
});

test('space plays or pauses while no control has the focus', () => {
	expect(press(' ')).toBe('play');
	expect(press(' ', on('DIV'))).toBe('play');
	expect(press(' ', on('MAIN'))).toBe('play');
	expect(press(' ', on('VIDEO'))).toBe('play');
});

test('space belongs to every other control with the focus: link, checkbox, a role button', () => {
	expect(press(' ', on('A'))).toBeNull();
	expect(press(' ', on('INPUT'))).toBeNull();
	expect(press(' ', on('INPUT', { type: 'checkbox' }))).toBeNull();
	expect(press(' ', on('INPUT', { type: 'radio' }))).toBeNull();
	expect(press(' ', on('SELECT'))).toBeNull();
	expect(press(' ', on('SUMMARY'))).toBeNull();
	expect(press(' ', on('DIV', { role: 'button' }))).toBeNull();
	expect(press(' ', on('DIV', { role: 'checkbox' }))).toBeNull();
});

test('a checkbox, a radio button and a file chooser are no text fields', () => {
	for (const type of ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color']) {
		expect(press('Escape', on('INPUT', { type }))).toBeNull();
		expect(press('s', on('INPUT', { type }))).toBe('still');
	}
});

test('the timeline has no own use for space: the video plays', () => {
	expect(press(' ', on('DIV', { role: 'slider' }))).toBe('play');
});

test('arrows step one frame', () => {
	expect(press('ArrowLeft')).toBe('frame-back');
	expect(press('ArrowRight')).toBe('frame-fwd');
});

test('shift with arrow is one second', () => {
	expect(press('ArrowLeft', on('BODY'), true)).toBe('sec-back');
	expect(press('ArrowRight', on('BODY'), true)).toBe('sec-fwd');
});

test('the arrows stay with the video when a button, a link, a tab or the timeline has the focus', () => {
	expect(press('ArrowRight', on('BUTTON'))).toBe('frame-fwd');
	expect(press('ArrowRight', on('A'))).toBe('frame-fwd');
	expect(press('ArrowRight', on('BUTTON', { role: 'tab' }))).toBe('frame-fwd');
	expect(press('ArrowLeft', on('DIV', { role: 'slider' }))).toBe('frame-back');
	expect(press('ArrowLeft', on('DIV', { role: 'slider' }), true)).toBe('sec-back');
});

test('S takes a still and Z switches slow motion, in either case', () => {
	expect(press('s')).toBe('still');
	expect(press('S', on('BODY'), true)).toBe('still');
	expect(press('z')).toBe('slow');
	expect(press('Z')).toBe('slow');
	expect(press('s', on('BUTTON'))).toBe('still');
});

test('Esc outside a text field is not a key of the report', () => {
	expect(press('Escape')).toBeNull();
	expect(press('Escape', on('BUTTON'))).toBeNull();
});

test('other keys do nothing', () => {
	for (const k of ['a', 'Enter', 'Tab', 'PageDown', '0', '5', '9', 'F1']) expect(press(k)).toBeNull();
});
