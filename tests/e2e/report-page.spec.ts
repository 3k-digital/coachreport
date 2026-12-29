import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { ReportRecord } from '../../src/lib/format/types.ts';
import { accept, allReports, openApp, openContent, openNew, opfsExists, rememberDiscipline, REPORT_ID, seedReport, slowSession, slowVideoCheck, stored, videoReady, VIDEOS, tab, type Seed } from './helpers.ts';

// Spec 4.4, 4.8, 5.1 to 5.3, 6.9 and spec 2, 6.1: the open report and its station „Fahrt“ with the details and the video.
// Spec 18: „Mit offenem Report trägt keine ausgehende Anfrage die Kennung.“

const reportOf = (page: Page, id = REPORT_ID) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		return (await c.getReport(await c.db(), id)) ?? null;
	}, id);

const holdsLock = (page: Page, id = REPORT_ID) => page.evaluate((id) => window.__coachreport.holdsReportLock(id), id);

/** Opens a page of the app at `path` with a seeded report without ratings; the seed happens on the start page first. */
async function openWith(page: Page, path: string, s: Seed = {}): Promise<void> {
	await openApp(page);
	await seedReport(page, { ...s, over: { bewertungen: [], rangfolge: [] } });
	await page.goto(path);
	await page.waitForFunction(() => window.__coachreport !== undefined);
}

/** The name in the header of the report. */
const rider = (page: Page) => page.getByRole('banner').getByText('Mara K.', { exact: true });

async function chooseVideo(page: Page, button: string, file: string): Promise<void> {
	const chooser = page.waitForEvent('filechooser');
	// On the PC the stage offers the choice, too.
	await page.getByRole('main').or(page.getByRole('dialog')).getByRole('button', { name: button }).click();
	await (await chooser).setFiles(file);
}

test('the report ID never leaves the fragment', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', (request) => requests.push(request.url()));
	await openApp(page);
	await rememberDiscipline(page);
	await (await openNew(page)).getByRole('button', { name: 'Ohne Video beginnen' }).click();
	await expect(page.getByRole('heading', { name: 'Bewerten' })).toBeVisible();
	const id = (await allReports(page))[0].kennung;
	const at = (path: string) => expect(page).toHaveURL(`${path}#${id}`);
	await at('/report/bewerten');

	await tab(page, 'Fahrt').click();
	await at('/report/fahrt');
	await page.getByRole('textbox', { name: 'Fahrer*in' }).fill('Mara K.');
	await expect.poll(async () => (await allReports(page))[0].fahrerin).toBe('Mara K.');

	await tab(page, 'Fazit').click();
	await at('/report/fazit');
	await expect(rider(page)).toBeVisible();
	await page.reload();
	await expect(rider(page)).toBeVisible();
	await at('/report/fazit');
	await tab(page, 'Teilen').click();
	await at('/report/teilen');
	expect(requests.filter((r) => r.includes(id))).toEqual([]);
});

test('„Fahrt“ without a report leads to the start page and creates nothing (spec 2, 5.3)', async ({ page }) => {
	await openApp(page);
	await rememberDiscipline(page);
	await page.goto('/report/fahrt');
	await expect(page).toHaveURL('/');
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	expect(await allReports(page)).toEqual([]);
});

test('delete report asks and names what is lost', async ({ page }) => {
	await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'hoch', stills: [{ merkmal: 'gb1' }] });
	await expect(rider(page)).toBeVisible();
	const name = (await reportOf(page))?.videoVerweis;
	expect(await opfsExists(page, `reports/${REPORT_ID}/${name}`)).toBe(true);

	await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
	const sheet = page.getByRole('dialog', { name: 'Report löschen?' });
	await expect(sheet).toContainText('Mara K.');
	await expect(sheet).toContainText('Video, Standbildern und allen Eingaben');
	await sheet.getByRole('button', { name: 'Behalten' }).click();
	await expect(sheet).toBeHidden();
	expect(await reportOf(page)).not.toBeNull();

	await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
	await sheet.getByRole('button', { name: 'Report löschen' }).click();
	await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	expect(await reportOf(page)).toBeNull();
	expect(await page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, REPORT_ID)).toBe(0);
	await expect.poll(() => opfsExists(page, `reports/${REPORT_ID}/${name}`)).toBe(false);
	expect(await holdsLock(page)).toBe(false);
	expect(await page.evaluate(() => window.__coachreport.saveState.unsaved.size)).toBe(0);
});

