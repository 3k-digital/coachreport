import { expect, test, type Locator, type Page } from '@playwright/test';
import { openApp, openMenu, openNew, openStation } from './helpers.ts';
import { ECHT_PORT } from './server.ts';

// Spec 2, 4.2 and 4.3: the colour scheme follows the device or the stored choice, from the first picture on.

const KEY = 'coachreport-farbschema';
/** `--color-page` of the two sets, as the browser reports it. */
const LIGHT = 'rgb(243, 235, 228)';
const DARK = 'rgb(9, 11, 12)';

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const themeColor = (page: Page) => page.locator('meta[name=theme-color]').getAttribute('content');

/** The choice that is set in the menu. */
const chosen = async (page: Page) => (await openMenu(page)).getByRole('radio', { checked: true });

/** No app code arrives: what shows is what the prerendered page and its head script make. */
const withoutApp = (page: Page) => page.route('**/_app/**/*.js', (r) => r.abort());

test.describe('dark device', () => {
	test.use({ colorScheme: 'dark' });

	test('the first picture is dark before the app runs', async ({ page }) => {
		await withoutApp(page);
		await page.goto('/');
		expect(await background(page)).toBe(DARK);
	});

	test('a stored choice wins over the device, also when it is unreadable rubbish', async ({ page }) => {
		await page.addInitScript((key) => localStorage.setItem(key, 'hell'), KEY);
		await openApp(page);
		expect(await background(page)).toBe(LIGHT);
		await page.addInitScript((key) => localStorage.setItem(key, 'blau'), KEY);
		await page.reload();
		expect(await background(page)).toBe(DARK);
	});

	test('the app starts in the dark set, theme-color included', async ({ page }) => {
		// A real instance: the test instance has the same theme-color in both schemes.
		await openApp(page, `http://localhost:${ECHT_PORT}/`);
		await expect(await chosen(page)).toHaveAccessibleName('Gerät');
		expect(await background(page)).toBe(DARK);
		expect(await themeColor(page)).toBe('#14181c');
	});
});

test('a change on the device works at once, without a reload', async ({ page }) => {
	await openApp(page);
	expect(await background(page)).toBe(LIGHT);
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect.poll(() => background(page)).toBe(DARK);
	await page.emulateMedia({ colorScheme: 'light' });
	await expect.poll(() => background(page)).toBe(LIGHT);
});

