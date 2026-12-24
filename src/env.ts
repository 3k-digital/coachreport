import { defineEnvVars } from '@sveltejs/kit/env';

// Instance values are public by design (they end up in the imprint) and inlined at build time.
// A missing value becomes an empty string; vite.config.ts aborts production builds that miss a
// required one and fills development placeholders.
const optional = (value: string | undefined) => value ?? '';

export const variables = defineEnvVars({
	PUBLIC_INSTANZ_NAME: { public: true, static: true, schema: optional },
	PUBLIC_INSTANZ_KURZNAME: { public: true, static: true, schema: optional },
	PUBLIC_INSTANZ_ZUSATZ: { public: true, static: true, schema: optional },
	PUBLIC_INSTANZ_ADRESSE: { public: true, static: true, schema: optional },
	PUBLIC_BETREIBER_NAME: { public: true, static: true, schema: optional },
	PUBLIC_BETREIBER_ANSCHRIFT: { public: true, static: true, schema: optional },
	PUBLIC_BETREIBER_KONTAKT: { public: true, static: true, schema: optional },
	PUBLIC_BETREIBER_HOSTER: { public: true, static: true, schema: optional },
	PUBLIC_BETREIBER_AUFSICHT: { public: true, static: true, schema: optional },
	PUBLIC_FEEDBACK_URL: { public: true, static: true, schema: optional },
	PUBLIC_FEEDBACK_KEY: { public: true, static: true, schema: optional },
	PUBLIC_FEEDBACK_ZIEL: { public: true, static: true, schema: optional },
	PUBLIC_TESTINSTANZ: { public: true, static: true, schema: optional }
});
