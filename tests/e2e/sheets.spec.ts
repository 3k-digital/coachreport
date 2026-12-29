import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { dropFile, openApp, openContent, settled, slowVideoCheck, storageFull } from './helpers.ts';

// Spec 2, 8.3 and 8.4: every sheet has a handle and an entry in the history. The menu of the start
// page stands for all of them; what it cannot show (a sheet above another, one that works) is on the page
// of the base components (`/?bausteine`, src/lib/testing/Bausteine.svelte).

const ID = '0b6c3c1e-5d2a-4f7e-9a1b-2c3d4e5f6a7b';
const OTHER = '1c7d4d2f-6e3b-4a8f-8b2c-3d4e5f6a7b8c';
const BAUSTEINE = '/?bausteine';

test.use({ viewport: { width: 360, height: 680 } });

/** Stores a report, so the overview shows its list. */
async function seedReport(page: Page, id = ID, fahrerin = 'Mara K.'): Promise<void> {
	await openApp(page);
	await page.evaluate(
		async ({ id, fahrerin }) => {
			const c = window.__coachreport;
			const katalog = structuredClone(c.catalog);
			const base = c.testRecord(id, { katalog, disziplin: 'Ski' });
			const auswahl = katalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => m.id);
			await c.createIfAbsent(await c.db(), { ...base, fahrerin, auswahl, bewertungen: [], rangfolge: [] }, []);
		},
		{ id, fahrerin }
	);
}

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menü' });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Menü' });
/** „Freigeben“ in the band for a full storage opens it on every page. */
const storage = (page: Page) => page.getByRole('dialog', { name: 'Speicher' });

/** The header of an open report names the rider. */
const rider = (page: Page, name: string) => page.getByRole('banner').getByText(name, { exact: true });
const station = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });
/** The arrow to a neighbour station. */
const toStation = (page: Page, name: string) => page.getByRole('button', { name: `Zur Station ${name}`, includeHidden: true });

async function overview(page: Page): Promise<void> {
	await seedReport(page);
	await openApp(page);
}

async function open(page: Page): Promise<void> {
	await menuButton(page).click();
	await expect(sheet(page)).toBeVisible();
	await settled(page);
}

/** What the entry of the history says about sheets; SvelteKit keeps it serialised in its own field. */
const entry = (page: Page) => page.evaluate(() => JSON.stringify(history.state));

const byCross = (page: Page) => page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).click();
const byCurtain = (page: Page) => page.mouse.click(180, 20);
const byEscape = (page: Page) => page.keyboard.press('Escape');
const byHandle = (page: Page) => dragHead(page, 120);
const byBack = (page: Page) => page.goBack().then(() => {});

/**
 * Drags the head of the open sheet down by `way` px with the mouse. It rests before the release, unless `thrown`: then
 * the events carry their times themselves, because a slow machine would turn a flick into a slow drag.
 */
async function dragHead(page: Page, way: number, thrown = false): Promise<void> {
	const box = (await page.getByRole('dialog').boundingBox())!;
	const [x, y] = [box.x + box.width / 2, box.y + 20];
	if (thrown) {
		const cdp = await page.context().newCDPSession(page);
		const start = Date.now();
		const mouse = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', dy: number, ms: number) =>
			cdp.send('Input.dispatchMouseEvent', { type, x, y: y + dy, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, timestamp: (start + ms) / 1000 });
		await mouse('mousePressed', 0, 0);
		for (const n of [1, 2, 3, 4]) await mouse('mouseMoved', (way * n) / 4, 16 * n);
		await mouse('mouseReleased', way, 70);
		return cdp.detach();
	}
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x, y + way / 2);
	await page.mouse.move(x, y + way);
	await page.waitForTimeout(150);
	await page.mouse.up();
}

test('cross, curtain, Esc, handle and Back all close a sheet the same way', async ({ page }) => {
	await overview(page);
	for (const close of [byCross, byCurtain, byEscape, byHandle, byBack]) {
		await open(page);
		const depth = await page.evaluate(() => history.length);
		await close(page);
		await expect(sheet(page)).toBeHidden();
		await expect(page).toHaveURL('/');
		await expect(menuButton(page)).toBeFocused();
		expect(await page.evaluate(() => history.length)).toBe(depth);
		expect(await entry(page)).not.toContain('menue');
	}
});

test('dragging the handle less than 80 px springs back', async ({ page }) => {
	await overview(page);
	await open(page);
	const place = await sheet(page).boundingBox();
	await dragHead(page, 79);
	await settled(page);
	await expect(sheet(page)).toBeVisible();
	expect(await sheet(page).boundingBox()).toEqual(place);
	// Up it does not follow the finger.
	await dragHead(page, -100);
	await settled(page);
	expect(await sheet(page).boundingBox()).toEqual(place);
	await dragHead(page, 80);
	await expect(sheet(page)).toBeHidden();
});

