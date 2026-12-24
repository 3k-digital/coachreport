// Installing the app (spec 9.1 to 9.3): on iPhone and iPad only the installed web app keeps reports, so the
// tab shows the install page; on Android and the PC the overview offers „Installieren“ where the browser can.
import type { DeviceKind } from '#lib/share.ts';

/** Whether the app runs installed: `display-mode: standalone`, or Safari's own `navigator.standalone`. */
export function isInstalled(): boolean {
	if (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) return true;
	return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** The steps of the install page: Chrome on iOS (`CriOS`) its own, every other browser Safari's (spec 9.2). */
export function installPath(ua: string): 'chrome' | 'safari' {
	return /CriOS/.test(ua) ? 'chrome' : 'safari';
}

/** iPhone and iPad keep reports only in the installed web app; in the tab they get the install page (spec 9.1). */
export function mustInstall(kind: DeviceKind, installed: boolean): boolean {
	return (kind === 'iphone' || kind === 'ipad') && !installed;
}

/** Safari on the Mac, which may delete a site's data after seven days of use without it (spec 9.3). */
export function safariOnMac(ua: string): boolean {
	return /Macintosh/.test(ua) && /Version\/[\d.]+.*Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg|Firefox|FxiOS|OPR/.test(ua);
}

/** The five legal pages stay readable from the install page (spec 9.2, 11.1). */
const LEGAL_ROUTES = ['/impressum', '/datenschutz', '/ueber', '/drittlizenzen', '/zusatzerlaubnis'];

/** Whether the route is one of the legal pages, which need no storage and render whatever the start state. */
export function isLegalRoute(routeId: string | null): boolean {
	return LEGAL_ROUTES.includes(routeId ?? '');
}

/** Whether the install page stands in for this route: for the overview and the report, not the legal pages. */
export function showsInstallPage(routeId: string | null): boolean {
	return !isLegalRoute(routeId);
}

/** What the browser offers: `install()` resolves true if the app was installed, false if not. */
export type InstallOffer = { install(): Promise<boolean> };

type PromptEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
type NavigatorInstall = Navigator & { install?: () => Promise<unknown> };

/**
 * Follows what the browser offers for installing (spec 9.3): `navigator.install()` from Chrome and Edge 158
 * (the same browsers bring `<install>`), otherwise `beforeinstallprompt`. The browser's own banner stays
 * away. Installed, there is no offer; `appinstalled` takes it away. A cancel by the user keeps the offer; any
 * other failure means the browser refuses installing from here: the offer goes and `onRefused` is called
 * (ticket 97). Returns the call that stops following.
 */
export function watchInstall(onChange: (offer: InstallOffer | null) => void, onRefused: () => void = () => {}): () => void {
	if (isInstalled()) return () => {};
	const nav = navigator as NavigatorInstall;

	const onInstalled = () => onChange(null);
	const refuse = () => {
		onChange(null);
		onRefused();
	};
	addEventListener('appinstalled', onInstalled);

	if (typeof nav.install === 'function') {
		onChange({
			async install() {
				try {
					await nav.install!();
				} catch (error) {
					// Cancelled by the user (AbortError): the button stays. Anything else, such as DataError for a
					// manifest without `id`, is a refusal of the browser.
					if (!(error instanceof DOMException && error.name === 'AbortError')) refuse();
					return false;
				}
				onChange(null);
				return true;
			}
		});
		return () => removeEventListener('appinstalled', onInstalled);
	}

	const onPrompt = (event: Event) => {
		// No banner of the browser (spec 9.3); the quiet button is the only way.
		event.preventDefault();
		const prompt = event as PromptEvent;
		onChange({
			async install() {
				// One event allows one prompt; the browser sends a new event when it offers installing again.
				onChange(null);
				try {
					await prompt.prompt();
					return (await prompt.userChoice).outcome === 'accepted';
				} catch {
					refuse();
					return false;
				}
			}
		});
	};
	addEventListener('beforeinstallprompt', onPrompt);
	return () => {
		removeEventListener('appinstalled', onInstalled);
		removeEventListener('beforeinstallprompt', onPrompt);
	};
}