/** Test side only: writes of report records fail with a full storage, so the session keeps input unsaved. */
const reportPutsFull = (page: Page, full: boolean) =>
	page.evaluate((full) => {
		const w = window as unknown as { realPut?: IDBObjectStore['put'] };
		w.realPut ??= IDBObjectStore.prototype.put;
		const realPut = w.realPut;
		IDBObjectStore.prototype.put = full
			? function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
					if (this.name === 'reports') throw new DOMException('Simulated', 'QuotaExceededError');
					return realPut.apply(this, args);
				}
			: realPut;
	}, full);

/** Opens „Fahrt“ with one input that could not be saved (band „Änderungen werden nicht gespeichert.“). */
async function withUnsavedInput(page: Page): Promise<void> {
	await openWith(page, `/report/fahrt#${REPORT_ID}`);
	await reportPutsFull(page, true);
	await page.getByRole('textbox', { name: 'Coach' }).fill('Kim L.');
	await page.getByRole('textbox', { name: 'Coach' }).blur();
	await expect(page.getByText('Änderungen werden nicht gespeichert.')).toBeVisible();
}

async function confirmDelete(page: Page): Promise<void> {
	await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
	await page.getByRole('dialog', { name: 'Report löschen?' }).getByRole('button', { name: 'Report löschen' }).click();
}

test('a deletion that fails leaves the report editable, without leftover unsaved input', async ({ page }) => {
	await withUnsavedInput(page);
	await reportPutsFull(page, false);
	// The deletion fails with another error than a full storage.
	await page.evaluate(() => {
		const realDelete = IDBObjectStore.prototype.delete;
		IDBObjectStore.prototype.delete = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['delete']>) {
			IDBObjectStore.prototype.delete = realDelete;
			if (this.name === 'reports') throw new DOMException('Simulated', 'UnknownError');
			return realDelete.apply(this, args);
		};
	});
	await confirmDelete(page);
	await expect(page.getByText('Der Report ließ sich gerade nicht löschen. Versuche es noch einmal.')).toBeInViewport();
	expect(await reportOf(page)).not.toBeNull();
	// The input dropped for the deletion no longer counts as unsaved: no band, no prompt, no kept lock.
	await expect(page.getByText('Änderungen werden nicht gespeichert.')).toHaveCount(0);
	expect(await page.evaluate(() => window.__coachreport.saveState.unsaved.size)).toBe(0);

	// The report is editable again: a new input is saved.
	await page.getByRole('textbox', { name: 'Fahrer*in' }).fill('Mara Kern');
	await expect.poll(async () => (await reportOf(page))?.fahrerin).toBe('Mara Kern');
});

test('a deletion refused for a copy in another window opens the report again, read-only', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await withUnsavedInput(a);
	await reportPutsFull(a, false);
	await openApp(b);
	await b.evaluate(async (id) => {
		const c = window.__coachreport;
		c.scratch.copy = await c.holdLock(c.copyLock(id));
	}, REPORT_ID);

	await confirmDelete(a);
	await expect(a.getByText('Der Report ließ sich gerade nicht löschen. Für diesen Report wird gerade ein Video gespeichert.')).toBeInViewport();
	await expect(a.getByRole('status').filter({ hasText: 'Für diesen Report wird gerade ein Video gespeichert.' })).toBeVisible();
	expect(await reportOf(a)).not.toBeNull();
	await expect(a.getByText('Änderungen werden nicht gespeichert.')).toHaveCount(0);
	expect(await a.evaluate(() => window.__coachreport.saveState.unsaved.size)).toBe(0);

	// Once the copy lock is free, the report is editable again and saves.
	await b.evaluate(() => (window.__coachreport.scratch.copy as { release(): void }).release());
	await a.evaluate(() => window.__coachreport.broadcast({ kind: 'reports-geaendert' }));
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeEnabled();
	await a.getByRole('textbox', { name: 'Fahrer*in' }).fill('Mara Kern');
	await expect.poll(async () => (await reportOf(a))?.fahrerin).toBe('Mara Kern');
});

