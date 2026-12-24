// The instance configuration built from the public build values (spec 12.1). Kept apart from config.ts,
// which reads SvelteKit's env module, so tests can build a configuration from any set of values.

export interface Feedback {
	url: string;
	key: string;
	ziel: string;
}

export interface Config {
	name: string;
	kurzname: string;
	zusatz: string;
	adresse: string;
	betreiber: { name: string; anschrift: string; kontakt: string; hoster: string; aufsicht: string };
	feedback: Feedback | null;
	testinstanz: boolean;
	appVersion: string;
	commit: string;
}

/** The public build values by name; a missing value is an empty string or absent. */
export type InstanceEnv = Partial<Record<string, string>>;

export function configFromEnv(env: InstanceEnv, appVersion: string, commit: string): Config {
	const value = (name: string) => env[name] ?? '';
	const url = value('PUBLIC_FEEDBACK_URL');
	const key = value('PUBLIC_FEEDBACK_KEY');
	const ziel = value('PUBLIC_FEEDBACK_ZIEL');
	const testinstanz = value('PUBLIC_TESTINSTANZ');
	return {
		name: value('PUBLIC_INSTANZ_NAME'),
		kurzname: value('PUBLIC_INSTANZ_KURZNAME') || value('PUBLIC_INSTANZ_NAME'),
		zusatz: value('PUBLIC_INSTANZ_ZUSATZ'),
		adresse: value('PUBLIC_INSTANZ_ADRESSE'),
		betreiber: {
			name: value('PUBLIC_BETREIBER_NAME'),
			anschrift: value('PUBLIC_BETREIBER_ANSCHRIFT'),
			kontakt: value('PUBLIC_BETREIBER_KONTAKT'),
			hoster: value('PUBLIC_BETREIBER_HOSTER'),
			aufsicht: value('PUBLIC_BETREIBER_AUFSICHT')
		},
		// Feedback is only on when all three values are set.
		feedback: url && key && ziel ? { url, key, ziel } : null,
		testinstanz: testinstanz === '1' || testinstanz === 'true',
		appVersion,
		commit
	};
}
