import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { COMMITS } from './global-setup.ts';
import { openMenu } from './helpers.ts';
import { FIRST_PORT } from './ports.ts';
import { PORTS, type BuildName } from './server.ts';

// Spec 9.4, 9.5, 10.2 to 10.4, 15 and the version tests of section 18. The specs run against server.ts,
// one port per worker, whose build a test switches between build-a and build-b (global-setup.ts).

test.use({ serviceWorkers: 'allow' });

const NAME = 'Coachreport Test-Build';
const ID = '3c9a1f20-6b4e-4d1a-9e57-0f8b2c6d4a11';
const YIELD = `Hier läuft jetzt eine andere Version von ${NAME}. Lade neu, um weiterzuarbeiten.`;
const UNSAVED = 'Diese Eingabe wurde nicht mehr gespeichert:';

function origin(): string {
	const index = test.info().parallelIndex;
	if (index >= PORTS) throw new Error(`server.ts serves ${PORTS} workers; this is worker ${index}`);
	return `http://localhost:${FIRST_PORT + index}`;
}

async function useBuild(name: BuildName): Promise<void> {
	const response = await fetch(`${origin()}/__wurzel/${name}`);
	expect(await response.text()).toBe(name);
}

async function openAt(page: Page, path = '/'): Promise<void> {
	await page.goto(origin() + path);
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await page.evaluate(() => window.__coachreport.started);
}

/** The line on top of the menu says it (spec 2, 11.2); afterwards the menu is closed again. */
async function expectInMenu(page: Page, line: RegExp): Promise<void> {
	const menu = await openMenu(page);
	await expect(menu.getByText(line)).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
}

/** A new window on the overview whose code comes from the service worker of the current build. */
async function controlledWindow(context: BrowserContext): Promise<Page> {
	const page = await context.newPage();
	await openAt(page);
	await expectInMenu(page, /^Offline bereit · Version /);
	if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
		await page.reload();
		await page.waitForFunction(() => window.__coachreport !== undefined);
	}
	await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
	return page;
}

async function seed(page: Page): Promise<void> {
	await page.evaluate(async (id) => {
		const c = window.__coachreport;
		const katalog = structuredClone(c.catalog);
		await c.createIfAbsent(await c.db(), { ...c.testRecord(id, { katalog, disziplin: 'Ski' }), fahrerin: 'Mara K.' }, []);
	}, ID);
}

/** Opens „Fahrt“ of the seeded report and types into `fields` while every save fails. */
async function unsavedInputs(page: Page, fields: Record<string, string>): Promise<void> {
	await page.goto(`${origin()}/report/fahrt#${ID}`);
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await expect(page.getByRole('textbox', { name: 'Coach' })).toBeEditable();
	await page.evaluate(() => (window.__coachreport.hooks.blockSaves = true));
	for (const [label, text] of Object.entries(fields)) {
		await page.getByRole('textbox', { name: label }).fill(text);
		await page.getByRole('textbox', { name: label }).blur();
	}
	const count = Object.keys(fields).length;
	await page.waitForFunction((n) => window.__coachreport.saveState.unsaved.size === n, count);
}

/** „Jetzt aktualisieren“ in `page` after the server moved to build-b. */
async function updateTo(page: Page, name: BuildName): Promise<void> {
	await useBuild(name);
	await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
	await expect(page.getByText('Neue Version bereit')).toBeVisible();
	// The page loads anew, once or twice; a menu opened before that would be gone again.
	await page.getByRole('button', { name: 'Jetzt aktualisieren' }).click();
	await expect(async () => {
		// An attempt that failed may have left the menu open, over the button that opens it.
		await page.keyboard.press('Escape');
		await expect(page.getByRole('dialog', { name: 'Menü' })).toBeHidden();
		await expect(page.getByText('Neue Version bereit')).toHaveCount(0);
		await expectInMenu(page, new RegExp(`Version [\\d.]+\\+${COMMITS[name]}`));
	}).toPass();
}

const cacheNames = (page: Page) => page.evaluate(() => caches.keys());
const heldLocks = (page: Page) => page.evaluate(async () => ((await navigator.locks.query()).held ?? []).map((l) => l.name));

test.beforeEach(async () => {
	await useBuild('a');
});

test('raised schema version: the old window yields and older code shows the refusal page', async ({ context }) => {
	const a = await context.newPage();
	await openAt(a);
	const b = await context.newPage();
	await b.goto(origin() + '/');
	await b.evaluate(
		() =>
			new Promise((ok) => {
				const r = indexedDB.open('coachreport', 2);
				r.onsuccess = () => {
					r.result.close();
					ok(null);
				};
			})
	);
	await expect(a.getByText(YIELD)).toBeVisible();
	await expect(a.getByRole('button', { name: 'Neu laden' })).toBeVisible();
	await a.reload();
	await expect(a.getByText(/stammen aus einer neueren Version/)).toBeVisible();
	await expect(a.getByText(`Deine Reports stammen aus einer neueren Version von ${NAME} und sind unverändert gespeichert. Diese Version kann sie nicht öffnen. Lade neu. Bleibt diese Meldung, versuche es später noch einmal.`)).toBeVisible();
	await expect(a.getByRole('button', { name: 'Neu laden' })).toBeVisible();
	await expect(a.getByText(/Version [\d.]+\+aaaaaaa/)).toBeVisible();
});

