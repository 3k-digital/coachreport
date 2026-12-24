import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { THEME_COLOR } from '../src/lib/instance-head.ts';
import { INSTANCE_PATHS, MANIFEST_PATH, SYMBOL_FILES } from '../src/lib/symbole.ts';

/** The part of the instance configuration (src/lib/config-env.ts) the manifest and the symbols depend on. */
export interface ManifestConfig {
	name: string;
	kurzname: string;
	testinstanz: boolean;
}

/** The folder in `symbole/` whose files the instance serves: the second set for the test instance (spec 13.2). */
export function symbolSet(cfg: Pick<ManifestConfig, 'testinstanz'>): 'instanz' | 'test' {
	return cfg.testinstanz ? 'test' : 'instanz';
}

/** The web app manifest (spec 13.3): standalone, no orientation, no file handlers. */
export function manifestFor(cfg: ManifestConfig): object {
	const png = (file: keyof typeof SYMBOL_FILES, size: number, purpose: string) => ({
		src: SYMBOL_FILES[file],
		sizes: `${size}x${size}`,
		type: 'image/png',
		purpose
	});
	return {
		// The test instance has fixed names (spec 12.2), whatever the instance is called.
		name: cfg.testinstanz ? 'Coachreport Test' : cfg.name,
		short_name: cfg.testinstanz ? 'CR Test' : cfg.kurzname,
		lang: 'de',
		// `navigator.install()` without arguments refuses a manifest without `id` (ticket 97). „/“ is the id the
		// browser derived from `start_url` before, so an app installed from the browser menu stays the same app.
		id: '/',
		start_url: '/',
		scope: '/',
		display: 'standalone',
		theme_color: cfg.testinstanz ? THEME_COLOR.test.hell : THEME_COLOR.instanz.hell,
		// The start picture knows one colour for both schemes: ink, a white flash in the dark disturbs more (spec 2, 4.3).
		background_color: '#14181c',
		icons: [png('symbol-192.png', 192, 'any'), png('symbol-512.png', 512, 'any'), png('symbol-maskable-512.png', 512, 'maskable')]
	};
}

/** Every file the plugin serves, by path, for the given configuration. */
function files(cfg: ManifestConfig, root: string): Map<string, { type: string; source: string | Uint8Array }> {
	const out = new Map<string, { type: string; source: string | Uint8Array }>();
	out.set(MANIFEST_PATH, { type: 'application/manifest+json', source: JSON.stringify(manifestFor(cfg), null, 2) });
	const dir = join(root, symbolSet(cfg));
	for (const [name, path] of Object.entries(SYMBOL_FILES)) {
		const type = name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.ico') ? 'image/x-icon' : 'image/png';
		out.set(path, { type, source: new Uint8Array(readFileSync(join(dir, name))) });
	}
	return out;
}

/**
 * Emits `manifest.webmanifest` and the symbols of the active instance (spec 12.2, 13) under the paths of
 * src/lib/symbole.ts. Only the active set leaves the repo; the other one never reaches the output.
 * The dev server serves the same files.
 */
export function manifestPlugin(config: () => ManifestConfig, root = resolve('symbole')): Plugin {
	return {
		name: 'coachreport-manifest',
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const path = req.url?.split('?')[0] ?? '';
				if (!INSTANCE_PATHS.includes(path)) return next();
				const file = files(config(), root).get(path)!;
				res.setHeader('content-type', file.type);
				res.end(file.source);
			});
		},
		generateBundle() {
			if (this.environment?.name !== 'client') return;
			for (const [path, { source }] of files(config(), root)) this.emitFile({ type: 'asset', fileName: path.slice(1), source });
		}
	};
}
