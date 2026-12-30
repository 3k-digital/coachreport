// The feedback button (spec 11.2). Same service and fields as the workshop app: a PostgREST table that
// takes inserts with the public key; `url` is the table endpoint, `ziel` the schema (Content-Profile).
import { config, type Config, type Feedback } from '#lib/config.ts';
import { testHooks } from '#lib/testing/hooks.ts';

/** Fixed in the code (spec 12.1): the value of `source` and the prefix of the section. */
const SOURCE = 'coachreport';
export const MAX_TEXT = 4000;
export const MAX_NAME = 200;
const MAX_SECTION = 200;
// Without network on the slope „Senden“ must not hang forever.
const TIMEOUT_MS = 10_000;

/** Feedback is on when all three values are set, never on the test instance (spec 11.2, 12.2). */
export function feedbackEnabled(cfg: Config): boolean {
	return cfg.feedback !== null && !cfg.testinstanz;
}

/** The service of this build, or null. Test builds can switch it on for the E2E tests (hook `feedback`). */
export function activeFeedback(): Feedback | null {
	if (import.meta.env.MODE === 'test' && testHooks.feedback) return testHooks.feedback;
	return feedbackEnabled(config) ? config.feedback : null;
}

/**
 * What became of a text. `fehler`: it surely did not arrive. `unbekannt`: it was sent, but no answer came within the time
 * or the connection broke, so nobody knows.
 */
export type FeedbackResult = 'gesendet' | 'fehler' | 'unbekannt';

/** Key in localStorage: a text that is not sent yet. */
export const DRAFT_KEY = 'coachreport-feedback-entwurf';

/** `unklar`: the text, or an earlier wording of it, was sent and no answer came. */
export type Draft = { text: string; name: string; unklar: boolean };

/** The stored draft; empty where there is none, where storage is blocked and while prerendering. */
export function readDraft(stored: () => string | null): Draft {
	try {
		const { text, name, unklar } = JSON.parse(stored() ?? '{}');
		return { text: typeof text === 'string' ? text : '', name: typeof name === 'string' ? name : '', unklar: unklar === true };
	} catch {
		return { text: '', name: '', unklar: false };
	}
}

/**
 * Version and page as „coachreport 1.0.0:/report“. Takes only the path: the report ID stands in the
 * fragment (spec 6.9) and never goes out.
 */
export function feedbackSection(appVersion: string, pathname: string): string {
	return `${SOURCE} ${appVersion}:${pathname}`.slice(0, MAX_SECTION);
}

export async function sendFeedback(text: string, name: string): Promise<FeedbackResult> {
	const target = activeFeedback();
	const message = text.trim();
	if (!target || message.length === 0 || message.length > MAX_TEXT) return 'fehler';
	// Without a network nothing leaves the device, and that is certain.
	if (!navigator.onLine) return 'fehler';
	const trimmedName = name.trim();
	try {
		const response = await fetch(target.url, {
			method: 'POST',
			headers: {
				apikey: target.key,
				Authorization: `Bearer ${target.key}`,
				'Content-Type': 'application/json',
				'Content-Profile': target.ziel,
				Prefer: 'return=minimal'
			},
			body: JSON.stringify({
				message,
				name: trimmedName ? trimmedName.slice(0, MAX_NAME) : null,
				hp: '',
				source: SOURCE,
				section: feedbackSection(config.appVersion, location.pathname)
			}),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (response.ok) return 'gesendet';
		// Said by what stands before the service: it may have the text all the same.
		return response.status === 502 || response.status === 504 ? 'unbekannt' : 'fehler';
	} catch {
		return 'unbekannt';
	}
}
