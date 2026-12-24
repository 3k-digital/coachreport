// The service worker (spec 9.4, 9.5): keeps the whole app of one version in its own cache, all or nothing,
// and answers from it before the network. A new version waits until every window of the app is closed or
// someone taps „Jetzt aktualisieren“ (message `{ kind: 'jetzt-aktualisieren' }`).
// SvelteKit 3 replaced `$service-worker` with `$app/manifest` and `$app/env` (immutable = build, assets = files).
/// <reference path="../app.d.ts" />
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';
import { INSTANCE_PATHS } from '../lib/symbole.ts';

/** One cache per release: app version plus commit (both injected by vite.config.ts, like the offline line), so
 * two builds of one app version never share a store (spec 9.5, ticket 80). */
const CACHE = `coachreport-${__APP_VERSION__}+${__COMMIT__}`;
const PREFIX = 'coachreport-';

/**
 * Every file of this version as an absolute path: the Vite output, `static/`, every prerendered page, the
 * list the page „Drittlizenzen“ fetches (written by build/licenses.ts) and the manifest with the symbols of
 * this instance (build/manifest.ts); the last two are outside `$app/manifest`.
 */
const FILES = [...immutable, ...assets, ...prerendered, { path: 'drittlizenzen.json' }, ...INSTANCE_PATHS.map((path) => ({ path }))].map(
	({ path }) => (path.startsWith('/') ? path : `/${path}`)
);
const KNOWN = new Set(FILES);

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			try {
				// `addAll` stores all or nothing; `no-cache` asks the server, so no stale page slips in.
				await cache.addAll(FILES.map((path) => new Request(path, { cache: 'no-cache' })));
			} catch (error) {
				// A file failed: this version does not install, the old one stays active and the browser tries
				// again later (spec 9.5).
				await caches.delete(CACHE);
				throw error;
			}
		})()
	);
});

self.addEventListener('activate', (event) => {
	// Only now, when this version takes over: the stores of older versions go.
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
		})()
	);
});

self.addEventListener('message', (event) => {
	if ((event.data as { kind?: string } | null)?.kind === 'jetzt-aktualisieren') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	const navigation = request.mode === 'navigate';
	if (!navigation && !KNOWN.has(url.pathname)) return;
	event.respondWith(
		(async () => {
			// The store first, then the network. A page is the same for every query; the fragment never comes here.
			const cache = await caches.open(CACHE);
			const stored = await cache.match(navigation ? url.pathname : request, { ignoreSearch: navigation });
			return stored ?? fetch(request);
		})()
	);
});
