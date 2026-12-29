import { expect, test, type Page } from '@playwright/test';
import { accept, openApp, openMenu, openNew, openStation, seedReport, settled, withFeedback, FEEDBACK_SERVICE } from './helpers.ts';

// Spec 2, 7.6: the phone vibrates for a choice (8 ms) and for something finished (14 ms), for nothing else.

test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });

/** Notes every vibration, or takes the interface away, as on the iPhone. */
const listen = (page: Page, able = true) =>
	page.addInitScript((able) => {
		(window as unknown as { felt: number[] }).felt = [];
		const vibrate = able ? (ms: number) => (window as unknown as { felt: number[] }).felt.push(ms) > 0 : undefined;
		if (able) Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: vibrate });
		else delete (Navigator.prototype as { vibrate?: unknown }).vibrate;
	}, able);
/** What was felt since the last call. */
const felt = (page: Page) => page.evaluate(() => (window as unknown as { felt: number[] }).felt.splice(0));
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

test('rating is a choice, the last open feature the end of it; ways through the app are felt nowhere', async ({ page }) => {
	await listen(page);
	await openStation(page, 'bewerten', { video: 'quer', over: { auswahl: ['gb1', 'gb2'], bewertungen: [], rangfolge: [] } });
	await button(page, 'Gelb').tap();
	expect(await felt(page)).toEqual([8]);
	await expect(page.getByRole('img', { name: 'Merkmal 2 von 2' })).toBeVisible();
	await page.waitForTimeout(300);
	await button(page, 'Rot').tap();
	expect(await felt(page)).toEqual([14]);
	// A correction and taking a level away are choices again.
	await button(page, 'Orange').tap();
	await button(page, 'Orange').tap();
	expect(await felt(page)).toEqual([8, 8]);
	await button(page, 'Orange').tap();
	expect(await felt(page)).toEqual([14]);

	await button(page, 'Zeitlupe').tap();
	await button(page, 'Merkmal im Wortlaut').tap();
	expect(await felt(page)).toEqual([]);
	await button(page, 'Standbild').tap();
	await button(page, 'Linie').tap();
	expect(await felt(page)).toEqual([8]);
	await accept(page);
	expect(await felt(page)).toEqual([14]);
	await button(page, /^Standbild bei .* entfernen$/).tap();
	await expect(button(page, 'Rückgängig')).toBeVisible();
	expect(await felt(page)).toEqual([]);
	await button(page, 'Rückgängig').tap();
	expect(await felt(page)).toEqual([8]);

	await button(page, 'Zur Station Fazit').tap();
	await expect(page).toHaveURL(/fazit/);
	expect(await felt(page)).toEqual([]);
	await page.getByRole('list', { name: 'Bewertete Merkmale' }).getByRole('button').first().tap();
	await page.getByRole('list', { name: 'Bewertete Merkmale' }).getByRole('button').first().tap();
	await button(page, 'Einen Rang nach oben').tap();
	expect(await felt(page)).toEqual([8, 8, 8]);
	await button(page, 'Zur Station Teilen').tap();
	await button(page, /^PDF herunterladen$/).tap();
	await expect(page.getByText('Download gestartet:')).toBeVisible();
	expect(await felt(page)).toEqual([14]);
});