test('a thrown sheet closes after a short way, but not when it is thrown up', async ({ page }) => {
	await overview(page);
	await open(page);
	const place = await sheet(page).boundingBox();
	await dragHead(page, 20, true);
	await dragHead(page, -60, true);
	await settled(page);
	expect(await sheet(page).boundingBox()).toEqual(place);
	await dragHead(page, 40, true);
	await expect(sheet(page)).toBeHidden();
	await expect(menuButton(page)).toBeFocused();
	expect(await entry(page)).not.toContain('menue');
});

test('the focus starts on the title, not on the first button', async ({ page }) => {
	// Enter must not answer a question like „Report löschen?“ before it was read.
	await openApp(page, BAUSTEINE);
	await page.getByRole('button', { name: 'Bogen öffnen' }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Report löschen?' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Report löschen?' })).toBeFocused();
});

test('two quick taps on the cross close one level only', async ({ page }) => {
	await page.goto('/impressum');
	await overview(page);
	await open(page);
	await sheet(page)
		.getByRole('button', { name: 'Schließen' })
		.evaluate((cross: HTMLElement) => {
			cross.click();
			cross.click();
		});
	await expect(sheet(page)).toBeHidden();
	await expect(page).toHaveURL('/');
	await expect(menuButton(page)).toBeVisible();
	await page.goBack();
	await expect(page).toHaveURL('/impressum');
});

test('two quick taps on the button open one level only', async ({ page }) => {
	await overview(page);
	const before = await page.evaluate(() => history.length);
	await menuButton(page).evaluate((button: HTMLElement) => {
		button.click();
		button.click();
	});
	await expect(sheet(page)).toBeVisible();
	await settled(page);
	expect(await page.evaluate(() => history.length)).toBe(before + 1);
	await byBack(page);
	await expect(sheet(page)).toBeHidden();
});

test('Back and a new tap work while the sheet still slides', async ({ page }) => {
	await overview(page);
	const tap = () => menuButton(page).evaluate((button: HTMLElement) => {
		button.focus();
		button.click();
	});
	for (let i = 0; i < 3; i++) {
		await tap();
		await expect.poll(() => entry(page)).toContain('menue');
		// No waiting for the slide, neither up nor down.
		await page.evaluate(() => history.back());
		await expect.poll(() => entry(page)).not.toContain('menue');
	}
	await tap();
	await expect.poll(() => entry(page)).toContain('menue');
	await settled(page);
	await expect(sheet(page)).toBeVisible();
	await expect(sheet(page).getByRole('heading', { name: 'Menü' })).toBeFocused();
	await byCross(page);
	await expect(sheet(page)).toBeHidden();
	await expect(menuButton(page)).toBeFocused();
});

test('a sheet slides in and out, but not with reduced motion', async ({ page }) => {
	await overview(page);
	await page.evaluate(() => {
		const w = window as unknown as { slides: string[] };
		w.slides = [];
		const note = (event: TransitionEvent) => (event.target as Element).matches('dialog') && w.slides.push(event.pseudoElement + event.propertyName);
		addEventListener('transitionrun', note, true);
	});
	const slides = () => page.evaluate(() => (window as unknown as { slides: string[] }).slides.splice(0));
	await open(page);
	expect(await slides()).toEqual(expect.arrayContaining(['transform', '::backdropopacity']));
	await byCross(page);
	await expect(sheet(page)).toBeHidden();
	expect(await slides()).toEqual(expect.arrayContaining(['transform', '::backdropopacity']));

	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await byCross(page);
	await expect(sheet(page)).toBeHidden();
	expect(await slides()).toEqual([]);
});

test('after a report is deleted, Back does not ask again', async ({ page }) => {
	await seedReport(page);
	await page.goto('/impressum');
	await openApp(page);
	await page.evaluate((id) => window.__coachreport.nav.go(`/report/fahrt#${id}`), ID);
	await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
	const question = page.getByRole('dialog', { name: 'Report löschen?' });
	await question.getByRole('button', { name: 'Report löschen' }).click();
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await expect(question).toBeHidden();
	// The start page is the first entry again (spec 2, 8.4).
	await page.goBack();
	await expect(page).toHaveURL('/impressum');
	await page.goForward();
	await expect(page).toHaveURL('/');
	await openedAgain(page);
	// Only Forward still leads to the page of the report. It finds nothing and leads to the start page.
	const visited: string[] = [];
	page.on('framenavigated', (frame) => visited.push(frame.url()));
	await page.goForward();
	await expect.poll(() => visited.some((url) => url.endsWith(`/report/fahrt#${ID}`))).toBe(true);
	await expect(page).toHaveURL('/');
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);
});

