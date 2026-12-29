import { expect, test, type Locator, type Page } from '@playwright/test';
import { openApp, openInstall, openMenu, persistNo, withoutWebInstall } from './helpers.ts';

// Spec 9.1 (iPhone and iPad), 9.2 (the install page), 9.3 (Android and PC) and 4.7 (the storage hint), both in the
// sheet „Installieren“ of the menu (spec 2, 5.2), 11.1 and 11.2 (legal pages and feedback on the install page), 6.7
// and 8.3 (no loading on the install page).

const ID = '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b';
const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.7339.101 Mobile/15E148 Safari/604.1';
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const NAME = 'Coachreport Test-Build';
const ADRESSE = 'https://example.invalid';
const HINT = 'Der Browser kann Reports bei Platzmangel löschen.';
const INSTALL_TITLE = 'Erst installieren, dann bewerten';
const REFUSED = 'Der Browser lässt die App von hier aus nicht installieren. Über das Menü des Browsers geht es meist trotzdem.';

/** The web app on the home screen: Safari's `navigator.standalone`. */
async function asWebApp(page: Page): Promise<void> {
	await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'standalone', { configurable: true, get: () => true }));
}

/** An iPad in Safari reports itself as a Mac; touch points tell it apart (spec 9.1). */
async function withTouchPoints(page: Page, n: number): Promise<void> {
	await page.addInitScript((n) => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { configurable: true, get: () => n }), n);
}

/** The menu has no way to install, and nothing else on the page has one. */
async function expectNoInstall(page: Page): Promise<void> {
	const menu = await openMenu(page);
	await expect(menu.getByRole('link', { name: 'Impressum' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Installieren', includeHidden: true })).toHaveCount(0);
}

async function seed(page: Page): Promise<void> {
	await page.evaluate(async (id) => {
		const c = window.__coachreport;
		const db = await c.db();
		const katalog = structuredClone(c.catalog);
		const auswahl = katalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => m.id);
		await c.createIfAbsent(db, { ...c.testRecord(id, { katalog, disziplin: 'Ski' }), fahrerin: 'Mara K.', auswahl, bewertungen: [] }, []);
	}, ID);
}

const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));

test.describe('iPhone in the tab (spec 9.1, 9.2)', () => {
	test.use({ userAgent: IPHONE_SAFARI, viewport: { width: 375, height: 812 } });

	test('iPhone tab shows only the install page', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Aus einer Fahrt wird ein Report' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: /Neuer Report/ })).toHaveCount(0);

		// A report address lands on the install page too, without opening anything.
		await page.goto(`/report#${ID}`);
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		await page.goto(`/report/bewerten#${ID}`);
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		// No database: the tab keeps no reports.
		expect(await databases(page)).toEqual([]);
	});

	test('the page says why, the first start needs the network, and the Safari steps with the share symbol', async ({ page }) => {
		await page.goto('/');
		const main = page.getByRole('main');
		await expect(main).toContainText('Auf dem iPhone bleiben Reports nur in der installierten Web-App erhalten');
		await expect(main).toContainText('braucht Netz');
		const steps = page.getByRole('list', { name: 'Schritte' });
		await expect(steps).toContainText('Teilen, bei kompakter Leiste vorher ‚…‘');
		await expect(steps).toContainText('Zu Home-Bildschirm hinzufügen');
		await expect(steps).toContainText('Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an.');
		await expect(steps).toContainText('Hinzufügen');
		await expect(steps.locator('svg.icon')).toHaveCount(1);
		await expect(steps).not.toContainText('Zum Startbildschirm');
		await expect(page.getByText('Kein ‚Zum Home-Bildschirm‘ im Menü? Dann läuft die Seite in einer anderen App. Öffne sie in Safari.')).toBeVisible();
	});

	test('„Adresse kopieren“ copies only the address of the instance', async ({ page, context }) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await page.goto(`/report#${ID}`);
		await page.getByRole('button', { name: 'Adresse kopieren' }).click();
		await expect(page.getByRole('status')).toContainText('kopiert');
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(ADRESSE);
	});

	test('the footer has all five legal pages and feedback; a legal page opens', async ({ page }) => {
		await page.addInitScript(() => {
			sessionStorage.setItem('coachreport-test-hooks', JSON.stringify({ feedback: { url: 'https://feedback.example.invalid/x', key: 'k', ziel: 'z' } }));
		});
		await page.goto('/');
		const links = page.getByRole('navigation', { name: 'Rechtliches' }).getByRole('link');
		await expect(links).toHaveText(['Impressum', 'Datenschutz', 'Über', 'Drittlizenzen', 'Zusatzerlaubnis']);
		await expect(page.getByRole('button', { name: 'Feedback geben' })).toBeVisible();
		await links.filter({ hasText: 'Zusatzerlaubnis' }).click();
		await expect(page.getByRole('heading', { name: 'Zusatzerlaubnis' })).toBeVisible();
		await page.getByRole('button', { name: 'Zurück' }).click();
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
	});

	test('install page has no report file loading', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Report-Datei laden' })).toHaveCount(0);
		await expect(page.locator('input[type=file]')).toHaveCount(0);
		// A dropped file is taken (the browser does not open it), but nothing shows and nothing loads.
		const fire = (type: string) =>
			page.evaluate((type) => {
				const w = window as unknown as { __dt?: DataTransfer };
				if (!w.__dt) {
					w.__dt = new DataTransfer();
					w.__dt.items.add(new File(['{}'], 'mara.coachreport.txt', { type: 'text/plain' }));
				}
				const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: w.__dt });
				document.body.dispatchEvent(event);
				return event.defaultPrevented;
			}, type);
		await fire('dragenter');
		await fire('dragover');
		await expect(page.getByText(/ablegen/)).toHaveCount(0);
		expect(await fire('drop')).toBe(true);
		await expect(page.getByText(/ablegen/)).toHaveCount(0);
		await expect(page.getByRole('alert')).toHaveCount(0);
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		expect(await databases(page)).toEqual([]);
	});
});

