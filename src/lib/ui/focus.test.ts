import { expect, test } from 'bun:test';
import { releaseAfterPointer } from './focus.ts';

function clickOn(button: HTMLButtonElement, detail: number) {
	button.addEventListener('click', releaseAfterPointer, { once: true });
	button.focus();
	button.dispatchEvent(new MouseEvent('click', { detail, bubbles: true }));
}

test('a pointer click releases the focus, a keyboard click keeps it', () => {
	const button = document.createElement('button');
	document.body.append(button);
	clickOn(button, 1);
	expect(document.activeElement).not.toBe(button);
	clickOn(button, 0);
	expect(document.activeElement).toBe(button);
	button.remove();
});

test('a control that opens a sheet keeps the focus, so the sheet can give it back', () => {
	const button = document.createElement('button');
	button.setAttribute('aria-haspopup', 'dialog');
	document.body.append(button);
	clickOn(button, 1);
	expect(document.activeElement).toBe(button);
	button.remove();
});

test('focus moved elsewhere by the action stays there', () => {
	const button = document.createElement('button');
	const other = document.createElement('input');
	document.body.append(button, other);
	button.addEventListener('click', () => other.focus(), { once: true });
	clickOn(button, 1);
	expect(document.activeElement).toBe(other);
	button.remove();
	other.remove();
});
