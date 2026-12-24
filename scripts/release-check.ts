// Compares the running release with the one about to go live (spec 10.3, 15). The deploy script calls the
// command line before it moves `current`:
//   bun scripts/release-check.ts LAUFEND.json ZIEL.json
// Ends with 0 when no confirmation is needed, with 3 after printing the warning when it is, and with 2 when a
// file is not a valid release.json.
import { readFileSync } from 'node:fs';
import type { ReleaseInfo } from '../build/release-info.ts';

export type { ReleaseInfo };

/**
 * True when the target release has a lower schema version than the running one. Devices whose upgrade already
 * succeeded hold a database the older code cannot open (`VersionError`). The format number does not count:
 * a raised schema version locks older code out even without a new format number (spec 10.3).
 */
export function needsRollbackConfirmation(running: ReleaseInfo, target: ReleaseInfo): boolean {
	return target.schema < running.schema;
}

const label = (r: ReleaseInfo) => `${r.app}+${r.commit} (Schema ${r.schema})`;

/** The consequence of rolling back below a schema version, as spec 10.3 states it. */
export function rollbackWarning(running: ReleaseInfo, target: ReleaseInfo): string {
	return [
		`Achtung: Zurückrollen über eine höhere Schema-Version hinweg.`,
		`Laufend: ${label(running)}. Ziel: ${label(target)}.`,
		`Das ist ein Notausgang, nur wenn die laufende Version unbrauchbar ist. Der Normalfall ist eine berichtigte Version.`,
		`Geräte, deren Anheben schon gelang, sehen die Weigerungsseite, bis eine berichtigte Version kommt; verloren geht nichts.`,
		`Geräte, bei denen das Anheben scheiterte, arbeiten sofort weiter. Welche Gruppe größer ist, ist nicht bekannt.`
	].join('\n');
}

/** Reads a release.json; throws with the name of the first field that is missing or of the wrong type. */
export function parseReleaseInfo(text: string): ReleaseInfo {
	const value: unknown = JSON.parse(text);
	if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('release.json ist kein Objekt');
	const v = value as Record<string, unknown>;
	if (typeof v.app !== 'string' || !v.app) throw new Error('release.json: Feld app fehlt oder ist kein Text');
	for (const key of ['schema', 'format'] as const) {
		if (!Number.isInteger(v[key]) || (v[key] as number) < 1) throw new Error(`release.json: Feld ${key} fehlt oder ist keine ganze Zahl`);
	}
	if (typeof v.commit !== 'string' || !v.commit) throw new Error('release.json: Feld commit fehlt oder ist kein Text');
	return { app: v.app, schema: v.schema as number, format: v.format as number, commit: v.commit };
}

if (import.meta.main) {
	const [runningPath, targetPath] = process.argv.slice(2);
	if (!runningPath || !targetPath) {
		console.error('Aufruf: bun scripts/release-check.ts LAUFEND.json ZIEL.json');
		process.exit(2);
	}
	let running: ReleaseInfo;
	let target: ReleaseInfo;
	try {
		running = parseReleaseInfo(readFileSync(runningPath, 'utf8'));
		target = parseReleaseInfo(readFileSync(targetPath, 'utf8'));
	} catch (error) {
		console.error(`Abbruch: ${(error as Error).message}`);
		process.exit(2);
	}
	if (needsRollbackConfirmation(running, target)) {
		console.log(rollbackWarning(running, target));
		process.exit(3);
	}
	console.log(`Laufend ${label(running)}, Ziel ${label(target)}: keine Bestätigung nötig.`);
}
