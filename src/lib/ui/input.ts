import { limitText, type TextField } from '#lib/format/text.ts';

/**
 * Takes an edit of a text field and keeps only what fits the field limits (spec 4.2): `before` is the
 * accepted value, `after` the value the browser made of it, `end` the caret after the edit if known.
 * Only the inserted part is shortened, so a character typed at the start does not push the end of the
 * text out; line breaks beyond the allowed number are dropped and the text after them stays.
 * Resolves with the value to keep and the caret position after the kept insertion.
 */
export function acceptInput(field: TextField, before: string, after: string, end?: number): { value: string; caret: number } {
	const { head, inserted, tail } = splitEdit(before, after, end);
	let kept = '';
	// limitText is the authority: a character stays if the text with it is still within the limits.
	for (const ch of inserted.replace(/\r\n?/g, '\n')) {
		const candidate = head + kept + ch + tail;
		if (limitText(field, candidate) === candidate) kept += ch;
		else if (ch !== '\n' && !/[\u0000-\u001f\u007f-\u009f]/.test(ch)) break; // the length is used up
	}
	return { value: head + kept + tail, caret: head.length + kept.length };
}

/**
 * Applies `acceptInput` to a field after an input event: corrects the element and its caret only if
 * something was refused. Resolves with the value to keep.
 */
export function limitElement(field: TextField, element: HTMLInputElement | HTMLTextAreaElement, before: string): string {
	const { value, caret } = acceptInput(field, before, element.value, element.selectionEnd ?? undefined);
	if (value !== element.value) {
		element.value = value;
		element.setSelectionRange(caret, caret);
	}
	return value;
}

/** Splits `after` into the unchanged start, the inserted part and the unchanged end of `before`. */
function splitEdit(before: string, after: string, end?: number): { head: string; inserted: string; tail: string } {
	let tailLength: number;
	if (end !== undefined && end <= after.length && end >= after.length - before.length && before.endsWith(after.slice(end))) {
		tailLength = after.length - end;
	} else {
		tailLength = 0;
		const max = Math.min(before.length, after.length);
		while (tailLength < max && before[before.length - 1 - tailLength] === after[after.length - 1 - tailLength]) tailLength++;
	}
	const maxHead = Math.min(before.length, after.length) - tailLength;
	let headLength = 0;
	while (headLength < maxHead && before[headLength] === after[headLength]) headLength++;
	return {
		head: after.slice(0, headLength),
		inserted: after.slice(headLength, after.length - tailLength),
		tail: after.slice(after.length - tailLength)
	};
}
