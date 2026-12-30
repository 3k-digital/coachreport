import { expect, test, type Locator, type Page } from '@playwright/test';
import { FEEDBACK_SERVICE as SERVICE, multiTap, openApp, openMenu, openStation, REPORT_ID, settled, withFeedback } from './helpers.ts';

// Spec 11.1 (the five pages), 11.2 (feedback button), 6.9 and 18: „Ohne einen der drei Feedback-Werte erscheint
// kein Feedback-Knopf“ and „Mit offenem Report trägt keine ausgehende Anfrage die Kennung.“
// Both stand in the menu of the start page (spec 2, 5.2).

const SENTENCE = 'Gesendet werden dein Text, dein Name (falls du ihn einträgst), die Seite und die Version der App. Nichts aus deinen Reports, kein Video.';

/** Opens the sheet from the menu of the start page. */
async function openFeedback(page: Page): Promise<Locator> {
	await (await openMenu(page)).getByRole('button', { name: 'Feedback geben' }).click();
	const sheet = page.getByRole('dialog', { name: 'Feedback geben' });
	await expect(sheet).toBeVisible();
	return sheet;
}

test('the test instance has no feedback button and no feedback section in the privacy page', async ({ page }) => {
	await openApp(page);
	const menu = await openMenu(page);
	await expect(menu.getByRole('link', { name: 'Impressum' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Feedback geben', includeHidden: true })).toHaveCount(0);
	await menu.getByRole('link', { name: 'Datenschutz' }).click();
	await expect(page.getByRole('heading', { name: 'Datenschutz', level: 1 })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Feedback' })).toHaveCount(0);
});

test('right after an open report the feedback carries nothing of it (spec 6.9)', async ({ page }) => {
	await withFeedback(page);
	const urls: string[] = [];
	page.on('request', (r) => urls.push(r.url() + JSON.stringify(r.headers()) + (r.postData() ?? '')));
	const bodies: Record<string, unknown>[] = [];
	await page.route(SERVICE, async (route) => {
		bodies.push(route.request().postDataJSON());
		await route.fulfill({ status: 201, body: '' });
	});
	await openStation(page, 'bewerten');
	await page.getByRole('button', { name: 'Zur Startseite' }).click();
	const sheet = await openFeedback(page);
	await expect(sheet.getByText(SENTENCE)).toBeVisible();
	await expect(sheet.getByRole('link', { name: 'Datenschutzerklärung' })).toBeVisible();
	await sheet.getByLabel('Dein Feedback').fill('Gute App');
	await sheet.getByLabel('Name (freiwillig)').fill('Kim');
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('');

	expect(bodies).toEqual([{ message: 'Gute App', name: 'Kim', hp: '', source: 'coachreport', section: expect.stringMatching(/^coachreport \S+:\/$/) }]);
	expect(urls.some((u) => u.startsWith(SERVICE))).toBe(true);
	expect(urls.some((u) => u.includes(REPORT_ID))).toBe(false);
});

test('offline send keeps the text and says so', async ({ page, context }) => {
	await withFeedback(page);
	await openApp(page);
	await context.setOffline(true);
	const sheet = await openFeedback(page);
	await sheet.getByLabel('Dein Feedback').fill('Ohne Netz geschrieben');
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByText('Senden ging nicht, dein Text bleibt hier stehen. Bist du offline?')).toBeVisible();
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Ohne Netz geschrieben');
	// The text stays while the app is open: after closing the sheet, and (back online, as the pages load
	// their code from the network until the service worker of Task 26) after another page.
	await page.keyboard.press('Escape');
	await openFeedback(page);
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Ohne Netz geschrieben');
	await page.keyboard.press('Escape');
	await context.setOffline(false);
	await (await openMenu(page)).getByRole('link', { name: 'Impressum' }).click();
	await page.getByRole('button', { name: 'Zurück' }).click();
	await openFeedback(page);
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Ohne Netz geschrieben');
	// And after a reload, until it is sent.
	await page.reload();
	await openFeedback(page);
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Ohne Netz geschrieben');
	await page.route(SERVICE, (route) => route.fulfill({ status: 201, body: '' }));
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	await page.reload();
	await openFeedback(page);
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('');
});

test('a connection that breaks while sending: nobody knows whether the text arrived, and the sheet says so', async ({ page }) => {
	await withFeedback(page);
	await page.route(SERVICE, (route) => route.abort('connectionreset'));
	await openApp(page);
	const sheet = await openFeedback(page);
	await sheet.getByLabel('Dein Feedback').fill('Gute App');
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByText('Unklar, ob dein Feedback angekommen ist')).toBeVisible();
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Gute App');
	await expect(sheet.getByRole('button', { name: 'Noch einmal senden' })).toBeEnabled();

	// It stays so when the sheet opens again, and after a reload.
	await page.keyboard.press('Escape');
	await openFeedback(page);
	await expect(sheet.getByText('Unklar, ob dein Feedback angekommen ist')).toBeVisible();
	await page.reload();
	await openFeedback(page);
	await expect(sheet.getByRole('button', { name: 'Noch einmal senden' })).toBeEnabled();
	await page.unroute(SERVICE);
	await page.route(SERVICE, (route) => route.fulfill({ status: 201, body: '' }));
	await sheet.getByRole('button', { name: 'Noch einmal senden' }).click();
	await expect(sheet.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	await sheet.getByLabel('Dein Feedback').fill('Ein neues');
	await expect(sheet.getByRole('button', { name: 'Senden', exact: true })).toBeEnabled();
	await expect(sheet.getByText('Unklar')).toHaveCount(0);
});

test('a window that closes while sending leaves the text as one that may have arrived', async ({ page }) => {
	await withFeedback(page);
	await page.route(SERVICE, () => {});
	await openApp(page);
	let sheet = await openFeedback(page);
	await sheet.getByLabel('Dein Feedback').fill('Gute App');
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByRole('button', { name: 'Wird gesendet' })).toBeVisible();
	await page.reload();
	sheet = await openFeedback(page);
	await expect(sheet.getByText('Unklar, ob dein Feedback angekommen ist')).toBeVisible();
});

test('two windows share one draft: sending one text never takes the other away', async ({ page, context }) => {
	await withFeedback(page);
	const other = await context.newPage();
	await withFeedback(other);
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(SERVICE, async (route) => {
		await held;
		await route.fulfill({ status: 201, body: '' });
	});
	await openApp(page);
	await openApp(other);
	const [here, there] = [await openFeedback(page), await openFeedback(other)];
	await here.getByLabel('Dein Feedback').fill('kurz');
	await expect(there.getByLabel('Dein Feedback')).toHaveValue('kurz');
	await here.getByRole('button', { name: 'Senden' }).click();
	await there.getByLabel('Dein Feedback').fill('ein langer Text aus dem anderen Fenster');
	release();
	await expect(here.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	await expect(here.getByLabel('Dein Feedback')).toHaveValue('ein langer Text aus dem anderen Fenster');
	await other.reload();
	await expect((await openFeedback(other)).getByLabel('Dein Feedback')).toHaveValue('ein langer Text aus dem anderen Fenster');
});

test.describe('with a finger', () => {
	test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });

	test('a double tap on "Feedback geben" opens the sheet, not the keyboard for the field that comes up there', async ({ page }) => {
		await withFeedback(page);
		// Without the switch for it in the menu the row lies where the field comes up.
		await page.addInitScript(() => delete (Navigator.prototype as { vibrate?: unknown }).vibrate);
		await openApp(page);
		const row = (await openMenu(page)).getByRole('button', { name: 'Feedback geben' });
		await settled(page);
		const { x, y, height } = (await row.boundingBox())!;
		const place = [x + 60, y + height / 2] as const;
		await multiTap(page, ...place, 150, { finger: true });
		const fields = page.getByRole('dialog', { name: 'Feedback geben' }).getByRole('textbox');
		await page.waitForTimeout(300);
		const n = await fields.evaluateAll((all, [x, y]) => all.indexOf(document.elementFromPoint(x, y) as HTMLElement), place);
		expect(n).toBeGreaterThanOrEqual(0);
		await expect(fields.nth(n)).not.toBeFocused();
		// A tap of its own does.
		await page.waitForTimeout(200);
		await page.touchscreen.tap(...place);
		await expect(fields.nth(n)).toBeFocused();
	});
});

test('Senden waits for a text, and the button says so', async ({ page }) => {
	await withFeedback(page);
	await page.route(SERVICE, (route) => route.fulfill({ status: 201, body: '' }));
	await openApp(page);
	const sheet = await openFeedback(page);
	const missing = sheet.getByRole('button', { name: 'Dein Feedback fehlt noch' });
	const send = sheet.getByRole('button', { name: 'Senden' });
	await expect(missing).toBeDisabled();
	await sheet.getByLabel('Dein Feedback').fill('   ');
	await expect(missing).toBeDisabled();
	await sheet.getByLabel('Dein Feedback').fill('Gute App');
	await send.click();
	// Right after that nothing is missing.
	await expect(sheet.getByRole('button', { name: 'Gesendet', exact: true })).toBeDisabled();
	await sheet.getByLabel('Dein Feedback').fill('Noch etwas');
	await expect(send).toBeEnabled();
	await sheet.getByLabel('Dein Feedback').fill('');
	await expect(missing).toBeDisabled();
});

test('what is written while the text is on its way stays', async ({ page }) => {
	await withFeedback(page);
	let release = () => {};
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(SERVICE, async (route) => {
		await held;
		await route.fulfill({ status: 201, body: '' });
	});
	await openApp(page);
	const sheet = await openFeedback(page);
	await sheet.getByLabel('Dein Feedback').fill('Gute App');
	await sheet.getByRole('button', { name: 'Senden' }).click();
	await expect(sheet.getByRole('button', { name: 'Wird gesendet' })).toBeVisible();
	await sheet.getByLabel('Dein Feedback').fill('Gute App. Noch etwas');
	release();
	await expect(sheet.getByText('Danke, dein Feedback ist angekommen.')).toBeVisible();
	await expect(sheet.getByRole('button', { name: 'Senden', exact: true })).toBeEnabled();
	await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Gute App. Noch etwas');
});

const PHONE = { width: 360, height: 680 };
const PC = { width: 1440, height: 810 };
for (const [way, from, to] of [['from the phone to the PC', PHONE, PC], ['from the PC to the phone', PC, PHONE]] as const) {
	for (const [answer, status, text] of [['the thanks', 201, 'Danke, dein Feedback ist angekommen.'], ['the error', 500, 'Senden ging nicht, dein Text bleibt hier stehen. Bist du offline?']] as const) {
		test(`a change of the layout while sending keeps the text, the state and ${answer} (${way})`, async ({ page }) => {
			await withFeedback(page);
			let release = () => {};
			const held = new Promise<void>((resolve) => (release = resolve));
			await page.route(SERVICE, async (route) => {
				await held;
				await route.fulfill({ status, body: '' });
			});
			await page.setViewportSize(from);
			await openApp(page);
			const sheet = await openFeedback(page);
			await sheet.getByLabel('Dein Feedback').fill('Gute App');
			await sheet.getByLabel('Name (freiwillig)').fill('Kim');
			await sheet.getByRole('button', { name: 'Senden' }).click();
			await expect(sheet.getByRole('button', { name: 'Wird gesendet' })).toBeVisible();

			await page.setViewportSize(to);
			await expect.poll(() => page.locator('.app').getAttribute('data-layout')).toBe(to === PC ? 'breit' : 'handy');
			await expect(sheet.getByRole('button', { name: 'Wird gesendet' })).toBeVisible();
			await expect(sheet.getByLabel('Dein Feedback')).toHaveValue('Gute App');
			// The sheet still works, so no way closes it.
			await page.keyboard.press('Escape');
			await expect(sheet).toBeVisible();

			release();
			await expect(sheet.getByText(text)).toBeVisible();
			await expect(sheet.getByLabel('Dein Feedback')).toHaveValue(status === 201 ? '' : 'Gute App');
			await expect(sheet.getByRole('button', { name: status === 201 ? 'Gesendet' : 'Senden', exact: true })).toBeVisible();
		});
	}
}

test('with feedback the privacy page has the feedback section', async ({ page }) => {
	await withFeedback(page);
	await openApp(page, '/datenschutz');
	await expect(page.getByRole('heading', { name: 'Feedback' })).toBeVisible();
	await expect(page.getByText('zwölf Monate nach Eingang')).toBeVisible();
});

test('the links of the menu lead to the legal pages and back', async ({ page }) => {
	await openApp(page);
	await (await openMenu(page)).getByRole('link', { name: 'Impressum' }).click();
	await expect(page.getByRole('heading', { name: 'Impressum', level: 1 })).toBeVisible();
	await expect(page.getByText('Test-Betreiber')).toBeVisible();
	await page.getByRole('button', { name: 'Zurück' }).click();
	await expect(page).toHaveURL('/');

	await (await openMenu(page)).getByRole('link', { name: 'Über', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Über', level: 1 })).toBeVisible();
	await expect(page.getByText(/Katalog Merkmale hochwertiger Kurven, Version \d+/)).toBeVisible();
	await expect(page.getByRole('link', { name: 'Beruht auf Coachreport' })).toBeVisible();
	await page.getByRole('link', { name: 'Drittlizenzen' }).click();
	await expect(page.getByRole('heading', { name: 'Drittlizenzen', level: 1 })).toBeVisible();
	await expect(page.getByRole('heading', { name: /^jspdf / })).toBeVisible();
	for (const font of ['Bricolage Grotesque', 'Hanken Grotesk', 'JetBrains Mono']) {
		await expect(page.getByRole('heading', { name: new RegExp(`^${font} `) })).toBeVisible();
	}
	await page.getByRole('button', { name: 'Zurück' }).click();
	await page.getByRole('link', { name: 'Zusatzerlaubnis' }).first().click();
	await expect(page.getByRole('heading', { name: 'Zusatzerlaubnis', level: 1 })).toBeVisible();
	await expect(page.getByText('Gewährleistung und Haftung richten sich nach den Lizenzen.')).toBeVisible();
});

test('a legal page opened directly goes back to the overview', async ({ page }) => {
	await openApp(page, '/ueber');
	await page.getByRole('button', { name: 'Zurück' }).click();
	await expect(page).toHaveURL(/\/$/);
});
