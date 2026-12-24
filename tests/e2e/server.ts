// A small static server for versions.spec.ts (run with Bun). Each port serves one of the two builds that
// global-setup.ts makes, and a test switches its port between them with `GET /__wurzel/a` or `/__wurzel/b`,
// as an operator moves `current` to another release (spec 15). One port per Playwright worker
// (`FIRST_PORT + parallelIndex`), so parallel tests do not switch each other's build. One more port serves the
// build without the value „Testinstanz“ for test-instance.spec.ts.
import { existsSync, statSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { FIRST_PORT } from './ports.ts';

export const PORTS = 16;
export const BUILDS = { a: '.e2e-builds/build-a', b: '.e2e-builds/build-b' } as const;
export type BuildName = keyof typeof BUILDS;

/** The test build without the value „Testinstanz“, on a port of its own (test-instance.spec.ts). */
export const ECHT_BUILD = '.e2e-builds/build-echt';
export const ECHT_PORT = FIRST_PORT + PORTS;

const TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json',
	'.webmanifest': 'application/manifest+json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.woff2': 'font/woff2',
	'.ttf': 'font/ttf',
	'.txt': 'text/plain; charset=utf-8',
	'.ico': 'image/x-icon',
	'.wasm': 'application/wasm'
};

/** The file for a path as a static host finds it: the file itself, `‹path›.html`, or `‹path›/index.html`. */
function find(root: string, pathname: string): string | null {
	const clean = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, '');
	if (clean.startsWith('..')) return null;
	const base = join(root, clean);
	for (const candidate of [base, base + '.html', join(base, 'index.html')]) {
		if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
	}
	return null;
}

/** Serves the switchable builds a and b, or always `fixed` when given. */
function serve(port: number, fixed?: string): void {
	let build: BuildName = 'a';
	Bun.serve({
		port,
		hostname: 'localhost',
		fetch(req) {
			const url = new URL(req.url);
			const switchTo = /^\/__wurzel\/(a|b)$/.exec(url.pathname);
			if (switchTo && !fixed) {
				build = switchTo[1] as BuildName;
				return new Response(build);
			}
			const file = find(fixed ?? BUILDS[build], url.pathname);
			if (!file) return new Response('Nicht gefunden', { status: 404 });
			const ext = file.slice(file.lastIndexOf('.'));
			// Start page and service worker never from the HTTP cache (spec 15); hashed files may stay.
			const cache = file.includes('immutable') ? 'public, max-age=31536000, immutable' : 'no-cache';
			return new Response(Bun.file(file), { headers: { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'cache-control': cache } });
		}
	});
}

if (import.meta.main) {
	for (let i = 0; i < PORTS; i++) serve(FIRST_PORT + i);
	serve(ECHT_PORT, ECHT_BUILD);
	console.log(`versions server on ports ${FIRST_PORT}–${FIRST_PORT + PORTS - 1}, build without test instance on ${ECHT_PORT}`);
}
