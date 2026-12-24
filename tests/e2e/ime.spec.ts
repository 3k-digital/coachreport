import { expect, test, type Page } from '@playwright/test';
import { openStation, stored } from './helpers.ts';

// Text entered through an input method (IME composition) is saved like typed text (spec 4.2, 4.5).

const openRide = (page: Page) => openStation(page, 'fahrt', { over: { fahrerin: '', bewertungen: [], rangfolge: [] } });

/** Composes `text` through the IME (Chromium CDP), as a phone keyboard with suggestions does. */
async function compose(page: Page, text: string): Promise<void> {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
}

test('a name composed through the IME is saved when the field loses the focus', async ({ page }) => {
	await openRide(page);
	await page.getByLabel('Fahrer*in').click();
	await compose(page, 'Jona');
	await page.getByLabel('Coach').click();
	await expect(page.getByLabel('Fahrer*in')).toHaveValue('Jona');
	await expect.poll(async () => (await stored(page)).fahrerin).toBe('Jona');
});

test('a multi-line text composed through the IME is saved (TextArea)', async ({ page }) => {
	await openRide(page);
	await page.getByRole('textbox', { name: 'Gesamtbild' }).click();
	await compose(page, 'Ruhig');
	await page.getByRole('heading', { name: 'Angaben' }).click();
	await expect.poll(async () => (await stored(page)).gesamtbild).toBe('Ruhig');
});

test('Esc during a composition belongs to the input method; the next one leaves the hint (spec 2, 7.5)', async ({ page }) => {
	await openStation(page, 'bewerten', { over: { bewertungen: [] } });
	const hint = page.getByRole('textbox', { name: 'Hinweis' });
	await page.keyboard.press('h');
	await expect(hint).toBeFocused();
	await compose(page, 'Knie');
	await page.keyboard.press('Escape');
	await expect(hint).toBeFocused();
	await (await page.context().newCDPSession(page)).send('Input.insertText', { text: 'Knie' });
	await page.keyboard.press('Escape');
	await expect(hint).not.toBeFocused();
	await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.hinweis)).toEqual(['Knie']);
});

test.describe('on the phone', () => {
	test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });

	test('a hint composed through the IME is saved when „Fertig“ closes the keyboard (spec 2, 6.3)', async ({ page }) => {
		await openStation(page, 'bewerten', { over: { bewertungen: [] } });
		const hint = page.getByRole('textbox', { name: 'Hinweis' });
		await hint.tap();
		await compose(page, 'Knie');
		await page.keyboard.press('Enter');
		await expect(hint).not.toBeFocused();
		await expect(hint).toHaveValue('Knie');
		await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.hinweis)).toEqual(['Knie']);
	});
});
