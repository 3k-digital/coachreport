import { afterEach, describe, expect, mock, test } from 'bun:test';
import { configFromEnv, type InstanceEnv } from '#lib/config-env.ts';

// Placeholder values only; the real ones live in the git-ignored .env.instanz.
const ENV: InstanceEnv = {
	PUBLIC_INSTANZ_NAME: 'Coachreport Probe',
	PUBLIC_INSTANZ_ADRESSE: 'https://example.invalid',
	PUBLIC_BETREIBER_NAME: 'Probe-Betreiber',
	PUBLIC_FEEDBACK_URL: 'https://feedback.example.invalid/rest/v1/feedback',
	PUBLIC_FEEDBACK_KEY: 'probe-key',
	PUBLIC_FEEDBACK_ZIEL: 'probe_schema'
};

// config.ts reads SvelteKit's env module, which only exists in a Vite build.
mock.module('#lib/config.ts', () => ({ config: configFromEnv(ENV, '1.0.0', 'abc1234') }));

const { feedbackEnabled, feedbackSection, readDraft, sendFeedback } = await import('#lib/feedback.ts');

describe('feedbackEnabled', () => {
	test('with all three values feedback is on', () => {
		expect(feedbackEnabled(configFromEnv(ENV, '1.0.0', 'x'))).toBe(true);
	});

	test.each(['URL', 'KEY', 'ZIEL'])('without feedback %s there is no button and no privacy section', (k) => {
		expect(feedbackEnabled(configFromEnv({ ...ENV, [`PUBLIC_FEEDBACK_${k}`]: '' }, '1.0.0', 'x'))).toBe(false);
		expect(feedbackEnabled(configFromEnv({ ...ENV, [`PUBLIC_FEEDBACK_${k}`]: undefined }, '1.0.0', 'x'))).toBe(false);
	});

	test('the test instance has no feedback even with all three values', () => {
		expect(feedbackEnabled(configFromEnv({ ...ENV, PUBLIC_TESTINSTANZ: '1' }, '1.0.0', 'x'))).toBe(false);
	});
});

describe('feedbackSection', () => {
	test('feedback section never contains the report ID', () => {
		expect(feedbackSection('1.0.0', '/report/bewerten')).toBe('coachreport 1.0.0:/report/bewerten');
	});

	test('is cut to 200 characters', () => {
		const section = feedbackSection('1.0.0', `/${'a'.repeat(400)}`);
		expect(section).toHaveLength(200);
		expect(section.startsWith('coachreport 1.0.0:/a')).toBe(true);
	});
});

/** happy-dom's way to change the address of the page. */
const setUrl = (url: string) => (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(url);

describe('sendFeedback', () => {
	const realFetch = globalThis.fetch;
	afterEach(() => {
		globalThis.fetch = realFetch;
		setUrl('about:blank');
	});

	function captureFetch(response: Response | Error) {
		const calls: { url: string; init: RequestInit }[] = [];
		globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
			calls.push({ url: String(url), init: init ?? {} });
			if (response instanceof Error) throw response;
			return response;
		}) as unknown as typeof fetch;
		return calls;
	}

	test('posts the fields of the feedback service, the page without hash and search', async () => {
		setUrl('https://example.invalid/report/bewerten?x=1#KENNUNG123');
		const calls = captureFetch(new Response(null, { status: 201 }));
		expect(await sendFeedback('  Gute App  ', '  Kim  ')).toBe('gesendet');
		expect(calls).toHaveLength(1);
		expect(calls[0].url).toBe(ENV.PUBLIC_FEEDBACK_URL!);
		expect(calls[0].init.method).toBe('POST');
		const headers = calls[0].init.headers as Record<string, string>;
		expect(headers.apikey).toBe('probe-key');
		expect(headers['Content-Profile']).toBe('probe_schema');
		const body = JSON.parse(calls[0].init.body as string);
		expect(body).toEqual({ message: 'Gute App', name: 'Kim', hp: '', source: 'coachreport', section: 'coachreport 1.0.0:/report/bewerten' });
		expect(calls[0].init.body as string).not.toContain('KENNUNG123');
	});

	test('an empty name goes out as null, a long one cut to 200', async () => {
		const calls = captureFetch(new Response(null, { status: 201 }));
		await sendFeedback('Text', '   ');
		await sendFeedback('Text', 'n'.repeat(250));
		expect(JSON.parse(calls[0].init.body as string).name).toBeNull();
		expect(JSON.parse(calls[1].init.body as string).name).toHaveLength(200);
	});

	test('an empty or too long text is not sent', async () => {
		const calls = captureFetch(new Response(null, { status: 201 }));
		expect(await sendFeedback('   ', '')).toBe('fehler');
		expect(await sendFeedback('x'.repeat(4001), '')).toBe('fehler');
		expect(await sendFeedback('x'.repeat(4000), '')).toBe('gesendet');
		expect(calls).toHaveLength(1);
	});

	test('a refused request surely did not arrive, without an answer nobody knows', async () => {
		captureFetch(new Response(null, { status: 400 }));
		expect(await sendFeedback('Text', '')).toBe('fehler');
		// A proxy that got no answer says nothing about the service.
		for (const status of [502, 504]) {
			captureFetch(new Response(null, { status }));
			expect(await sendFeedback('Text', '')).toBe('unbekannt');
		}
		captureFetch(new TypeError('Failed to fetch'));
		expect(await sendFeedback('Text', '')).toBe('unbekannt');
		captureFetch(new DOMException('The operation timed out.', 'TimeoutError'));
		expect(await sendFeedback('Text', '')).toBe('unbekannt');
	});

	test('a draft that is missing, broken or of another kind is empty', () => {
		const leer = { text: '', name: '', unklar: false };
		expect(readDraft(() => null)).toEqual(leer);
		expect(readDraft(() => 'x{')).toEqual(leer);
		expect(readDraft(() => 'null')).toEqual(leer);
		expect(readDraft(() => '{"text":3}')).toEqual(leer);
		expect(
			readDraft(() => {
				throw new DOMException('', 'SecurityError');
			})
		).toEqual(leer);
		expect(readDraft(() => '{"text":"Gute","name":"Kim"}')).toEqual({ text: 'Gute', name: 'Kim', unklar: false });
	});
});
