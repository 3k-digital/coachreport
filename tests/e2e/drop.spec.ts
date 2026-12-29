import { expect, test, type Page } from '@playwright/test';
import {
	allReports, band, dragFiles, failReads, fileAt, openApp, openContent, openNew, openStation, refuseCopies, refuseReportLocks, rememberDiscipline, REPORT_ID, reportFileText,
	seedReport, slowFileCheck, slowSession, slowVideoCheck, slowVideoChecks, storageFull, tab, videoReady, VIDEOS, type DroppedFile
} from './helpers.ts';

// Spec 6.7 and spec 2, 10: dropping a file anywhere in the window. The drags are synthetic DragEvents with a real
// DataTransfer.

const VIDEO = fileAt(VIDEOS.quer);
const drop = (page: Page, file = VIDEO) => dragFiles(page, [file]);
const hover = (page: Page, ...files: DroppedFile[]) => dragFiles(page, files, true);

const newSheet = (page: Page) => page.getByRole('dialog', { name: 'Neuer Report' });
/** The page says so itself while no sheet is open. */
const checking = (page: Page) => page.getByRole('status').filter({ hasText: 'Video wird geprüft' });
const waits = (page: Page) => newSheet(page).getByText('quer-2s.mp4 kommt dazu, sobald die Disziplin feststeht.');

const JONA = '1c7d4d2f-6e3b-4a8f-8b2c-3d4e5f6a7b8c';
/** When a check of 800 ms ends after the tap on „Weiter bei …“. */
const MOMENTS = [
	['the report shows', false],
	['its page loads', true]
] as const;
/** From now on the code of every page takes 1.5 s. */
const slowPages = (page: Page) =>
	page.route('**/_app/immutable/nodes/*.js', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1500));
		await route.continue();
	});

const reportOf = (page: Page, id = REPORT_ID) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		return (await c.getReport(await c.db(), id)) ?? null;
	}, id);

const veil = (page: Page) => page.getByTestId('ablage');