// Ruling R42: steel blue for the text also makes the ring; on the dark stage it is the light one in both sets.
for (const [colorScheme, ring] of [['light', 'rgb(62, 103, 138)'], ['dark', 'rgb(157, 192, 224)']] as const) {
	test(`the focus ring has one colour, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme });
		await page.setViewportSize({ width: 360, height: 680 });
		/** The ring is for the keyboard, so a key goes first. */
		const byKey = async (target: Locator) => {
			await page.keyboard.press('Tab');
			await target.focus();
		};
		const rings = async (target: Locator, colour: string) => {
			await byKey(target);
			await expect(target).toHaveCSS('outline-color', colour);
			await expect(target).toHaveCSS('outline-style', 'solid');
			await expect(target).toHaveCSS('outline-width', '2px');
		};
		await openApp(page);
		// The copper button: the ring lies on the ground around it.
		await rings(page.getByRole('button', { name: 'Neuer Report' }), ring);
		const choice = (await openMenu(page)).getByRole('radio', { name: 'Gerät' });
		await byKey(choice);
		await expect(choice.locator('xpath=following-sibling::span')).toHaveCSS('outline-color', ring);

		await openStation(page, 'bewerten', { video: 'hoch' });
		await rings(page.getByRole('button', { name: 'Abspielen' }), ring);
		await rings(page.getByRole('button', { name: 'Gelb', exact: true }), 'rgb(157, 192, 224)');
		await page.keyboard.press('h');
		const hint = page.getByRole('textbox', { name: 'Hinweis' });
		await expect(hint).toBeFocused();
		await rings(hint, ring);

		await openStation(page, 'fahrt', { id: 'ohne' });
		await rings(page.getByRole('textbox', { name: 'Fahrer*in' }), ring);
		await openStation(page, 'bewerten', { id: 'fehlt', fehlt: true });
		await rings(page.getByRole('region', { name: 'Video' }).getByRole('button', { name: 'Video wählen' }), 'rgb(157, 192, 224)');
	});
}

// One look for every message, as in the draft: the edge in the full colour of its kind, no tint.
test('a message looks the same in a sheet as in a station', async ({ page }) => {
	const look = (text: string) =>
		page.getByText(text).evaluate((el) => {
			const { borderColor, backgroundColor, padding, borderRadius, fontSize, color } = getComputedStyle(el.closest('[data-art]')!);
			return { borderColor, backgroundColor, padding, borderRadius, fontSize, color };
		});
	const draft = { backgroundColor: 'rgba(0, 0, 0, 0)', padding: '10px 12px', borderRadius: '2px', fontSize: '14px', color: 'rgb(42, 49, 56)' };
	await openStation(page, 'teilen');
	expect(await look('Merkmale sind noch offen.')).toEqual({ ...draft, borderColor: 'rgb(125, 93, 16)' });
	await openApp(page);
	const chooser = page.waitForEvent('filechooser');
	await (await openNew(page)).getByRole('button', { name: 'Report-Datei laden' }).press('Enter');
	await (await chooser).setFiles({ name: 'r.coachreport.txt', mimeType: 'text/plain', buffer: Buffer.from('{}') });
	expect(await look('Das ist keine Report-Datei von Coachreport.')).toEqual({ ...draft, borderColor: 'rgb(179, 50, 63)' });
});

// Spec 2, 4.1: the levels are the same in both sets. The strip, the list and the traffic light show them side by side.
for (const colorScheme of ['light', 'dark'] as const) {
	test(`a level has the same colour wherever it shows, ${colorScheme}`, async ({ page }) => {
		await page.emulateMedia({ colorScheme });
		await openStation(page, 'bewerten', {
			video: 'hoch',
			over: { bewertungen: (['gruen', 'gelb', 'orange', 'rot'] as const).map((ampel, i) => ({ merkmal: `gb${i + 1}`, ampel, hinweis: '' })) }
		});
		const shown = (level: string) =>
			page.evaluate((level) => {
				const fields = [...document.querySelectorAll(`[data-s="${level}"]`)].filter((el) => el.checkVisibility());
				const looks = fields.map((el) => getComputedStyle(el.matches('button') ? el.firstElementChild! : el));
				return { colours: looks.map((s) => s.backgroundColor), edges: looks.map((s) => s.boxShadow).filter((s) => s !== 'none').length };
			}, level);
		const three = (colour: string) => [colour, colour, colour];
		expect(await shown('gruen')).toEqual({ colours: three('rgb(21, 127, 59)'), edges: 0 });
		// Only on a light ground does yellow need an edge; the traffic light has none.
		expect(await shown('gelb')).toEqual({ colours: three('rgb(255, 204, 0)'), edges: colorScheme === 'light' ? 2 : 0 });
		expect(await shown('orange')).toEqual({ colours: three('rgb(245, 130, 10)'), edges: 0 });
		expect(await shown('rot')).toEqual({ colours: three('rgb(208, 40, 28)'), edges: 0 });
	});
}

test('a choice in one window reaches the other', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	await a.evaluate((key) => localStorage.setItem(key, 'dunkel'), KEY);
	await expect.poll(() => background(b)).toBe(DARK);
	await a.evaluate((key) => localStorage.removeItem(key), KEY);
	await expect.poll(() => background(b)).toBe(LIGHT);
});

test('a choice that cannot be stored survives a change on the device, until the next load', async ({ page }) => {
	await page.addInitScript((key) => {
		const setItem = Storage.prototype.setItem;
		Storage.prototype.setItem = function (this: Storage, name: string, value: string) {
			if (name === key) throw new DOMException('full', 'QuotaExceededError');
			setItem.call(this, name, value);
		};
	}, KEY);
	await openApp(page);
	await (await openMenu(page)).getByRole('radio', { name: 'Dunkel' }).check();
	expect(await background(page)).toBe(DARK);
	for (const colorScheme of ['dark', 'light'] as const) {
		await page.emulateMedia({ colorScheme });
		await page.waitForFunction((dark) => matchMedia('(prefers-color-scheme: dark)').matches === dark, colorScheme === 'dark');
		expect(await background(page)).toBe(DARK);
		await expect(page.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
	}
	await page.reload();
	await openApp(page);
	expect(await background(page)).toBe(LIGHT);
});

test('the scheme chosen in the menu survives a reload and reaches a second window', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	const menu = await openMenu(a);
	await expect(menu.getByRole('radio')).toHaveCount(3);
	await expect(menu.getByRole('radio', { name: 'Gerät' })).toBeChecked();
	await menu.getByRole('radio', { name: 'Dunkel' }).check();
	expect(await background(a)).toBe(DARK);
	// The menu stays open, so the choice can be seen and changed.
	await expect(menu).toBeVisible();

	await expect.poll(() => background(b)).toBe(DARK);
	await expect(await chosen(b)).toHaveAccessibleName('Dunkel');

	await withoutApp(a);
	await a.reload();
	expect(await background(a)).toBe(DARK);
	await a.unroute('**/_app/**/*.js');
	await a.reload();
	await openApp(a);
	expect(await background(a)).toBe(DARK);
	await expect(await chosen(a)).toHaveAccessibleName('Dunkel');

	// Back to the device, with the keys: the other window follows, its open menu too.
	await a.getByRole('radio', { name: 'Dunkel' }).focus();
	await a.keyboard.press('ArrowRight');
	await expect(a.getByRole('radio', { name: 'Gerät' })).toBeChecked();
	expect(await a.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull();
	await expect.poll(() => background(b)).toBe(LIGHT);
	await expect(b.getByRole('radio', { name: 'Gerät' })).toBeChecked();
});

for (const [instance, url, colors] of [
	['a real instance', `http://localhost:${ECHT_PORT}/`, ['#ffffff', '#14181c']],
	['the test instance', '/', ['#14181c', '#14181c']]
] as const) {
	test(`theme-color of ${instance}, before the app runs and after`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: 'dark' });
		await withoutApp(page);
		await page.goto(url);
		expect(await themeColor(page)).toBe(colors[1]);

		await page.unroute('**/_app/**/*.js');
		await page.emulateMedia({ colorScheme: 'light' });
		await openApp(page, url);
		expect(await themeColor(page)).toBe(colors[0]);
		await page.emulateMedia({ colorScheme: 'dark' });
		await expect.poll(() => background(page)).toBe(DARK);
		expect(await themeColor(page)).toBe(colors[1]);
		expect(await page.locator('meta[name=theme-color]').count()).toBe(1);
	});
}

test('the band of the test instance is ink with white text in both schemes', async ({ page }) => {
	await openApp(page);
	const band = page.getByText('Testinstanz · Reports hier sind nur zum Ausprobieren');
	for (const [colorScheme, ground] of [['light', LIGHT], ['dark', DARK]] as const) {
		await page.emulateMedia({ colorScheme });
		await expect.poll(() => background(page)).toBe(ground);
		await expect(band).toHaveCSS('background-color', 'rgb(20, 24, 28)');
		await expect(band).toHaveCSS('color', 'rgb(255, 255, 255)');
	}
});
