// The way out of the app for the PDF and the report file (spec 7.3): a phone shares, a PC downloads.

export type DeviceKind = 'iphone' | 'ipad' | 'android' | 'pc';

/**
 * Saving instead of sharing on the iPhone (the quiet way out, „Speichern“ after an error, saving when sharing
 * is missing) may lead into a dead end in the web app (WebKit bug 290847, spec 19.2). Off until round B has
 * checked it (ticket 85, ruling R11). The iPad goes the iPhone's way.
 */
export const IPHONE_SAVE_ALLOWED = false;

/**
 * What became of a file: `erzeugen-fehler` is the caller's, when the file could not be created.
 * `geste-abgelaufen`: the browser refused the share menu (`NotAllowedError`), as it does once the tap that
 * started it has expired; the file waits for a second tap (spec 7.3).
 */
export type Outcome = 'geteilt' | 'teilen-ohne-erfolg' | 'teilen-fehler' | 'geste-abgelaufen' | 'download-gestartet' | 'erzeugen-fehler';

/**
 * The kind of device from the browser's own data. An iPad in Safari reports itself as a Mac; unlike a Mac it
 * has touch points (spec 19.2 checks this on the device).
 */
export function deviceKind(ua: string, maxTouchPoints: number, platform: string): DeviceKind {
	if (/iPhone|iPod/.test(ua)) return 'iphone';
	if (/iPad/.test(ua)) return 'ipad';
	if (/Android/.test(ua)) return 'android';
	if ((platform === 'MacIntel' || /Macintosh/.test(ua)) && maxTouchPoints > 1) return 'ipad';
	return 'pc';
}

/** Whether this device may save a file it was meant to share (spec 7.3). */
export function saveAllowed(kind: DeviceKind): boolean {
	return kind === 'pc' || kind === 'android' || IPHONE_SAVE_ALLOWED;
}

/** Starts a download of the file under its name. The app learns neither the folder nor whether it arrived. */
export function saveAsDownload(file: File): void {
	const url = URL.createObjectURL(file);
	const link = document.createElement('a');
	link.href = url;
	link.download = file.name;
	link.click();
	// The download has taken the data by then; the URL is not needed any more.
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Whether the browser can share this file. `canShare` alone does not decide where the app shares (Chrome on
 * the PC says yes to every file); the kind of device does (spec 7.3).
 */
export function canShareFile(file: File): boolean {
	return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

/**
 * Hands the file over (spec 7.3): the PC downloads it; a phone shares it, and saves it where sharing files is
 * missing (the iPhone only with `IPHONE_SAVE_ALLOWED`). An aborted share menu (`AbortError`) is no error but
 * also no success: it can mean there was no target. A refused one (`NotAllowedError`) needs a new tap,
 * unless the browser said beforehand that the tap still counts: then a new tap changes nothing (Samsung
 * Internet refuses a PDF this way, ticket 96), and a phone that may save gets the failure with „Speichern“.
 */
export async function deliver(file: File, kind: DeviceKind): Promise<Exclude<Outcome, 'erzeugen-fehler'>> {
	if (kind === 'pc') {
		saveAsDownload(file);
		return 'download-gestartet';
	}
	if (!canShareFile(file)) {
		if (!saveAllowed(kind)) return 'teilen-fehler';
		saveAsDownload(file);
		return 'download-gestartet';
	}
	const tapCounts = navigator.userActivation?.isActive === true;
	try {
		await navigator.share({ files: [file] });
		return 'geteilt';
	} catch (error) {
		const name = (error as { name?: string } | null)?.name;
		if (name === 'AbortError') return 'teilen-ohne-erfolg';
		if (name !== 'NotAllowedError') return 'teilen-fehler';
		return tapCounts && saveAllowed(kind) ? 'teilen-fehler' : 'geste-abgelaufen';
	}
}
