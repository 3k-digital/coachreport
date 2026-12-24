import { describe, expect, test } from 'bun:test';
import { makeReportFile } from '../../../tests/fixtures/report-file.ts';
import { limitText, videoFileName } from './text.ts';
import { validateReportData } from './validate.ts';

const NASTY = [
	'a\r\nb\r\nc', 'x\ry', 'bel\u0007here', 'nul\u0000here', 'nel\u0085here', '\u007f\u009f',
	'\u{1F600}'.repeat(300), 'a' + '\u{1F600}'.repeat(900), 'a\n'.repeat(30), '\r\n'.repeat(30) + 'x',
	'x'.repeat(2000), '\u0007'.repeat(5) + '\n'.repeat(30) + '\u{1F600}'.repeat(100)
];

describe('limitText output is always valid', () => {
	test.each(NASTY.map((s, i) => [i, s] as const))('nasty input %d', (_, s) => {
		const f = makeReportFile();
		const r = f.report;
		r.fahrerin = limitText('fahrerin', s);
		r.coach = limitText('coach', s);
		r.fahraufgabe = limitText('fahraufgabe', s);
		r.gesamtbild = limitText('gesamtbild', s);
		r.bewertungen[0].hinweis = limitText('hinweis', s);
		r.korrekturmassnahmen = [limitText('korrekturmassnahme', s)];
		expect(validateReportData(r)).toEqual([]);
	});
});

describe('limitText', () => {
	test('9th line break in hinweis is not accepted at input', () => {
		expect(limitText('hinweis', 'a\n'.repeat(9)).split('\n')).toHaveLength(9);
	});
	test('21st line break in gesamtbild is not accepted at input', () => {
		expect(limitText('gesamtbild', 'a\n'.repeat(21)).split('\n')).toHaveLength(21);
	});
	test('length counts UTF-16 units', () => {
		expect(limitText('fahrerin', '\u{1F600}'.repeat(41))).toHaveLength(80);
	});
	test('does not split a surrogate pair when cutting', () => {
		const cut = limitText('fahrerin', 'a' + '\u{1F600}'.repeat(40));
		expect(cut).toBe('a' + '\u{1F600}'.repeat(39));
		expect(cut.length).toBe(79);
	});
	test('keeps the first line breaks and drops the later ones', () => {
		expect(limitText('hinweis', 'a\nb\nc\nd\ne\nf\ng\nh\ni\nj')).toBe('a\nb\nc\nd\ne\nf\ng\nh\nij');
	});
	test.each(['fahrerin', 'coach', 'fahraufgabe', 'korrekturmassnahme'] as const)('%s takes no line break', (field) => {
		expect(limitText(field, 'a\nb\n')).toBe('ab');
	});
	test.each([
		['fahrerin', 80], ['coach', 80], ['fahraufgabe', 120], ['hinweis', 600], ['korrekturmassnahme', 200], ['gesamtbild', 1500]
	] as const)('%s is cut to its limit', (field, max) => {
		expect(limitText(field, 'x'.repeat(max + 10))).toHaveLength(max);
		expect(limitText(field, 'x'.repeat(max))).toHaveLength(max);
	});
	test('turns CRLF and lone CR into line breaks', () => {
		expect(limitText('gesamtbild', 'a\r\nb\rc')).toBe('a\nb\nc');
		expect(limitText('fahrerin', 'a\r\nb\rc')).toBe('abc');
	});
	test('strips control characters', () => {
		expect(limitText('coach', 'a\u0007b\u0000c\u0085d\u007fe\u009ff')).toBe('abcdef');
	});
	test('leaves short text unchanged', () => expect(limitText('gesamtbild', 'Kurz.\nZwei.')).toBe('Kurz.\nZwei.'));
	test('line breaks count before the length cut', () => {
		// 9 line breaks are reduced to 8 first; the result is then below 600 and stays whole.
		expect(limitText('hinweis', '\n'.repeat(9) + 'x'.repeat(592))).toBe('\n'.repeat(8) + 'x'.repeat(592));
	});
});

describe('videoFileName', () => {
	/** The name passes the format's `video.dateiname` rule (format 1). */
	function valid(name: string): void {
		const f = makeReportFile();
		f.report.video = { dateiname: name, groesse: 1, dauer: 1 };
		expect(validateReportData(f.report)).toEqual([]);
	}

	test('removes every control character, line breaks included', () => {
		const name = videoFileName('fa\u0000hrt\n\r\t\u007f\u0085\u009f.mp4');
		expect(name).toBe('fahrt.mp4');
		valid(name);
	});
	test('cuts a 300-unit name to 255 without splitting a surrogate pair', () => {
		const name = videoFileName('a'.repeat(254) + '\u{1F600}' + 'b'.repeat(44));
		expect(name).toBe('a'.repeat(254));
		valid(name);
	});
	test('keeps a surrogate pair that fits', () => {
		const name = videoFileName('a'.repeat(253) + '\u{1F600}' + 'b'.repeat(45));
		expect(name).toBe('a'.repeat(253) + '\u{1F600}');
		valid(name);
	});
	test.each(['', '\u0000\u0007\n\u009f'])('an empty or control-only name gives "Video" (%#)', (raw) => {
		expect(videoFileName(raw)).toBe('Video');
		valid(videoFileName(raw));
	});
	test.each(NASTY.map((s, i) => [i, s] as const))('nasty input %d is valid', (_, s) => valid(videoFileName(s)));
});