const TO_OTHER = {
	'by its address': (page: Page) => page.evaluate((id) => void (location.hash = id), OTHER),
	'from the start page': async (page: Page) => {
		await page.evaluate(() => history.go(-2));
		await page.getByRole('link', { name: /Jona B/ }).click();
	}
};
for (const [how, toOther] of Object.entries(TO_OTHER)) {
	test(`another report opened ${how} while one is being deleted stays open`, async ({ page }) => {
		await seedReport(page);
		await seedReport(page, OTHER, 'Jona B.');
		await openApp(page);
		await page.evaluate((id) => window.__coachreport.nav.go(`/report/fahrt#${id}`), ID);
		await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
		// The files of the report are deleted once the other one is open.
		await page.evaluate(() => {
			const { removeEntry } = FileSystemDirectoryHandle.prototype;
			const go = new Promise((resolve) => window.addEventListener('test:delete', resolve, { once: true }));
			FileSystemDirectoryHandle.prototype.removeEntry = async function (...args) {
				await go;
				const done = removeEntry.apply(this, args);
				document.documentElement.dataset.removed = '';
				return done;
			};
		});
		await page.getByRole('dialog', { name: 'Report löschen?' }).getByRole('button', { name: 'Report löschen' }).click();
		await toOther(page);
		await expect(rider(page, 'Jona B.')).toBeVisible();
		const address = page.url();
		// The deletion has not ended yet, or this test would show nothing.
		await expect(page.locator('html[data-removed]')).toHaveCount(0);

		await page.evaluate(() => window.dispatchEvent(new Event('test:delete')));
		await expect(page.locator('html[data-removed]')).toHaveCount(1);
		await page.waitForTimeout(500);
		await expect(page).toHaveURL(address);
		await expect(rider(page, 'Jona B.')).toBeVisible();
		await page.evaluate(() => window.__coachreport.nav.go(`/report/fahrt${location.hash}`));
		const name = page.getByRole('textbox', { name: 'Fahrer*in' });
		await name.fill('Jona Berg');
		const stored = (id: string) => page.evaluate(async (id) => (await window.__coachreport.getReport(await window.__coachreport.db(), id))?.fahrerin, id);
		await expect.poll(() => stored(OTHER)).toBe('Jona Berg');
		expect(await stored(ID)).toBeUndefined();
	});
}

test('after a reload no sheet is open, and one Back leaves the page', async ({ page }) => {
	await seedReport(page);
	await page.goto('/impressum');
	await openApp(page);
	await open(page);
	await page.reload();
	await openedAgain(page);
	await expect(menuButton(page)).toBeVisible();
	await expect(sheet(page)).toBeHidden();
	await page.goBack();
	await expect(page).toHaveURL('/impressum');
});

/** After a reload: the app has started and has taken back the entry of the sheet. */
async function openedAgain(page: Page): Promise<void> {
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await expect.poll(() => entry(page)).not.toContain('bogen');
}

test('a report keeps its fragment while a sheet opens and closes', async ({ page }) => {
	await seedReport(page);
	const address = `/report/bewerten#${ID}`;
	await page.goto(address);
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await page.evaluate(() => (window.__coachreport.saveState.full = true));
	await expect(page.getByRole('heading', { name: 'Bewerten' })).toBeVisible();
	for (const close of [byCross, byBack]) {
		await page.getByRole('alert').getByRole('button', { name: 'Freigeben' }).click();
		await expect(storage(page)).toBeVisible();
		await expect(page).toHaveURL(address);
		await close(page);
		await expect(storage(page)).toBeHidden();
		await expect(page).toHaveURL(address);
		await expect(page.getByRole('heading', { name: 'Bewerten' })).toBeVisible();
	}
});

test('at the PC a sheet stands in the middle, at most 520 px wide and without a handle', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await overview(page);
	await open(page);
	const box = (await sheet(page).boundingBox())!;
	expect(box.width).toBe(520);
	expect(Math.abs(box.x + box.width / 2 - 640)).toBeLessThanOrEqual(1);
	expect(Math.abs(box.y + box.height / 2 - 360)).toBeLessThanOrEqual(1);
	await dragHead(page, 120);
	await expect(sheet(page)).toBeVisible();
	expect(await sheet(page).boundingBox()).toEqual(box);
});

// 88 % of the window, and in the wide layout at most 720 px.
for (const [width, height, most] of [
	[360, 640, 563.2],
	[1280, 800, 704],
	[1280, 900, 720]
]) {
	test(`a sheet with long content stays below ${most} px and scrolls inside (${width} × ${height})`, async ({ page }) => {
		await page.setViewportSize({ width, height });
		await overview(page);
		await open(page);
		const text = sheet(page).getByText(/ · Version /);
		await text.evaluate((p) => p.parentElement!.append(Object.assign(document.createElement('div'), { style: 'flex: none; height: 2000px' })));
		expect((await sheet(page).boundingBox())!.height).toBeCloseTo(most, 0);
		await text.hover();
		await page.mouse.wheel(0, 500);
		await expect(text).not.toBeInViewport();
		await expect(sheet(page).getByRole('heading', { name: 'Menü' })).toBeInViewport();
	});
}

