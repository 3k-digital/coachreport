import { expect, test } from 'bun:test';
import { pdfSafeText } from '#lib/pdf/fonts.ts';
import { createPdf } from '#lib/pdf/render.ts';
import { pdfInfo, pdfPageCount, pdfText } from '../../../tests/fixtures/pdf-text.ts';
import { featureTallerThanAPage, sample, sampleWith } from '../../../tests/fixtures/pdf.ts';

test('PDF has properties and page footer', async () => {
	const file = await createPdf(sample());
	expect(file).toBeInstanceOf(File);
	expect(file.name).toBe('Report-Jona-Muster-2026-12-14.pdf');
	expect(file.type).toBe('application/pdf');
	const text = await pdfText(file);
	const pages = await pdfPageCount(file);
	expect(pages).toBeGreaterThan(1);
	for (let n = 1; n <= pages; n++) expect(text).toContain(`Jona Muster · 14.12.2026 · Seite ${n} von ${pages}`);
	expect(text).toContain('Coachreport');
	expect(text).toContain('  ·  COACHREPORT.EXAMPLE.ORG');
	expect(text).not.toMatch(/testversion/i);
	expect(await pdfInfo(file)).toMatchObject({
		Title: 'Report für Jona Muster, 14.12.2026',
		Subject: 'Kurzschwung im mittelsteilen Gelände · Ski alpin',
		Author: 'Sam Beispiel',
		Creator: 'Coachreport, coachreport.example.org',
		Lang: 'de-DE'
	});
});

test('PDF shows head, ampel, Fehler, Korrekturmaßnahmen and the catalog line', async () => {
	const input = sample();
	const text = await pdfText(await createPdf(input));
	const k = input.report.katalog;
	const gb4 = k.merkmale.find((m) => m.id === 'gb4')!.fassungen.Ski;
	for (const s of [
		'Report für Jona Muster',
		'FAHRAUFGABE',
		'Kurzschwung im mittelsteilen Gelände',
		'Ski alpin',
		'Sam Beispiel',
		'grün',
		'gelb',
		'orange',
		'rot',
		'Fehler',
		'1. Hauptfehler',
		'3. Fehler',
		'Korrekturmaßnahmen',
		'GESAMTBILD UND HOCHWERTIGE KURVEN'
	])
		expect(text).toContain(s);
	expect(text.replace(/\n/g, ' ')).toContain(gb4.fehler);
	expect(text.replace(/\n/g, ' ')).toContain(`Version ${k.version}`);
	expect(text.replace(/\n/g, ' ')).toContain(k.urheber);
	expect(text.replace(/\n/g, ' ')).toContain(k.lizenz.name);
	// gb3 is selected but not rated.
	expect(text.replace(/\n/g, ' ')).not.toContain(k.merkmale.find((m) => m.id === 'gb3')!.fassungen.Ski.fassung);
});

test('unknown glyphs become ? and the PDF is still created', async () => {
	expect(pdfSafeText('Жора 😀 ok')).toBe('???? ? ok');
	expect(pdfSafeText('Zeile 1\nZeile 2 · „ü“ – ß')).toBe('Zeile 1\nZeile 2 · „ü“ – ß');
	expect(pdfSafeText('a\tb')).toBe('a?b');
	expect(pdfSafeText('Jo\u0308na')).toBe('J\u00f6na'); // decomposed umlaut becomes the precomposed glyph
	const file = createPdf(sampleWith({ fahrerin: 'Жора 😀', fahraufgabe: 'Kurven 😀' }));
	await expect(file).resolves.toBeInstanceOf(File);
	const pdf = await file;
	expect(pdf.name).toBe('Report-2026-12-14.pdf');
	const text = await pdfText(pdf);
	expect(text).toContain('Report für ???? ?');
	expect(text).toContain('Kurven ?');
	expect(text).not.toContain('�');
	expect((await pdfInfo(pdf)).Title).toBe('Report für Жора 😀, 14.12.2026');
});

test('test instance writes Testversion in the footer', async () => {
	const file = await createPdf(sampleWith({}, { testinstanz: true }));
	const text = await pdfText(file);
	const pages = await pdfPageCount(file);
	expect(text.match(/testversion/gi)).toHaveLength(pages);
});

test('without a name: title and footer leave it out', async () => {
	const file = await createPdf(sampleWith({ fahrerin: '  ' }));
	expect(file.name).toBe('Report-2026-12-14.pdf');
	const text = await pdfText(file);
	expect(text).not.toContain('Report für');
	expect(text).toMatch(/^14\.12\.2026 · Seite 1 von \d+$/m);
	expect((await pdfInfo(file)).Title).toBe('Report, 14.12.2026');
});

test('a long name is shortened in the footer so that both sides fit', async () => {
	const name = 'Maximiliane-Johanna Beispielhaft-Mustermann von der Langenstraße zu Kurvenberg';
	expect(name.length).toBeLessThanOrEqual(80);
	const text = await pdfText(await createPdf(sampleWith({ fahrerin: name })));
	expect(text).toMatch(/^Maximiliane[^\n]*… · 14\.12\.2026 · Seite 1 von \d+$/m);
});

test('the forced page break exception still produces a PDF', async () => {
	await expect(createPdf(featureTallerThanAPage())).resolves.toBeInstanceOf(File);
});
