// Runs scripts/pruef-live.sh against a local stand-in for the file container (node:http on 127.0.0.1), whose
// answers each test can spoil in one place. Needs bash and curl on the PATH. node:http instead of Bun.serve,
// because the test preload replaces the global Response with happy-dom's.
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';

const ASSET = '/_app/immutable/entry/start.abc123.js';

type Fehler = Partial<{
	noindex: boolean;
	referrer: boolean;
	assetNoCache: boolean;
	swCached: boolean;
	redirect: boolean;
	manifestType: boolean;
	commit: string;
	releaseKaputt: boolean;
	reportRedirect: boolean;
	fahrtMissing: boolean;
	angabenMissing: boolean;
	missingImmutable: boolean;
}>;

let fehler: Fehler = {};
let server: Server;
let port = 0;

/** Status, headers and body for a path, as deploy/site.conf intends them unless `fehler` spoils one. */
function antwort(path: string): { status: number; headers: Record<string, string>; body: string } {
	const headers: Record<string, string> = { 'cache-control': 'no-cache' };
	if (!fehler.referrer) headers['referrer-policy'] = 'no-referrer';
	if (fehler.noindex !== false) headers['x-robots-tag'] = 'noindex';
	const ok = (body: string, type: string) => ({ status: 200, headers: { ...headers, 'content-type': type }, body });
	switch (path) {
		case '/':
			return ok(`<!doctype html><link rel="modulepreload" href=".${ASSET}"><p>Coachreport</p>`, 'text/html; charset=utf-8');
		case ASSET:
			if (!fehler.assetNoCache) headers['cache-control'] = 'public, max-age=31536000, immutable';
			return ok('export {}', 'text/javascript; charset=utf-8');
		case '/service-worker.js':
			if (fehler.swCached) headers['cache-control'] = 'max-age=3600';
			return ok('self', 'text/javascript; charset=utf-8');
		case '/datenschutz':
			if (fehler.redirect) return { status: 301, headers: { ...headers, location: '/datenschutz.html' }, body: '' };
			return ok('<p>Datenschutz</p>', 'text/html; charset=utf-8');
		case '/report':
			if (fehler.reportRedirect) return { status: 308, headers: { ...headers, location: '/report/' }, body: '' };
			return ok('<p>Report</p>', 'text/html; charset=utf-8');
		case '/report/fahrt':
			if (fehler.fahrtMissing) break;
			return ok('<p>Fahrt</p>', 'text/html; charset=utf-8');
		case '/report/angaben':
			if (fehler.angabenMissing) break;
			return ok('<p>Angaben</p>', 'text/html; charset=utf-8');
		case '/manifest.webmanifest':
			return ok('{}', fehler.manifestType ? 'application/octet-stream' : 'application/manifest+json');
		case '/release.json':
			return ok(
				fehler.releaseKaputt ? '{"app":"0.1.0"}' : JSON.stringify({ app: '0.1.0', schema: 1, format: 1, commit: fehler.commit ?? 'a1b2c3d' }),
				'application/json'
			);
	}
	// A missing file under /_app/immutable/ must not be cached for a year (deploy/site.conf, `file`).
	if (path.startsWith('/_app/immutable/') && fehler.missingImmutable) headers['cache-control'] = 'public, max-age=31536000, immutable';
	return { status: 404, headers, body: 'nicht da' };
}

beforeAll(async () => {
	server = createServer((req, res) => {
		const a = antwort(new URL(req.url ?? '/', 'http://x').pathname);
		res.writeHead(a.status, a.headers);
		res.end(a.body);
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

async function text(stream: ReadableStream<Uint8Array>): Promise<string> {
	return Buffer.from(await Bun.readableStreamToArrayBuffer(stream)).toString();
}

/** Asynchronous, so the server in this process can answer while the script runs. */
async function pruef(f: Fehler, ...args: string[]) {
	fehler = f;
	const run = Bun.spawn(['bash', join(import.meta.dir, 'pruef-live.sh'), ...args.map((a) => a.replace('URL', `http://127.0.0.1:${port}`))], {
		stdout: 'pipe',
		stderr: 'pipe'
	});
	const [out, err, code] = await Promise.all([text(run.stdout), text(run.stderr), run.exited]);
	return { code, out: out + err };
}

/** Every run starts bash and curl a dozen times; on a busy machine the 5 s of the test runner are too short. */
const LIMIT_MS = 60_000;

test('a test instance answering as deploy/site.conf intends passes', async () => {
	const r = await pruef({}, '--test', 'URL', 'a1b2c3d');
	expect(r.out).not.toContain('FEHLT');
	expect(r.code).toBe(0);
	expect(r.out).toContain('OK');
}, LIMIT_MS);

test('the real instance passes without X-Robots-Tag and fails with it', async () => {
	expect((await pruef({ noindex: false }, 'URL')).code).toBe(0);
	const r = await pruef({}, 'URL');
	expect(r.code).toBe(1);
	expect(r.out).toContain('FEHLT: ');
	expect(r.out).toContain('X-Robots-Tag');
}, LIMIT_MS);

test('the test instance fails without X-Robots-Tag: noindex', async () => {
	const r = await pruef({ noindex: false }, '--test', 'URL');
	expect(r.code).toBe(1);
	expect(r.out).toContain('X-Robots-Tag');
}, LIMIT_MS);

test('each broken answer gives its own FEHLT line', async () => {
	const cases: [Fehler, string][] = [
		[{ referrer: true }, 'Referrer-Policy'],
		[{ assetNoCache: true }, '/_app/immutable/'],
		[{ swCached: true }, '/service-worker.js'],
		[{ redirect: true }, '/datenschutz'],
		[{ manifestType: true }, 'application/manifest+json'],
		[{ releaseKaputt: true }, '/release.json'],
		[{ commit: 'fffffff' }, 'a1b2c3d'],
		[{ reportRedirect: true }, '/report '],
		[{ fahrtMissing: true }, '/report/fahrt'],
		[{ angabenMissing: true }, '/report/angaben'],
		[{ missingImmutable: true }, 'fehlende Datei']
	];
	for (const [f, word] of cases) {
		const r = await pruef(f, '--test', 'URL', 'a1b2c3d');
		expect(r.code).toBe(1);
		expect(r.out.split('\n').filter((l) => l.startsWith('FEHLT: ') && l.includes(word)).length).toBe(1);
	}
}, LIMIT_MS);

test('refuses an address that is neither https nor local', async () => {
	expect((await pruef({}, 'http://example.invalid')).code).toBe(2);
	expect((await pruef({})).code).toBe(2);
}, LIMIT_MS);
