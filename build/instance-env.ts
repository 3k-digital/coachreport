import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { loadEnv } from 'vite';
import { checkInstanceAddress, checkInstanceConfig, type BuildMode } from './config-check.ts';

export const DEV_PLACEHOLDERS: Record<string, string> = {
	PUBLIC_INSTANZ_NAME: 'Coachreport (Entwicklung)',
	// An https address, so a report file written under `vite dev` passes the check on loading (spec 8.6).
	PUBLIC_INSTANZ_ADRESSE: 'https://example.invalid',
	PUBLIC_BETREIBER_NAME: 'Platzhalter Betreiber',
	PUBLIC_BETREIBER_ANSCHRIFT: 'Platzhalterstraße 1, 00000 Platzhalterort',
	PUBLIC_BETREIBER_KONTAKT: 'platzhalter@example.invalid',
	PUBLIC_BETREIBER_HOSTER: 'Platzhalter Hoster',
	PUBLIC_BETREIBER_AUFSICHT: 'Platzhalter Aufsicht'
};

/**
 * Makes the instance values visible to SvelteKit's `$env/static/public`, which reads process.env and
 * the `.env.[mode]` files. Real environment variables win over files.
 *  - production: `.env.instanz` (git-ignored) is merged in; missing required values abort the build.
 *  - development: placeholders fill the required values.
 *  - test: `.env.test` (committed, fake values) is read by Vite itself.
 * Every variable ends up defined (possibly empty), so static imports never miss a name.
 */
export function prepareInstanceEnv(mode: string, root: string, isBuild: boolean): void {
	const fill = (values: Record<string, string | undefined>) => {
		for (const [key, value] of Object.entries(values)) if (value !== undefined && !(key in process.env)) process.env[key] = value;
	};

	if (mode === 'production') {
		const file = join(root, '.env.instanz');
		if (existsSync(file)) fill(parseEnv(readFileSync(file, 'utf8')));
	}
	if (mode === 'development') fill(DEV_PLACEHOLDERS);

	const env = loadEnv(mode, root, 'PUBLIC_');
	if (isBuild) {
		const missing = checkInstanceConfig(env, mode as BuildMode);
		if (missing.length) {
			const named = missing.map((key) => {
				const problem = key === 'PUBLIC_INSTANZ_ADRESSE' && env[key]?.trim() ? checkInstanceAddress(env[key]) : null;
				return problem ? `${key} (${problem})` : key;
			});
			throw new Error(`Instance values missing or unusable for the production build (set them in .env.instanz): ${named.join(', ')}`);
		}
	}
}
