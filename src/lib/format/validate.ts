import { checkCatalog } from '#lib/catalog/check.ts';
import { LIMITS } from '#lib/format/limits.ts';
import { readJpegSize } from '#lib/format/jpeg.ts';
import type { Catalog, ReportData, ReportFile } from '#lib/format/types.ts';
import { rankable } from '#lib/rules.ts';

export type Check<T> = { ok: true; value: T } | { ok: false; reason: 'kaputt'; detail: string };

type Obj = Record<string, unknown>;

const AMPELN = ['gruen', 'gelb', 'orange', 'rot'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const INSTANT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
// U+0000 to U+001F, U+007F to U+009F; the second variant leaves the line feed alone.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/;
const CONTROL_EXCEPT_LF = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/;

function isObj(v: unknown): v is Obj {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Own property only; never reaches the prototype chain. */
function get(o: Obj, key: string): unknown {
	return Object.hasOwn(o, key) ? o[key] : undefined;
}

function exactKeys(o: Obj, keys: string[], where: string, out: string[]): void {
	for (const k of keys) if (!Object.hasOwn(o, k)) out.push(`${where}: Feld "${k}" fehlt`);
	for (const k of Object.keys(o)) if (!keys.includes(k)) out.push(`${where}: unbekanntes Feld "${k}"`);
}

function countLf(s: string): number {
	let n = 0;
	for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) n++;
	return n;
}

/** Text with length, control character and line break rules. Returns true if the value is usable. */
function text(v: unknown, label: string, max: number, out: string[], lines = 0): v is string {
	if (typeof v !== 'string') {
		out.push(`${label}: ist kein Text`);
		return false;
	}
	if (v.length > max) out.push(`${label}: ${v.length} Zeichen, erlaubt sind ${max}`);
	if ((lines > 0 ? CONTROL_EXCEPT_LF : CONTROL).test(v)) out.push(`${label}: enthält ein Steuerzeichen`);
	if (lines > 0 && countLf(v) > lines) out.push(`${label}: mehr als ${lines} Zeilenumbrüche`);
	return true;
}

function number(v: unknown, label: string, out: string[], min: number, opts: { int?: boolean; max?: number; exclusiveMin?: boolean } = {}): void {
	if (typeof v !== 'number' || !Number.isFinite(v)) {
		out.push(`${label}: ist keine endliche Zahl`);
		return;
	}
	if (opts.int && !Number.isInteger(v)) out.push(`${label}: ist keine ganze Zahl`);
	if (opts.exclusiveMin ? v <= min : v < min) out.push(`${label}: ${v} liegt unter dem erlaubten Bereich`);
	if (opts.max !== undefined && v > opts.max) out.push(`${label}: ${v} liegt über dem erlaubten Bereich`);
}

function instant(v: unknown, label: string, out: string[]): void {
	if (typeof v !== 'string') {
		out.push(`${label}: ist kein Zeitpunkt`);
		return;
	}
	const m = INSTANT.exec(v);
	if (m) {
		const [y, mo, d, h, mi, s] = m.slice(1, 7).map(Number);
		const t = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
		if (
			y >= 1000 && t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d &&
			t.getUTCHours() === h && t.getUTCMinutes() === mi && t.getUTCSeconds() === s
		) return;
	}
	out.push(`${label}: "${v.slice(0, 40)}" ist kein Zeitpunkt in ISO 8601 (UTC, mit Z)`);
}

/** A calendar date `JJJJ-MM-TT` from the year 1000 on, as format 1 takes it (spec 8.6). */
export function isFormatDate(v: unknown): v is string {
	const m = typeof v === 'string' ? DATE.exec(v) : null;
	if (!m) return false;
	const [y, mo, d] = m.slice(1, 4).map(Number);
	const t = new Date(Date.UTC(y, mo - 1, d));
	return y >= 1000 && t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

function date(v: unknown, label: string, out: string[]): void {
	if (!isFormatDate(v)) out.push(`${label}: ist kein Datum der Form JJJJ-MM-TT`);
}

function uuid(v: unknown, label: string, out: string[]): void {
	if (typeof v !== 'string' || !UUID.test(v)) out.push(`${label}: ist keine UUID`);
}

/** Every string inside the catalog copy, for the control character rule that checkCatalog does not cover. */
function catalogStrings(c: unknown, out: string[], path = 'katalog'): void {
	if (typeof c === 'string') {
		if (CONTROL.test(c)) out.push(`${path}: enthält ein Steuerzeichen`);
	} else if (Array.isArray(c)) c.forEach((x, i) => catalogStrings(x, out, `${path}[${i}]`));
	else if (isObj(c)) for (const [k, v] of Object.entries(c)) catalogStrings(v, out, `${path}.${k}`);
}

type CatalogView = { ids: Set<string>; keys: Set<string> };

function viewOf(c: unknown): CatalogView {
	const ids = new Set<string>();
	const keys = new Set<string>();
	if (isObj(c)) {
		const m = get(c, 'merkmale');
		const d = get(c, 'disziplinen');
		if (Array.isArray(m)) for (const x of m) if (isObj(x) && typeof get(x, 'id') === 'string') ids.add(get(x, 'id') as string);
		if (Array.isArray(d)) for (const x of d) if (isObj(x) && typeof get(x, 'schluessel') === 'string') keys.add(get(x, 'schluessel') as string);
	}
	return { ids, keys };
}

const REPORT_KEYS = [
	'kennung', 'angelegt', 'geaendert', 'fahrerin', 'coach', 'datum', 'disziplin', 'fahraufgabe', 'gesamtbild',
	'auswahl', 'bewertungen', 'rangfolge', 'korrekturmassnahmen', 'videoposition', 'video', 'katalog'
];

function checkReport(r: unknown, catalog: unknown, out: string[]): void {
	if (!isObj(r)) {
		out.push('Report ist kein Objekt');
		return;
	}
	const start = out.length; // before exactKeys: a missing field must keep the ranking check from running
	exactKeys(r, REPORT_KEYS, 'Report', out);
	uuid(get(r, 'kennung'), 'kennung', out);
	instant(get(r, 'angelegt'), 'angelegt', out);
	instant(get(r, 'geaendert'), 'geaendert', out);
	if (Object.hasOwn(r, 'fahrerin')) text(r.fahrerin, 'fahrerin', LIMITS.fahrerin, out);
	if (Object.hasOwn(r, 'coach')) text(r.coach, 'coach', LIMITS.coach, out);
	if (Object.hasOwn(r, 'fahraufgabe')) text(r.fahraufgabe, 'fahraufgabe', LIMITS.fahraufgabe, out);
	if (Object.hasOwn(r, 'gesamtbild')) text(r.gesamtbild, 'gesamtbild', LIMITS.gesamtbild, out, LIMITS.zeilenGesamtbild);
	if (Object.hasOwn(r, 'datum')) date(r.datum, 'datum', out);
	if (Object.hasOwn(r, 'videoposition')) number(r.videoposition, 'videoposition', out, 0, { max: LIMITS.maxSekunden });

	if (Object.hasOwn(r, 'katalog')) {
		const reasons = checkCatalog(r.katalog);
		for (const x of reasons) out.push(`katalog: ${x}`);
		catalogStrings(r.katalog, out);
	}
	const { ids, keys } = viewOf(catalog);

	const disziplin = get(r, 'disziplin');
	if (Object.hasOwn(r, 'disziplin')) {
		if (typeof disziplin !== 'string') out.push('disziplin: ist kein Text');
		else if (!keys.has(disziplin)) out.push(`disziplin: "${disziplin.slice(0, 40)}" kommt in der Katalogkopie nicht vor`);
	}

	const idList = (v: unknown, label: string, max: number): string[] => {
		if (!Array.isArray(v)) {
			if (Object.hasOwn(r, label)) out.push(`${label}: ist keine Liste`);
			return [];
		}
		if (v.length > max) out.push(`${label}: ${v.length} Einträge, erlaubt sind ${max}`);
		const seen = new Set<string>();
		const list: string[] = [];
		for (const id of v) {
			if (typeof id !== 'string') {
				out.push(`${label}: Eintrag ist kein Text`);
				continue;
			}
			if (seen.has(id)) out.push(`${label}: "${id.slice(0, 40)}" kommt doppelt vor`);
			else if (!ids.has(id)) out.push(`${label}: "${id.slice(0, 40)}" kommt in der Katalogkopie nicht vor`);
			seen.add(id);
			list.push(id);
		}
		return list;
	};
	idList(get(r, 'auswahl'), 'auswahl', Number.POSITIVE_INFINITY);
	const rang = idList(get(r, 'rangfolge'), 'rangfolge', 3);

	const bew = get(r, 'bewertungen');
	if (Object.hasOwn(r, 'bewertungen')) {
		if (!Array.isArray(bew)) out.push('bewertungen: ist keine Liste');
		else {
			const seen = new Set<string>();
			bew.forEach((b, i) => {
				const where = `bewertungen[${i}]`;
				if (!isObj(b)) {
					out.push(`${where}: ist kein Objekt`);
					return;
				}
				exactKeys(b, ['merkmal', 'ampel', 'hinweis'], where, out);
				const id = get(b, 'merkmal');
				if (Object.hasOwn(b, 'merkmal')) {
					if (typeof id !== 'string') out.push(`${where}: "merkmal" ist kein Text`);
					else {
						if (!ids.has(id)) out.push(`${where}: Merkmal "${id.slice(0, 40)}" kommt in der Katalogkopie nicht vor`);
						if (seen.has(id)) out.push(`${where}: Merkmal "${id.slice(0, 40)}" hat mehr als einen Eintrag`);
						seen.add(id);
					}
				}
				const a = get(b, 'ampel');
				if (Object.hasOwn(b, 'ampel') && a !== null && !(typeof a === 'string' && AMPELN.includes(a))) out.push(`${where}: "ampel" ist ungültig`);
				if (Object.hasOwn(b, 'hinweis')) text(b.hinweis, `${where}.hinweis`, LIMITS.hinweis, out, LIMITS.zeilenHinweis);
			});
		}
	}

	const km = get(r, 'korrekturmassnahmen');
	if (Object.hasOwn(r, 'korrekturmassnahmen')) {
		if (!Array.isArray(km)) out.push('korrekturmassnahmen: ist keine Liste');
		else {
			if (km.length > LIMITS.korrekturmassnahmen) out.push(`korrekturmassnahmen: ${km.length} Einträge, erlaubt sind ${LIMITS.korrekturmassnahmen}`);
			km.forEach((t, i) => text(t, `korrekturmassnahmen[${i}]`, LIMITS.korrekturmassnahme, out));
		}
	}

	if (Object.hasOwn(r, 'video')) {
		const v = r.video;
		if (v !== null) {
			if (!isObj(v)) out.push('video: ist weder Objekt noch null');
			else {
				exactKeys(v, ['dateiname', 'groesse', 'dauer'], 'video', out);
				if (Object.hasOwn(v, 'dateiname') && text(v.dateiname, 'video.dateiname', LIMITS.dateiname, out) && v.dateiname === '') out.push('video.dateiname: ist leer');
				if (Object.hasOwn(v, 'groesse')) number(v.groesse, 'video.groesse', out, 1, { int: true });
				if (Object.hasOwn(v, 'dauer')) number(v.dauer, 'video.dauer', out, 0, { exclusiveMin: true, max: LIMITS.maxSekunden });
			}
		}
	}

	// Ranking rules (spec 4.11) run only on a structurally sound report, since they read the whole report.
	if (out.length === start && rang.length > 0) {
		for (const id of rang) if (!rankable(r as unknown as ReportData, id)) out.push(`rangfolge: "${id}" darf nicht in die Rangfolge (nicht gewählt, nicht bewertet, grün oder in dieser Disziplin nicht vorhanden)`);
	}
}

/** Validates the report alone. The catalog for the relations defaults to the copy inside the report. Returns the reasons. */
export function validateReportData(r: unknown, catalog?: Catalog): string[] {
	const out: string[] = [];
	try {
		checkReport(r, catalog ?? (isObj(r) ? get(r, 'katalog') : undefined), out);
	} catch (e) {
		out.push(`Report nicht prüfbar: ${e instanceof Error ? e.message : 'unbekannter Fehler'}`);
	}
	return out;
}

function base64Bytes(s: string): Uint8Array | null {
	if (!BASE64.test(s)) return null;
	try {
		const bin = atob(s);
		const bytes = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
		return bytes;
	} catch {
		return null;
	}
}

function decodedLength(s: string): number {
	const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
	return Math.floor(s.length / 4) * 3 - pad;
}

function checkStills(list: unknown, ids: Set<string>, out: string[]): void {
	if (!Array.isArray(list)) {
		out.push('standbilder: ist keine Liste');
		return;
	}
	if (list.length > LIMITS.standbilderJeReport) out.push(`standbilder: ${list.length} Einträge, erlaubt sind ${LIMITS.standbilderJeReport}`);
	const seen = new Set<string>();
	const perFeature = new Map<string, number>();
	list.forEach((s, i) => {
		const where = `standbilder[${i}]`;
		if (!isObj(s)) {
			out.push(`${where}: ist kein Objekt`);
			return;
		}
		exactKeys(s, ['kennung', 'merkmal', 'zeit', 'breite', 'hoehe', 'jpeg'], where, out);
		if (Object.hasOwn(s, 'kennung')) {
			uuid(s.kennung, `${where}.kennung`, out);
			if (typeof s.kennung === 'string') {
				if (seen.has(s.kennung)) out.push(`${where}: Kennung kommt doppelt vor`);
				seen.add(s.kennung);
			}
		}
		if (Object.hasOwn(s, 'merkmal')) {
			if (typeof s.merkmal !== 'string') out.push(`${where}.merkmal: ist kein Text`);
			else {
				if (!ids.has(s.merkmal)) out.push(`${where}: Merkmal "${s.merkmal.slice(0, 40)}" kommt in der Katalogkopie nicht vor`);
				const n = (perFeature.get(s.merkmal) ?? 0) + 1;
				perFeature.set(s.merkmal, n);
				if (n === LIMITS.standbilderJeMerkmal + 1) out.push(`${where}: mehr als ${LIMITS.standbilderJeMerkmal} Standbilder am Merkmal "${s.merkmal.slice(0, 40)}"`);
			}
		}
		if (Object.hasOwn(s, 'zeit')) number(s.zeit, `${where}.zeit`, out, 0, { max: LIMITS.maxSekunden });
		const dim = { max: LIMITS.standbildKante };
		if (Object.hasOwn(s, 'breite')) number(s.breite, `${where}.breite`, out, LIMITS.standbildMinKante, { int: true, ...dim });
		if (Object.hasOwn(s, 'hoehe')) number(s.hoehe, `${where}.hoehe`, out, LIMITS.standbildMinKante, { int: true, ...dim });
		if (!Object.hasOwn(s, 'jpeg')) return;
		const jpeg = s.jpeg;
		if (typeof jpeg !== 'string') {
			out.push(`${where}.jpeg: ist kein Text`);
			return;
		}
		if (jpeg === '' || !BASE64.test(jpeg)) {
			out.push(`${where}.jpeg: ist kein reines Base64 (Data-URL, Leerzeichen oder Padding-Fehler)`);
			return;
		}
		if (decodedLength(jpeg) > LIMITS.standbildBytes) {
			out.push(`${where}.jpeg: größer als ${LIMITS.standbildBytes} Bytes`);
			return;
		}
		const bytes = base64Bytes(jpeg);
		const size = bytes ? readJpegSize(bytes) : null;
		if (!size) out.push(`${where}.jpeg: Kopf der JPEG-Datei ist kaputt`);
		else if (size.width !== s.breite || size.height !== s.hoehe) {
			out.push(`${where}: Maße ${s.breite} x ${s.hoehe} passen nicht zum JPEG-Kopf (${size.width} x ${size.height})`);
		}
	});
}

const FILE_KEYS = ['info', 'format', 'app', 'instanz', 'erstellt', 'report', 'standbilder'];

function checkFile(f: unknown, out: string[]): void {
	if (!isObj(f)) {
		out.push('Datei ist kein Objekt');
		return;
	}
	exactKeys(f, FILE_KEYS, 'Datei', out);
	if (Object.hasOwn(f, 'info')) text(f.info, 'info', LIMITS.info, out);
	if (Object.hasOwn(f, 'app')) text(f.app, 'app', LIMITS.app, out);
	if (Object.hasOwn(f, 'format') && f.format !== 1) out.push('format: muss die Zahl 1 sein');
	if (Object.hasOwn(f, 'instanz') && text(f.instanz, 'instanz', LIMITS.instanz, out) && !f.instanz.startsWith('https://')) {
		out.push('instanz: beginnt nicht mit https://');
	}
	if (Object.hasOwn(f, 'erstellt')) instant(f.erstellt, 'erstellt', out);
	const report = get(f, 'report');
	if (Object.hasOwn(f, 'report')) checkReport(report, isObj(report) ? get(report, 'katalog') : undefined, out);
	if (Object.hasOwn(f, 'standbilder')) checkStills(f.standbilder, viewOf(isObj(report) ? get(report, 'katalog') : undefined).ids, out);
}

/** Validates a parsed format 1 file. Never throws; decodes no image, only reads each JPEG header. */
export function validateReportFile(input: unknown): Check<ReportFile> {
	const out: string[] = [];
	try {
		checkFile(input, out);
	} catch (e) {
		out.push(`Datei nicht prüfbar: ${e instanceof Error ? e.message : 'unbekannter Fehler'}`);
	}
	if (out.length === 0) return { ok: true, value: input as ReportFile };
	const shown = out.slice(0, 5).join('; ');
	return { ok: false, reason: 'kaputt', detail: out.length > 5 ? `${shown}; … (${out.length} Fehler)` : shown };
}
