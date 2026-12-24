import { expect, type Page, test } from '@playwright/test';
import { openApp, openStation, storageFull } from './helpers.ts';

// The test build renders the base components on `/?bausteine` (src/lib/testing/Bausteine.svelte).
const BAUSTEINE = '/?bausteine';

test('text field takes no more than the limit and shows a counter from 80 percent', async ({ page }) => {
	await openApp(page, BAUSTEINE);
	const field = page.getByRole('textbox', { name: 'Fahrer*in' });
	const counter = page.getByText(/^\d+ \/ 80$/);

	await field.fill('a'.repeat(63));
	await expect(counter).toBeHidden();
	await field.pressSequentially('bb');
	await expect(counter).toBeVisible();
	await expect(counter).toHaveText('65 / 80');

	await field.fill('a'.repeat(80));
	await field.press('End');
	await field.press('x');
	await expect(field).toHaveValue('a'.repeat(80));
	// Typed at the start, the 81st character is refused too; the end of the text is not cut off.
	await field.press('Home');
	await field.press('y');
	await expect(field).toHaveValue('a'.repeat(80));
	await expect(counter).toHaveText('80 / 80');
});

test('wide layout from 900 × 500', async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 499 });
	await openApp(page);
	const frame = page.locator('[data-layout]');
	await expect(frame).toHaveAttribute('data-layout', 'handy');
	await page.setViewportSize({ width: 900, height: 500 });
	await expect(frame).toHaveAttribute('data-layout', 'breit');
	await page.setViewportSize({ width: 899, height: 500 });
	await expect(frame).toHaveAttribute('data-layout', 'handy');
});

for (const viewport of [{ width: 360, height: 640 }, { width: 1280, height: 800 }]) {
	test(`the frame is as high as the window and the document does not scroll (${viewport.width} × ${viewport.height})`, async ({ page }) => {
		await page.setViewportSize(viewport);
		// The base components are longer than the window: they scroll inside the frame.
		await openApp(page, BAUSTEINE);
		await expect(page.getByRole('textbox', { name: 'Fahrer*in' })).toBeVisible();
		expect((await page.locator('.app').boundingBox())!.height).toBe(viewport.height);
		expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBe(viewport.height);
	});
}

// The sizes of the controls (spec 2, 3.2) and the font size of the fields, per pointer.
const sizes = (page: Page) =>
	page.evaluate(() => {
		const root = getComputedStyle(document.documentElement);
		return [root.getPropertyValue('--ziel'), root.getPropertyValue('--ziel-klein')];
	});

const fields = (page: Page) => [page.getByRole('textbox', { name: 'Fahrer*in' }), page.locator('textarea').first()];

test.describe('with a finger', () => {
	test.use({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 680 } });

	test('text fields have 16 px on a touch device', async ({ page }) => {
		await openApp(page, BAUSTEINE);
		for (const field of fields(page)) await expect(field).toHaveCSS('font-size', '16px');
	});

	test('tap targets are 44 and 40 px, also in the wide layout', async ({ page }) => {
		await openApp(page, BAUSTEINE);
		expect(await sizes(page)).toEqual(['44px', '40px']);
		await page.setViewportSize({ width: 1024, height: 768 });
		expect(await sizes(page)).toEqual(['44px', '40px']);
	});
});

test('text fields have 15 px with a mouse', async ({ page }) => {
	await openApp(page, BAUSTEINE);
	for (const field of fields(page)) await expect(field).toHaveCSS('font-size', '15px');
});

test('tap targets with a mouse are 32 px in the wide layout, 44 and 40 px below it', async ({ page }) => {
	await page.setViewportSize({ width: 900, height: 500 });
	await openApp(page, BAUSTEINE);
	expect(await sizes(page)).toEqual(['32px', '32px']);
	await page.setViewportSize({ width: 899, height: 500 });
	expect(await sizes(page)).toEqual(['44px', '40px']);
});

test('test band on every page and the band while the storage is full', async ({ page }) => {
	await openApp(page);
	await expect(page.getByText('Testinstanz · Reports hier sind nur zum Ausprobieren')).toBeVisible();
	const full = page.getByRole('alert').filter({ hasText: 'Änderungen werden nicht gespeichert.' });
	await expect(full).toBeHidden();

	await storageFull(page);
	await expect(full).toContainText('Änderungen werden nicht gespeichert. Der Speicher ist voll.');
	await expect(full.getByRole('button', { name: 'Freigeben' })).toBeVisible();

	await storageFull(page, false);
	await expect(full).toBeHidden();
});

test('a click with the mouse leaves no focus on a control, the keyboard keeps it', async ({ page }) => {
	await openApp(page, BAUSTEINE);
	const level = page.getByRole('button', { name: 'Orange', exact: true });
	const controls = [level.first(), level.last(), page.getByRole('button', { name: 'Weiter bewerten' })];
	for (const control of controls) {
		await control.click();
		await expect(control).not.toBeFocused();
	}
	for (const control of controls) {
		await control.focus();
		await page.keyboard.press('Enter');
		await expect(control).toBeFocused();
	}
});

test.describe('phone held sideways', () => {
	test.use({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 680 } });

	// „Bewerten“ goes on sideways (sideways.spec.ts).
	const NOTICE = 'Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.';

	test('notice covers the start page, a playing video stops, the page stays', async ({ page }) => {
		await openApp(page, BAUSTEINE);
		const notice = page.getByText(NOTICE, { exact: true });
		await expect(notice).toBeHidden();
		const field = page.getByRole('textbox', { name: 'Fahrer*in' });
		await field.fill('Jona');
		await page.evaluate(() => {
			const video = document.createElement('video');
			video.id = 'probe';
			video.pause = () => void (window.__coachreport.scratch.paused = true);
			document.querySelector('[data-layout]')!.append(video);
		});

		await page.setViewportSize({ width: 680, height: 360 });
		await expect(notice).toBeVisible();
		expect(await page.evaluate(() => window.__coachreport.scratch.paused)).toBe(true);

		await page.setViewportSize({ width: 360, height: 680 });
		await expect(notice).toBeHidden();
		await expect(field).toHaveValue('Jona');
	});

	test('notice covers Fahrt, a playing video stops, the station stays', async ({ page }) => {
		await openStation(page, 'fahrt', { video: 'quer' });
		const notice = page.getByText(NOTICE, { exact: true });
		const field = page.getByRole('textbox', { name: 'Fahrer*in' });
		await field.fill('Jona');
		await page.getByRole('button', { name: 'Abspielen' }).tap();
		const plays = () => page.locator('video').evaluate((v: HTMLVideoElement) => !v.paused);
		await expect.poll(plays).toBe(true);

		await page.setViewportSize({ width: 680, height: 360 });
		await expect(notice).toBeVisible();
		await expect.poll(plays).toBe(false);

		await page.setViewportSize({ width: 360, height: 680 });
		await expect(notice).toBeHidden();
		await expect(field).toHaveValue('Jona');
		expect(await plays()).toBe(false);
	});
});
