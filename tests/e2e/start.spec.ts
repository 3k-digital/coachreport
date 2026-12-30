import { expect, test, type Locator, type Page } from '@playwright/test';
import { openContent, openApp, openInstall, openMenu, persistNo, seedReport, settled, withFeedback, withoutWebInstall, type Seed } from './helpers.ts';

// Spec 2, 5.1, 5.2 and 11.2: the start page, thumb first on the phone, one panel on the PC, and its menu. The sheet
// „Speicher“, other windows and running copies are in overview.spec.ts, what a browser offers for installing in
// install.spec.ts.

const PHONE = { width: 360, height: 680 };
const PC = { width: 1440, height: 810 };
const EMPTY = 'Aus einer Fahrt wird ein Report';

type Over = NonNullable<Seed['over']>;

/** Stores the reports and opens the start page again; `geaendert` falls by an hour from the first to the last. */
async function start(page: Page, seeds: (Seed & { id: string })[]): Promise<void> {
	await openApp(page);
	for (const [i, s] of seeds.entries()) {
		const geaendert = new Date(Date.UTC(2026, 11, 14, 20 - i)).toISOString();
		await seedReport(page, { ...s, over: { datum: '2026-12-14', geaendert, ...s.over } });
	}
	await page.reload();
	await openApp(page);
}

const many = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, over: { fahrerin: `Person ${i + 1}` } }));

/** Gives the report a video that says it is `groesse` bytes large; the file behind it is small. */
async function claimVideo(page: Page, id: string, groesse: number): Promise<void> {
	await page.evaluate(
		async ({ id, groesse }) => {
			const c = window.__coachreport;
			const name = await c.writeVideo(id, new File([new Uint8Array(2000)], 'IMG_1.MOV'), () => {}, new AbortController().signal);
			await c.setVideoRef(await c.db(), id, name, { dateiname: 'IMG_1.MOV', groesse, dauer: 21 });
		},
		{ id, groesse }
	);
}

/** Every Ski feature, in the order of the catalog. */
const skiFeatures = (page: Page) =>
	page.evaluate(() => window.__coachreport.catalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => m.id));

const rated = (ids: string[]): Over['bewertungen'] => ids.map((merkmal) => ({ merkmal, ampel: 'gelb', hinweis: '' }));

const card = (page: Page) => page.getByRole('link', { name: /^Weiter bei / });
const newReport = (page: Page) => page.getByRole('button', { name: 'Neuer Report' });
const list = (page: Page) => page.getByRole('list', { name: 'Reports' });
const rows = (page: Page) => list(page).getByRole('link');

const boxOf = async (l: Locator) => (await l.boundingBox())!;
const bottom = (b: { y: number; height: number }) => b.y + b.height;

/** How many lines the text takes. */
const lines = (l: Locator) => l.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));