test('two windows, one updates: the other yields without data change and shows an unsaved text', async ({ context }) => {
	const a = await controlledWindow(context);
	const b = await controlledWindow(context);
	await seed(b);
	await unsavedInputs(b, { 'Fahrer*in': 'Lena S.' });

	await updateTo(a, 'b');

	const page = b.getByRole('alertdialog');
	await expect(page.getByText(YIELD)).toBeVisible();
	await expect(page.getByText(UNSAVED)).toHaveCount(1);
	await expect(page.getByText('Lena S.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Kopieren' })).toHaveCount(1);
	// The updated window works on with the new code and the data as it was.
	await expect(a.getByRole('link', { name: 'Weiter bei Mara K.' })).toBeVisible();
	await expect(a.getByText(YIELD)).toHaveCount(0);
});

test('a save that still hangs at the two-second deadline: the yield page lists that input and the one queued behind it', async ({ context }) => {
	const a = await controlledWindow(context);
	const b = await controlledWindow(context);
	await seed(b);
	await b.goto(`${origin()}/report/fahrt#${ID}`);
	await b.waitForFunction(() => window.__coachreport !== undefined);
	await expect(b.getByRole('textbox', { name: 'Coach' })).toBeEditable();
	// Every save waits and never ends: the first input is in flight, the second waits behind it.
	await b.evaluate(() => (window.__coachreport.hooks.holdSaves = true));
	await b.getByRole('textbox', { name: 'Fahrer*in' }).fill('Lena S.');
	await b.getByRole('textbox', { name: 'Fahrer*in' }).blur();
	await b.getByRole('textbox', { name: 'Coach' }).fill('Tom B.');
	await b.getByRole('textbox', { name: 'Coach' }).blur();
	expect(await b.evaluate(() => window.__coachreport.saveState.unsaved.size)).toBe(0);

	await updateTo(a, 'b');

	const page = b.getByRole('alertdialog');
	await expect(page.getByText(YIELD)).toBeVisible();
	await expect(page.getByText(UNSAVED)).toHaveCount(2);
	await expect(page.getByText('Lena S.')).toBeVisible();
	await expect(page.getByText('Tom B.')).toBeVisible();
	await expect.poll(() => heldLocks(b)).not.toContain(`report:${ID}`);
});

test('takeover without data change: old window yields on controllerchange, frees the report lock and shows two unsaved fields', async ({ context }) => {
	const a = await controlledWindow(context);
	const b = await controlledWindow(context);
	const before = await cacheNames(a);
	await seed(b);
	await unsavedInputs(b, { 'Fahrer*in': 'Lena S.', Coach: 'Tom B.' });
	expect(await heldLocks(b)).toContain(`report:${ID}`);

	await updateTo(a, 'b');

	const page = b.getByRole('alertdialog');
	await expect(page.getByText(YIELD)).toBeVisible();
	await expect(page.getByText(UNSAVED)).toHaveCount(2);
	await expect(page.getByText('Fahrer*in', { exact: true })).toBeVisible();
	await expect(page.getByText('Lena S.')).toBeVisible();
	await expect(page.getByText('Coach', { exact: true })).toBeVisible();
	await expect(page.getByText('Tom B.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Kopieren' })).toHaveCount(2);
	await expect.poll(() => heldLocks(b)).not.toContain(`report:${ID}`);
	// The page stands still and takes no input.
	await expect(b.locator('.app')).toHaveAttribute('inert', '');
	// Two builds of one app version have a store each.
	const after = await cacheNames(a);
	expect(before).toHaveLength(1);
	expect(after).toHaveLength(1);
	expect(after[0]).not.toBe(before[0]);
	expect(after[0]).toMatch(/^coachreport-/);
});

test('each build has its own store named by app version and commit (ticket 80)', async ({ context }) => {
	const a = await controlledWindow(context);
	const [nameA, ...others] = await cacheNames(a);
	expect(others).toHaveLength(0);
	expect(nameA).toMatch(new RegExp(`^coachreport-[\\d.]+\\+${COMMITS.a}$`));
	await updateTo(a, 'b');
	// Same app version, other commit: the old store is gone, the new one carries the new commit.
	expect(await cacheNames(a)).toEqual([nameA.replace(COMMITS.a, COMMITS.b)]);
});

