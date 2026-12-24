import { expect, test } from 'bun:test';
import { acceptInput } from './input.ts';

test('a character beyond the limit is not taken, wherever it is typed', () => {
	const full = 'a'.repeat(80);
	expect(acceptInput('fahrerin', full, full + 'x')).toEqual({ value: full, caret: 80 });
	// Typed at the start: the field keeps its text instead of cutting the end.
	expect(acceptInput('fahrerin', full, 'y' + full)).toEqual({ value: full, caret: 0 });
});

test('a paste is cut to the room left', () => {
	const before = 'a'.repeat(70);
	const after = 'a'.repeat(35) + 'b'.repeat(20) + 'a'.repeat(35);
	expect(acceptInput('fahrerin', before, after)).toEqual({ value: 'a'.repeat(35) + 'b'.repeat(10) + 'a'.repeat(35), caret: 45 });
});

test('line breaks beyond the allowed number are dropped, the text after them stays', () => {
	const before = 'x' + '\n'.repeat(7);
	expect(acceptInput('hinweis', before, before + 'a\nb\nc')).toEqual({ value: before + 'a\nbc', caret: before.length + 4 });
	expect(acceptInput('fahrerin', 'ab', 'a\r\nb')).toEqual({ value: 'ab', caret: 1 });
});

test('deleting and plain typing pass unchanged', () => {
	expect(acceptInput('coach', 'abc', 'ac')).toEqual({ value: 'ac', caret: 1 });
	expect(acceptInput('coach', 'abc', 'abXc')).toEqual({ value: 'abXc', caret: 3 });
	expect(acceptInput('coach', 'abc', '')).toEqual({ value: '', caret: 0 });
});

test('a surrogate pair is never split at the limit', () => {
	const before = 'a'.repeat(79);
	expect(acceptInput('fahrerin', before, before + '😀')).toEqual({ value: before, caret: 79 });
});
