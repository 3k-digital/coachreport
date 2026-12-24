// Which of the two colour sets of app.css a window shows (spec 2, 4.2). The script in app.html decides the
// same way before the app runs.

export type Scheme = 'hell' | 'dunkel';
/** `geraet` follows the device and is the absence of a stored entry. */
export type SchemeChoice = 'geraet' | Scheme;

/** Key in localStorage, not in the database: the head script has to read it before the first picture. */
export const SCHEME_KEY = 'coachreport-farbschema';

/** Whether the stored text names one of the two sets; anything else follows the device. */
export const isScheme = (stored: string | null): stored is Scheme => stored === 'hell' || stored === 'dunkel';

export function resolveScheme(stored: string | null, prefersDark: boolean): Scheme {
	if (isScheme(stored)) return stored;
	return prefersDark ? 'dunkel' : 'hell';
}