test('offline line becomes ready and the app reloads offline', async ({ page, context }) => {
	await openAt(page);
	await expectInMenu(page, /^Offline bereit · Version [\d.]+\+aaaaaaa$/);
	await context.setOffline(true);
	await page.reload();
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await page.goto(origin() + '/impressum');
	await expect(page.getByRole('heading', { name: 'Impressum' })).toBeVisible();
	await page.goto(origin() + '/report/fahrt');
	await expect(page).toHaveURL(origin() + '/');
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await context.setOffline(false);
});

test('the store holds the manifest and the symbols of the instance (spec 9.4)', async ({ page }) => {
	await openAt(page);
	await expectInMenu(page, /^Offline bereit · Version /);
	const stored = await page.evaluate(async () => {
		const cache = await caches.open((await caches.keys()).find((k) => k.startsWith('coachreport-'))!);
		return (await cache.keys()).map((r) => new URL(r.url).pathname);
	});
	expect(stored).toEqual(
		expect.arrayContaining([
			'/manifest.webmanifest',
			'/favicon.ico',
			'/symbole/favicon.svg',
			'/symbole/apple-touch-icon.png',
			'/symbole/symbol-192.png',
			'/symbole/symbol-512.png',
			'/symbole/symbol-maskable-512.png'
		])
	);
});

test('failed upgrade shows the error page and keeps reports', async ({ page }) => {
	await openAt(page);
	await seed(page);
	await page.evaluate(() => (window.__coachreport.hooks.failUpgrade = true));
	await page.reload();
	await expect(page.getByText(`${NAME} konnte deine Reports nicht auf die neue Version umstellen. Sie sind unverändert gespeichert.`)).toBeVisible();
	await expect(page.getByText('Auf dem Gerät ist zu wenig Platz frei.', { exact: false })).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Erneut versuchen' })).toBeVisible();
	await expect(page.getByText(/Version [\d.]+\+aaaaaaa/)).toBeVisible();

	// A full storage gets the second sentence (ticket 87).
	await page.waitForFunction(() => window.__coachreport !== undefined);
	await page.evaluate(() => (window.__coachreport.hooks.failUpgrade = 'quota'));
	await page.getByRole('button', { name: 'Erneut versuchen' }).click();
	await expect(page.getByText('Auf dem Gerät ist zu wenig Platz frei. Gib Speicher frei und versuche es dann erneut.')).toBeVisible();

	await page.waitForFunction(() => window.__coachreport !== undefined);
	await page.evaluate(() => (window.__coachreport.hooks.failUpgrade = undefined));
	await page.reload();
	await expect(page.getByRole('link', { name: 'Weiter bei Mara K.' })).toBeVisible();
});

test('a blocked upgrade waits, says so after three seconds and goes on once the way is free', async ({ context }) => {
	const a = await context.newPage();
	await openAt(a);
	// A connection of the old window that does not react to `versionchange`.
	await a.evaluate(
		() =>
			new Promise((ok) => {
				const r = indexedDB.open('coachreport');
				r.onsuccess = () => ok((window.__coachreport.scratch.alt = r.result));
			})
	);
	const b = await context.newPage();
	await openAt(b);
	await b.evaluate(() => (window.__coachreport.hooks.raiseSchema = true));
	await b.reload();
	const notice = b.getByText(`${NAME} ist noch in einem anderen Fenster geöffnet. Schließe es oder lade es dort neu.`);
	await b.waitForTimeout(1500);
	await expect(notice).toHaveCount(0);
	await expect(notice).toBeVisible({ timeout: 4000 });
	// The old window's own connection yielded; only the stuck one still blocks.
	await expect(a.getByText(YIELD)).toBeVisible();
	await a.evaluate(() => (window.__coachreport.scratch.alt as IDBDatabase).close());
	await expect(b.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	await expect(notice).toHaveCount(0);
});

test.describe('a code chunk that fails to load (spec 15)', () => {
	test.use({ serviceWorkers: 'block' });

	const documents = (page: Page) => {
		let n = 0;
		page.on('request', (r) => r.isNavigationRequest() && r.frame() === page.mainFrame() && n++);
		return () => n;
	};

	test('reloads the page once and runs', async ({ page }) => {
		const count = documents(page);
		// Fails for the first load only (the preload and the import), then the file is back.
		await page.route('**/_app/immutable/entry/start.*.js', (route) => (count() < 2 ? route.abort() : route.continue()));
		await openAt(page);
		await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
		expect(count()).toBe(2);
	});

	test('reloads only once when it keeps failing', async ({ page }) => {
		await page.route('**/_app/immutable/entry/start.*.js', (route) => route.abort());
		const count = documents(page);
		await page.goto(origin() + '/');
		await expect.poll(count).toBe(2);
		await page.waitForTimeout(2000);
		expect(count()).toBe(2);
	});
});