test.describe('Chrome on the iPhone (spec 9.2)', () => {
	test.use({ userAgent: IPHONE_CHROME, viewport: { width: 375, height: 812 } });

	test('gets the Chrome path', async ({ page }) => {
		await page.goto('/');
		const steps = page.getByRole('list', { name: 'Schritte' });
		await expect(steps).toContainText('rechts in der Adressleiste');
		await expect(steps).toContainText('Zum Startbildschirm hinzufügen');
		await expect(steps).not.toContainText('Zu Home-Bildschirm hinzufügen');
	});
});

test.describe('iPad (spec 9.1)', () => {
	test.use({ userAgent: MAC_SAFARI });

	test('an iPad reporting as Mac gets the install page', async ({ page }) => {
		await withTouchPoints(page, 5);
		await page.goto('/');
		await expect(page.getByRole('heading', { name: INSTALL_TITLE })).toBeVisible();
		await expect(page.getByRole('main')).toContainText('Auf dem iPad bleiben Reports');
	});
});

test.describe('the iPhone web app (spec 9.1)', () => {
	test.use({ userAgent: IPHONE_SAFARI, viewport: { width: 375, height: 812 } });

	test('shows the start page with the sentence below the header and no install button or storage hint', async ({ page }) => {
		await asWebApp(page);
		await persistNo(page);
		await openApp(page);
		await seed(page);
		await page.reload();
		await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
		const sentence = page.getByText(`Wer ${NAME} vom Home-Bildschirm entfernt, löscht alle Reports.`);
		await expect(sentence).toBeVisible();
		const header = (await page.getByRole('banner').boundingBox())!;
		expect((await sentence.boundingBox())!.y).toBeCloseTo(header.y + header.height, 0);
		await expectNoInstall(page);
		await expect(page.getByText(HINT)).toHaveCount(0);
	});
});

test.describe('Android (spec 9.3, 4.7)', () => {
	test.use({ userAgent: ANDROID_CHROME });

	test('beforeinstallprompt brings the quiet button „Installieren“ beside the storage sentence', async ({ page }) => {
		await withoutWebInstall(page);
		await persistNo(page);
		await openApp(page);
		await seed(page);
		await page.reload();
		await page.waitForFunction(() => window.__coachreport !== undefined);
		const sheet = await openInstall(page);
		await expect(sheet.getByText(HINT)).toBeVisible();
		const button = sheet.getByRole('button', { name: 'Installieren' });
		await expect(button).toHaveCount(0);

		await page.evaluate(() => {
			const w = window as unknown as { __prompted: number };
			w.__prompted = 0;
			const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
				prompt: async () => void w.__prompted++,
				userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' })
			});
			dispatchEvent(event);
		});
		await expect(button).toBeVisible();
		await expect(page.getByText(`Wer ${NAME} vom Home-Bildschirm entfernt`)).toHaveCount(0);
		await button.click();
		expect(await page.evaluate(() => (window as unknown as { __prompted: number }).__prompted)).toBe(1);
		await page.evaluate(() => dispatchEvent(new Event('appinstalled')));
		await expect(button).toHaveCount(0);
	});

	test('a prompt of the browser that was dismissed leaves no empty sheet', async ({ page }) => {
		await withoutWebInstall(page);
		await openApp(page);
		await page.evaluate(() => {
			const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
				prompt: async () => {},
				userChoice: Promise.resolve({ outcome: 'dismissed', platform: '' })
			});
			dispatchEvent(event);
		});
		const sheet = await openInstall(page);
		// The browser keeps the reports, so the sheet says what installing is good for.
		await expect(sheet).toContainText(`Installiert startet ${NAME} ohne Browserleiste und auch ohne Netz.`);
		await expect(sheet.getByText(HINT)).toHaveCount(0);
		await sheet.getByRole('button', { name: 'Installieren' }).click();
		// One event allows one prompt: nothing is left to offer until the browser sends the next.
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Menü' })).toBeFocused();
		await expectNoInstall(page);
	});

	test('the installed app shows no button', async ({ page }) => {
		await page.addInitScript(() => {
			const real = window.matchMedia.bind(window);
			window.matchMedia = (q: string) => (q.includes('display-mode: standalone') ? ({ matches: true, media: q } as MediaQueryList) : real(q));
		});
		await openApp(page);
		await page.evaluate(() => dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'accepted' }) })));
		await expect(page.getByRole('heading', { name: 'Aus einer Fahrt wird ein Report' })).toBeVisible();
		await expectNoInstall(page);
	});
});

