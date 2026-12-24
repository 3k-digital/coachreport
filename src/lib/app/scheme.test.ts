import { afterEach, expect, spyOn, test } from 'bun:test';
import { isScheme, resolveScheme, SCHEME_KEY } from './scheme.ts';
import { scheme, setScheme } from './scheme.svelte.ts';

afterEach(() => {
	localStorage.clear();
	document.head.innerHTML = '';
	delete document.documentElement.dataset.schema;
});

test('only the two sets count as a scheme', () => {
	for (const scheme of ['hell', 'dunkel']) expect(isScheme(scheme)).toBe(true);
	for (const other of [null, '', 'blau', 'Dunkel', 'geraet']) expect(isScheme(other)).toBe(false);
});

test('the stored choice wins, anything else follows the device', () => {
	expect(resolveScheme('hell', true)).toBe('hell');
	expect(resolveScheme('dunkel', false)).toBe('dunkel');
	for (const other of [null, '', 'blau', 'Dunkel']) {
		expect(resolveScheme(other, true)).toBe('dunkel');
		expect(resolveScheme(other, false)).toBe('hell');
	}
});

/** The one theme-colour meta as +layout.svelte writes it. */
function themeMeta(): HTMLMetaElement {
	document.head.innerHTML = '<meta name="theme-color" content="#ffffff" data-hell="#ffffff" data-dunkel="#14181c">';
	return document.querySelector('meta')!;
}

test('a choice is stored and applied to the page and its theme colour, „geraet“ removes the entry', () => {
	const meta = themeMeta();
	setScheme('dunkel');
	expect([scheme.choice, scheme.current]).toEqual(['dunkel', 'dunkel']);
	expect(localStorage.getItem(SCHEME_KEY)).toBe('dunkel');
	expect(document.documentElement.dataset.schema).toBe('dunkel');
	expect(meta.content).toBe('#14181c');

	// The DOM of the tests stands for a light device.
	setScheme('geraet');
	expect([scheme.choice, scheme.current]).toEqual(['geraet', 'hell']);
	expect(localStorage.getItem(SCHEME_KEY)).toBeNull();
	expect(document.documentElement.dataset.schema).toBe('hell');
	expect(meta.content).toBe('#ffffff');
});

test('a choice that cannot be stored still applies', () => {
	const write = spyOn(localStorage, 'setItem').mockImplementation(() => {
		throw new DOMException('full', 'QuotaExceededError');
	});
	try {
		setScheme('dunkel');
		expect(scheme.current).toBe('dunkel');
		expect(document.documentElement.dataset.schema).toBe('dunkel');
	} finally {
		write.mockRestore();
	}
});
