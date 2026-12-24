// Addresses of a report and its four stations (spec 2, 6.1). The report ID stands only in the fragment of
// the address, never in the path and never as a parameter: a browser does not send it (spec 6.9).
import type { ReportData } from '#lib/format/types.ts';
import { counts } from '#lib/rules.ts';

export type StationKey = 'fahrt' | 'bewerten' | 'fazit' | 'teilen';

/** The four stations in their order. */
export const STATIONS: readonly { key: StationKey; name: string }[] = [
	{ key: 'fahrt', name: 'Fahrt' },
	{ key: 'bewerten', name: 'Bewerten' },
	{ key: 'fazit', name: 'Fazit' },
	{ key: 'teilen', name: 'Teilen' }
];

/** A station of the report, e.g. `/report/fahrt#KENNUNG`. */
export function stationHref(s: StationKey, id: string): string {
	return `/report/${s}#${encodeURIComponent(id)}`;
}

/**
 * Where a tap on a report leads (spec 2, 5.1): to the rating while features are open or none is chosen,
 * then to the verdict, and to sharing once a fault is ranked.
 */
export function resumeStation(r: ReportData): StationKey {
	const { gewaehlt, offen } = counts(r);
	if (gewaehlt === 0 || offen > 0) return 'bewerten';
	return r.rangfolge.length ? 'teilen' : 'fazit';
}

export function resumeHref(r: ReportData): string {
	return stationHref(resumeStation(r), r.kennung);
}

/** The addresses of version 1.0, a page each: the report page and its steps. */
export type OldStep = 'report' | 'angaben' | 'gesamtbild' | 'merkmale' | 'fehler' | 'korrekturmassnahmen' | 'weitergeben';

const MOVED: Record<Exclude<OldStep, 'report'>, { station: StationKey; haelfte: 1 | 2 }> = {
	angaben: { station: 'fahrt', haelfte: 1 },
	gesamtbild: { station: 'fahrt', haelfte: 2 },
	merkmale: { station: 'bewerten', haelfte: 1 },
	fehler: { station: 'fazit', haelfte: 1 },
	korrekturmassnahmen: { station: 'fazit', haelfte: 2 },
	weitergeben: { station: 'teilen', haelfte: 1 }
};

/** The station that took the place of an old address, and which half of it (spec 2, 6.1). Only `report` needs the report. */
export function forward(old: OldStep, r: ReportData | null): { station: StationKey; haelfte: 1 | 2 } {
	if (old !== 'report') return MOVED[old];
	return { station: r ? resumeStation(r) : 'bewerten', haelfte: 1 };
}

/** The report ID from `location.hash`; null without one. */
export function reportIdFromHash(hash: string): string | null {
	const raw = hash.startsWith('#') ? hash.slice(1) : hash;
	let id: string;
	try {
		id = decodeURIComponent(raw);
	} catch {
		return null;
	}
	return id.trim() === '' ? null : id;
}

/**
 * The state of each station in a few words (spec 2, 8.1). Once the name is there „Fahrt“ tells of the video: how long
 * it is, or `ohne`, why there is none, as the stage says it.
 */
export function stationStatus(r: ReportData, { ohne, dauer }: { ohne: string | null; dauer: number }): Record<StationKey, string> {
	const { gewaehlt, bewertet } = counts(r);
	const video = ohne === 'Kein Video' ? 'kein Video' : (ohne ?? `Video ${formatDauer(dauer)}`);
	return {
		fahrt: r.fahrerin.trim() ? video : 'Name fehlt',
		bewerten: `${bewertet} von ${gewaehlt}`,
		fazit: r.rangfolge.length ? `${r.rangfolge.length} Fehler` : 'leer',
		teilen: 'PDF, Datei'
	};
}

/** A video duration in whole seconds, „0:21“ or „12:34“. */
export function formatDauer(seconds: number): string {
	const total = Math.round(seconds);
	return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** A place in the video with hundredths, „6,82“, from one minute on „1:06,82“ (spec 2, 3.3). */
export function formatZeit(seconds: number): string {
	const all = Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 100) : 0;
	const [minutes, rest] = [Math.floor(all / 6000), all % 6000];
	const hundredths = String(rest % 100).padStart(2, '0');
	const whole = String(Math.floor(rest / 100));
	return minutes ? `${minutes}:${whole.padStart(2, '0')},${hundredths}` : `${whole},${hundredths}`;
}
