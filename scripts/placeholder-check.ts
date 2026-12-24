// Ticket 90: the real instance does not go live while a legal page still carries a placeholder. The deploy
// script calls the command line after the build, without --test:
//   bun scripts/placeholder-check.ts dist
// Ends with 0 when the bundle holds no placeholder, with 1 after naming each one found.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * The beginnings of the placeholders on the legal pages: src/routes/datenschutz/+page.svelte („Rechtsgrundlagen“)
 * and src/routes/zusatzerlaubnis/+page.svelte („Kontaktangabe von 3K“).
 */
export const PLACEHOLDERS = ['[Rechtsgrundlagen', '[Kontaktangabe von 3K]'];

/** Every file under `dir`, at any depth. */
function files(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		return entry.isDirectory() ? files(path) : [path];
	});
}

/** `‹file›: ‹placeholder›` for each placeholder in each text file of the built bundle under `dir`. */
export function findPlaceholders(dir: string): string[] {
	const found: string[] = [];
	for (const path of files(dir)) {
		if (!/\.(html|js|json)$/.test(path)) continue;
		const text = readFileSync(path, 'utf8');
		for (const marker of PLACEHOLDERS) if (text.includes(marker)) found.push(`${relative(dir, path)}: ${marker}`);
	}
	return found;
}

if (import.meta.main) {
	const dir = process.argv[2];
	if (!dir) {
		console.error('Aufruf: bun scripts/placeholder-check.ts ORDNER');
		process.exit(2);
	}
	const found = findPlaceholders(dir);
	for (const line of found) console.log(`Platzhalter im Bündel: ${line}`);
	process.exit(found.length ? 1 : 0);
}