test('discipline, features, feedback and deleting', async ({ page }) => {
	await listen(page);
	await withFeedback(page);
	await page.route(FEEDBACK_SERVICE, (route) => route.fulfill({ status: 201, body: '' }));
	await openApp(page);
	await seedReport(page, { id: 'r1', video: 'quer' });
	await openApp(page);
	const sheet = await openNew(page);
	await sheet.getByRole('button', { name: 'Ski alpin' }).tap();
	await sheet.getByRole('button', { name: 'Ski alpin' }).tap();
	expect(await felt(page)).toEqual([8]);
	await sheet.getByRole('button', { name: /Ändern$/ }).tap();
	const choice = page.getByRole('dialog', { name: 'Merkmale wählen' });
	await settled(page);
	await choice.getByRole('checkbox').first().tap();
	await choice.getByRole('button', { name: 'Alle', exact: true }).tap();
	expect(await felt(page)).toEqual([8, 8]);
	await choice.getByRole('button', { name: 'Fertig' }).tap();
	await expect(choice).toBeHidden();
	await page.keyboard.press('Escape');
	expect(await felt(page)).toEqual([]);

	const menu = await openMenu(page);
	await menu.getByRole('button', { name: 'Feedback geben' }).press('Enter');
	await page.getByRole('textbox', { name: 'Dein Feedback' }).fill('Danke');
	await button(page, 'Senden').tap();
	await expect(page.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	expect(await felt(page)).toEqual([14]);
	await page.keyboard.press('Escape');

	await (await openMenu(page)).getByRole('button', { name: /^Speicher/ }).press('Enter');
	await button(page, 'Video entfernen').press('Enter');
	await button(page, 'Entfernen').press('Enter');
	await expect(page.getByText('Kein Report hat ein Video.')).toBeVisible();
	expect(await felt(page)).toEqual([14]);
});

test('a discipline is felt when it changes, not when the question opens; saving instead of sharing is felt, too', async ({ page }) => {
	await listen(page);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 16) Chrome/159.0' });
		Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
		Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.reject(new DOMException('', 'AbortError')) });
	});
	await openStation(page, 'fahrt');
	await page.locator('summary').tap();
	const question = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
	await button(page, 'Snowboard').tap();
	await expect(question).toBeVisible();
	await question.getByRole('button', { name: 'Behalten' }).tap();
	await expect(question).toBeHidden();
	expect(await felt(page)).toEqual([]);
	await button(page, 'Snowboard').tap();
	await settled(page);
	await question.getByRole('button', { name: 'Wechseln' }).tap();
	await expect(button(page, 'Snowboard')).toHaveAttribute('aria-pressed', 'true');
	expect(await felt(page)).toEqual([8]);

	await openStation(page, 'teilen', { id: 'r2' });
	await button(page, 'PDF weitergeben').tap();
	await expect(button(page, 'Stattdessen speichern')).toBeVisible();
	expect(await felt(page)).toEqual([]);
	await button(page, 'Stattdessen speichern').tap();
	expect(await felt(page)).toEqual([14]);
});

test('the menu switches it off, for good', async ({ page }) => {
	await listen(page);
	await openStation(page, 'bewerten');
	await openApp(page);
	const off = page.getByRole('group', { name: 'Vibration' }).getByRole('radio', { name: 'Aus' });
	await openMenu(page);
	await expect(off).not.toBeChecked();
	await off.check();
	await openApp(page);
	await openMenu(page);
	await expect(off).toBeChecked();
	await page.keyboard.press('Escape');
	await page.getByRole('link', { name: /^Weiter bei/ }).tap();
	await button(page, 'Rot').tap();
	await expect(button(page, 'Rot').or(page.getByRole('img', { name: /^Merkmal 2/ })).first()).toBeVisible();
	expect(await felt(page)).toEqual([]);
});

test('a device that cannot vibrate has no switch for it', async ({ page }) => {
	await listen(page, false);
	await openApp(page);
	const menu = await openMenu(page);
	await expect(menu.getByRole('group', { name: 'Schema' })).toBeVisible();
	await expect(menu.getByRole('group', { name: 'Vibration' })).toHaveCount(0);
});

test.describe('on the PC', () => {
	test.use({ viewport: { width: 1280, height: 720 }, hasTouch: false, isMobile: false });
	test('there is no switch either, though Chrome has the interface', async ({ page }) => {
		await listen(page);
		await openApp(page);
		await expect((await openMenu(page)).getByRole('group', { name: 'Vibration' })).toHaveCount(0);
	});
});
