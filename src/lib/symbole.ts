// The symbols and the manifest as the app serves them (spec 13). Each instance has one set of files in
// `symbole/‹set›/`, the folder to replace (spec 12.1); build/manifest.ts serves the active set under these
// paths, the same for every instance, and the service worker keeps them (spec 9.4).

/** File name in `symbole/‹set›/` → path the app serves it under. */
export const SYMBOL_FILES = {
	'favicon.ico': '/favicon.ico',
	'favicon.svg': '/symbole/favicon.svg',
	'apple-touch-icon.png': '/symbole/apple-touch-icon.png',
	'symbol-192.png': '/symbole/symbol-192.png',
	'symbol-512.png': '/symbole/symbol-512.png',
	'symbol-maskable-512.png': '/symbole/symbol-maskable-512.png'
} as const;

export const MANIFEST_PATH = '/manifest.webmanifest';

/** Every path build/manifest.ts emits. */
export const INSTANCE_PATHS: string[] = [MANIFEST_PATH, ...Object.values(SYMBOL_FILES)];
