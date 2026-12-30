// What the overview and the sheet „Speicher“ show (spec 6.1, 4.6), read from IndexedDB.
import type { Ampel, ReportRecord, StillRecord } from '#lib/format/types.ts';
import { hasUnsaved } from '#lib/report/save-state.svelte.ts';
import { counts, selected } from '#lib/rules.ts';
import { heldReportLocks, releaseReportLock } from '#lib/storage/locks.ts';
import { listReports } from '#lib/storage/reports.ts';
import { listStills } from '#lib/storage/stills.ts';
import { usageOf } from '#lib/storage/usage.ts';

export type OverviewEntry = { report: ReportRecord; stills: StillRecord[]; bytes: number };

/** Every report with its stills and the bytes it takes, by „geändert“, newest first. */
export async function loadOverview(db: IDBDatabase): Promise<OverviewEntry[]> {
	const reports = await listReports(db);
	const entries = await Promise.all(
		reports.map(async (report) => {
			const stills = await listStills(db, report.kennung);
			return { report, stills, bytes: usageOf(report, stills) };
		})
	);
	return entries.sort((a, b) => (a.report.geaendert < b.report.geaendert ? 1 : a.report.geaendert > b.report.geaendert ? -1 : 0));
}

const comma = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');

/** Decimal units as the device shows them: „1,4 GB“, „968 MB“, „4,3 MB“, „24 kB“. */
export function formatBytes(bytes: number): string {
	if (bytes >= 1e9) return `${comma(bytes / 1e9, 1)} GB`;
	if (bytes >= 1e7) return `${Math.round(bytes / 1e6)} MB`;
	if (bytes >= 1e6) return `${comma(bytes / 1e6, 1)} MB`;
	return `${bytes > 0 ? Math.max(1, Math.round(bytes / 1e3)) : 0} kB`;
}

/** „2026-12-14“ → „14.12.2026“. */
export const datumDe = (iso: string) => iso.split('-').reverse().join('.');

export type RowView = {
	id: string;
	/** „Ohne Namen“ while the report has none. */
	fahrerin: string;
	namenlos: boolean;
	fahraufgabe: string;
	disziplin: string;
	datum: string;
	/** Size, or „kein Video“, or „Video fehlt“ when the report knows a video but has no file (spec 6.1). */
	speicher: string;
	/** One field per chosen feature, in catalog order. */
	levels: (Ampel | null)[];
	bewertet: number;
	gewaehlt: number;
	/** Name and version of the report's catalog where they differ from the instance's (spec 3.2). */
	katalog: string | null;
};

export function rowView(entry: OverviewEntry, instance: { name: string; version: number }): RowView {
	const r = entry.report;
	const k = r.katalog;
	const { bewertet, gewaehlt } = counts(r);
	const speicher = r.videoVerweis !== null ? formatBytes(entry.bytes) : r.video ? 'Video fehlt' : 'kein Video';
	return {
		id: r.kennung,
		fahrerin: r.fahrerin.trim() || 'Ohne Namen',
		namenlos: r.fahrerin.trim() === '',
		fahraufgabe: r.fahraufgabe.trim(),
		disziplin: k.disziplinen.find((d) => d.schluessel === r.disziplin)?.name ?? r.disziplin,
		datum: datumDe(r.datum),
		speicher,
		levels: selected(r).map((m) => r.bewertungen.find((b) => b.merkmal === m.id)?.ampel ?? null),
		bewertet,
		gewaehlt,
		katalog: k.name !== instance.name || k.version !== instance.version ? `Katalog „${k.name}“, Version ${k.version}` : null
	};
}

/**
 * The heading a report stands below in a long list, by the day of its last change: this week and the one before, both
 * from Monday, then month by month.
 */
export function zeitgruppe(geaendert: string, heute: Date): string {
	const tag = new Date(geaendert);
	const montag = (wochen: number) => new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - ((heute.getDay() + 6) % 7) - 7 * wochen);
	if (tag >= montag(0)) return 'Diese Woche';
	if (tag >= montag(1)) return 'Letzte Woche';
	const monat = tag.toLocaleDateString('de-DE', { month: 'long' });
	if (tag.getFullYear() !== heute.getFullYear()) return `${monat} ${tag.getFullYear()}`;
	return tag.getMonth() === heute.getMonth() ? `Früher im ${monat}` : monat;
}

/** The storage display, e.g. „1,4 GB belegt“ (spec 2, 5.1). */
export function storageLine(entries: OverviewEntry[]): string {
	return `${formatBytes(entries.reduce((sum, e) => sum + e.bytes, 0))} belegt`;
}

export type VideoRow = { id: string; fahrerin: string; datum: string; video: string; groesse: number };

/** The reports that point to a video, the largest video first (sheet „Speicher“, spec 6.1). */
export function videoRows(entries: OverviewEntry[]): VideoRow[] {
	return entries
		.filter((e) => e.report.videoVerweis !== null && e.report.video)
		.map((e) => {
			const r = e.report;
			const groesse = r.video!.groesse;
			return { id: r.kennung, fahrerin: r.fahrerin.trim() || 'Ohne Namen', datum: datumDe(r.datum), video: formatBytes(groesse), groesse };
		})
		.sort((a, b) => b.groesse - a.groesse);
}

/**
 * The overview gives back the report locks of this window, except where input waits unsaved: that lock
 * stays until the first successful save or the window closes (spec 4.8, ticket 86). `open` is the report
 * the window has open by then (a new one may have started meanwhile); its lock stays.
 */
export function releaseSettledLocks(open: string | null = null): void {
	for (const id of heldReportLocks()) if (id !== open && !hasUnsaved(id)) releaseReportLock(id);
}
