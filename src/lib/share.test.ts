import { afterEach, expect, mock, spyOn, test } from 'bun:test';
import { deliver, deviceKind, IPHONE_SAVE_ALLOWED, saveAllowed, saveAsDownload } from './share.ts';

// Spec 7.3: the way out of the app for the PDF and the report file.

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD_UA = 'Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1';
const macUa = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const WINDOWS_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

test('iPad reporting as Mac is recognised by touch points', () => expect(deviceKind(macUa, 5, 'MacIntel')).toBe('ipad'));

test('device kinds from user agent, touch points and platform', () => {
	expect(deviceKind(IPHONE_UA, 5, 'iPhone')).toBe('iphone');
	expect(deviceKind(IPAD_UA, 5, 'iPad')).toBe('ipad');
	expect(deviceKind(ANDROID_UA, 5, 'Linux armv81')).toBe('android');
	expect(deviceKind(WINDOWS_UA, 0, 'Win32')).toBe('pc');
	// A Windows laptop with a touch screen stays a PC; a Mac without touch too.
	expect(deviceKind(WINDOWS_UA, 10, 'Win32')).toBe('pc');
	expect(deviceKind(macUa, 0, 'MacIntel')).toBe('pc');
});

test('saving instead of sharing on the iPhone and iPad waits for round B (ticket 85)', () => {
	expect(IPHONE_SAVE_ALLOWED).toBe(false);
	expect(saveAllowed('iphone')).toBe(false);
	expect(saveAllowed('ipad')).toBe(false);
	expect(saveAllowed('android')).toBe(true);
	expect(saveAllowed('pc')).toBe(true);
});

// ---------------------------------------------------------------- deliver

const file = () => new File(['%PDF'], 'Report-Jona-Muster-2026-12-14.pdf', { type: 'application/pdf' });

type Nav = { share?: unknown; canShare?: unknown };
const nav = navigator as unknown as Nav;

function setShare(share: ((data: ShareData) => Promise<void>) | undefined, canShare: ((data: ShareData) => boolean) | undefined = () => true): void {
	Object.defineProperty(navigator, 'share', { value: share, configurable: true, writable: true });
	Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true, writable: true });
}

/** Counts the downloads saveAsDownload starts and keeps their file names. */
function watchDownloads(): string[] {
	const names: string[] = [];
	spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
		names.push(this.download);
	});
	return names;
}

afterEach(() => {
	mock.restore();
	delete nav.share;
	delete nav.canShare;
});

test('saveAsDownload starts a download under the file name', () => {
	const names = watchDownloads();
	saveAsDownload(file());
	expect(names).toEqual(['Report-Jona-Muster-2026-12-14.pdf']);
});

test('the PC downloads, even where the browser can share', async () => {
	const names = watchDownloads();
	let shared = 0;
	setShare(async () => void shared++);
	expect(await deliver(file(), 'pc')).toBe('download-gestartet');
	expect(shared).toBe(0);
	expect(names).toHaveLength(1);
});

test('a phone shares the file', async () => {
	const names = watchDownloads();
	const calls: ShareData[] = [];
	setShare(async (data) => void calls.push(data));
	const f = file();
	expect(await deliver(f, 'android')).toBe('geteilt');
	expect(await deliver(f, 'iphone')).toBe('geteilt');
	expect(calls.map((c) => c.files)).toEqual([[f], [f]]);
	expect(names).toHaveLength(0);
});

test('an aborted share is no error: "teilen-ohne-erfolg"', async () => {
	setShare(() => Promise.reject(new DOMException('Share canceled', 'AbortError')));
	expect(await deliver(file(), 'android')).toBe('teilen-ohne-erfolg');
});

test('a share refused for want of a tap (NotAllowedError): "geste-abgelaufen", the file waits for a second tap', async () => {
	setShare(() => Promise.reject(new DOMException('Requires transient activation', 'NotAllowedError')));
	expect(await deliver(file(), 'android')).toBe('geste-abgelaufen');
	expect(await deliver(file(), 'iphone')).toBe('geste-abgelaufen');
});

test('refused although the tap still counts (ticket 96): a phone that may save fails at once, the iPhone waits for a tap', async () => {
	setShare(() => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')));
	Object.defineProperty(navigator, 'userActivation', { value: { isActive: true, hasBeenActive: true }, configurable: true });
	try {
		expect(await deliver(file(), 'android')).toBe('teilen-fehler');
		expect(await deliver(file(), 'iphone')).toBe('geste-abgelaufen');
	} finally {
		Object.defineProperty(navigator, 'userActivation', { value: undefined, configurable: true });
	}
});

test('a share that fails for another reason: "teilen-fehler"', async () => {
	setShare(() => Promise.reject(new DOMException('Bad data', 'DataError')));
	expect(await deliver(file(), 'android')).toBe('teilen-fehler');
	setShare(() => Promise.reject(new TypeError('bad data')));
	expect(await deliver(file(), 'iphone')).toBe('teilen-fehler');
});

test('a phone without file sharing saves; the iPhone only once round B allows it', async () => {
	const names = watchDownloads();
	setShare(undefined, undefined);
	expect(await deliver(file(), 'android')).toBe('download-gestartet');
	expect(names).toHaveLength(1);
	expect(await deliver(file(), 'iphone')).toBe('teilen-fehler');
	expect(await deliver(file(), 'ipad')).toBe('teilen-fehler');
	expect(names).toHaveLength(1);
});

test('canShare saying no for the file counts as no file sharing', async () => {
	const names = watchDownloads();
	let shared = 0;
	setShare(
		async () => void shared++,
		() => false
	);
	expect(await deliver(file(), 'android')).toBe('download-gestartet');
	expect(shared).toBe(0);
	expect(names).toHaveLength(1);
});