test.describe('on the phone', () => {
	test.use({ viewport: PHONE });

	test('phone: "Neuer Report" lies at the bottom, "Weiter bei" above it, the rest rolls', async ({ page }) => {
		await start(page, many(12));
		await expect(rows(page)).toHaveCount(11);
		const inPlace = async () => {
			const [main, last] = [await boxOf(newReport(page)), await boxOf(card(page))];
			expect(bottom(main)).toBeLessThanOrEqual(PHONE.height);
			expect(bottom(main)).toBeGreaterThan(PHONE.height - 24);
			expect(main.height).toBeGreaterThanOrEqual(44);
			expect(last.height).toBeGreaterThanOrEqual(44);
			expect(last.y).toBeGreaterThan(0);
			expect(bottom(last)).toBeLessThanOrEqual(main.y);
			return [main, last];
		};
		const before = await inPlace();
		await rows(page).last().scrollIntoViewIfNeeded();
		expect(await inPlace()).toEqual(before);
		// The end of the list is above the card, not under it.
		await expect(rows(page).last()).toBeInViewport({ ratio: 1 });
		expect(bottom(await boxOf(rows(page).last()))).toBeLessThanOrEqual(before[1].y);
	});

	test('few reports lie at the bottom, next to "Weiter bei"', async ({ page }) => {
		await start(page, many(2));
		expect(Math.abs(bottom(await boxOf(rows(page).last())) - (await boxOf(card(page))).y)).toBeLessThanOrEqual(1);
	});

	test('"Weiter bei Mara K." shows the report changed last, the list the others, newest first', async ({ page }) => {
		const names = { alt: 'Elif S.', neu: 'Mara K.', mitte: 'Jonas T.' };
		const at = { alt: '2026-12-09T10:00:00.000Z', neu: '2026-12-14T10:00:00.000Z', mitte: '2026-12-12T10:00:00.000Z' };
		await start(
			page,
			(['alt', 'neu', 'mitte'] as const).map((id) => ({ id, over: { fahrerin: names[id], geaendert: at[id], bewertungen: id === 'neu' ? rated(['gb1', 'gb2']) : [] } }))
		);
		await expect(card(page)).toHaveCount(1);
		await expect(card(page)).toContainText('Weiter bei Mara K.');
		await expect(card(page)).toContainText('Kurzschwung im Steilhang');
		await expect(card(page)).toContainText('2 von 17 bewertet');
		await expect(rows(page)).toHaveCount(2);
		await expect(rows(page).nth(0)).toContainText('Jonas T.');
		await expect(rows(page).nth(1)).toContainText('Elif S.');
	});

	test('"Weiter bei" follows a change made in another window', async ({ page, context }) => {
		await start(page, many(3));
		await expect(card(page)).toContainText('Weiter bei Person 1');
		const other = await context.newPage();
		await openApp(other);
		await other.evaluate(async () => {
			const c = window.__coachreport;
			const session = await c.ReportSession.open(await c.db(), 'r3');
			session.edit('fahrerin', 'Jonas T.');
			await session.flush();
		});
		await expect(card(page)).toContainText('Weiter bei Jonas T.');
		await expect(card(page)).toHaveAttribute('href', '/report/bewerten#r3');
		await expect(rows(page)).toHaveCount(2);
		await expect(rows(page).nth(0)).toContainText('Person 1');
		await expect(rows(page).nth(1)).toContainText('Person 2');
	});

	test('"Weiter bei" names the catalog of the report where it differs (spec 1, 3.2)', async ({ page }) => {
		await start(page, many(1));
		await expect(card(page)).toBeVisible();
		await expect(card(page)).not.toContainText('Katalog');
		const other = await page.evaluate(() => ({ ...structuredClone(window.__coachreport.catalog), name: 'Test', version: 1 }));
		await seedReport(page, { id: 'neu', over: { katalog: other, geaendert: '2026-12-15T10:00:00.000Z' } });
		await page.reload();
		await expect(card(page)).toContainText('Weiter bei Mara K.');
		for (const size of [PHONE, PC]) {
			await page.setViewportSize(size);
			await expect(card(page).getByText('Katalog „Test“, Version 1', { exact: true })).toBeInViewport({ ratio: 1 });
		}
	});

	test('a row shows rider, date with task or discipline, the strip and "11 von 17"', async ({ page }) => {
		await openApp(page);
		const features = await skiFeatures(page);
		const other = await page.evaluate(() => ({ ...structuredClone(window.__coachreport.catalog), name: 'Test', version: 1 }));
		await start(page, [
			{ id: 'neu' },
			{ id: 'video', over: { fahrerin: 'Jonas T.', bewertungen: rated(features.slice(0, 11)) } },
			{ id: 'fehlt', fehlt: true, over: { fahrerin: 'Elif S.', katalog: other } },
			{ id: 'ohne', over: { fahrerin: 'Tarek W.', fahraufgabe: '', disziplin: 'Snowboard' } }
		]);
		await claimVideo(page, 'video', 413_000_000);
		await page.reload();

		const row = rows(page).filter({ hasText: 'Jonas T.' });
		await expect(row).toContainText('14.12. · Kurzschwung im Steilhang');
		await expect(row).toContainText('11 von 17 Merkmalen bewertet');
		await expect(row.locator('[data-s="gelb"]')).toHaveCount(11);
		// One line below the name: storage, catalog and discipline stand in the report.
		await expect(row).not.toContainText('Ski alpin');
		await expect(rows(page).filter({ hasText: 'Tarek W.' })).toContainText('14.12. · Snowboard');
		const { height } = await boxOf(rows(page).filter({ hasText: 'Tarek W.' }));
		expect(height).toBeGreaterThanOrEqual(60);
		expect(height).toBeLessThanOrEqual(62);
		// Only the report with another catalog names it (spec 1, 3.2), in its content sheet.
		await expect(rows(page).filter({ hasText: 'Elif S.' })).not.toContainText('Katalog');
		await rows(page).filter({ hasText: 'Elif S.' }).press('Enter');
		await openContent(page);
		await expect(page.getByRole('dialog').getByText('Katalog „Test“, Version 1')).toHaveCount(1);
	});

	test('a tap leads to the first open feature, to the faults, or to sharing (spec 5.1)', async ({ page }) => {
		await openApp(page);
		const features = await skiFeatures(page);
		await start(page, [
			{ id: 'offen', over: { fahrerin: 'Elif S.', bewertungen: rated(['gb1', 'gb2']) } },
			{ id: 'bewertet', over: { fahrerin: 'Jonas T.', bewertungen: rated(features) } },
			{ id: 'fertig', over: { fahrerin: 'Tarek W.', bewertungen: rated(features), rangfolge: ['gb2'] } }
		]);
		await expect(card(page)).toHaveAttribute('href', '/report/bewerten#offen');

		await rows(page).filter({ hasText: 'Jonas T.' }).click();
		await expect(page).toHaveURL('/report/fazit#bewertet');
		await page.goBack();
		await rows(page).filter({ hasText: 'Tarek W.' }).click();
		await expect(page).toHaveURL('/report/teilen#fertig');
		await page.goBack();
		await card(page).click();
		await expect(page).toHaveURL('/report/bewerten#offen');
		await expect(page.getByRole('region', { name: 'Merkmal 3 von 17', exact: true })).toBeVisible();
		// The entry knows the start page below it (spec 8.4).
		await page.evaluate(() => window.__coachreport.nav.goStart());
		await expect(card(page)).toBeVisible();
		await page.goForward();
		await expect(page).toHaveURL('/report/bewerten#offen');
	});

	test('a double click on a report leaves one entry in the history', async ({ page }) => {
		await start(page, many(2));
		await rows(page).first().dblclick();
		await expect(page).toHaveURL('/report/bewerten#r2');
		// Both clicks have done what they do before Back.
		await page.evaluate(() => window.__coachreport.nav.go('/ueber'));
		await expect(page).toHaveURL('/ueber');
		await page.goBack();
		await expect(page).toHaveURL('/report/bewerten#r2');
		await page.goBack();
		await expect(page).toHaveURL('/');
	});

	test('without a report: three lines and the sentence about the videos', async ({ page }) => {
		await openApp(page);
		await expect(page.getByRole('heading', { name: EMPTY })).toBeVisible();
		await expect(page.getByRole('list').filter({ hasText: 'PDF' }).getByRole('listitem')).toHaveText([
			'Video der Fahrt wählen',
			'Merkmale mit der Ampel bewerten',
			'Als PDF weitergeben'
		]);
		await expect(page.getByText('Videos bleiben auf diesem Gerät, ohne Konto und ohne Server.', { exact: true })).toBeVisible();
		await expect(newReport(page)).toBeInViewport({ ratio: 1 });
		await expect(card(page)).toHaveCount(0);
		await expect(page.getByRole('button', { name: /belegt/ })).toHaveCount(0);

		await page.setViewportSize(PC);
		await expect(page.getByRole('heading', { name: EMPTY })).toBeVisible();
		await expect(newReport(page)).toHaveCount(1);
		await expect(page.getByText('Fahrer*in, Fahraufgabe')).toHaveCount(0);
	});

	test('a name of 80 characters without a space breaks and is never cut, without one it says "Ohne Namen"', async ({ page }) => {
		const name = (c: string) => c.repeat(80);
		await start(page, [
			{ id: 'karte', over: { fahrerin: name('W') } },
			{ id: 'zeile', over: { fahrerin: name('M'), fahraufgabe: name('m') } },
			{ id: 'ohne', over: { fahrerin: '' } }
		]);
		for (const width of [320, 360]) {
			await page.setViewportSize({ width, height: 680 });
			const nameless = rows(page).nth(1).getByText('Ohne Namen', { exact: true });
			await expect(nameless).toBeVisible();
			for (const text of [card(page).getByText(`Weiter bei ${name('W')}`), rows(page).nth(0).getByText(name('M'), { exact: true }), nameless]) {
				expect(await text.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).textOverflow !== 'ellipsis')).toBe(true);
			}
			for (const text of [nameless]) {
				expect(await lines(text)).toBe(1);
			}
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
			// The list has a scroller of its own, which the document does not see.
			expect(await page.evaluate(() => [...document.querySelectorAll('main, main *')].filter((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflowX === 'auto').length)).toBe(0);
		}
	});

	test('a waiting version shows below the header, with "Jetzt aktualisieren"', async ({ page }) => {
		// The service worker is blocked here (playwright.config.ts); this registration has a version that waits.
		await page.addInitScript(() => {
			const w = window as unknown as { __sent: unknown[] };
			w.__sent = [];
			const worker = { addEventListener: () => {}, postMessage: (message: unknown) => w.__sent.push(message) };
			navigator.serviceWorker.register = async () => ({ active: worker, waiting: worker, installing: null, addEventListener: () => {} }) as unknown as ServiceWorkerRegistration;
		});
		await start(page, many(12));
		const note = page.getByRole('status').filter({ hasText: 'Neue Version bereit' });
		await expect(note).toBeVisible();
		const header = await boxOf(page.getByRole('banner'));
		expect(Math.abs((await boxOf(note)).y - bottom(header))).toBeLessThanOrEqual(1);
		// It does not roll away with the list.
		await rows(page).last().scrollIntoViewIfNeeded();
		await expect(note).toBeInViewport({ ratio: 1 });
		const button = note.getByRole('button', { name: 'Jetzt aktualisieren' });
		expect((await boxOf(button)).height).toBeGreaterThanOrEqual(40);
		await button.click();
		expect(await page.evaluate(() => (window as unknown as { __sent: unknown[] }).__sent)).toEqual([{ kind: 'jetzt-aktualisieren' }]);
	});

	test('while a video of this window is being stored the waiting version is not offered: it would end the copy', async ({ page }) => {
		await page.addInitScript(() => {
			const worker = { addEventListener: () => {}, postMessage: () => {} };
			navigator.serviceWorker.register = async () => ({ active: worker, waiting: worker, installing: null, addEventListener: () => {} }) as unknown as ServiceWorkerRegistration;
		});
		await start(page, [{ id: 'neu' }]);
		const note = page.getByText('Neue Version bereit');
		await expect(note).toBeVisible();
		await page.evaluate(async () => {
			const c = window.__coachreport;
			c.hooks.pauseCopyAt = 1000;
			c.scratch.job = c.startCopy(await c.db(), 'neu', new File([new Uint8Array(5000)], 'a.mp4'), { dateiname: 'a.mp4', groesse: 5000, dauer: 3 });
		});
		await page.waitForFunction(() => window.__coachreport.copyPaused());
		await expect(note).toHaveCount(0);
		await page.evaluate(() => window.__coachreport.releaseCopy());
		await expect(note).toBeVisible();
		expect(await page.evaluate(() => (window.__coachreport.scratch.job as { result: Promise<string> }).result)).toBe('gespeichert');
	});
});

