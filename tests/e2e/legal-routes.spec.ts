import { expect, test, type Page } from '@playwright/test';
import { openApp } from './helpers.ts';

// Impressum and Datenschutz stay reachable when the app cannot start (spec 11.1, 4.10, 10.2, 10.3): the start
// pages link to them, and the legal routes render whatever the start state.

/** The links of the three start pages; each opens its page while the app still cannot start. */
async function expectLegalLinks(page: Page): Promise<void> {
	const nav = page.getByRole('navigation', { name: 'Rechtliches' });
	for (const name of ['Impressum', 'Datenschutz', 'Über']) await expect(nav.getByRole('link', { name })).toBeVisible();
	await nav.getByRole('link', { name: 'Impressum' }).click();
	await expect(page.getByRole('heading', { name: 'Impressum' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Betreiber' })).toBeVisible();
	await page.goto('/datenschutz');
	await expect(page.getByRole('heading', { name: 'Datenschutz', level: 1 })).toBeVisible();
}

test('a missing hard requirement (private mode): notice page with legal links, Impressum readable', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'locks', { configurable: true, get: () => undefined });
	});
	expect(await openApp(page)).toEqual({ status: 'fehlt', was: 'locks' });
	await expect(page.getByRole('heading', { name: /kann hier nicht starten/ })).toBeVisible();
	await expectLegalLinks(page);
	await page.goto('/impressum');
	await expect(page.getByRole('heading', { name: 'Betreiber' })).toBeVisible();
	await expect(page.getByRole('heading', { name: /kann hier nicht starten/ })).toHaveCount(0);
});

test('the lists have the square bullets of the messages', async ({ page }) => {
	await page.goto('/datenschutz');
	const items = page.getByRole('main').getByRole('listitem');
	expect(await items.count()).toBeGreaterThan(0);
	expect(await items.evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).listStyleType))])).toEqual(['square']);
});

test('a failed upgrade: error page with legal links, Datenschutz readable', async ({ page }) => {
	await openApp(page);
	await page.evaluate(() => (window.__coachreport.hooks.failUpgrade = true));
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Umstellung gescheitert' })).toBeVisible();
	await expectLegalLinks(page);
});

test('data of a newer version: refusal page with legal links', async ({ page }) => {
	await openApp(page);
	await page.evaluate(
		() =>
			new Promise((ok) => {
				const r = indexedDB.open('coachreport', 50);
				r.onsuccess = () => {
					r.result.close();
					ok(null);
				};
			})
	);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Neuere Version' })).toBeVisible();
	await expectLegalLinks(page);
});
