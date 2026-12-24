import { expect, test } from 'bun:test';
import { asciiName, pdfFilename, reportFileName } from '#lib/files/names.ts';

test('file name of the sample', () => expect(pdfFilename('Jona Muster', '2026-12-14')).toBe('Report-Jona-Muster-2026-12-14.pdf'));

test('umlauts and ß are transliterated, other characters dropped', () =>
	expect(pdfFilename('Jöna/Mü ß 😀', '2026-12-14')).toBe('Report-Joena-Mue-ss-2026-12-14.pdf'));

test('without a usable name', () => expect(pdfFilename('😀 /', '2026-12-14')).toBe('Report-2026-12-14.pdf'));

test('report file name', () =>
	expect(reportFileName('Jona Muster', '2026-12-14')).toBe('Report-Jona-Muster-2026-12-14.coachreport.txt'));

test('asciiName: capitals, accents and runs of separators', () => {
	expect(asciiName('ÄÖÜ äöü')).toBe('AeOeUe-aeoeue');
	expect(asciiName('  Zoë  Núñez--Çelik_ ')).toBe('Zoe-Nunez-Celik');
	expect(asciiName('')).toBe('');
});
