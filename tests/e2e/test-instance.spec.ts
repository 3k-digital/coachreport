import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openMenu } from './helpers.ts';
import { ECHT_PORT } from './server.ts';

// Spec 12.2, 13 and the line of section 18 „Ohne den Wert Testinstanz erscheint nichts aus 12.2 in der
// echten Instanz.“ The preview server (port 4173) serves the test build with PUBLIC_TESTINSTANZ=1; the
// same build without that value is served by server.ts on ECHT_PORT (global-setup.ts).

const ECHT = `http://localhost:${ECHT_PORT}`;

async function open(page: Page, url: string): Promise<void> {
	await page.goto(url);
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await page.evaluate(() => window.__coachreport.started);
}

/** The file a `<link>` in the head points to, fetched from the page's server. */
async function linked(page: Page, selector: string): Promise<Buffer> {
	const href = await page.locator(selector).getAttribute('href');
	expect(href).toBeTruthy();
	const response = await page.request.get(new URL(href!, page.url()).href);
	expect(response.ok()).toBe(true);
	return response.body();
}

test('without the test instance value nothing from 12.2 appears', async ({ page }) => {
	await open(page, `${ECHT}/`);
	await expect(page.getByText(/Testinstanz ·/)).toHaveCount(0);
	await expect(page).not.toHaveTitle(/^Test ·/);
	await expect(page).toHaveTitle('Coachreport Echt-Build');
	expect(await page.locator('meta[name=robots]').count()).toBe(0);
	expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe('#ffffff');
	const m = await (await page.request.get(`${ECHT}/manifest.webmanifest`)).json();
	expect(m.name).not.toContain('Test');
	expect([m.name, m.short_name]).toEqual(['Coachreport Echt-Build', 'Echt-Build']);
	expect(m.theme_color).toBe('#ffffff');
	const menu = await openMenu(page);
	await expect(menu.getByText(/· Version [\d.]+$/)).toBeVisible();
	await expect(page.getByText(/\+[0-9a-f]{7}/)).toHaveCount(0); // offline line without commit
	// This instance has no addition to its name.
	await expect(menu.getByText('Coachreport Echt-Build', { exact: true })).toBeVisible();
	expect(await linked(page, 'link[rel=icon][type="image/svg+xml"]')).toEqual(readFileSync('symbole/instanz/favicon.svg'));
	expect(await linked(page, 'link[rel=apple-touch-icon]')).toEqual(readFileSync('symbole/instanz/apple-touch-icon.png'));
	expect(Buffer.from((await (await page.request.get(`${ECHT}/favicon.ico`)).body()))).toEqual(readFileSync('symbole/instanz/favicon.ico'));
	expect(Buffer.from(await (await page.request.get(`${ECHT}${m.icons[0].src}`)).body())).toEqual(readFileSync('symbole/instanz/symbol-192.png'));
});

test('test instance switches on band, title, manifest, icons, theme color, noindex and commit', async ({ page }) => {
	await open(page, '/');
	await expect(page.getByText('Testinstanz · Reports hier sind nur zum Ausprobieren')).toBeVisible();
	await expect(page).toHaveTitle('Test · Coachreport Test-Build');
	expect(await page.locator('meta[name=robots]').getAttribute('content')).toBe('noindex');
	expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe('#14181c');
	const m = await (await page.request.get('/manifest.webmanifest')).json();
	expect([m.name, m.short_name, m.theme_color, m.background_color]).toEqual(['Coachreport Test', 'CR Test', '#14181c', '#14181c']);
	expect(m.display).toBe('standalone');
	expect('orientation' in m || 'file_handlers' in m).toBe(false);
	await expect((await openMenu(page)).getByText(/· Version [\d.]+\+[0-9a-f]{7}$/)).toBeVisible();
	expect(await linked(page, 'link[rel=icon][type="image/svg+xml"]')).toEqual(readFileSync('symbole/test/favicon.svg'));
	expect(await linked(page, 'link[rel=apple-touch-icon]')).toEqual(readFileSync('symbole/test/apple-touch-icon.png'));
	expect(await linked(page, 'link[rel=manifest]')).toBeTruthy();
	expect(Buffer.from(await (await page.request.get('/favicon.ico')).body())).toEqual(readFileSync('symbole/test/favicon.ico'));
	for (const icon of m.icons) {
		expect(Buffer.from(await (await page.request.get(icon.src)).body())).toEqual(readFileSync(`symbole/test/${icon.src.split('/').pop()}`));
	}
});

test('title, theme colour and noindex hold on every page', async ({ page }) => {
	for (const path of ['/impressum', '/ueber', '/report']) {
		await page.goto(path);
		await expect(page).toHaveTitle('Test · Coachreport Test-Build');
		expect(await page.locator('meta[name=robots]').getAttribute('content')).toBe('noindex');
		expect(await page.locator('meta[name=theme-color]').count()).toBe(1);
	}
});

test('manifest and symbols resolve from the root also after moving within the app (ticket 94)', async ({ page }) => {
	await open(page, '/');
	// A move within the app keeps the head of the first page; relative paths would point below /report/.
	await page.evaluate(() => history.pushState({}, '', '/report/angaben'));
	const hrefs = await page.evaluate(() =>
		[...document.querySelectorAll<HTMLLinkElement>('link[rel=manifest], link[rel=icon], link[rel=apple-touch-icon]')].map((l) => l.href)
	);
	expect(hrefs.sort()).toEqual(
		['/apple-touch-icon.png', '/favicon.ico', '/favicon.svg', '/manifest.webmanifest']
			.map((p) => (p.endsWith('.svg') || p.startsWith('/apple') ? '/symbole' + p : p))
			.map((p) => new URL(p, page.url()).href)
			.sort()
	);
	for (const href of hrefs) expect((await page.request.get(href)).ok()).toBe(true);
});

test.describe('on the iPhone in the tab', () => {
	test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });

	test('the install page carries band, title and apple-touch-icon of the test instance', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Erst installieren, dann bewerten' })).toBeVisible();
		await expect(page.getByText('Testinstanz · Reports hier sind nur zum Ausprobieren')).toBeVisible();
		await expect(page).toHaveTitle('Test · Coachreport Test-Build');
		expect(await linked(page, 'link[rel=apple-touch-icon]')).toEqual(readFileSync('symbole/test/apple-touch-icon.png'));
	});
});
