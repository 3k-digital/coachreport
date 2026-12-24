import { LIMITS } from '#lib/format/limits.ts';

const ID = /^[a-z0-9-]{1,32}$/;
const KEY = /^[A-Za-z0-9-]{1,32}$/;

function isObj(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function exactKeys(o: Record<string, unknown>, keys: string[], where: string, out: string[]): void {
	for (const k of keys) if (!Object.hasOwn(o, k)) out.push(`${where}: Feld "${k}" fehlt`);
	for (const k of Object.keys(o)) if (!keys.includes(k)) out.push(`${where}: unbekanntes Feld "${k}"`);
}

function text(o: Record<string, unknown>, key: string, max: number, where: string, out: string[], allowEmpty = false): string {
	const v = o[key];
	if (typeof v !== 'string') {
		if (Object.hasOwn(o, key)) out.push(`${where}: "${key}" ist kein Text`);
		return '';
	}
	if (v !== '' && v.trim() === '') out.push(`${where}: "${key}" besteht nur aus Leerzeichen`);
	else if (!allowEmpty && v === '') out.push(`${where}: "${key}" ist leer`);
	if (v.length > max) out.push(`${where}: "${key}" hat ${v.length} Zeichen, erlaubt sind ${max}`);
	return v;
}

function link(o: Record<string, unknown>, key: string, where: string, out: string[]): void {
	const v = text(o, key, LIMITS.link, where, out);
	if (typeof o[key] === 'string' && v !== '' && !v.startsWith('https://')) out.push(`${where}: "${key}" beginnt nicht mit https://`);
}

/** Validates an already parsed catalog. Returns the reasons; an empty list means valid. */
export function checkCatalog(c: unknown): string[] {
	const out: string[] = [];
	if (!isObj(c)) return ['Katalog ist kein Objekt'];
	exactKeys(c, ['name', 'version', 'urheber', 'einrichtung', 'jahr', 'lizenz', 'quelle', 'disziplinen', 'merkmale'], 'Katalog', out);
	text(c, 'name', LIMITS.katalogName, 'Katalog', out);
	text(c, 'urheber', LIMITS.urheber, 'Katalog', out);
	text(c, 'einrichtung', LIMITS.einrichtung, 'Katalog', out);
	link(c, 'quelle', 'Katalog', out);
	if (Object.hasOwn(c, 'version') && !(Number.isInteger(c.version) && (c.version as number) >= 1)) out.push('Katalog: "version" ist keine ganze Zahl ab 1');
	if (Object.hasOwn(c, 'jahr') && !(Number.isInteger(c.jahr) && (c.jahr as number) >= 2000 && (c.jahr as number) <= 2100)) out.push('Katalog: "jahr" ist keine ganze Zahl von 2000 bis 2100');

	if (Object.hasOwn(c, 'lizenz')) {
		if (!isObj(c.lizenz)) out.push('Katalog: "lizenz" ist kein Block');
		else {
			exactKeys(c.lizenz, ['name', 'link'], 'lizenz', out);
			text(c.lizenz, 'name', LIMITS.lizenzName, 'lizenz', out);
			link(c.lizenz, 'link', 'lizenz', out);
		}
	}

	const keys: string[] = [];
	const keySet = new Set<string>();
	if (Object.hasOwn(c, 'disziplinen')) {
		if (!Array.isArray(c.disziplinen) || c.disziplinen.length === 0) out.push('Katalog: "disziplinen" ist keine Liste mit mindestens einem Eintrag');
		else {
			if (c.disziplinen.length > LIMITS.maxDisziplinen) out.push(`Katalog: ${c.disziplinen.length} Disziplinen, erlaubt sind ${LIMITS.maxDisziplinen}`);
			for (const d of c.disziplinen) {
				if (!isObj(d)) {
					out.push('Disziplin ist kein Block');
					continue;
				}
				exactKeys(d, ['name', 'schluessel'], 'Disziplin', out);
				text(d, 'name', LIMITS.disziplinName, 'Disziplin', out);
				const k = text(d, 'schluessel', LIMITS.id, 'Disziplin', out);
				if (k !== '' && !KEY.test(k)) out.push(`Disziplin: Schlüssel "${k}" ist ungültig (A-Z, a-z, 0-9, Bindestrich, bis ${LIMITS.id} Zeichen)`);
				if (keySet.has(k)) out.push(`Disziplin: Schlüssel "${k}" kommt doppelt vor`);
				keys.push(k);
				keySet.add(k);
			}
		}
	}

	if (Object.hasOwn(c, 'merkmale')) {
		if (!Array.isArray(c.merkmale) || c.merkmale.length === 0) out.push('Katalog: "merkmale" ist keine Liste mit mindestens einem Eintrag');
		else {
			if (c.merkmale.length > LIMITS.maxMerkmale) out.push(`Katalog: ${c.merkmale.length} Merkmale, erlaubt sind ${LIMITS.maxMerkmale}`);
			const ids = new Set<string>();
			for (const m of c.merkmale) {
				if (!isObj(m)) {
					out.push('Merkmal ist kein Block');
					continue;
				}
				const id = typeof m.id === 'string' ? m.id : '?';
				const where = `Merkmal ${id}`;
				exactKeys(m, ['id', 'gruppe', 'fassungen'], where, out);
				if (typeof m.id === 'string') {
					if (!ID.test(m.id)) out.push(`${where}: ID ist ungültig (a-z, 0-9, Bindestrich, bis ${LIMITS.id} Zeichen)`);
					if (ids.has(m.id)) out.push(`${where}: ID "${m.id}" kommt doppelt vor`);
					ids.add(m.id);
				} else if (Object.hasOwn(m, 'id')) out.push(`${where}: "id" ist kein Text`);
				text(m, 'gruppe', LIMITS.gruppe, where, out);
				if (Object.hasOwn(m, 'fassungen')) {
					if (!isObj(m.fassungen)) out.push(`${where}: "fassungen" ist kein Objekt`);
					else {
						for (const k of keys) if (!Object.hasOwn(m.fassungen, k)) out.push(`${where}: Disziplin "${k}" fehlt in fassungen`);
						for (const [k, f] of Object.entries(m.fassungen)) {
							const w = `${where}/${k}`;
							if (!keySet.has(k)) out.push(`${w}: unbekannte Disziplin`);
							if (!isObj(f)) {
								out.push(`${w}: kein Block`);
								continue;
							}
							exactKeys(f, ['fassung', 'kurz', 'fehler'], w, out);
							const fassung = text(f, 'fassung', LIMITS.fassung, w, out, true);
							const kurz = text(f, 'kurz', LIMITS.kurz, w, out, true);
							const fehler = text(f, 'fehler', LIMITS.fassung, w, out, true);
							if (fassung === '') {
								if (kurz !== '' || fehler !== '') out.push(`${w}: ohne Fassung dürfen Kurztitel und Fehler nicht gefüllt sein`);
							} else {
								if (kurz === '') out.push(`${w}: "kurz" ist leer`);
								if (fehler === '') out.push(`${w}: Pflichtfeld "Fehler ${k}" fehlt`);
							}
						}
					}
				}
			}
		}
	}
	return out;
}
