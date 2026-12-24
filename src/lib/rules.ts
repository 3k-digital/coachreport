import type { Catalog, CatalogMerkmal, ReportData } from '#lib/format/types.ts';

export function inDiscipline(r: ReportData): CatalogMerkmal[] {
	return r.katalog.merkmale.filter((m) => Object.hasOwn(m.fassungen, r.disziplin) && m.fassungen[r.disziplin].fassung !== '');
}

export function selected(r: ReportData): CatalogMerkmal[] {
	return inDiscipline(r).filter((m) => r.auswahl.includes(m.id));
}

function ampelOf(r: ReportData, id: string) {
	return r.bewertungen.find((b) => b.merkmal === id)?.ampel ?? null;
}

export function rated(r: ReportData): CatalogMerkmal[] {
	return selected(r).filter((m) => ampelOf(r, m.id) !== null);
}

export function counts(r: ReportData): { gewaehlt: number; bewertet: number; offen: number } {
	const gewaehlt = selected(r).length;
	const bewertet = rated(r).length;
	return { gewaehlt, bewertet, offen: gewaehlt - bewertet };
}

export function rankable(r: ReportData, id: string): boolean {
	const ampel = ampelOf(r, id);
	return ampel !== null && ampel !== 'gruen' && selected(r).some((m) => m.id === id);
}

export function applyRankingRules(r: ReportData): { report: ReportData; dropped: string[] } {
	const rangfolge = r.rangfolge.filter((id) => rankable(r, id));
	const dropped = r.rangfolge.filter((id) => !rankable(r, id));
	return { report: dropped.length ? { ...r, rangfolge } : r, dropped };
}

export function rankingEmptyState(r: ReportData): 'keine-bewertung' | 'alle-gruen' | null {
	const list = rated(r);
	if (list.length === 0) return 'keine-bewertung';
	return list.every((m) => ampelOf(r, m.id) === 'gruen') ? 'alle-gruen' : null;
}

export function missingOnSwitch(r: ReportData, disziplin: string): string[] {
	return r.katalog.merkmale
		.filter((m) => {
			const there = Object.hasOwn(m.fassungen, disziplin) && m.fassungen[disziplin].fassung !== '';
			return !there && (r.auswahl.includes(m.id) || ampelOf(r, m.id) !== null);
		})
		.map((m) => m.id);
}

export function todayLocal(now: Date): string {
	const p = (n: number) => String(n).padStart(2, '0');
	return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function newReport(
	catalog: Catalog,
	prefs: { disziplin?: string; fahraufgabe?: string },
	now: Date,
	uuid: () => string
): ReportData | { needsDiscipline: true } {
	const key = prefs.disziplin;
	if (!key || !catalog.disziplinen.some((d) => d.schluessel === key)) return { needsDiscipline: true };
	const iso = now.toISOString();
	return {
		kennung: uuid(), angelegt: iso, geaendert: iso, fahrerin: '', coach: '',
		datum: todayLocal(now), disziplin: key, fahraufgabe: prefs.fahraufgabe ?? '', gesamtbild: '',
		auswahl: catalog.merkmale
			.filter((m) => Object.hasOwn(m.fassungen, key) && m.fassungen[key].fassung !== '')
			.map((m) => m.id),
		bewertungen: [], rangfolge: [], korrekturmassnahmen: [], videoposition: 0, video: null,
		katalog: structuredClone(catalog)
	};
}