test('a replaced video is measured anew: every step shows the next frame of the new file (spec 5.4)', async ({ page }) => {
	await openWith(page, `/report/fahrt#${REPORT_ID}`);
	/** Plays long enough to measure, then goes frame by frame from the start; the times on the screen in ms. */
	const steps = async () => {
		await page.getByRole('button', { name: 'Abspielen' }).click();
		await page.waitForTimeout(700);
		await page.getByRole('button', { name: 'Anhalten' }).click();
		await page.evaluate(
			() =>
				new Promise<void>((resolve) => {
					const v = document.querySelector('video')!;
					const shown = (_: number, { mediaTime }: { mediaTime: number }) => (mediaTime === 0 ? resolve() : v.requestVideoFrameCallback(shown));
					v.requestVideoFrameCallback(shown);
					v.currentTime = 0;
				})
		);
		const times = [0];
		for (let i = 0; i < 4; i++) {
			const next = page.evaluate(
				() => new Promise<number>((resolve) => document.querySelector('video')!.requestVideoFrameCallback((_, { mediaTime }) => resolve(Math.round(mediaTime * 1000))))
			);
			await page.getByRole('button', { name: 'Ein Bild vor' }).click();
			times.push(await next);
		}
		return times;
	};

	await chooseVideo(page, 'Video wählen', 'tests/fixtures/schnell-1s.mp4');
	await videoReady(page);
	expect(await steps()).toEqual([0, 20, 40, 60, 80]);

	const before = await page.evaluate(() => document.querySelector('video')!.src);
	await chooseVideo(page, 'Anderes Video', VIDEOS.quer);
	await page.getByRole('dialog', { name: 'Video ersetzen?' }).getByRole('button', { name: 'Ersetzen' }).click();
	await page.waitForFunction((src) => document.querySelector('video')!.src !== src, before);
	await videoReady(page);
	// It is longer than the one before, and the message about that lies over the station.
	await page.getByRole('dialog', { name: 'Video der Fahrt' }).getByRole('button', { name: 'Schließen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	expect(await steps()).toEqual([0, 40, 80, 120, 160]);
});

test.describe('the answer to a chosen video, wherever the user stands in „Fahrt“ by then (spec 5.1, 5.3)', () => {
	const PHONE = { width: 360, height: 680 };
	const question = (page: Page) => page.getByRole('dialog', { name: 'Video ersetzen?' });
	const message = (page: Page) => page.getByRole('dialog', { name: 'Video der Fahrt' });

	/** The message shows over the other half, and the user stays there. */
	async function showsOverTheOtherHalf(page: Page, text: string): Promise<void> {
		await expect(message(page).getByText(text)).toBeInViewport();
		await page.goBack();
		await expect(message(page)).toBeHidden();
		await expect(tab(page, 'Gesamtbild')).toHaveAttribute('aria-selected', 'true');
		await expect(page.getByRole('textbox', { name: 'Gesamtbild' })).toBeVisible();
	}

	/** The check of the chosen file still runs while the user goes on to the other half. */
	async function chooseAndLeave(page: Page, button: string, file: string): Promise<void> {
		await slowVideoCheck(page, 800);
		await chooseVideo(page, button, file);
		await tab(page, 'Gesamtbild').click();
		await expect(page.getByRole('textbox', { name: 'Gesamtbild' })).toBeVisible();
	}

	test('phone: „Video ersetzen?“ shows over the other half and leaves the user there', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'quer' });
		await chooseAndLeave(page, 'Anderes Video', VIDEOS.hoch);
		await expect(question(page)).toBeVisible();
		await question(page).getByRole('button', { name: 'Ersetzen' }).click();
		await expect(question(page)).toBeHidden();
		await expect.poll(async () => (await reportOf(page))?.video?.dateiname).toBe('hoch-2s.mp4');
		await expect(tab(page, 'Gesamtbild')).toHaveAttribute('aria-selected', 'true');
		await page.getByRole('textbox', { name: 'Gesamtbild' }).fill('Ruhig');
		await expect.poll(async () => (await reportOf(page))?.gesamtbild).toBe('Ruhig');
	});

	test('phone: a question that Forward brings back shows over the other half', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'quer' });
		const remove = page.getByRole('dialog', { name: 'Video entfernen?' });
		await page.getByRole('button', { name: 'Video entfernen' }).click();
		await expect(remove).toBeVisible();
		await page.goBack();
		await expect(remove).toBeHidden();
		await tab(page, 'Gesamtbild').click();
		await page.goForward();
		await expect(remove).toBeVisible();
	});

	test('phone: a removal that fails says so over the other half, and can be tried again', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'quer' });
		const remove = page.getByRole('dialog', { name: 'Video entfernen?' });
		await page.getByRole('button', { name: 'Video entfernen' }).click();
		await expect(remove).toBeVisible();
		await page.goBack();
		await expect(remove).toBeHidden();
		await tab(page, 'Gesamtbild').click();
		await page.goForward();
		// Neither the removal nor its second try without the file works.
		await page.evaluate(() => {
			const { put } = IDBObjectStore.prototype;
			(window as unknown as { heal(): void }).heal = () => (IDBObjectStore.prototype.put = put);
			IDBObjectStore.prototype.put = () => {
				throw new DOMException('Simulated', 'UnknownError');
			};
		});
		await remove.getByRole('button', { name: 'Video entfernen' }).click();
		await expect(remove.getByRole('alert')).toHaveText('Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.');
		await expect(remove.getByRole('alert')).toBeInViewport({ ratio: 1 });
		expect((await reportOf(page))?.videoVerweis).not.toBeNull();

		await page.evaluate(() => (window as unknown as { heal(): void }).heal());
		await remove.getByRole('button', { name: 'Video entfernen' }).click();
		await expect(remove).toBeHidden();
		expect((await reportOf(page))?.videoVerweis).toBeNull();
		await expect(tab(page, 'Gesamtbild')).toHaveAttribute('aria-selected', 'true');
		// Without a video Forward brings no question back.
		await page.goForward();
		await expect(remove).toBeHidden();
	});

	test('phone: the refusal shows over the other half and leaves the text there', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`);
		await chooseAndLeave(page, 'Video wählen', 'tests/fixtures/ton.m4a');
		await page.getByRole('textbox', { name: 'Gesamtbild' }).fill('Ruhig');
		await expect(message(page)).toBeVisible();
		// The sheet takes the focus from the field, and with it goes the state of writing; the text stays.
		await expect(page.locator('[data-schreibt]')).toHaveCount(0);
		await showsOverTheOtherHalf(page, 'Dieses Video spielt hier nicht ab.');
		await expect.poll(async () => (await reportOf(page))?.gesamtbild).toBe('Ruhig');
	});

	test('phone: the question about a large video shows over the other half', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`);
		await page.evaluate(() => (window.__coachreport.hooks.largeVideoBytes = 1000));
		await chooseAndLeave(page, 'Video wählen', VIDEOS.quer);
		await expect(message(page).getByRole('button', { name: 'Trotzdem nehmen' })).toBeInViewport();
		await showsOverTheOtherHalf(page, 'Eine Fahrt reicht, kürzere Videos laden schneller');
		// Closed is no.
		expect((await reportOf(page))?.video).toBeNull();
	});

	test('phone: the note about another duration shows over the other half', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'quer' });
		await chooseAndLeave(page, 'Anderes Video', 'tests/fixtures/kurz-1s.mp4');
		await question(page).getByRole('button', { name: 'Ersetzen' }).click();
		await showsOverTheOtherHalf(page, 'Dieses Video ist 0:01 lang, das frühere war 0:02 lang.');
	});

	test('the refusal is whole in sight in a low window', async ({ page }) => {
		await page.setViewportSize({ width: 1000, height: 420 });
		await openWith(page, `/report/fahrt#${REPORT_ID}`);
		await chooseVideo(page, 'Video wählen', 'tests/fixtures/ton.m4a');
		await expect(message(page).getByText('Dieses Video spielt hier nicht ab.')).toBeInViewport();
		await expect(message(page).getByRole('button', { name: 'Anderes Video wählen' })).toBeInViewport({ ratio: 1 });
	});
});

