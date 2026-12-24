import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { upgradeFile } from './upgrade.ts';
import { validateReportFile } from './validate.ts';

const DIR = 'src/lib/format/beispiele';
const load = (name: string): unknown => JSON.parse(readFileSync(join(DIR, name), 'utf8'));

describe('example files', () => {
	test('there is one example file per format number from 1 to the current one', () => {
		expect(readdirSync(DIR).sort()).toEqual(['format-1.coachreport.txt']);
	});

	test('the example file for each format number loads', () => {
		for (const file of readdirSync(DIR)) {
			const up = upgradeFile(load(file));
			expect(up.ok && validateReportFile(up.value).ok).toBe(true);
		}
	});

	test('example files are UTF-8 without BOM, LF line endings and a trailing newline', () => {
		for (const file of readdirSync(DIR)) {
			const bytes = readFileSync(join(DIR, file));
			expect([bytes[0], bytes[1], bytes[2]]).not.toEqual([0xef, 0xbb, 0xbf]);
			const text = bytes.toString('utf8');
			expect(text.includes('\r')).toBe(false);
			expect(text.endsWith('}\n')).toBe(true);
		}
	});

	test('example file 1 starts with info and keeps the property order', () => {
		const f = load('format-1.coachreport.txt') as Record<string, unknown>;
		expect(Object.keys(f)).toEqual(['info', 'format', 'app', 'instanz', 'erstellt', 'report', 'standbilder']);
		expect(f.format).toBe(1);
		const info = f.info as string;
		expect(info).toContain('Coachreport-Report-Datei, Format 1');
		expect(info).toContain('https://coachreport.3k-digital.de');
		expect(info).toContain('Report-Datei laden');
		expect(info.length).toBeLessThanOrEqual(300);
	});

	test('example file 1 shows fassungen with two disciplines and one feature without a wording in one', () => {
		const f = load('format-1.coachreport.txt') as {
			report: { katalog: { disziplinen: unknown[]; merkmale: { fassungen: Record<string, { fassung: string }> }[] } };
		};
		const k = f.report.katalog;
		expect(k.disziplinen).toHaveLength(2);
		expect(k.merkmale).toHaveLength(17);
		const ohne = k.merkmale.filter((m) => Object.values(m.fassungen).some((x) => x.fassung === ''));
		expect(ohne).toHaveLength(1);
	});

	test('example file 1 has hidden data, a ranking, a video and two stills', () => {
		const f = load('format-1.coachreport.txt') as {
			report: { auswahl: string[]; bewertungen: { merkmal: string }[]; rangfolge: string[]; video: unknown };
			standbilder: unknown[];
		};
		expect(f.report.bewertungen.some((b) => !f.report.auswahl.includes(b.merkmal))).toBe(true);
		expect(f.report.rangfolge.length).toBeGreaterThanOrEqual(1);
		expect(f.report.video).not.toBeNull();
		expect(f.standbilder).toHaveLength(2);
	});
});
