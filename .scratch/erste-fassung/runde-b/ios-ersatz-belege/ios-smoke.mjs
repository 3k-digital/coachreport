// WebKit smoke against the test instance with an iPhone profile: tab, "installed" (navigator.standalone), offline reload.
import { pathToFileURL } from 'node:url';
const root = process.argv[2];
const out = process.argv[3];
const { webkit, devices } = await import(pathToFileURL(root + '/node_modules/playwright/index.mjs').href);
const URL_ = 'https://test.coachreport.3k-digital.de/';
const browser = await webkit.launch();
const log = (k, v) => console.log(k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));

async function run(name, standalone) {
	const ctx = await browser.newContext({ ...devices['iPhone 15'] });
	if (standalone) await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
	const page = await ctx.newPage();
	const errors = [];
	page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
	await page.goto(URL_, { waitUntil: 'networkidle' });
	await page.waitForTimeout(3000);
	log(name + ' title', await page.title());
	log(name + ' text', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 700));
	log(name + ' features', await page.evaluate(async () => ({
		ua: navigator.userAgent.slice(0, 80),
		sw: !!(await navigator.serviceWorker?.getRegistration()),
		idb: typeof indexedDB, locks: typeof navigator.locks, opfs: typeof navigator.storage?.getDirectory,
		share: typeof navigator.share, rvfc: 'requestVideoFrameCallback' in HTMLVideoElement.prototype
	})));
	await page.screenshot({ path: out + '/ios-' + name + '.png' });
	for (const route of ['impressum', 'datenschutz', 'ueber', 'drittlizenzen', 'zusatzerlaubnis']) {
		const r = await page.goto(URL_ + route, { waitUntil: 'load' });
		const h = await page.locator('h1').first().innerText().catch(() => '(kein h1)');
		log(name + ' /' + route, r.status() + ' ' + h);
	}
	// Offline reload from the service worker cache.
	await page.goto(URL_, { waitUntil: 'networkidle' });
	await page.waitForTimeout(4000);
	await ctx.setOffline(true);
	try {
		await page.reload({ waitUntil: 'load' });
		await page.waitForTimeout(1500);
		log(name + ' offline', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200));
	} catch (e) {
		log(name + ' offline', 'FEHLER ' + String(e).slice(0, 200));
	}
	log(name + ' errors', errors.slice(0, 8));
	await ctx.close();
}
await run('tab', false);
await run('installiert', true);
await browser.close();