test('the report lock is held through the stations and released on the start page (spec 4.8)', async ({ page }) => {
	await openWith(page, `/report/fahrt#${REPORT_ID}`);
	await expect(rider(page)).toBeVisible();
	await expect.poll(() => holdsLock(page)).toBe(true);

	for (const name of ['Bewerten', 'Fazit', 'Teilen']) {
		await tab(page, name).click();
		await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
		expect(await holdsLock(page)).toBe(true);
	}

	await page.getByRole('button', { name: 'Zur Startseite' }).click();
	await expect(page.getByRole('list', { name: 'Reports' })).toBeVisible();
	await expect.poll(() => holdsLock(page)).toBe(false);
});

test('a report open in another window is read-only here (spec 4.8)', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(b);
	await openWith(a, `/report/fahrt#${REPORT_ID}`);
	await a.goto('/');
	await openApp(a);
	await b.evaluate((id) => window.__coachreport.acquireReportLock(id), REPORT_ID);

	await a.goto(`/report/fahrt#${REPORT_ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeDisabled();
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toHaveValue('Mara K.');
	await expect(a.getByRole('button', { name: 'Video wählen' })).toHaveCount(0);

	const content = await openContent(a);
	await expect(content.getByRole('button', { name: 'Zur Startseite' })).toBeVisible();
	await expect(content.getByRole('button', { name: 'Report löschen' })).toHaveCount(0);
});

test('a read-only report becomes editable by itself once the other window lets go (spec 4.8, ticket 93)', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(b);
	await openWith(a, `/report/fahrt#${REPORT_ID}`);
	await a.goto('/');
	await openApp(a);
	await b.evaluate((id) => window.__coachreport.acquireReportLock(id), REPORT_ID);

	await a.goto(`/report/fahrt#${REPORT_ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeDisabled();

	// The other window changes the report and lets go: no broadcast, focus or reload reaches this window.
	await b.evaluate(async (id) => {
		const c = window.__coachreport;
		const session = await c.ReportSession.open(await c.db(), id);
		session.edit('fahrerin', 'Mara K. (neu)');
		await session.dispose();
		c.releaseReportLock(id);
	}, REPORT_ID);
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeEnabled();
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toHaveValue('Mara K. (neu)');
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toHaveCount(0);
	expect(await holdsLock(a)).toBe(true);
});

test('a copy in another window makes the report read-only until it ends, also without success (spec 4.8)', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openWith(a, '/');
	await openApp(b);
	await b.evaluate(async (id) => {
		const c = window.__coachreport;
		c.hooks.pauseCopyAt = 1000;
		c.scratch.job = c.startCopy(await c.db(), id, new File([new Uint8Array(5000)], 'NEU.MOV'), { dateiname: 'NEU.MOV', groesse: 5000, dauer: 3 });
	}, REPORT_ID);
	await b.waitForFunction(() => window.__coachreport.copyPaused());

	await a.goto(`/report/fahrt#${REPORT_ID}`);
	await expect(a.getByText('Für diesen Report wird gerade ein Video gespeichert.')).toBeVisible();
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeDisabled();
	// The copying window may open and change the report: this window does not keep its lock.
	expect(await holdsLock(a)).toBe(false);

	// The copy ends without success; the broadcast at its end lets this window look again.
	expect(await b.evaluate(async () => {
		const job = window.__coachreport.scratch.job as { abort(): Promise<void>; result: Promise<string> };
		await job.abort();
		return job.result;
	})).toBe('abgebrochen');
	await expect(a.getByRole('textbox', { name: 'Fahrer*in' })).toBeEnabled();
	await expect(a.getByText('Für diesen Report wird gerade ein Video gespeichert.')).toHaveCount(0);
	expect(await holdsLock(a)).toBe(true);
});

test.describe('a report whose session opens late, as on a slow device: what shows as ready takes every input', () => {
	const hint = (page: Page) => page.getByRole('textbox', { name: 'Hinweis' });
	const yellow = (page: Page) => page.getByRole('button', { name: 'Gelb', exact: true });
	const OLD = '2026-01-31T10:00:00.000Z';
	const seed: Seed = { video: 'quer', over: { bewertungen: [], rangfolge: [], geaendert: OLD } };

	const INPUTS: Record<string, [act: (page: Page) => Promise<void>, kept: (r: ReportRecord) => unknown, value: unknown]> = {
		'a hint': [
			async (page) => {
				await hint(page).focus();
				await page.keyboard.type('Hüfte');
				await page.keyboard.press('Escape');
			},
			(r) => r.bewertungen[0]?.hinweis,
			'Hüfte'
		],
		'a tap on the traffic light': [(page) => yellow(page).click(), (r) => r.bewertungen[0]?.ampel, 'gelb'],
		// The still has a store of its own; the report counts it as a change.
		'a key': [
			async (page) => {
				await videoReady(page);
				await page.keyboard.press('s');
				await accept(page);
				await expect(page.getByTestId('still-thumb')).toHaveCount(1);
			},
			(r) => r.geaendert !== OLD,
			true
		]
	};
	for (const [what, [act, kept, value]] of Object.entries(INPUTS)) {
		test(`${what} right after the station shows is stored`, async ({ page }) => {
			await openApp(page);
			await seedReport(page, seed);
			await openApp(page);
			await slowSession(page, 1500);
			await page.getByRole('link', { name: /^Weiter bei/ }).click();
			await act(page);
			await expect.poll(async () => kept(await stored(page))).toBe(value);
		});
	}

	test('until then the way back works, and it leads nowhere else afterwards', async ({ page }) => {
		await openApp(page);
		await seedReport(page, seed);
		await openApp(page);
		await slowSession(page, 1000);
		await page.getByRole('link', { name: /^Weiter bei/ }).click();
		await page.getByRole('button', { name: 'Zur Startseite' }).click();
		await expect(page).toHaveURL('/');
		await page.waitForTimeout(1200);
		await expect(page).toHaveURL('/');
		expect(await holdsLock(page)).toBe(false);
	});

	test.describe('on a phone that is turned meanwhile', () => {
		test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });
		test('the way back is there as well, beside the notch', async ({ page }) => {
			await openApp(page);
			await seedReport(page, seed);
			await openApp(page);
			await slowSession(page, 1500);
			await page.getByRole('link', { name: /^Weiter bei/ }).tap();
			await expect(page).toHaveURL(/bewerten/);
			const cdp = await page.context().newCDPSession(page);
			await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 44 } });
			await page.setViewportSize({ width: 680, height: 360 });
			const back = page.getByRole('button', { name: 'Zur Startseite' });
			await expect.poll(async () => (await back.boundingBox())?.x).toBe(44);
			await back.tap();
			await expect(page).toHaveURL('/');
		});
	});

	/** Read-only in the page, because another window has the report open. */
	async function readOnly(context: BrowserContext): Promise<{ page: Page; letGo: () => Promise<void> }> {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openApp(other);
		await seedReport(other, seed);
		await other.evaluate((id) => window.__coachreport.acquireReportLock(id), REPORT_ID);
		// So low that the input rolls.
		await page.setViewportSize({ width: 1280, height: 420 });
		await openApp(page, `/report/bewerten#${REPORT_ID}`);
		await expect(yellow(page)).toBeDisabled();
		await videoReady(page);
		return { page, letGo: () => other.evaluate((id) => window.__coachreport.releaseReportLock(id), REPORT_ID) };
	}

	test('one that is no longer read-only takes the first tap, and everything stays where it was', async ({ context }) => {
		const { page, letGo } = await readOnly(context);
		const wording = page.getByRole('button', { name: 'Merkmal im Wortlaut' });
		await wording.click();
		await wording.focus();
		const input = page.getByRole('region', { name: 'Merkmal 1 von 17' }).locator('> div');
		const rolled = () => input.evaluate((el) => el.scrollTop);
		await input.evaluate((el) => (el.scrollTop = 40));
		expect(await rolled()).toBe(40);
		await slowSession(page, 1000);
		await letGo();
		await expect(yellow(page)).toBeEnabled();
		await expect(wording).toBeFocused();
		await expect(wording).toHaveAttribute('aria-expanded', 'true');
		expect(await rolled()).toBe(40);
		await yellow(page).click();
		await expect.poll(async () => (await stored(page)).bewertungen[0]?.ampel).toBe('gelb');
	});

	test('an open content sheet stays, and offers the changes once they can be made', async ({ context }) => {
		const { page, letGo } = await readOnly(context);
		const content = await openContent(page);
		await slowSession(page, 1000);
		await letGo();
		await content.getByRole('button', { name: 'Merkmale wählen' }).click();
		const choice = page.getByRole('dialog', { name: 'Merkmale wählen' });
		await choice.getByRole('checkbox').first().click();
		await expect.poll(async () => (await stored(page)).auswahl.length).toBe(16);
	});
});

