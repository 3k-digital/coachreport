// Fixed facts of the legal pages (spec 11.1, 12.1, 16.1): the same on every instance.

/** The rights holders of code and catalog (spec 2). */
export const RECHTEINHABER = 'Kilian Kimmeskamp und Dr. Arno Krombholz';
export const COPYRIGHT = `Copyright 2026 ${RECHTEINHABER}`;
/** The public repo; the catalog head names the same place as its source. */
export const REPO = 'https://github.com/3k-digital/coachreport';
export const LIZENZ_CODE = { name: 'PolyForm Noncommercial License 1.0.0', link: 'https://polyformproject.org/licenses/noncommercial/1.0.0/' };
/** Where a paid licence is asked for (additional permission, section 3): the rights holders, not the operator of an instance. */
export const LIZENZ_KONTAKT = 'https://3k-digital.de/impressum';

/** A contact value as a link where it is an e-mail address or a web address, otherwise null. */
export function contactHref(kontakt: string): string | null {
	const value = kontakt.trim();
	if (/^[^\s@]+@[^\s@]+$/.test(value)) return `mailto:${value}`;
	if (/^https:\/\/\S+$/.test(value)) return value;
	return null;
}