test.describe('sheets on each other', () => {
	const first = (page: Page) => page.getByRole('dialog', { name: 'Report löschen?' });
	const second = (page: Page) => page.getByRole('dialog', { name: 'Merkmale wählen' });
	const opener = (page: Page) => page.getByRole('button', { name: 'Bogen öffnen' });

	async function openFirst(page: Page): Promise<void> {
		await openApp(page, BAUSTEINE);
		await opener(page).press('Enter');
		await expect(first(page)).toBeVisible();
		await settled(page);
	}

	test('closing the upper sheet brings back the lower one and its focus', async ({ page }) => {
		await openFirst(page);
		const choose = first(page).getByRole('button', { name: 'Merkmale wählen' });
		// A double click on the cross must not reach the sheet that comes back.
		const byDoubleClick = () => second(page).getByRole('button', { name: 'Schließen' }).dblclick();
		for (const close of [byBack, byEscape, byDoubleClick]) {
			await choose.click();
			await expect(second(page)).toBeVisible();
			await expect(first(page)).toBeHidden();
			await expect(second(page).getByRole('heading')).toBeFocused();
			await close(page);
			await expect(second(page)).toBeHidden();
			await expect(first(page)).toBeVisible();
			await expect(choose).toBeFocused();
		}
		await byBack(page);
		await expect(first(page)).toBeHidden();
		await expect(opener(page)).toBeFocused();
		await expect(page).toHaveURL(BAUSTEINE);
	});

	test('a sheet that replaces another takes its entry, and the focus goes back to the page', async ({ page }) => {
		await openFirst(page);
		const depth = await page.evaluate(() => history.length);
		await first(page).getByRole('button', { name: 'Anderer Bogen' }).click();
		const other = page.getByRole('dialog', { name: 'Hinweis' });
		await expect(other).toBeVisible();
		await expect(first(page)).toBeHidden();
		expect(await page.evaluate(() => history.length)).toBe(depth);
		await byBack(page);
		await expect(other).toBeHidden();
		await expect(first(page)).toBeHidden();
		await expect(opener(page)).toBeFocused();
	});

	test('after a reload both levels are gone', async ({ page }) => {
		await page.goto('/impressum');
		await openFirst(page);
		await first(page).getByRole('button', { name: 'Merkmale wählen' }).click();
		await expect(second(page)).toBeVisible();
		await page.reload();
		await openedAgain(page);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});

	test('a sheet that works does not close, by no way', async ({ page }) => {
		await openFirst(page);
		await first(page).getByRole('button', { name: 'Arbeiten' }).click();
		// The browser itself: Chrome on Android closes a dialog at the second Back without asking.
		const byBrowser = () => first(page).evaluate((dialog: HTMLDialogElement) => dialog.close());
		for (const close of [byCross, byCurtain, byEscape, byHandle, byBrowser, byBack]) {
			await close(page);
			await settled(page);
			await expect(first(page)).toBeVisible();
			await expect.poll(() => entry(page)).toContain('loeschen');
		}
		await first(page).getByRole('button', { name: 'Fertig' }).click();
		await byEscape(page);
		await expect(first(page)).toBeHidden();
		await expect(opener(page)).toBeFocused();
		expect(await entry(page)).not.toContain('loeschen');
	});

	test('a sheet that works keeps its place when another one asks to open', async ({ page }) => {
		await openFirst(page);
		await first(page).getByRole('button', { name: 'Arbeiten' }).click();
		await page.evaluate(() => window.__coachreport.nav.openSheet('hinweis'));
		await expect(first(page)).toBeVisible();
		await expect(page.getByRole('dialog', { name: 'Hinweis' })).toBeHidden();
		expect(await entry(page)).not.toContain('hinweis');
		await first(page).getByRole('button', { name: 'Fertig' }).click();
		await page.evaluate(() => window.__coachreport.nav.openSheet('hinweis'));
		await expect(page.getByRole('dialog', { name: 'Hinweis' })).toBeVisible();
	});

	test('work that ends later closes only its own sheet', async ({ page }) => {
		await openFirst(page);
		const close = (key: 'loeschen' | 'hinweis') => page.evaluate((key) => window.__coachreport.nav.closeSheet(key), key);
		await first(page).getByRole('button', { name: 'Anderer Bogen' }).click();
		const other = page.getByRole('dialog', { name: 'Hinweis' });
		await expect(other).toBeVisible();
		await close('loeschen');
		await page.waitForTimeout(300);
		await expect(other).toBeVisible();
		await close('hinweis');
		await expect(other).toBeHidden();
		await expect(page).toHaveURL(BAUSTEINE);
	});
});

test('if the browser closes the dialog itself, the entry goes too', async ({ page }) => {
	await overview(page);
	await open(page);
	// A closed file chooser inside a sheet sends a bubbling `cancel`; that is not the sheet's.
	await sheet(page).evaluate((dialog: HTMLDialogElement) => dialog.querySelector('h2')!.dispatchEvent(new Event('cancel', { bubbles: true })));
	await expect.poll(() => entry(page)).toContain('menue');
	await sheet(page).evaluate((dialog: HTMLDialogElement) => dialog.close());
	await expect(sheet(page)).toBeHidden();
	await expect.poll(() => entry(page)).not.toContain('menue');
	await expect(menuButton(page)).toBeFocused();
	await open(page);
});