test.describe('the PC (spec 9.3)', () => {
	test('navigator.install brings the button; installing takes it away', async ({ page }) => {
		await page.addInitScript(() => {
			const w = window as unknown as { __installs: number };
			w.__installs = 0;
			Object.defineProperty(Navigator.prototype, 'install', { configurable: true, value: async () => (w.__installs++, { manifestId: '/' }) });
		});
		await openApp(page);
		await (await openInstall(page)).getByRole('button', { name: 'Installieren' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await page.evaluate(() => (window as unknown as { __installs: number }).__installs)).toBe(1);
		await expectNoInstall(page);
	});

	test('while the browser installs the button says so', async ({ page }) => {
		await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'install', { configurable: true, value: () => new Promise(() => {}) }));
		await openApp(page);
		const sheet = await openInstall(page);
		await sheet.getByRole('button', { name: 'Installieren' }).press('Enter');
		await expect(sheet.getByRole('button', { name: 'Wird installiert' })).toBeVisible();
	});

	test('a browser that refuses installing: the button gives way to a sentence (ticket 97)', async ({ page }) => {
		await page.addInitScript(() => {
			Object.defineProperty(Navigator.prototype, 'install', {
				configurable: true,
				value: async () => {
					throw new DOMException('The data provided does not meet requirements.', 'DataError');
				}
			});
		});
		await openApp(page);
		const sheet = await openInstall(page);
		const button = sheet.getByRole('button', { name: 'Installieren' });
		await button.click();
		await expect(button).toHaveCount(0);
		await expect(sheet.getByText(REFUSED)).toBeVisible();
	});

	test('a cancel keeps the button, without the sentence', async ({ page }) => {
		await page.addInitScript(() => {
			Object.defineProperty(Navigator.prototype, 'install', {
				configurable: true,
				value: async () => {
					throw new DOMException('dismissed', 'AbortError');
				}
			});
		});
		await openApp(page);
		const button = (await openInstall(page)).getByRole('button', { name: 'Installieren' });
		await button.click();
		await expect(button).toBeEnabled();
		await expect(page.getByText(REFUSED)).toHaveCount(0);
	});

	test('a browser without installing shows no button', async ({ page }) => {
		await withoutWebInstall(page);
		await openApp(page);
		await expect(page.getByRole('heading', { name: 'Aus einer Fahrt wird ein Report' })).toBeVisible();
		await expectNoInstall(page);
	});
});

const SEVEN_DAYS = 'Safari kann die Daten dieser Seite löschen, wenn du sie sieben Tage lang nicht nutzt, in denen Safari in Gebrauch war; „Zum Dock hinzufügen“ schützt davor.';

test.describe('Safari on the Mac (spec 9.3)', () => {
	test.use({ userAgent: MAC_SAFARI });

	test('works in the tab, and the storage hint names the seven days', async ({ page }) => {
		await persistNo(page);
		await openApp(page);
		await seed(page);
		await page.reload();
		await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
		const hint = (await openInstall(page)).getByText(HINT);
		await expect(hint).toBeVisible();
		await expect(hint).toContainText(SEVEN_DAYS);
	});
});

test('Chrome on the PC has no sentence about seven days', async ({ page }) => {
	await persistNo(page);
	await openApp(page);
	await seed(page);
	await page.reload();
	const hint = (await openInstall(page)).getByText(HINT);
	await expect(hint).toBeVisible();
	await expect(hint).not.toContainText('sieben Tage');
});
