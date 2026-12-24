import bricolage from './schriften/Bricolage-SemiBold.ttf?url';
import hanken from './schriften/Hanken-Regular.ttf?url';
import hankenFett from './schriften/Hanken-SemiBold.ttf?url';
import mono from './schriften/JetBrainsMono-Regular.ttf?url';
import type { FontReader } from './fonts.ts';

const URLS: Record<string, string> = {
	'Bricolage-SemiBold.ttf': bricolage,
	'Hanken-Regular.ttf': hanken,
	'Hanken-SemiBold.ttf': hankenFett,
	'JetBrainsMono-Regular.ttf': mono
};

/** Fetches a font from the app bundle (offline through the app cache). */
export const readBundledFont: FontReader = async (name) => {
	const res = await fetch(URLS[name]);
	if (!res.ok) throw new Error(`Font ${name}: HTTP ${res.status}`);
	return new Uint8Array(await res.arrayBuffer());
};