test.describe('with a finger', () => {
	test.use({ isMobile: true, hasTouch: true });

	type Point = { x: number; y: number; id: number };
	const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: Point[]) =>
		cdp.send('Input.dispatchTouchEvent', { type, touchPoints });

	test('a cancelled touch or a second finger lets the sheet spring back, 80 px close it', async ({ page }) => {
		await overview(page);
		await open(page);
		const cdp = await page.context().newCDPSession(page);
		const place = (await sheet(page).boundingBox())!;
		const at = (way: number): Point => ({ x: 180, y: place.y + 20 + way, id: 1 });

		await touch(cdp, 'touchStart', at(0));
		await touch(cdp, 'touchMove', at(60));
		await touch(cdp, 'touchMove', at(120));
		await expect.poll(async () => (await sheet(page).boundingBox())!.y).toBeGreaterThan(place.y + 80);
		await touch(cdp, 'touchCancel');
		await settled(page);
		expect(await sheet(page).boundingBox()).toEqual(place);

		await touch(cdp, 'touchStart', at(0));
		await touch(cdp, 'touchMove', at(120));
		await touch(cdp, 'touchStart', at(120), { x: 60, y: 60, id: 2 });
		await touch(cdp, 'touchMove', at(160), { x: 60, y: 60, id: 2 });
		await touch(cdp, 'touchEnd');
		await settled(page);
		expect(await sheet(page).boundingBox()).toEqual(place);

		await touch(cdp, 'touchStart', at(0));
		await touch(cdp, 'touchMove', at(40));
		await touch(cdp, 'touchMove', at(80));
		await touch(cdp, 'touchEnd');
		await expect(sheet(page)).toBeHidden();
	});
});

test.describe('the way back to the start page', () => {
	const go = (page: Page, href: string) => page.evaluate((href) => window.__coachreport.nav.go(href), href);
	const goStart = (page: Page) => page.evaluate(() => window.__coachreport.nav.goStart());
	const step = (name: string) => `/report/${name}#${ID}`;

	test.beforeEach(async ({ page }) => {
		await seedReport(page);
		await page.goto('/impressum');
	});

	test('from a report opened on it: Back afterwards leads to what was before', async ({ page }) => {
		await openApp(page);
		await go(page, step('bewerten'));
		await go(page, step('fahrt'));
		// The depth outlives a reload.
		await page.reload();
		await page.waitForFunction(() => window.__coachreport !== undefined);
		await go(page, step('fazit'));
		await expect(page).toHaveURL(step('fazit'));
		await goStart(page);
		await expect(page).toHaveURL('/');
		await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});

	test('from a report opened by a link: the start page takes the place of the report', async ({ page }) => {
		await page.goto(step('fahrt'));
		await page.waitForFunction(() => window.__coachreport !== undefined);
		await go(page, step('fazit'));
		await goStart(page);
		await expect(page).toHaveURL('/');
		await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});

	test('a page takes the entry of an open sheet', async ({ page }) => {
		await openApp(page);
		await open(page);
		await go(page, step('fahrt'));
		await expect(page).toHaveURL(step('fahrt'));
		await expect(sheet(page)).toBeHidden();
		await page.goBack();
		await expect(page).toHaveURL('/');
		await expect(menuButton(page)).toBeVisible();
		await expect(sheet(page)).toBeHidden();
	});

	test('it works when the browser no longer keeps the first entry', async ({ page }) => {
		await openApp(page);
		await page.evaluate(async () => {
			for (let i = 0; i < 30; i++) {
				await window.__coachreport.nav.go('/ueber');
				await window.__coachreport.nav.go('/datenschutz');
			}
		});
		expect(await page.evaluate(() => history.length)).toBe(50);
		await goStart(page);
		await expect(page).toHaveURL('/');
		await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
		// It is the oldest entry now: no page of the app lies before it.
		expect(await page.goBack()).toBeNull();
		await expect(page).toHaveURL('/');
	});
});

