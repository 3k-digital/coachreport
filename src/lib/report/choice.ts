// Which features a new report starts with (spec 2, 5.3): the choice is made per catalog, but only the
// features of the chosen discipline count.
import type { Catalog, CatalogMerkmal, ReportData } from '#lib/format/types.ts';
import { inDiscipline } from '#lib/rules.ts';

export function featuresOf(c: Catalog, disziplin: string): CatalogMerkmal[] {
	// `inDiscipline` reads only these two fields of a report.
	return inDiscipline({ katalog: c, disziplin } as ReportData);
}

/** The chosen features of this discipline; all of them if the choice has none of it. */
export function startSelection(c: Catalog, disziplin: string, auswahl: string[]): string[] {
	const all = featuresOf(c, disziplin).map((m) => m.id);
	const chosen = all.filter((id) => auswahl.includes(id));
	return chosen.length ? chosen : all;
}

/** `alt` after the choice among the features `hier` became `neu`; features not shown keep their choice. */
export function mergeSelection(alt: string[], hier: string[], neu: string[]): string[] {
	return [...alt.filter((id) => !hier.includes(id)), ...neu];
}