test('PC: one panel of at most 1040 px with "Weiter bei", "Neuer Report" and the table', async ({ page }) => {
	await page.setViewportSize(PC);
	await start(page, [
		{ id: 'neu' },
		// A video the device does not have takes no space (spec 1, 4.6).
		{ id: 'mitte', over: { fahrerin: 'Jonas T.', bewertungen: rated(['gb1', 'gb2']), video: { dateiname: 'IMG_2.MOV', groesse: 968_000_000, dauer: 42 } } },
		{ id: 'alt', over: { fahrerin: '', datum: '2026-12-09' } }
	]);
	await claimVideo(page, 'alt', 413_000_000);
	await claimVideo(page, 'neu', 1_000_000_000);
	await page.reload();

	await expect(card(page)).toContainText('Weiter bei Mara K.');
	await expect(newReport(page)).toHaveCount(1);
	// The table has every report, the one of „Weiter bei“ included.
	await expect(rows(page)).toHaveCount(3);
	await expect(rows(page).nth(0)).toContainText('Mara K.');
	await expect(rows(page).nth(1)).toContainText('Ski alpin');
	await expect(rows(page).nth(1)).toContainText('2 von 17 Merkmalen bewertet');
	await expect(rows(page).nth(2)).toContainText('Ohne Namen');
	await expect(rows(page).nth(2)).toContainText('09.12.2026');
	await expect(rows(page).nth(2)).toContainText('413 MB');
	for (const head of ['Fahrer*in, Fahraufgabe', 'Disziplin', 'Datum', 'Speicher', 'Stand']) await expect(page.getByRole('main').getByText(head, { exact: true })).toBeVisible();

	const [resume, create, title, storage, table] = await Promise.all(
		[card(page), newReport(page), page.getByRole('heading', { name: 'Reports' }), page.getByRole('button', { name: /^Speicher: 1,4 GB belegt/ }), list(page)].map(boxOf)
	);
	const [left, right] = [Math.min(resume.x, table.x), Math.max(create.x + create.width, table.x + table.width)];
	expect(right - left).toBeLessThanOrEqual(1040);
	expect(Math.abs(left - (PC.width - right))).toBeLessThanOrEqual(1);
	// „Weiter bei“ and „Neuer Report“ side by side, then the title row with the storage button, then the table.
	expect(resume.x + resume.width).toBeLessThan(create.x);
	expect([resume.y, resume.height]).toEqual([create.y, create.height]);
	expect(title.y).toBeGreaterThan(bottom(resume));
	expect(storage.y).toBeLessThan(bottom(title));
	expect(bottom(storage)).toBeGreaterThan(title.y);
	expect(table.y).toBeGreaterThan(bottom(title));

	await page.getByRole('button', { name: /^Speicher:/ }).click();
	await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
});

