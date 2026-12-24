import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { openApp, REPORT_ID, seedReport, stored, videoReady, VIDEOS, type Seed } from './helpers.ts';

// Spec 4.8: every window follows what another one saves, but a hidden one reads only once it is seen again. Chrome may
// freeze a hidden window in the middle of a transaction, and that one holds up every save of the window in front.

type Watched = { begun: string[]; heard: number };

/** A window of the app that notes each transaction on the reports. */
async function windowOf(context: BrowserContext): Promise<Page> {
	const page = await context.newPage();
	await page.addInitScript(() => {
		const w = window as unknown as Watched;
		Object.assign(w, { begun: [], heard: 0 });
		new BroadcastChannel('coachreport').addEventListener('message', () => w.heard++);
		const { transaction } = IDBDatabase.prototype;
		IDBDatabase.prototype.transaction = function (stores, ...rest) {
			if ([stores].flat().includes('reports')) w.begun.push(rest[0] ?? 'readonly');
			return transaction.call(this, stores, ...rest);
		};
	});
	return page;
}

const begun = (page: Page) => page.evaluate(() => (window as unknown as Watched).begun);

/** The browser tells the page that nobody sees it. What it reads and hears counts from here on. */
async function hide(page: Page): Promise<void> {
	await page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
		Object.assign(window, { begun: [], heard: 0 });
	});
}

/** Back in front: the page is seen again and gets the focus, as after a change of the tab. */
async function show(page: Page): Promise<void> {
	await page.evaluate(() => {
		Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
		window.dispatchEvent(new Event('focus'));
	});
}

/** The hidden window has heard of a change and had time to read. */
async function heard(page: Page): Promise<void> {
	await expect.poll(() => page.evaluate(() => (window as unknown as Watched).heard)).toBeGreaterThan(0);
	await page.waitForTimeout(300);
}

/** Window `front` has the report open in „Fahrt“ and may change it; `back` shows the page at `path`. */
async function twoWindows(context: BrowserContext, path: string, seed: Seed = {}): Promise<{ front: Page; back: Page }> {
	const front = await windowOf(context);
	const back = await windowOf(context);
	await openApp(front);
	await seedReport(front, { ...seed, over: { bewertungen: [], rangfolge: [] } });
	await front.goto(`/report/fahrt#${REPORT_ID}`);
	await expect(front.getByRole('textbox', { name: 'Fahrer*in' })).toBeEnabled();
	await openApp(back, path);
	return { front, back };
}

/** Types a name and waits until it is stored. */
async function rename(page: Page, name: string): Promise<void> {
	await page.getByRole('textbox', { name: 'Fahrer*in' }).fill(name);
	await expect.poll(async () => (await stored(page)).fahrerin).toBe(name);
}

test.describe('another window saves while this one is hidden', () => {
	const READERS: Record<string, { path: string; seed?: Seed; ready: (page: Page) => Promise<void>; shows: (page: Page, name: string) => Promise<void>; readings: number }> = {
		'the start page': {
			path: '/',
			ready: async () => {},
			shows: (page, name) => expect(page.getByRole('main')).toContainText(name),
			readings: 1
		},
		// The list below it reads for itself.
		'the sheet „Speicher“': {
			path: '/',
			seed: { video: 'quer' },
			ready: (page) => page.getByRole('button', { name: /^Speicher:/ }).click(),
			shows: (page, name) => expect(page.getByRole('dialog', { name: 'Speicher' })).toContainText(name),
			readings: 2
		},
		'a report that is only shown': {
			path: `/report/teilen#${REPORT_ID}`,
			ready: (page) => expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible(),
			shows: (page, name) => expect(page.getByRole('banner')).toContainText(name),
			readings: 1
		}
	};
	for (const [what, { path, seed, ready, shows, readings }] of Object.entries(READERS)) {
		test(`${what} reads nothing until it is seen again, then once`, async ({ context }) => {
			const { front, back } = await twoWindows(context, path, seed);
			await ready(back);
			await shows(back, 'Mara K.');
			await hide(back);
			await rename(front, 'Mara Kern');
			await rename(front, 'Mara Kernig');
			await heard(back);
			expect(await begun(back)).toEqual([]);

			await show(back);
			await shows(back, 'Mara Kernig');
			await back.waitForTimeout(300);
			expect(await begun(back)).toEqual(Array(readings).fill('readonly'));

			// In sight it follows at once, as before.
			await rename(front, 'Mara Kerner');
			await shows(back, 'Mara Kerner');
		});
	}
});

test('a report that another window lets go of while this one is hidden is read, and can be changed, once it is seen again', async ({ context }) => {
	const { front, back } = await twoWindows(context, `/report/fahrt#${REPORT_ID}`);
	const name = back.getByRole('textbox', { name: 'Fahrer*in' });
	await expect(name).toBeDisabled();
	await hide(back);
	await rename(front, 'Mara Kern');
	await front.goto('/');
	await expect.poll(() => back.evaluate((id) => window.__coachreport.holdsReportLock(id), REPORT_ID)).toBe(true);
	await back.waitForTimeout(300);
	expect(await begun(back)).toEqual([]);

	await show(back);
	await expect(name).toBeEnabled();
	await expect(name).toHaveValue('Mara Kern');
	await rename(back, 'Mara Kernig');
});

test('a video whose copy ends while the window is hidden is known when the person comes back, and the next save keeps it', async ({ context }) => {
	const page = await windowOf(context);
	await openApp(page);
	await seedReport(page, { over: { bewertungen: [], rangfolge: [] } });
	await openApp(page, `/report/fahrt#${REPORT_ID}`);
	await page.evaluate(() => void (window.__coachreport.hooks.pauseCopyAt = 1000));
	const chooser = page.waitForEvent('filechooser');
	await page.getByRole('main').getByRole('button', { name: 'Video wählen' }).click();
	await (await chooser).setFiles(VIDEOS.quer);
	await page.waitForFunction(() => window.__coachreport.copyPaused());
	await hide(page);
	await page.evaluate(() => window.__coachreport.releaseCopy());
	await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();
	await page.waitForTimeout(300);

	await show(page);
	await expect(page.getByText(/auf diesem Gerät gespeichert$/)).toBeVisible();
	await videoReady(page);
	await rename(page, 'Mara Kern');
	expect((await stored(page)).video?.dateiname).toBe('quer-2s.mp4');
});
