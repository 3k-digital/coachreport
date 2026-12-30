import { expect, test, type Locator, type Page } from '@playwright/test';
import { band, openApp, openContent, openMenu, openNew, openStation, seedReport, storageFull, withFeedback } from './helpers.ts';

// DESIGN.md › Richtungszeichen: a row or a text button shows what it opens, a page, a sheet or what folds out below it.
// The cross only ever closes.

test.use({ viewport: { width: 360, height: 716 }, hasTouch: true, isMobile: true });

/** The last sign in a control; how far it is turned tells a closed fold from an open one. */
const sign = (door: Locator) =>
	door.evaluate((el) => {
		const icon = [...el.querySelectorAll<SVGElement>('svg.icon')].at(-1);
		return icon ? `${icon.dataset.icon}${new DOMMatrix(getComputedStyle(icon).transform).a < 0 ? ' down' : ''}` : null;
	});
const named = (within: Page | Locator, role: 'button' | 'link', name: string | RegExp) => within.getByRole(role, { name });

test('the start page and its menu', async ({ page }) => {
	await withFeedback(page);
	await openApp(page);
	for (const id of ['r1', 'r2']) await seedReport(page, { id });
	await openApp(page);
	const rows = page.getByRole('main').getByRole('link');
	await expect(rows).toHaveCount(2);
	for (const row of await rows.all()) expect(await sign(row)).toBe('winkel');
	const menu = await openMenu(page);
	for (const name of ['Impressum', 'Datenschutz', 'Über']) expect(await sign(named(menu, 'link', name))).toBe('winkel');
	for (const name of ['Feedback geben', /^Speicher/]) expect(await sign(named(menu, 'button', name))).toBe('bogen');
});

test('the sheets „Neuer Report“ and „Inhalt“', async ({ page }) => {
	await openApp(page);
	expect(await sign(named(await openNew(page), 'button', /Ändern$/))).toBe('bogen');
	await openStation(page, 'bewerten');
	const content = await openContent(page);
	for (const name of ['Merkmale wählen', 'Report löschen']) expect(await sign(named(content, 'button', name))).toBe('bogen');
	expect(await sign(named(content, 'button', 'Zur Startseite'))).toBe('winkel');
});

test('what folds out points down, and up once it is open', async ({ page }) => {
	await openStation(page, 'bewerten');
	const wording = named(page, 'button', 'Merkmal im Wortlaut');
	expect(await sign(wording)).toBe('hoch down');
	await wording.tap();
	await expect.poll(() => sign(wording)).toBe('hoch');
	await openStation(page, 'fahrt', { id: 'r2' });
	const row = page.locator('summary');
	expect(await sign(row)).toBe('hoch down');
	await row.tap();
	await expect.poll(() => sign(row)).toBe('hoch');
});

test('„Teilen“ and the band', async ({ page }) => {
	await openStation(page, 'teilen');
	expect(await sign(page.getByRole('button', { name: 'Ansehen', exact: true }))).toBe('bogen');
	expect(await sign(named(page, 'button', 'Zum ersten offenen Merkmal'))).toBe('winkel');
	await storageFull(page);
	expect(await sign(named(band(page), 'button', 'Freigeben'))).toBe('bogen');
});

test('a link that leaves the app has an arrow, one inside has none', async ({ page }) => {
	await openApp(page, '/ueber');
	const arrow = (link: Locator) => link.evaluate((el) => parseFloat(getComputedStyle(el, '::after').width) > 0);
	expect(await arrow(named(page, 'link', 'Beruht auf Coachreport'))).toBe(true);
	expect(await arrow(named(page, 'link', 'Drittlizenzen'))).toBe(false);
});

test('the cross closes and does nothing else', async ({ page }) => {
	const bewertungen = [{ merkmal: 'gb1', ampel: 'rot' as const, hinweis: '' }];
	await openStation(page, 'fazit', { over: { bewertungen, rangfolge: ['gb1'], korrekturmassnahmen: ['eins'] } });
	const crosses = () =>
		page.evaluate(() => [...document.querySelectorAll('svg[data-icon="zu"]')].filter((x) => x.checkVisibility()).map((x) => x.closest('button')!.ariaLabel));
	// The way up is an arrow.
	expect(await sign(named(page, 'button', 'Zur Startseite'))).toBe('links');
	expect(await crosses()).toEqual([]);
	expect(await sign(named(page, 'button', 'Aus der Rangfolge nehmen'))).toBe('minus');
	await page.getByRole('tab', { name: 'Korrekturmaßnahmen' }).tap();
	expect(await crosses()).toEqual([]);
	expect(await sign(named(page, 'button', 'Korrekturmaßnahme 1 entfernen'))).toBe('weg');
	await openContent(page);
	expect(await crosses()).toEqual(['Schließen']);
});