test('a report that cannot be saved does not keep the locks of the others, and its error is reported', async ({ page }) => {
	await page.addInitScript(() => {
		const w = window as unknown as { __errors: { reported: string[]; lost: string[] } };
		w.__errors = { reported: [], lost: [] };
		addEventListener('error', (event) => w.__errors.reported.push(String((event as ErrorEvent).error?.message)));
		addEventListener('unhandledrejection', (event) => w.__errors.lost.push(String((event as PromiseRejectionEvent).reason)));
	});
	await openApp(page);
	await seedReport(page, { id: 'r1' });
	await page.goto('/report/fahrt#r1');
	await page.waitForFunction(() => window.__coachreport !== undefined);
	const coach = page.getByRole('textbox', { name: 'Coach' });
	await expect(coach).toBeEditable();
	await page.evaluate(() => {
		window.__coachreport.hooks.blockSaves = true;
		return window.__coachreport.acquireReportLock('r2');
	});
	await coach.fill('Kim L.');
	await page.evaluate(() => window.__coachreport.nav.goStart());
	await expect(card(page)).toBeVisible();

	await expect.poll(() => page.evaluate(() => window.__coachreport.holdsReportLock('r2'))).toBe(false);
	// The input of the report itself still waits, so its lock stays (spec 1, 4.8).
	expect(await page.evaluate(() => window.__coachreport.holdsReportLock('r1'))).toBe(true);
	const errors = await page.evaluate(() => (window as unknown as { __errors: { reported: string[]; lost: string[] } }).__errors);
	expect(errors.reported).toContain('Simulated by blockSaves');
	expect(errors.lost.filter((m) => m.includes('blockSaves'))).toEqual([]);
});

