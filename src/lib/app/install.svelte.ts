// What the browser offers for installing, for the button „Installieren“ (spec 9.3). The layout starts following
// it at once, so an early `beforeinstallprompt` is not lost before the start page shows.
import { watchInstall, type InstallOffer } from './install.ts';

/**
 * `offer`: null where the browser offers nothing, or once the app is installed. `refused`: the browser refused
 * installing from the button; the sheet then says so in place of the button (ticket 97).
 */
export const installAvailable = $state<{ offer: InstallOffer | null; refused: boolean }>({ offer: null, refused: false });

/** Starts following the browser's offer; returns the call that stops. */
export function followInstallOffer(): () => void {
	return watchInstall(
		(offer) => (installAvailable.offer = offer),
		() => (installAvailable.refused = true)
	);
}
