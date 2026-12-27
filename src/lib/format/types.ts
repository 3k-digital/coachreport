import type { Bearbeitung } from '#lib/video/still.ts';

export type Fassung = { fassung: string; kurz: string; fehler: string };
export type CatalogMerkmal = { id: string; gruppe: string; fassungen: Record<string, Fassung> };
export type Catalog = {
  name: string; version: number; urheber: string; einrichtung: string; jahr: number;
  lizenz: { name: string; link: string }; quelle: string;
  disziplinen: { name: string; schluessel: string }[]; merkmale: CatalogMerkmal[];
};

export type Ampel = 'gruen' | 'gelb' | 'orange' | 'rot';
export type VideoInfo = { dateiname: string; groesse: number; dauer: number };
export type Bewertung = { merkmal: string; ampel: Ampel | null; hinweis: string };
export type ReportData = {
  kennung: string; angelegt: string; geaendert: string; fahrerin: string; coach: string;
  datum: string; disziplin: string; fahraufgabe: string; gesamtbild: string;
  auswahl: string[]; bewertungen: Bewertung[]; rangfolge: string[];
  korrekturmassnahmen: string[]; videoposition: number; video: VideoInfo | null; katalog: Catalog;
};

export type ReportRecord = ReportData & { format: 1; videoVerweis: string | null; zaehler: number };
export type StillEntry = { kennung: string; merkmal: string; zeit: number; breite: number; hoehe: number; jpeg: string };
/**
 * What a still can be edited again from, on this device only: the whole frame and what the editor made of it. Report
 * files go without it (spec 3), and so do stills from before version 1.2.
 */
export type StillSource = { bild: Blob; bearbeitung: Bearbeitung };
export type StillRecord = {
	reportKennung: string;
	kennung: string;
	merkmal: string;
	zeit: number;
	breite: number;
	hoehe: number;
	jpeg: Blob;
	quelle?: StillSource;
};
export type ReportFile = { info: string; format: 1; app: string; instanz: string; erstellt: string; report: ReportData; standbilder: StillEntry[] };
