import type { ReportRecord, StillRecord } from '#lib/format/types.ts';

export type ReportUsage = { report: ReportRecord; stills: StillRecord[] };

const encoder = new TextEncoder();

/**
 * Bytes a report takes on the device, from the app's own numbers (spec 4.6): the video, but only while
 * the report points to it; every still of the report, also those of deselected features (spec 4.11), with the
 * whole frame it was made of; the record as JSON in UTF-8 bytes.
 */
export function usageOf(r: ReportRecord, stills: StillRecord[]): number {
	const video = r.videoVerweis !== null && r.video ? r.video.groesse : 0;
	const pictures = stills.reduce((sum, s) => sum + s.jpeg.size + (s.quelle?.bild.size ?? 0), 0);
	return video + pictures + encoder.encode(JSON.stringify(r)).length;
}

/** The total of the storage display (spec 4.6, 6.1). */
export function totalUsage(list: ReportUsage[]): number {
	return list.reduce((sum, u) => sum + usageOf(u.report, u.stills), 0);
}