test('a video dropped on the start page without a known discipline waits for the choice in the sheet', async ({ page }) => {
	await openApp(page);
	const sheet = newSheet(page);
	expect(await drop(page)).toBe(true);
	await expect(waits(page)).toBeVisible();
	expect(await allReports(page)).toEqual([]);
	// Whoever closes the sheet leaves nothing behind (spec 2, 5.3).
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();
	await openNew(page);
	await expect(waits(page)).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();

	await drop(page);
	await expect(waits(page)).toBeVisible();
	await sheet.getByRole('button', { name: 'Ski alpin' }).click();
	await expect(page).toHaveURL(/\/report\/bewerten#/);
	await expect.poll(async () => (await allReports(page)).map((r) => [r.disziplin, r.auswahl.length, r.video?.dateiname])).toEqual([['Ski', 17, 'quer-2s.mp4']]);
});

test('a video dropped on the start page with a known discipline creates the report at once', async ({ page }) => {
	await openApp(page);
	await rememberDiscipline(page, 'Snowboard');
	await slowVideoCheck(page, 500);
	await drop(page);
	await expect(checking(page)).toBeVisible();
	await expect(newSheet(page)).toBeHidden();
	await expect(page).toHaveURL(/\/report\/bewerten#/);
	await expect.poll(async () => (await allReports(page)).map((r) => [r.disziplin, r.auswahl.length, r.video?.dateiname])).toEqual([['Snowboard', 16, 'quer-2s.mp4']]);
});

for (const [when, loading] of MOMENTS) {
	test(`a video still being checked when the user opens a report creates none and pulls nobody back (${when})`, async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		await rememberDiscipline(page);
		await openApp(page);
		await slowVideoCheck(page, 800);
		if (loading) await slowPages(page);
		await drop(page);
		await expect(checking(page)).toBeVisible();
		await page.getByRole('link', { name: /^Weiter bei/ }).click();
		const opened = /\/report\/[a-z]+#5c2d9e1f/;
		await expect(page).toHaveURL(opened);
		await page.waitForTimeout(1500);
		await expect(page).toHaveURL(opened);
		expect(await allReports(page)).toHaveLength(1);
	});

	test(`a report file still being checked when the user opens a report goes to the list and pulls nobody into it (${when})`, async ({ page }) => {
		await openApp(page);
		await seedReport(page, { id: JONA, over: { fahrerin: 'Jona B.', bewertungen: [], rangfolge: [] } });
		const body = await reportFileText(page);
		await openApp(page);
		await slowFileCheck(page, 800);
		if (loading) await slowPages(page);
		await drop(page, { name: 'mara.coachreport.txt', type: 'text/plain', body });
		await expect(page.getByRole('status').filter({ hasText: 'Report-Datei wird geprüft' })).toBeVisible();
		await page.getByRole('link', { name: /^Weiter bei/ }).click();
		await expect(page).toHaveURL(`/report/bewerten#${JONA}`);
		await expect.poll(async () => (await allReports(page)).length).toBe(2);
		await page.waitForTimeout(1000);
		await expect(page).toHaveURL(`/report/bewerten#${JONA}`);

		// The next tap rates the report the user opened.
		await page.getByRole('button', { name: 'gelb' }).click();
		await expect.poll(async () => (await reportOf(page, JONA))?.bewertungen.length).toBe(1);
		expect((await reportOf(page))?.bewertungen).toEqual([]);
		await page.goBack();
		await expect(page).toHaveURL('/');
		await expect(page.getByRole('list', { name: 'Reports' }).getByText('Mara K.')).toBeVisible();
	});
}

test('a video dropped just before the user opens a report creates none', async ({ page }) => {
	await openApp(page);
	await seedReport(page);
	await rememberDiscipline(page);
	await openApp(page);
	// So long the app reads the discipline, before it looks at the video.
	await slowSession(page, 700);
	await drop(page);
	await page.getByRole('link', { name: /^Weiter bei/ }).click();
	await expect(page).toHaveURL(`/report/bewerten#${REPORT_ID}`);
	await page.waitForTimeout(2000);
	expect(await allReports(page)).toHaveLength(1);
	expect(await page.evaluate(() => window.__coachreport.current.id)).toBe(REPORT_ID);
	await expect(page.getByRole('button', { name: 'Gelb', exact: true })).toBeVisible();
});

for (const known of [true, false]) {
	test(`a video that is ready while a link hangs is kept if the user stays on the start page (discipline ${known ? 'known' : 'open'})`, async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		if (known) await rememberDiscipline(page);
		await openApp(page);
		await slowPages(page);
		await slowVideoCheck(page, 200);
		await drop(page);
		await page.getByRole('link', { name: /^Weiter bei/ }).click();
		await expect(checking(page)).toBeVisible();
		await expect(checking(page)).toHaveCount(0);
		expect(await allReports(page)).toHaveLength(1);
		// Another way back to the page ends the one that hangs.
		await page.evaluate(() => {
			const link = document.createElement('a');
			link.href = '/';
			document.body.append(link);
			link.click();
			link.remove();
		});
		if (!known) {
			await expect(waits(page)).toBeVisible();
			await newSheet(page).getByRole('button', { name: 'Ski alpin' }).click();
		}
		await expect.poll(async () => (await allReports(page)).map((r) => r.video?.dateiname ?? null).sort()).toEqual([null, 'quer-2s.mp4']);
		await expect(page).toHaveURL(/\/report\/bewerten#(?!5c2d9e1f)/);
	});
}

test.describe('a check of a dropped video, given up by closing the sheet', () => {
	/** The first video never gets its source, so its check ends only after 8 s, when the app stops waiting for a picture. */
	async function giveUpCheck(page: Page): Promise<void> {
		await openApp(page);
		await rememberDiscipline(page);
		await page.evaluate(() => {
			const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
			let first = true;
			Object.defineProperty(HTMLMediaElement.prototype, 'src', {
				...src,
				set(this: HTMLMediaElement, value: string) {
					if (!first) src.set!.call(this, value);
					first = false;
				}
			});
		});
		await drop(page);
		await expect(checking(page)).toBeVisible();
		await openNew(page);
		await expect(newSheet(page).getByText('Video wird geprüft')).toBeVisible();
		await page.keyboard.press('Escape');
		await expect(newSheet(page)).toBeHidden();
	}

	test('the page no longer says that it runs', async ({ page }) => {
		await giveUpCheck(page);
		await expect(checking(page)).toHaveCount(0, { timeout: 500 });
	});

	test('its hidden video goes at once, so the next one has the decoder for itself', async ({ page }) => {
		await giveUpCheck(page);
		await expect(page.locator('video')).toHaveCount(0, { timeout: 500 });
	});

	test('the next dropped video is taken', async ({ page }) => {
		await giveUpCheck(page);
		await drop(page, fileAt(VIDEOS.hoch));
		await expect(page).toHaveURL(/\/report\/bewerten#/);
		await expect.poll(async () => (await allReports(page)).map((r) => r.video?.dateiname)).toEqual(['hoch-2s.mp4']);
	});
});

test('a dropped video whose report cannot be created: the sheet says so, and nothing is stored', async ({ page }) => {
	const failure = newSheet(page).getByRole('alert');
	await openApp(page);
	await refuseReportLocks(page, 2);
	await drop(page);
	await newSheet(page).getByRole('button', { name: 'Ski alpin' }).click();
	await expect(failure).toHaveText('Der Report wurde nicht angelegt. Versuche es noch einmal.');
	await expect(waits(page)).toHaveCount(0);
	await page.keyboard.press('Escape');
	await expect(newSheet(page)).toBeHidden();

	// With a known discipline no sheet is open: it opens for the sentence.
	await rememberDiscipline(page);
	await drop(page);
	await expect(failure).toHaveText('Der Report wurde nicht angelegt. Versuche es noch einmal.');
	expect(await allReports(page)).toEqual([]);
	await drop(page);
	await expect(page).toHaveURL(/\/report\/bewerten#/);
	await expect.poll(async () => (await allReports(page)).map((r) => r.video?.dateiname)).toEqual(['quer-2s.mp4']);
});

test('the veil over the start page says that a new report is created', async ({ page }) => {
	await openApp(page);
	await hover(page, VIDEO);
	await expect(veil(page)).toContainText('Video hier ablegen');
	await expect(veil(page)).toContainText('Ein neuer Report entsteht mit diesem Video.');
	await expect(veil(page)).toHaveAttribute('data-art', 'blau');
	await page.evaluate(() => {
		const dt = new DataTransfer();
		dt.items.add(new File(['x'], 'quer-2s.mp4', { type: 'video/mp4' }));
		document.body.dispatchEvent(new DragEvent('dragleave', { bubbles: true, dataTransfer: dt }));
	});
	await expect(veil(page)).toHaveCount(0);
});

test('two files show "Bitte nur eine Datei ablegen." and take nothing', async ({ page }) => {
	await openApp(page);
	const two = [VIDEO, { ...VIDEO, name: 'b.mp4' }];
	await hover(page, ...two);
	await expect(veil(page)).toContainText('Bitte nur eine Datei ablegen.');
	await expect(veil(page)).toHaveAttribute('data-art', 'grau');
	expect(await dragFiles(page, two)).toBe(true);
	await expect(veil(page)).toContainText('Bitte nur eine Datei ablegen.');
	await expect(page).toHaveURL('/');
	expect(await allReports(page)).toEqual([]);
});

test('an unplayable video dropped on the start page shows its message in the sheet and creates no report', async ({ page }) => {
	await openApp(page);
	await rememberDiscipline(page);
	await drop(page, fileAt('tests/fixtures/ton.m4a', 'audio/mp4'));
	const message = newSheet(page).getByRole('alert');
	await expect(message).toContainText('Dieses Video spielt hier nicht ab. Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.');
	await expect(newSheet(page).getByRole('button', { name: 'Video wählen', exact: true })).toBeVisible();
	await expect(page).toHaveURL('/');
	expect(await allReports(page)).toEqual([]);
});

test.describe('a video dropped on a report (spec 2, 10)', () => {
	const STATIONS = ['fahrt', 'bewerten', 'fazit', 'teilen'] as const;
	const LEER = { bewertungen: [], rangfolge: [] };
	const question = (page: Page) => page.getByRole('dialog', { name: 'Video ersetzen?' });
	const videoName = async (page: Page) => (await reportOf(page))?.video?.dateiname ?? null;
	const inStation = (page: Page, station: string) => expect(page).toHaveURL(`/report/${station}#${REPORT_ID}`);

	for (const station of STATIONS) {
		test(`a video dropped on a station with a video asks "Video ersetzen?", without one it is taken (${station})`, async ({ page }) => {
			await openStation(page, station, { over: LEER });
			await hover(page, VIDEO);
			await expect(veil(page)).toHaveAttribute('data-art', 'blau');
			await expect(veil(page)).toContainText('Video hier ablegen');
			await expect(veil(page)).toContainText('Es wird geprüft und in diesen Report übernommen.');
			expect(await drop(page)).toBe(true);
			await expect.poll(async () => (await reportOf(page))?.videoVerweis ?? null).not.toBeNull();
			expect(await videoName(page)).toBe('quer-2s.mp4');
			await videoReady(page);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await inStation(page, station);

			const other = fileAt(VIDEOS.hoch);
			await hover(page, other);
			await expect(veil(page)).toHaveAttribute('data-art', 'blau');
			await expect(veil(page)).toContainText('Video hier ablegen');
			await expect(veil(page)).toContainText('Bevor es das jetzige Video ersetzt, fragt die App nach.');
			await drop(page, other);
			await expect(question(page)).toContainText('quer-2s.mp4 verschwindet von diesem Gerät, sobald das neue Video gespeichert ist. Die Standbilder bleiben.');
			await question(page).getByRole('button', { name: 'Behalten' }).click();
			await expect(question(page)).toBeHidden();
			expect(await videoName(page)).toBe('quer-2s.mp4');

			await drop(page, other);
			await question(page).getByRole('button', { name: 'Ersetzen' }).click();
			await expect.poll(() => videoName(page)).toBe('hoch-2s.mp4');
			await expect(question(page)).toBeHidden();
			await inStation(page, station);
		});
	}

	test('two clicks on "Ersetzen" in one task start one copy', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: LEER });
		await refuseCopies(page, false);
		await drop(page, fileAt(VIDEOS.hoch));
		await question(page).getByRole('button', { name: 'Ersetzen' }).evaluate((button: HTMLElement) => {
			button.click();
			button.click();
		});
		await expect.poll(() => videoName(page)).toBe('hoch-2s.mp4');
		await expect(question(page)).toBeHidden();
		await page.waitForTimeout(300);
		expect(await page.evaluate(() => (window as unknown as { copies(): number }).copies())).toBe(1);
	});

	const WAYS = {
		'in the station': async () => {},
		'after the station was left': async (page: Page) => {
			await tab(page, 'Fazit').click();
			await inStation(page, 'fazit');
		},
		'after the report was left': async (page: Page) => {
			await page.getByRole('button', { name: 'Zur Startseite' }).click();
			await page.getByRole('link', { name: /^Weiter bei/ }).click();
			// The report shows; its station does a moment earlier, and takes nothing yet.
			await expect(page.getByRole('banner')).toContainText('Mara K.');
		}
	};
	for (const [when, leave] of Object.entries(WAYS)) {
		test(`a slow check of an older video does not discard the newer one (${when})`, async ({ page }) => {
			await openStation(page, 'bewerten', { over: LEER });
			// The second one is the same video, checked again where the user has come back to.
			await slowVideoChecks(page, when === 'after the report was left' ? 2 : 1, 1500);
			await drop(page, fileAt(VIDEOS.hoch));
			await expect(page.getByRole('banner')).toContainText('Video wird geprüft');
			await leave(page);
			await drop(page);
			await expect.poll(() => videoName(page)).toBe('quer-2s.mp4');
			await page.waitForTimeout(1800);
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await expect(page.getByRole('banner')).not.toContainText('Video wird geprüft');
			expect(await videoName(page)).toBe('quer-2s.mp4');
		});
	}

	/** Opens the report from the start page, which takes a second, and drops `file` as soon as it shows. */
	async function dropAtOnce(page: Page, file: DroppedFile): Promise<void> {
		await page.getByRole('button', { name: 'Zur Startseite' }).click();
		// In the same task as the name in the header, so nothing has happened in between.
		await page.evaluate(({ name, type, base64 }) => {
			const dataTransfer = new DataTransfer();
			dataTransfer.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], name, { type }));
			new MutationObserver((_, observer) => {
				if (!location.pathname.startsWith('/report/') || !document.querySelector('header')?.textContent?.includes('Mara K.')) return;
				observer.disconnect();
				document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
			}).observe(document.body, { subtree: true, childList: true, characterData: true });
		}, { ...file, base64: file.body.toString('base64') });
		await slowSession(page, 1000);
		await page.getByRole('link', { name: /^Weiter bei/ }).click();
	}

	test('a video dropped as soon as the report shows is taken', async ({ page }) => {
		await openStation(page, 'bewerten', { over: LEER });
		await dropAtOnce(page, VIDEO);
		await expect.poll(() => videoName(page)).toBe('quer-2s.mp4');
		await inStation(page, 'bewerten');
	});

	test('a video dropped as soon as the report shows asks before it replaces the old one', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: LEER });
		await dropAtOnce(page, fileAt(VIDEOS.hoch));
		await expect(question(page)).toContainText('quer-2s.mp4 verschwindet von diesem Gerät');
		expect(await videoName(page)).toBe('quer-2s.mp4');
	});

	test('a video dropped on a report whose old one could not be read asks first (ruling R40)', async ({ page }) => {
		await openStation(page, 'fazit', { video: 'quer', over: LEER });
		await page.getByRole('button', { name: 'Zur Startseite' }).click();
		await expect(page).toHaveURL('/');
		await failReads(page, 'UnknownError');
		await page.evaluate((id) => window.__coachreport.nav.go(`/report/fazit#${id}`), REPORT_ID);
		await expect(page.getByRole('region', { name: 'Video', exact: true }).getByText('Video fehlt', { exact: true })).toBeVisible();
		await drop(page, fileAt(VIDEOS.hoch));
		await expect(question(page)).toContainText('quer-2s.mp4 verschwindet von diesem Gerät');
		await question(page).getByRole('button', { name: 'Behalten' }).click();
		await expect(question(page)).toBeHidden();
		expect(await videoName(page)).toBe('quer-2s.mp4');
		// The veil says so before the drop.
		await hover(page, fileAt(VIDEOS.hoch));
		await expect(veil(page)).toContainText('Bevor es das jetzige Video ersetzt, fragt die App nach.');
	});

	test('its message waits until an open sheet has closed', async ({ page }) => {
		await openStation(page, 'fazit', { over: LEER });
		const refusal = page.getByText('Dieses Video spielt hier nicht ab.');
		const content = await openContent(page);
		await drop(page, fileAt('tests/fixtures/ton.m4a', 'audio/mp4'));
		await expect(page.getByRole('banner').getByText('Video wird geprüft')).toHaveCount(0);
		await expect(content).toBeVisible();
		await expect(refusal).toBeHidden();
		await page.keyboard.press('Escape');
		await expect(refusal).toBeVisible();
		await page.goBack();
		await expect(refusal).toBeHidden();
		await inStation(page, 'fazit');
		// Read is read.
		await page.waitForTimeout(400);
		await expect(refusal).toBeHidden();
	});

	const REMOVING = {
		'in „Fahrt“': async (page: Page) => {
			await page.getByRole('main').getByRole('button', { name: 'Video entfernen' }).click();
			const sheet = page.getByRole('dialog', { name: 'Video entfernen?' });
			await expect(sheet).toBeVisible();
			return () => sheet.getByRole('button', { name: 'Video entfernen' }).click();
		},
		'in „Speicher“': async (page: Page) => {
			await storageFull(page);
			await band(page).getByRole('button', { name: 'Freigeben' }).click();
			const sheet = page.getByRole('dialog', { name: 'Speicher' });
			await sheet.getByRole('button', { name: 'Video entfernen' }).click();
			return async () => {
				await sheet.getByRole('button', { name: 'Entfernen' }).press('Enter');
				await expect.poll(() => videoName(page)).toBe('hoch-2s.mp4');
				await sheet.getByRole('button', { name: 'Schließen' }).click();
			};
		}
	};
	for (const [where, open] of Object.entries(REMOVING)) {
		test(`the old video is removed while the question waits: the new one is taken without it (${where})`, async ({ page }) => {
			await openStation(page, 'fahrt', { video: 'quer', over: LEER });
			await page.evaluate(() => void (document.querySelector('video')!.currentTime = 1.2));
			await slowVideoChecks(page, 1, 1500);
			await drop(page, fileAt(VIDEOS.hoch));
			await expect(page.getByRole('banner')).toContainText('Video wird geprüft');
			const remove = await open(page);
			// The check ends behind the sheet.
			await expect(page.getByRole('banner')).not.toContainText('Video wird geprüft');
			await remove();
			await expect.poll(() => videoName(page)).toBe('hoch-2s.mp4');
			await expect.poll(async () => (await reportOf(page))?.videoVerweis).not.toBeNull();
			await expect(page.getByRole('dialog')).toHaveCount(0);
			await videoReady(page);
			expect(await page.evaluate(() => document.querySelector('video')!.currentTime)).toBe(0);
		});
	}

	test('"Video ersetzen?" names the video that is back once the copy of the other one has failed', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: LEER });
		await page.evaluate(() => (window.__coachreport.hooks.pauseCopyAt = 1000));
		await drop(page, fileAt(VIDEOS.hoch));
		await question(page).getByRole('button', { name: 'Ersetzen' }).click();
		await page.waitForFunction(() => window.__coachreport.copyPaused());
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await drop(page, fileAt('tests/fixtures/kurz-1s.mp4'));
		await expect(question(page)).toContainText('hoch-2s.mp4 verschwindet von diesem Gerät');
		// The copy is written, but the report cannot take it.
		await page.evaluate(() => {
			const { put } = IDBObjectStore.prototype;
			(window as unknown as { heal(): void }).heal = () => (IDBObjectStore.prototype.put = put);
			IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
				if (this.name === 'reports') throw new DOMException('Simulated', 'QuotaExceededError');
				return put.apply(this, args);
			};
			window.__coachreport.releaseCopy();
		});
		await expect(question(page)).toContainText('quer-2s.mp4 verschwindet von diesem Gerät');
		await page.evaluate(() => (window as unknown as { heal(): void }).heal());
		await question(page).getByRole('button', { name: 'Behalten' }).click();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await videoName(page)).toBe('quer-2s.mp4');
	});

	test('a tap on the arrow just as the question opens is no answer: it comes again in the next station', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 680 });
		await openStation(page, 'fahrt', { video: 'quer', over: LEER });
		await slowVideoChecks(page, 1, 500);
		await drop(page, fileAt(VIDEOS.hoch));
		await page.evaluate(() => {
			const arrow = document.querySelector<HTMLElement>('button[aria-label="Zur Station Bewerten"]')!;
			new MutationObserver((_, observer) => {
				if (!document.querySelector('dialog[open]')) return;
				observer.disconnect();
				arrow.click();
			}).observe(document.body, { subtree: true, attributes: true });
		});
		await inStation(page, 'bewerten');
		await expect(question(page)).toContainText('quer-2s.mp4 verschwindet von diesem Gerät');
		await question(page).getByRole('button', { name: 'Ersetzen' }).click();
		await expect.poll(() => videoName(page)).toBe('hoch-2s.mp4');
		await inStation(page, 'bewerten');
	});

	test('the message about another duration is not over before it has shown', async ({ page }) => {
		await openStation(page, 'bewerten', { fehlt: true, over: LEER });
		const duration = page.getByText('Dieses Video ist 0:02 lang, das frühere war 0:34 lang.');
		await openContent(page);
		await drop(page);
		await expect.poll(async () => (await reportOf(page))?.videoVerweis ?? null).not.toBeNull();
		await drop(page, fileAt(VIDEOS.hoch));
		await expect(page.getByRole('banner')).not.toContainText('Video wird geprüft');
		await page.keyboard.press('Escape');
		await question(page).getByRole('button', { name: 'Behalten' }).click();
		await expect(duration).toBeVisible();
		await page.goBack();
		await expect(duration).toBeHidden();
		// Read is read.
		await page.waitForTimeout(400);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});

	test('a report that is only shown takes nothing, but keeps the browser from opening the file', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openStation(other, 'bewerten', { over: LEER });
		await openApp(page, `/report/bewerten#${REPORT_ID}`);
		await expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
		await hover(page, VIDEO);
		await expect(veil(page)).toHaveCount(0);
		expect(await drop(page)).toBe(true);
		await page.waitForTimeout(300);
		expect(await videoName(page)).toBeNull();
	});

	test('a report file on a station gets the grey veil with where it belongs', async ({ page }) => {
		await openStation(page, 'fahrt', { over: LEER });
		await hover(page, { name: 'mara.coachreport.txt', type: 'text/plain', body: '{}' });
		await expect(veil(page)).toHaveAttribute('data-art', 'grau');
		await expect(veil(page)).toContainText('Eine Report-Datei lädst du auf der Startseite.');
	});
});

test('a drag that does not tell the type shows the neutral veil', async ({ page }) => {
	await openApp(page);
	await hover(page, { name: 'datei', type: '', body: 'x' });
	await expect(veil(page)).toHaveAttribute('data-art', 'neutral');
	await expect(veil(page)).toContainText('Datei hier ablegen');
});

test('a page outside the reports shows nothing but keeps the browser from opening the file', async ({ page }) => {
	await openApp(page, '/ueber');
	await hover(page, VIDEO);
	await expect(veil(page)).toHaveCount(0);
	expect(await drop(page)).toBe(true);
	await expect(page).toHaveURL('/ueber');
	expect(await allReports(page)).toEqual([]);
});
