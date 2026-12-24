import { config } from '#lib/config.ts';
import type { ReportData, StillRecord } from '#lib/format/types.ts';
import type { PdfInput } from './layout.ts';

/** What the PDF and its preview are made from: the report, its stored stills and this instance. */
export async function pdfInput(report: ReportData, stills: StillRecord[]): Promise<PdfInput> {
	// The order of the stills within a feature, as in „Bewerten“.
	const sorted = [...stills].sort((a, b) => a.zeit - b.zeit);
	return {
		report,
		stills: await Promise.all(
			sorted.map(async (s) => ({ merkmal: s.merkmal, jpeg: new Uint8Array(await s.jpeg.arrayBuffer()), breite: s.breite, hoehe: s.hoehe }))
		),
		instanz: { name: config.name, adresse: config.adresse, testinstanz: config.testinstanz }
	};
}