for (const [name, viewport, size] of [['phone', PHONE, 44], ['PC', PC, 48]] as const) {
	test(`the sign in the corner of the header opens the menu (${name})`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await openApp(page);
		const [button, bar] = [await boxOf(page.getByRole('button', { name: 'Menü' })), await boxOf(page.getByRole('banner'))];
		expect([button.width, bar.height]).toEqual([size, size]);
		expect(button.x + button.width).toBeCloseTo(bar.x + bar.width, 0);
		await openMenu(page);
	});
}

test.describe('the menu', () => {
	test.use({ viewport: PHONE });

	const LEGAL = ['Impressum', 'Datenschutz', 'Über'];
	const SHEETS = [['Speicher', /^Speicher/], ['Installieren', 'Installieren'], ['Feedback geben', 'Feedback geben']] as const;

	test('the menu from below: scheme, storage, install, feedback, about, privacy, imprint', async ({ page }) => {
		await withFeedback(page);
		await start(page, many(2));
		await claimVideo(page, 'r1', 413_000_000);
		await page.reload();
		await expect(card(page)).toBeVisible();
		// The phone shows the sum only in the menu.
		await expect(page.getByRole('button', { name: /belegt/ })).toHaveCount(0);

		const menu = await openMenu(page);
		const storage = menu.getByRole('button', { name: /^Speicher/ });
		await expect(storage).toContainText('413 MB belegt');
		const fromBelow = [
			menu.getByRole('group', { name: 'Schema' }),
			storage,
			menu.getByRole('button', { name: 'Installieren' }),
			menu.getByRole('button', { name: 'Feedback geben' }),
			...[...LEGAL].reverse().map((name) => menu.getByRole('link', { name, exact: true }))
		];
		// Everything is in reach without rolling.
		for (const entry of fromBelow) await expect(entry).toBeInViewport({ ratio: 1 });
		await settled(page);
		const boxes = await Promise.all(fromBelow.map(boxOf));
		for (const [i, box] of boxes.entries()) {
			expect(box.height).toBeGreaterThanOrEqual(44);
			if (i > 0) expect(bottom(box)).toBeLessThanOrEqual(boxes[i - 1].y);
		}
	});

	// Half a split screen or a flat window: what is needed most lies at the bottom, next to the thumb (spec 2, 5.2).
	for (const height of [340, 420]) {
		test(`in a low window the menu opens at its end, the rest rolls (360 × ${height})`, async ({ page }) => {
			await withFeedback(page);
			await page.setViewportSize({ width: 360, height });
			await openApp(page);
			const menu = await openMenu(page);
			await settled(page);
			await expect(menu.getByRole('group', { name: 'Schema' })).toBeInViewport({ ratio: 1 });
			await expect(menu.getByRole('button', { name: /^Speicher/ })).toBeInViewport({ ratio: 1 });
			await expect(menu.getByRole('heading', { name: 'Menü' })).toBeFocused();
			const name = menu.getByText(/^Coachreport Test-Build · /);
			await expect(name).not.toBeInViewport();
			await menu.getByRole('button', { name: /^Speicher/ }).hover();
			await page.mouse.wheel(0, -500);
			// The browser rolls by whole pixels, the sheet has a broken height.
			await expect(name).toBeInViewport({ ratio: 0.9 });
		});
	}

	test('"Installieren" and "Feedback geben" are absent without offer and service', async ({ page }) => {
		await withoutWebInstall(page);
		await openApp(page);
		const menu = await openMenu(page);
		await expect(menu.getByRole('link')).toHaveText(LEGAL);
		await expect(menu.getByRole('button', { name: /^Speicher/ })).toContainText('0 kB belegt');
		await expect(menu.getByRole('button', { name: 'Installieren' })).toHaveCount(0);
		await expect(menu.getByRole('button', { name: 'Feedback geben' })).toHaveCount(0);
	});

	test('at the top of the menu: name with addition, offline state and version', async ({ page }) => {
		await openApp(page);
		const menu = await openMenu(page);
		await settled(page);
		const name = menu.getByText(/^Coachreport Test-Build · \S/);
		const state = menu.getByText(/^(Offline bereit|Wird für offline vorbereitet …|Offline in diesem Browser nicht verfügbar) · Version \d/);
		const [first, second, imprint] = [await boxOf(name), await boxOf(state), await boxOf(menu.getByRole('link', { name: 'Impressum' }))];
		expect(bottom(first)).toBeLessThanOrEqual(second.y);
		expect(bottom(second)).toBeLessThanOrEqual(imprint.y);
		// They stand nowhere else (spec 11.2).
		await page.keyboard.press('Escape');
		await expect(menu).toBeHidden();
		await expect(page.getByText(/· Version /).filter({ visible: true })).toHaveCount(0);
	});

	test('"Installieren" explains storage and offers the button; after a refusal only the sentence', async ({ page }) => {
		await persistNo(page);
		await page.addInitScript(() => {
			const install = async () => {
				throw new DOMException('The data provided does not meet requirements.', 'DataError');
			};
			Object.defineProperty(Navigator.prototype, 'install', { configurable: true, value: install });
		});
		await start(page, many(1));
		const sheet = await openInstall(page);
		await expect(sheet).toContainText('Der Browser kann Reports bei Platzmangel löschen. Die Installation kann sie davor schützen.');
		const button = sheet.getByRole('button', { name: 'Installieren' });
		await button.click();
		await expect(button).toHaveCount(0);
		await expect(sheet).toContainText('Der Browser lässt die App von hier aus nicht installieren. Über das Menü des Browsers geht es meist trotzdem.');
		// The way there stays, because the sentence is what helps now.
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect((await openMenu(page)).getByRole('button', { name: 'Installieren' })).toBeVisible();
	});

	test('a legal page opened from the menu leads back to the start page without a sheet', async ({ page }) => {
		await start(page, many(1));
		const before = await page.evaluate(() => history.length);
		for (const [name, reload] of [['Impressum', false], ['Datenschutz', false], ['Über', true]] as const) {
			await (await openMenu(page)).getByRole('link', { name, exact: true }).click();
			await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
			if (reload) {
				await page.reload();
				await page.waitForFunction(() => window.__coachreport !== undefined);
			}
			await page.getByRole('button', { name: 'Zurück' }).click();
			await expect(page).toHaveURL('/');
			await expect(card(page)).toBeVisible();
			await expect(page.getByRole('dialog')).toHaveCount(0);
			// The page took the entry of the menu, and the arrow added none.
			expect(await page.evaluate(() => history.length)).toBe(before + 1);
		}
	});

	test('a sheet from the menu takes its place: Back and the drag lead to the start page', async ({ page }) => {
		await withFeedback(page);
		await start(page, many(1));
		const before = await page.evaluate(() => history.length);
		const byBack = () => page.goBack();
		const byDrag = async () => {
			await settled(page);
			const { y } = await boxOf(page.getByRole('dialog'));
			await page.mouse.move(180, y + 20);
			await page.mouse.down();
			await page.mouse.move(180, y + 80);
			await page.mouse.move(180, y + 140);
			await page.mouse.up();
		};
		for (const [title, name] of SHEETS) {
			for (const close of [byBack, byDrag]) {
				const menu = await openMenu(page);
				// By key: the head of „Installieren“ comes up where its entry was, and a press there at once would be the second
				// half of a double tap (double-tap.ts), which begins no drag.
				await menu.getByRole('button', { name }).press('Enter');
				await expect(page.getByRole('dialog', { name: title })).toBeVisible();
				await expect(menu).toBeHidden();
				await close();
				await expect(page.getByRole('dialog')).toHaveCount(0);
				await expect(page).toHaveURL('/');
				await expect(page.getByRole('button', { name: 'Menü' })).toBeFocused();
				expect(await page.evaluate(() => history.length)).toBe(before + 1);
			}
		}
	});

	for (const [way, from, to] of [['from the phone to the PC', PHONE, PC], ['from the PC to the phone', PC, PHONE]] as const) {
		test(`a change of the layout keeps the open sheet (${way})`, async ({ page }) => {
			await withFeedback(page);
			await start(page, many(2));
			const change = async (size: typeof PHONE) => {
				await page.setViewportSize(size);
				await expect(page.getByText('Fahrer*in, Fahraufgabe')).toHaveCount(size === PC ? 1 : 0);
			};
			for (const [title, name] of [['Menü', null], ...SHEETS] as const) {
				await change(from);
				const menu = await openMenu(page);
				if (name) await menu.getByRole('button', { name }).click();
				const sheet = page.getByRole('dialog', { name: title });
				await expect(sheet).toBeVisible();
				await change(to);
				await expect(sheet).toBeVisible();
				await page.keyboard.press('Escape');
				await expect(page.getByRole('dialog')).toHaveCount(0);
			}
		});
	}
});