test.describe('the browser moves on its own', () => {
	const strip = (page: Page) => page.getByRole('alert').getByRole('button', { name: 'Freigeben' });
	const loaded = (page: Page) => page.waitForFunction(() => window.__coachreport !== undefined);
	const go = (page: Page, href: string) => page.evaluate((href) => window.__coachreport.nav.go(href), href);
	const goStart = (page: Page) => page.evaluate(() => window.__coachreport.nav.goStart());
	/** The code of the pages, one file for each. */
	const PAGES = '**/_app/immutable/nodes/*.js';
	const slowly = (page: Page, ms: number) =>
		page.route(PAGES, async (route) => {
			await new Promise((resolve) => setTimeout(resolve, ms));
			await route.continue();
		});

	test.describe('an address edited by hand', () => {
		/** Another report in the address bar or by a bookmark: the browser makes an entry without a state. */
		async function editAddress(page: Page): Promise<void> {
			await seedReport(page);
			await seedReport(page, OTHER, 'Jona B.');
			await page.goto(`/report/fahrt#${ID}`);
			await loaded(page);
			await expect(rider(page, 'Mara K.')).toBeVisible();
			await storageFull(page);
		}
		const toOther = async (page: Page) => {
			await page.evaluate((id) => void (location.hash = id), OTHER);
			await expect(rider(page, 'Jona B.')).toBeVisible();
		};

		test('a sheet on it closes by every way, and the way on stays free', async ({ page }) => {
			await editAddress(page);
			await toOther(page);
			for (const close of [byCross, byEscape, byBack]) {
				await strip(page).click();
				await expect(storage(page)).toBeVisible();
				await close(page);
				await expect(storage(page)).toBeHidden();
				await expect(page).toHaveURL(`/report/fahrt#${OTHER}`);
				expect(await entry(page)).not.toContain('speicher');
			}
			await go(page, '/ueber');
			await expect(page).toHaveURL('/ueber');
		});

		test('a reload with a sheet on it leaves the sheets usable', async ({ page }) => {
			await editAddress(page);
			await toOther(page);
			await strip(page).click();
			await expect(storage(page)).toBeVisible();
			await page.reload();
			await openedAgain(page);
			await expect(rider(page, 'Jona B.')).toBeVisible();
			await storageFull(page);
			await strip(page).click();
			await expect(storage(page)).toBeVisible();
			await byCross(page);
			await expect(storage(page)).toBeHidden();
		});

		test('an open sheet of the report before closes', async ({ page }) => {
			await editAddress(page);
			await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
			await expect(page.getByRole('dialog', { name: 'Report löschen?' })).toBeVisible();
			await toOther(page);
			await expect(page.getByRole('dialog', { name: 'Report löschen?' })).toBeHidden();
			await strip(page).click();
			await expect(storage(page)).toBeVisible();
			await byCross(page);
			await expect(storage(page)).toBeHidden();
		});

		test('Back leads to the report before', async ({ page }) => {
			await editAddress(page);
			await toOther(page);
			await page.goBack();
			await expect(page).toHaveURL(`/report/fahrt#${ID}`);
			await expect(rider(page, 'Mara K.')).toBeVisible();
			await page.goForward();
			await expect(rider(page, 'Jona B.')).toBeVisible();
		});

		test('after a report opened by a link: the way to the start page leaves no report behind', async ({ page }) => {
			await seedReport(page);
			await seedReport(page, OTHER, 'Jona B.');
			await page.goto('/impressum');
			await page.goto(`/report/fahrt#${ID}`);
			await loaded(page);
			await expect(rider(page, 'Mara K.')).toBeVisible();
			await toOther(page);
			await goStart(page);
			await expect(page).toHaveURL('/');
			await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
			await page.goBack();
			await expect(page).toHaveURL('/impressum');
		});

		test('the way to the start page never leaves the app', async ({ page }) => {
			await seedReport(page);
			await seedReport(page, OTHER, 'Jona B.');
			await page.goto('/impressum');
			await openApp(page);
			await go(page, `/report/fahrt#${ID}`);
			await toOther(page);
			await page.goBack();
			await expect(page).toHaveURL(`/report/fahrt#${ID}`);
			await goStart(page);
			await expect(page).toHaveURL('/');
			await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
			await page.goBack();
			await expect(page).toHaveURL('/impressum');
		});
	});

	for (const step of ['fahrt', 'bewerten', 'fazit', 'teilen']) {
		test(`another window deletes the report under an open sheet: page and address stay together (${step})`, async ({ context }) => {
			const [first, second] = [await context.newPage(), await context.newPage()];
			await seedReport(first);
			await seedReport(first, OTHER, 'Jona B.');
			await first.goto(`/report/fahrt#${ID}`);
			await expect(first.getByRole('textbox', { name: 'Fahrer*in' })).toBeEnabled();

			await openApp(second);
			await go(second, `/report/${step}#${ID}`);
			await expect(second.getByText('In einem anderen Fenster geöffnet')).toBeVisible();
			await storageFull(second);
			await strip(second).click();
			await expect(storage(second)).toBeVisible();

			await (await openContent(first)).getByRole('button', { name: 'Report löschen' }).click();
			await first.getByRole('dialog', { name: 'Report löschen?' }).getByRole('button', { name: 'Report löschen' }).click();
			await expect(second).toHaveURL('/');
			await expect(second.getByRole('heading', { name: 'Reports' })).toBeVisible();
			await expect(storage(second)).toBeHidden();

			await second.goBack();
			await expect(second).toHaveURL('/');
			await second.getByRole('link', { name: /Jona B/ }).click();
			await expect(second).toHaveURL(`/report/bewerten#${OTHER}`);
			await expect(station(second, 'Bewerten')).toBeVisible();
		});
	}

	test.describe('while a page still loads', () => {
		/** Start page, „Fahrt“, „Bewerten“, „Fazit“; after the reload every other page loads slowly. */
		async function slowPages(page: Page): Promise<void> {
			await seedReport(page);
			await page.goto('/impressum');
			await openApp(page);
			for (const step of ['fahrt', 'bewerten', 'fazit']) await go(page, `/report/${step}#${ID}`);
			await slowly(page, 400);
			await page.reload();
			await loaded(page);
			await expect(station(page, 'Fazit')).toBeVisible();
		}

		test('a new page counts from the entry Back leads to', async ({ page }) => {
			await slowPages(page);
			await page.evaluate(async (href) => {
				history.back();
				await new Promise((resolve) => setTimeout(resolve, 100));
				await window.__coachreport.nav.go(href);
			}, `/report/teilen#${ID}`);
			await expect(page).toHaveURL(`/report/teilen#${ID}`);
			await goStart(page);
			await expect(page).toHaveURL('/');
			await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
			await page.goBack();
			await expect(page).toHaveURL('/impressum');
		});

		test('a tap for a sheet does not stop the way back', async ({ page }) => {
			await slowPages(page);
			await storageFull(page);
			await expect(strip(page)).toBeVisible();
			await strip(page).evaluate(async (button: HTMLElement) => {
				history.back();
				await new Promise((resolve) => setTimeout(resolve, 100));
				button.click();
			});
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
			await expect(station(page, 'Bewerten')).toBeVisible();
			await expect(page.getByRole('dialog')).toHaveCount(0);
			expect(await entry(page)).not.toContain('speicher');
			await strip(page).click();
			await expect(storage(page)).toBeVisible();
			await byBack(page);
			await expect(storage(page)).toBeHidden();
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
			await expect(station(page, 'Bewerten')).toBeVisible();
		});

		test('a page that never comes does not block the sheets for good', async ({ page }) => {
			await overview(page);
			let release = () => {};
			const held = new Promise<void>((resolve) => (release = resolve));
			await page.route(PAGES, async (route) => {
				await held;
				await route.abort().catch(() => {});
			});
			await page.evaluate(() => void window.__coachreport.nav.go('/ueber'));
			await goStart(page);
			await menuButton(page).click();
			await expect(sheet(page)).toBeVisible({ timeout: 15_000 });
			await byCross(page);
			await expect(sheet(page)).toBeHidden();
			await expect(page).toHaveURL('/');
			release();
		});
	});

	test.describe('a question whose page has gone', () => {
		const question = (page: Page) => page.getByRole('dialog', { name: 'Diesen Report gibt es schon' });
		const replace = (page: Page) => page.getByRole('dialog', { name: 'Video ersetzen?' });
		/** When the question is ready: the next page shows already, or it still loads. */
		const MOMENTS = [
			['the next page shows', false],
			['the next page loads', true]
		] as const;

		for (const [when, loading] of MOMENTS) {
			test(`„Diesen Report gibt es schon“ waits for the return to the start page (${when})`, async ({ page }) => {
				await seedReport(page, OTHER, 'Jona B.');
				await overview(page);
				const text = await page.evaluate(async (id) => {
					const c = window.__coachreport;
					const record = c.testRecord(id, { fahrerin: 'Mara K.' });
					record.katalog.quelle = 'https://example.org/quelle'; // the fixture's source is no link
					const text = await (await c.createReportFile(record, [], new Date())).text();
					const read = Blob.prototype.text;
					Blob.prototype.text = async function () {
						await new Promise((resolve) => setTimeout(resolve, 800));
						return read.call(this);
					};
					return text;
				}, ID);
				await dropFile(page, { name: 'r.coachreport.txt', type: 'text/plain', body: text });
				if (loading) await slowly(page, 1500);
				await page.getByRole('link', { name: /Jona B/ }).click();
				await expect(page).toHaveURL(`/report/bewerten#${OTHER}`);
				await expect(station(page, 'Bewerten')).toBeVisible();
				await page.waitForTimeout(1200);
				await expect(page.getByRole('dialog')).toHaveCount(0);
				expect(await entry(page)).not.toContain('konflikt');

				await page.goBack();
				await expect(page).toHaveURL('/');
				await expect(question(page)).toBeVisible();
				await byBack(page);
				await expect(question(page)).toBeHidden();
				await expect(page).toHaveURL('/');
			});
		}

		test('„Diesen Report gibt es schon“ shows once a link that hangs is given up', async ({ page }) => {
			await overview(page);
			const text = await page.evaluate(async (id) => {
				const c = window.__coachreport;
				const record = c.testRecord(id, { fahrerin: 'Mara K.' });
				record.katalog.quelle = 'https://example.org/quelle'; // the fixture's source is no link
				return (await c.createReportFile(record, [], new Date())).text();
			}, ID);
			await page.route(PAGES, () => {});
			await page.evaluate(() => void window.__coachreport.nav.go('/ueber'));
			await dropFile(page, { name: 'r.coachreport.txt', type: 'text/plain', body: text });
			// Past the time a change of the history waits for a page.
			await page.waitForTimeout(3500);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await goStart(page);
			await expect(question(page)).toBeVisible({ timeout: 15_000 });
		});

		const storedVideo = (page: Page, id: string) =>
			page.evaluate(async (id) => (await window.__coachreport.getReport(await window.__coachreport.db(), id))?.video?.dateiname ?? null, id);

		/** Chooses a video in „Fahrt“; its check takes 800 ms. The report has none yet, or `ALT.MOV`. */
		async function choose(page: Page, { old = false } = {}): Promise<void> {
			await seedReport(page);
			await page.goto(`/report/bewerten#${ID}`);
			await loaded(page);
			if (old) {
				await page.evaluate(async (id) => {
					const c = window.__coachreport;
					const info = { dateiname: 'ALT.MOV', groesse: 2000, dauer: 3 };
					// Under the copy lock, as the app does it: the cleanup of the start deletes a file no report points to yet.
					const lock = (await c.holdLock(c.copyLock(id)))!;
					const name = await c.writeVideo(id, new File([new Uint8Array(info.groesse)], info.dateiname), () => {}, new AbortController().signal);
					await c.setVideoRef(await c.db(), id, name, info);
					lock.release();
				}, ID);
				await page.reload();
				await loaded(page);
			}
			await toStation(page, 'Fahrt').click();
			const main = page.getByRole('main');
			// The old file is no video, so the card names it below the reason.
			await expect(old ? main.getByText(/^ALT\.MOV, /) : main.getByRole('button', { name: 'Video wählen' })).toBeVisible();
			await slowVideoCheck(page, 800);
			const chooser = page.waitForEvent('filechooser');
			await main.getByRole('button', { name: old ? 'Anderes Video' : 'Video wählen' }).click();
			await (await chooser).setFiles('tests/fixtures/quer-2s.mp4');
		}

		test('a video still being checked is taken although the page has gone, but never into another report', async ({ page }) => {
			await seedReport(page, OTHER, 'Jona B.');
			await choose(page);
			await toStation(page, 'Bewerten').click();
			await expect.poll(() => storedVideo(page, ID)).toBe('quer-2s.mp4');

			await page.evaluate(async (id) => window.__coachreport.removeVideo(await window.__coachreport.db(), id, async () => {}), ID);
			await choose(page, { old: true });
			await page.evaluate((id) => void (location.hash = id), OTHER);
			await expect(page.getByRole('textbox', { name: 'Fahrer*in' })).toHaveValue('Jona B.');
			await page.waitForTimeout(1500);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			expect(await storedVideo(page, OTHER)).toBeNull();
			expect(await storedVideo(page, ID)).toBe('ALT.MOV');

			// The question waits for the return into its report.
			await page.evaluate((id) => void (location.hash = id), ID);
			await expect(page.getByRole('textbox', { name: 'Fahrer*in' })).toHaveValue('Mara K.');
			await expect(replace(page)).toContainText('ALT.MOV');
		});

		for (const [when, loading] of MOMENTS) {
			test(`„Video ersetzen?“ shows in the station the user has gone to (${when})`, async ({ page }) => {
				await choose(page, { old: true });
				if (loading) await slowly(page, 1500);
				await toStation(page, 'Bewerten').click();
				await expect(station(page, 'Bewerten')).toBeVisible();
				await expect(replace(page)).toContainText('ALT.MOV');
				await expect(page).toHaveURL(`/report/bewerten#${ID}`);
				await replace(page).getByRole('button', { name: 'Behalten' }).click();
				await expect(replace(page)).toBeHidden();
				await expect(page).toHaveURL(`/report/bewerten#${ID}`);
				// The question left no entry of its own behind.
				await page.goBack();
				await expect(page).toHaveURL(`/report/fahrt#${ID}`);
				await expect(page.getByRole('main').getByText(/^ALT\.MOV, /)).toBeVisible();
				await page.waitForTimeout(300);
				await expect(page.getByRole('dialog')).toHaveCount(0);
			});
		}

		test('Back to the entry of a question that is gone leaves no sheet without a sight', async ({ page }) => {
			await choose(page, { old: true });
			await expect(replace(page)).toBeVisible();
			// A tap on the arrow that came just before the question.
			await toStation(page, 'Bewerten').evaluate((button: HTMLElement) => button.click());
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
			// It was no answer: the question comes again here, and the file is still there to take.
			await expect(replace(page)).toContainText('ALT.MOV');
			await replace(page).getByRole('button', { name: 'Ersetzen' }).click();
			await expect.poll(() => storedVideo(page, ID)).toBe('quer-2s.mp4');
			// It is not as long as the one before.
			await page.getByRole('dialog', { name: 'Video der Fahrt' }).getByRole('button', { name: 'Schließen' }).click();
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await expect.poll(() => entry(page)).not.toContain('bogen');
			await page.goBack();
			await expect(page).toHaveURL(`/report/fahrt#${ID}`);
			await expect(page.getByText('quer-2s.mp4', { exact: true })).toBeVisible();
			await expect.poll(() => entry(page)).not.toContain('bogen');
			await page.goBack();
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		});
	});
});
