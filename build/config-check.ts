export type BuildMode = 'production' | 'development' | 'test';

/** Required instance values (Spec 12.1, rows marked "Pflicht"). */
export const REQUIRED_KEYS = [
	'PUBLIC_INSTANZ_NAME',
	'PUBLIC_INSTANZ_ADRESSE',
	'PUBLIC_BETREIBER_NAME',
	'PUBLIC_BETREIBER_ANSCHRIFT',
	'PUBLIC_BETREIBER_KONTAKT',
	'PUBLIC_BETREIBER_HOSTER',
	'PUBLIC_BETREIBER_AUFSICHT'
] as const;

/** Longest instance address a report file may carry (spec 8.6, field `instanz`). */
export const MAX_ADDRESS = 300;

/**
 * What is wrong with an instance address, or null. The report file requires `https://`, at most 300
 * characters and no control character (spec 8.6); a build that writes anything else makes files that no
 * instance loads.
 */
export function checkInstanceAddress(address: string): string | null {
	if (!address.startsWith('https://')) return 'must start with https://';
	if (address.length > MAX_ADDRESS) return `must have at most ${MAX_ADDRESS} characters`;
	// Same range as the format check (src/lib/format/validate.ts, CONTROL).
	for (const ch of address) {
		const c = ch.codePointAt(0)!;
		if (c <= 0x1f || (c >= 0x7f && c <= 0x9f)) return 'must not contain a control character';
	}
	return null;
}

/**
 * Names of the required values that are missing or, for the instance address, unusable. Empty list
 * means fine. Only production is strict.
 */
export function checkInstanceConfig(env: Record<string, string | undefined>, mode: BuildMode): string[] {
	if (mode !== 'production') return [];
	return REQUIRED_KEYS.filter((key) => !env[key]?.trim() || (key === 'PUBLIC_INSTANZ_ADRESSE' && checkInstanceAddress(env[key]!) !== null));
}
