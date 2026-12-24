import { afterEach, expect, test } from 'bun:test';
import { installPath, isInstalled, mustInstall, safariOnMac, showsInstallPage, watchInstall, type InstallOffer } from './install.ts';

// Spec 9.1 to 9.3: installing on iPhone and iPad, the install button on Android and the PC.

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.7339.101 Mobile/15E148 Safari/604.1';
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const MAC_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const MAC_FIREFOX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0';
const MAC_EDGE = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0';

const nav = navigator as unknown as Record<string, unknown>;
const originalMatchMedia = globalThis.matchMedia;

afterEach(() => {
	delete nav.standalone;
	delete nav.install;
	globalThis.matchMedia = originalMatchMedia;
});

/** `matchMedia` that answers yes only for `display-mode: standalone`, if `standalone`. */
function fakeDisplayMode(standalone: boolean): void {
	globalThis.matchMedia = ((query: string) => ({ matches: standalone && query.includes('display-mode: standalone') })) as typeof matchMedia;
}

test('Chrome on iPhone gets the Chrome path', () => expect(installPath(IPHONE_CHROME)).toBe('chrome'));
test('every other browser on iPhone gets the Safari path', () => expect(installPath(IPHONE_SAFARI)).toBe('safari'));

test('iPhone and iPad in the tab must install; installed, Android and PC need not', () => {
	expect(mustInstall('iphone', false)).toBe(true);
	expect(mustInstall('ipad', false)).toBe(true);
	expect(mustInstall('iphone', true)).toBe(false);
	expect(mustInstall('ipad', true)).toBe(false);
	expect(mustInstall('android', false)).toBe(false);
	expect(mustInstall('pc', false)).toBe(false);
});

test('installed is display-mode standalone or navigator.standalone', () => {
	fakeDisplayMode(false);
	expect(isInstalled()).toBe(false);
	fakeDisplayMode(true);
	expect(isInstalled()).toBe(true);
	fakeDisplayMode(false);
	nav.standalone = true;
	expect(isInstalled()).toBe(true);
	nav.standalone = false;
	expect(isInstalled()).toBe(false);
});

test('Safari on the Mac is recognised, other Mac browsers are not', () => {
	expect(safariOnMac(MAC_SAFARI)).toBe(true);
	expect(safariOnMac(MAC_CHROME)).toBe(false);
	expect(safariOnMac(MAC_FIREFOX)).toBe(false);
	expect(safariOnMac(MAC_EDGE)).toBe(false);
	expect(safariOnMac(IPHONE_SAFARI)).toBe(false);
});

test('the install page stands in for overview and report, not for the legal pages', () => {
	expect(showsInstallPage('/')).toBe(true);
	expect(showsInstallPage('/report')).toBe(true);
	expect(showsInstallPage('/report/bewerten')).toBe(true);
	expect(showsInstallPage(null)).toBe(true);
	for (const page of ['/impressum', '/datenschutz', '/ueber', '/drittlizenzen', '/zusatzerlaubnis']) expect(showsInstallPage(page)).toBe(false);
});

test('navigator.install offers installing at once and keeps the offer after a cancel', async () => {
	fakeDisplayMode(false);
	let answer: 'ok' | 'abort' = 'abort';
	nav.install = async () => {
		if (answer === 'abort') throw new DOMException('dismissed', 'AbortError');
		return { manifestId: '/' };
	};
	const offers: (InstallOffer | null)[] = [];
	const stop = watchInstall((offer) => offers.push(offer));
	expect(offers.at(-1)).not.toBeNull();
	expect(await offers.at(-1)!.install()).toBe(false);
	expect(offers.at(-1)).not.toBeNull();
	answer = 'ok';
	expect(await offers.at(-1)!.install()).toBe(true);
	expect(offers.at(-1)).toBeNull();
	stop();
});

test('navigator.install refused by the browser takes the offer away and reports the refusal (ticket 97)', async () => {
	fakeDisplayMode(false);
	for (const name of ['DataError', 'NotAllowedError', 'InvalidStateError', 'TypeError']) {
		nav.install = async () => {
			throw name === 'TypeError' ? new TypeError('odd') : new DOMException('refused', name);
		};
		const offers: (InstallOffer | null)[] = [];
		let refused = 0;
		const stop = watchInstall(
			(offer) => offers.push(offer),
			() => refused++
		);
		expect(await offers.at(-1)!.install()).toBe(false);
		expect(offers.at(-1)).toBeNull();
		expect(refused).toBe(1);
		stop();
	}
});

test('a cancel by the user is no refusal', async () => {
	fakeDisplayMode(false);
	nav.install = async () => {
		throw new DOMException('dismissed', 'AbortError');
	};
	const offers: (InstallOffer | null)[] = [];
	let refused = 0;
	const stop = watchInstall(
		(offer) => offers.push(offer),
		() => refused++
	);
	await offers.at(-1)!.install();
	expect(offers.at(-1)).not.toBeNull();
	expect(refused).toBe(0);
	stop();
});

test('a failing prompt() of beforeinstallprompt reports the refusal; a dismissal does not', async () => {
	fakeDisplayMode(false);
	const offers: (InstallOffer | null)[] = [];
	let refused = 0;
	const stop = watchInstall(
		(offer) => offers.push(offer),
		() => refused++
	);
	const send = (prompt: () => Promise<void>) =>
		window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: 'dismissed' as const }) }));

	send(async () => {});
	expect(await offers.at(-1)!.install()).toBe(false);
	expect(refused).toBe(0);

	send(async () => {
		throw new DOMException('refused', 'NotAllowedError');
	});
	expect(await offers.at(-1)!.install()).toBe(false);
	expect(refused).toBe(1);
	stop();
});

test('beforeinstallprompt offers installing, without the browser banner, once per event', async () => {
	fakeDisplayMode(false);
	const offers: (InstallOffer | null)[] = [];
	const stop = watchInstall((offer) => offers.push(offer));
	expect(offers.at(-1) ?? null).toBeNull();

	let prompted = 0;
	const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
		prompt: async () => void prompted++,
		userChoice: Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' })
	});
	window.dispatchEvent(event);
	expect(event.defaultPrevented).toBe(true);
	expect(offers.at(-1)).not.toBeNull();
	expect(await offers.at(-1)!.install()).toBe(false);
	expect(prompted).toBe(1);
	// The event is spent; the browser sends a new one when it offers installing again.
	expect(offers.at(-1)).toBeNull();
	stop();
});

test('appinstalled takes the offer away; installed apps get none', () => {
	fakeDisplayMode(false);
	nav.install = async () => ({ manifestId: '/' });
	const offers: (InstallOffer | null)[] = [];
	const stop = watchInstall((offer) => offers.push(offer));
	expect(offers.at(-1)).not.toBeNull();
	window.dispatchEvent(new Event('appinstalled'));
	expect(offers.at(-1)).toBeNull();
	stop();

	fakeDisplayMode(true);
	const none: (InstallOffer | null)[] = [];
	const stop2 = watchInstall((offer) => none.push(offer));
	window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) }));
	expect(none.filter(Boolean)).toHaveLength(0);
	stop2();
});