test('switching the discipline by two clicks in one task keeps the sentence about the ranking (spec 4.11)', async ({ page }) => {
	await openApp(page);
	const id = REPORT_ID;
	const missing = await page.evaluate(() => {
		const { merkmale } = window.__coachreport.catalog;
		return merkmale.find((m) => m.fassungen.Ski?.fassung && !m.fassungen.Snowboard?.fassung)!.id;
	});
	await seedReport(page, { over: { bewertungen: [{ merkmal: missing, ampel: 'rot', hinweis: '' }], rangfolge: [missing] } });
	await openApp(page, `/report/fahrt#${id}`);
	await page.getByRole('button', { name: 'Snowboard' }).click();
	const sheet = page.getByRole('dialog', { name: 'Disziplin wechseln?' });
	await sheet.getByRole('button', { name: 'Wechseln' }).evaluate((button: HTMLElement) => {
		button.click();
		button.click();
	});
	await expect(sheet).toBeHidden();
	await expect(page.getByText(/ steht nicht mehr in der Rangfolge\.$/)).toBeVisible();
	await expect(page).toHaveURL(`/report/fahrt#${id}`);
});

test('the sheet „Speicher“ removes the video of the open report, and the station follows (ticket 89)', async ({ page }) => {
	await openWith(page, `/report/fahrt#${REPORT_ID}`, { video: 'hoch' });
	await expect(page.getByText('hoch-2s.mp4', { exact: true })).toBeVisible();
	await page.evaluate(() => (window.__coachreport.saveState.full = true));
	await page.getByRole('alert').getByRole('button', { name: 'Freigeben' }).click();
	const sheet = page.getByRole('dialog', { name: 'Speicher' });
	await sheet.getByRole('button', { name: 'Video entfernen' }).click();
	await sheet.getByRole('button', { name: 'Entfernen' }).press('Enter');
	await expect(sheet).toContainText('Kein Report hat ein Video.');
	await sheet.getByRole('button', { name: 'Schließen' }).click();
	const video = page.getByRole('main').getByRole('region', { name: 'Video der Fahrt' });
	await expect(video).toContainText('Video entfernt');
	await expect(video).toContainText('hoch-2s.mp4, 0:02');
});
