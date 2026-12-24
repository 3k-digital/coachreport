// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
	namespace App {
		/** Written by src/lib/app/nav.svelte.ts into the entries of the history (spec 2, 8.4). */
		interface PageState {
			/** How many entries lie before this one, down to the first. */
			tiefe?: number;
			/** The open sheets, from the lowest to the one that shows. */
			bogen?: import('#lib/app/sheet-key.ts').SheetKey[];
		}
	}

	/** Injected at build time by vite.config.ts. */
	const __APP_VERSION__: string;
	const __COMMIT__: string;
}

export {};