test('a long list on the phone has headings by time, a short one has none', async ({ page }) => {
	await page.setViewportSize(PHONE);
	await page.clock.setFixedTime(new Date('2026-12-30T12:00:00'));
	const days = ['12-30', '12-29', '12-28', '12-27', '12-21', '12-20', '12-02', '11-30', '11-05', '10-01'];
	const seeds = (n: number) => days.slice(0, n).map((d, i) => ({ id: `r${i}`, over: { fahrerin: `Person ${i}`, geaendert: `2026-${d}T10:00:00.000Z` } }));
	await start(page, seeds(9));
	await expect(rows(page)).toHaveCount(8);
	await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveCount(0);
	await start(page, seeds(10));
	await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(['Diese Woche', 'Letzte Woche', 'Früher im Dezember', 'November', 'Oktober']);
	await expect(rows(page)).toHaveCount(9);
});

test.describe('coming back (grammar NAV-9, ZUG-2)', () => {
	test.use({ viewport: { width: 360, height: 680 } });
	const idOf = (n: number) => `5c2d9e1f-3a4b-4c5d-8e6f-7a8b9c0d1e${n}`;

	test('the list stands where it stood, and the focus is on the row that was opened', async ({ page }) => {
		await openApp(page);
		for (let n = 10; n < 24; n++) await seedReport(page, { id: idOf(n), over: { fahrerin: `Person ${n}`, geaendert: `2026-12-${n}T10:00:00.000Z` } });
		await page.reload();
		const list = page.getByRole('main').locator('.rolle');
		const row = page.getByRole('link', { name: /^Person 14/ });
		for (const way of ['Back', 'header'] as const) {
			await row.scrollIntoViewIfNeeded();
			const top = await list.evaluate((el) => el.scrollTop);
			expect(top).toBeGreaterThan(0);
			await row.click();
			await expect(page).toHaveURL(`/report/bewerten#${idOf(14)}`);
			await expect(page.getByRole('heading', { name: 'Bewerten', level: 1 })).toBeVisible();
			if (way === 'Back') await page.goBack();
			else await page.getByRole('button', { name: 'Zur Startseite' }).click();
			await expect(row).toBeFocused();
			expect(await list.evaluate((el) => el.scrollTop)).toBe(top);
		}
	});

	test('PC: a report that was changed stands on top now, and comes into sight with the focus', async ({ page }) => {
		await page.setViewportSize({ width: 1300, height: 700 });
		await openApp(page);
		for (let n = 10; n < 30; n++) await seedReport(page, { id: idOf(n), over: { fahrerin: `Person ${n}`, geaendert: `2026-12-${n}T10:00:00.000Z` } });
		await page.reload();
		const row = page.getByRole('link', { name: /^Person 12/ });
		await row.press('Enter');
		await expect(page).toHaveURL(`/report/bewerten#${idOf(12)}`);
		await page.getByRole('button', { name: 'Gelb', exact: true }).click();
		await page.waitForTimeout(400);
		await page.goBack();
		const card = page.getByRole('link', { name: /^Weiter bei Person 12/ });
		await expect(card).toBeFocused();
		await expect(card).toBeInViewport({ ratio: 1 });
	});

	test('from a page of the menu the focus is on the menu', async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		await (await openMenu(page)).getByRole('link', { name: 'Impressum' }).press('Enter');
		await expect(page.getByRole('heading', { name: 'Impressum', level: 1 })).toBeVisible();
		await page.goBack();
		await expect(page.getByRole('button', { name: 'Menü' })).toBeFocused();
	});
});

test.describe('another page glides in from its side (grammar RAUM-8)', () => {
	/** The way of what glides, as the first frame of the new page has it; null if nothing does. */
	const way = (page: Page) =>
		page.evaluate(() => {
			const all = document.getAnimations().filter((a) => a instanceof CSSAnimation && a.animationName === 'seite');
			const parts = all.map((a) => ((a.effect as KeyframeEffect).target as Element).closest('header') !== null);
			return all.length ? { weg: document.documentElement.dataset.weg, header: parts.includes(true) } : null;
		});

	test('a report from the right, back from the left, and the header stands still', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await start(page, many(2));
		await card(page).press('Enter');
		await expect.poll(() => way(page)).toEqual({ weg: 'tiefer', header: false });
		await expect(page.getByRole('heading', { name: 'Bewerten', level: 1 })).toBeVisible();
		// Another station of the same report changes in place.
		await page.evaluate(() => window.__coachreport.nav.go(`/report/fahrt${location.hash}`));
		await expect(page.getByRole('heading', { name: 'Fahrt', level: 1 })).toBeVisible();
		expect(await way(page)).toBeNull();
		await page.goBack();
		await page.goBack();
		await expect.poll(() => way(page)).toEqual({ weg: 'zurueck', header: false });
	});

	test('with reduced motion it just stands there', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await start(page, many(2));
		await card(page).press('Enter');
		await expect(page.getByRole('heading', { name: 'Bewerten', level: 1 })).toBeVisible();
		expect(await way(page)).toBeNull();
	});
});
