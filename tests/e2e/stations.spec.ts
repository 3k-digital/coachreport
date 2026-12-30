import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ReportData } from '../../src/lib/format/types.ts';
import {
	removeInStorage,
	band,
	chooseVideo,
	dropFile,
	failReads,
	fileAt,
	inRating,
	multiTap,
	openApp,
	openContent,
	openNew,
	openStation,
	refuseCopies,
	rememberDiscipline,
	REPORT_ID as ID,
	reportFileText,
	seedReport,
	settled,
	storageFull,
	stored,
	tab,
	videoReady,
	VIDEOS,
	withFeedback
} from './helpers.ts';

// Spec 2, 6.1, 6.2, 8.1, 8.2, 8.4, 11.1 and 11.2: one frame with a single video over the four stations of a report, the
// old addresses that lead there, the content sheet, the history, the bands and the messages about the video.

const OTHER = '1c7d4d2f-6e3b-4a8f-8b2c-3d4e5f6a7b8c';
const STATIONS = ['fahrt', 'bewerten', 'fazit', 'teilen'] as const;
const PHONE = { width: 360, height: 680 };

const cross = (page: Page) => page.getByRole('button', { name: 'Zur Startseite' });
const slow = (page: Page) => page.getByRole('button', { name: 'Zeitlupe' });
/** The rated feature: „Merkmal 3 von 17“. */
const feature = (page: Page, n: number, of = 17) => page.getByRole('region', { name: `Merkmal ${n} von ${of}`, exact: true });
const onStart = async (page: Page) => {
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
};
const video = (page: Page) =>
	page.evaluate(() => {
		const v = document.querySelector('video')!;
		return { stelle: v.currentTime, tempo: v.playbackRate, steht: v.paused, anzahl: document.querySelectorAll('video').length };
	});
/** The middle of an element in the window. */
const middle = async (target: Locator) => {
	const { x, y, width, height } = (await target.boundingBox())!;
	return [x + width / 2, y + height / 2] as const;
};
const playing = (page: Page) => page.evaluate(() => !document.querySelector('video')!.paused);

/** `/impressum` stands for the page before the app. */
async function openFromStart(page: Page): Promise<void> {
	await openApp(page);
	await seedReport(page, { over: { bewertungen: [] } });
	await page.goto('/impressum');
	await openApp(page);
	await page.getByRole('link', { name: /^Weiter bei Mara K/ }).click();
	await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	await expect(feature(page, 1)).toBeVisible();
}

test.describe('old addresses (spec 2, 6.1)', () => {
	const OLD = [
		['/report', 'bewerten', null],
		['/report/angaben', 'fahrt', 'Angaben'],
		['/report/gesamtbild', 'fahrt', 'Gesamtbild'],
		['/report/merkmale', 'bewerten', null],
		['/report/fehler', 'fazit', 'Fehler'],
		['/report/korrekturmassnahmen', 'fazit', 'Korrekturmaßnahmen'],
		['/report/weitergeben', 'teilen', null]
	] as const;

	test('every old address leads to its station, without an entry of its own', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openApp(page);
		await seedReport(page, { over: { bewertungen: [] } });
		for (const [old, station, half] of OLD) {
			await page.goto('/impressum');
			await page.goto(`${old}#${ID}`);
			await expect(page).toHaveURL(`/report/${station}#${ID}`);
			await expect(page.getByText('Mara K.', { exact: true })).toBeVisible();
			if (half) await expect(tab(page, half)).toHaveAttribute('aria-selected', 'true');
			await page.goBack();
			await expect(page).toHaveURL('/impressum');
		}
		// The half does not outlast the app: after a reload a station starts with its first one.
		await page.goto(`/report/fazit#${ID}`);
		await expect(tab(page, 'Fehler')).toHaveAttribute('aria-selected', 'true');
	});

	test('`/report` leads to where the report goes on', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { over: { auswahl: ['gb1'], bewertungen: [{ merkmal: 'gb1', ampel: 'rot', hinweis: '' }], rangfolge: ['gb1'] } });
		await page.goto(`/report#${ID}`);
		await expect(page).toHaveURL(`/report/teilen#${ID}`);
	});

	test('without an ID or with an unknown one every address leads to the start page', async ({ page }) => {
		test.slow();
		await openApp(page);
		for (const path of [...OLD.map(([old]) => old), ...STATIONS.map((s) => `/report/${s}`)]) {
			for (const hash of ['', '#gibt-es-nicht']) {
				await page.goto('/impressum');
				await page.goto(path + hash);
				await expect(page).toHaveURL('/');
				await page.goBack();
				await expect(page).toHaveURL('/impressum');
			}
		}
	});
});

test.describe('one video (spec 2, 6.2)', () => {
	test('the video is one element that plays on through a change of station', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await page.evaluate(() => {
			const v = document.querySelector('video')!;
			(v as unknown as { probe: number }).probe = 1;
			return v.play();
		});
		await tab(page, 'Fazit').click();
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(page.getByRole('heading', { name: 'Fazit', level: 1 })).toBeVisible();
		expect(
			await page.evaluate(() => {
				const v = document.querySelector('video')!;
				return [(v as unknown as { probe: number }).probe, v.paused, document.querySelectorAll('video').length];
			})
		).toEqual([1, false, 1]);
	});

	test('slow motion and position stay from Fahrt to Fazit; in Teilen the video rests', async ({ page }) => {
		await openStation(page, 'fahrt', { video: 'quer' });
		await slow(page).click();
		await page.keyboard.press('Shift+ArrowRight');
		await expect.poll(async () => (await video(page)).stelle).toBeCloseTo(1, 1);
		const { stelle } = await video(page);
		await tab(page, 'Fazit').click();
		await expect(slow(page)).toHaveAttribute('aria-pressed', 'true');
		expect(await video(page)).toEqual({ stelle, tempo: 0.5, steht: true, anzahl: 1 });

		await page.getByRole('button', { name: 'Abspielen' }).click();
		await expect.poll(() => playing(page)).toBe(true);
		await tab(page, 'Teilen').click();
		await expect(page.getByRole('heading', { name: 'Teilen', level: 1 })).toBeVisible();
		await expect.poll(() => playing(page)).toBe(false);
		await expect(page.locator('video')).toBeHidden();
		// The keys of the video rest with it.
		await page.keyboard.press('Space');
		await page.waitForTimeout(200);
		const rest = await video(page);
		expect([rest.steht, rest.anzahl]).toEqual([true, 1]);
		await expect.poll(async () => Math.abs((await stored(page)).videoposition - rest.stelle)).toBeLessThan(0.06);

		await tab(page, 'Fahrt').click();
		await expect(page.locator('video')).toBeVisible();
		expect(await video(page)).toEqual({ stelle: rest.stelle, tempo: 0.5, steht: true, anzahl: 1 });
	});

	for (const [name, file, width, height] of [['landscape', 'quer', 360, 680], ['upright', 'hoch', 360, 680], ['landscape', 'quer', 1280, 720], ['upright', 'hoch', 1280, 720]] as const) {
		test(`a ${name} video shows whole in every station, with nothing over it (${width} × ${height})`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openStation(page, 'fahrt', { video: file });
			const ratio = file === 'quer' ? 16 / 9 : 9 / 16;
			for (const station of ['fahrt', 'bewerten', 'fazit'] as const) {
				await openApp(page, `/report/${station}#${ID}`);
				await videoReady(page);
				// The place holds still once the size of the video is known.
				await expect.poll(async () => { const b = (await page.locator('video').boundingBox())!; return Math.abs(b.width / b.height - ratio); }).toBeLessThan(0.02);
				const covered = await page.evaluate(() => {
					const v = document.querySelector('video')!;
					const { left, right, top, bottom } = v.getBoundingClientRect();
					// The time bar reaches 8 px into the video for the finger.
					const points = [[left + 2, top + 2], [right - 2, top + 2], [left + 2, bottom - 10], [right - 2, bottom - 10], [(left + right) / 2, (top + bottom) / 2]];
					return points.filter(([x, y]) => !(document.elementFromPoint(x, y) ?? v).contains(v)).length;
				});
				expect(`${station}: ${covered}`).toBe(`${station}: 0`);
			}
		});
	}
});

test.describe('the way through a report (spec 2, 6.2, 8.4)', () => {
	test('phone: the arrows lead from the first feature to Fahrt and from the last to Fazit', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openStation(page, 'bewerten', { over: { auswahl: ['gb1', 'gb2'], bewertungen: [] } });
		const tools = page.getByRole('navigation', { name: 'Werkzeuge' });
		const press = async (name: string) => {
			// The arrows stand at the same place in every station: at once it would be the second half of a double tap.
			await page.waitForTimeout(400);
			await tools.getByRole('button', { name }).click();
		};
		await expect(feature(page, 1, 2)).toBeVisible();
		await press('Zur Station Fahrt');
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		await expect(tools.getByRole('button', { name: /^Zur Station/ })).toHaveCount(1);
		await press('Zur Station Bewerten');
		await expect(feature(page, 1, 2)).toBeVisible();
		await press('Nächstes Merkmal');
		await expect(feature(page, 2, 2)).toBeVisible();
		await expect(tools.getByRole('button', { name: 'Voriges Merkmal' })).toBeVisible();
		await press('Zur Station Fazit');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await press('Zur Station Teilen');
		await expect(page).toHaveURL(`/report/teilen#${ID}`);
		await expect(tools.getByRole('button', { name: /^Zur Station/ })).toHaveCount(1);
		await press('Zur Station Fazit');
		await press('Zur Station Bewerten');
		// The feature stayed.
		await expect(feature(page, 2, 2)).toBeVisible();
	});

	/** What a screen reader hears after a change of the page: SvelteKit reads out the title. */
	const said = (page: Page) => page.locator('#svelte-announcer');
	const APP = 'Coachreport Test-Build';

	test('every change of the station is told, by the title, which never names the rider', async ({ page }) => {
		await openFromStart(page);
		await expect(page).toHaveTitle(`Test · Bewerten · ${APP}`);
		for (const name of ['Fazit', 'Teilen', 'Fahrt', 'Bewerten']) {
			await tab(page, name).click();
			await expect(page).toHaveTitle(`Test · ${name} · ${APP}`);
			await expect(said(page)).toHaveText(`Test · ${name} · ${APP}`);
		}
		await cross(page).click();
		await onStart(page);
		await expect(page).toHaveTitle(`Test · ${APP}`);
	});

	test('PC: a click on the open station leaves no entry behind', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await openStation(page, 'bewerten');
		await tab(page, 'Fazit').click();
		await expect(page).toHaveURL(/fazit/);
		const depth = await page.evaluate(() => history.length);
		await tab(page, 'Fazit').click();
		await tab(page, 'Fazit').press('Enter');
		await page.waitForTimeout(300);
		expect(await page.evaluate(() => history.length)).toBe(depth);
		await page.goBack();
		await expect(page).toHaveURL(/bewerten/);
	});

	test.describe('phone: a focus that the way to another station has cost goes to the station', () => {
		test.use({ viewport: PHONE, hasTouch: true, isMobile: true });
		const arrow = (page: Page, name: string) => page.getByRole('navigation', { name: 'Werkzeuge' }).getByRole('button', { name: `Zur Station ${name}` });

		for (const how of ['key', 'tap'] as const) {
			test(`by ${how}, without a ring and without a text field`, async ({ page }) => {
				await openStation(page, 'fazit');
				for (const name of ['Teilen', 'Fazit', 'Bewerten']) {
					if (how === 'key') await arrow(page, name).press('Enter');
					else {
						// Longer than a double tap takes: the next arrow stands at the same place.
						await page.waitForTimeout(400);
						await arrow(page, name).tap();
					}
					await expect(page).toHaveTitle(`Test · ${name} · ${APP}`);
					await expect(said(page)).toHaveText(`Test · ${name} · ${APP}`);
					const station = page.getByRole('main', { name });
					// By key an arrow that is still there keeps the focus.
					if (how === 'tap' || name === 'Teilen') await expect(station).toBeFocused();
					else await expect(page.locator('body')).not.toBeFocused();
					expect(await station.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
				}
			});
		}
	});

	for (const reload of [false, true]) {
		test(`the cross leads to the start page; Back does not return into the report${reload ? ' (after a reload)' : ''}`, async ({ page }) => {
			await openFromStart(page);
			await tab(page, 'Fazit').click();
			await expect(page).toHaveURL(`/report/fazit#${ID}`);
			await tab(page, 'Teilen').click();
			await expect(page).toHaveURL(`/report/teilen#${ID}`);
			if (reload) {
				await page.reload();
				await expect(page.getByRole('heading', { name: 'Teilen', level: 1 })).toBeVisible();
			}
			await cross(page).click();
			await onStart(page);
			await page.goBack();
			await expect(page).toHaveURL('/impressum');
		});
	}

	test('a report opened by a link: the cross replaces the station by the start page', async ({ page }) => {
		await openApp(page);
		await seedReport(page);
		await page.goto('/impressum');
		await page.goto(`/report/fazit#${ID}`);
		await cross(page).click();
		await onStart(page);
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});

	test('Back walks through the stations; a change of feature is no entry', async ({ page }) => {
		await openFromStart(page);
		await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
		await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
		await expect(feature(page, 3)).toBeVisible();
		await tab(page, 'Fazit').click();
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await page.goBack();
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await expect(feature(page, 3)).toBeVisible();
		await page.goBack();
		await onStart(page);
	});

	test('another ID in the address opens the other report and keeps nothing of the first', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { id: OTHER, video: 'hoch', over: { fahrerin: 'Jona B.', bewertungen: [], videoposition: 0.3 } });
		await seedReport(page, { video: 'quer', over: { bewertungen: [] } });
		await page.goto('/impressum');
		await openApp(page, `/report/bewerten#${ID}`);
		await videoReady(page);
		await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
		await slow(page).click();
		await page.keyboard.press('Shift+ArrowRight');
		await expect.poll(async () => (await video(page)).stelle).toBeCloseTo(1, 1);

		await page.evaluate((id) => void (location.hash = id), OTHER);
		await expect(page.getByRole('banner').getByText('Jona B.', { exact: true })).toBeVisible();
		await expect(page.getByText('Mara K.')).toHaveCount(0);
		await expect(feature(page, 1)).toBeVisible();
		await expect(slow(page)).toHaveAttribute('aria-pressed', 'false');
		await videoReady(page);
		await expect.poll(async () => (await video(page)).stelle).toBeCloseTo(0.3, 1);
		expect((await video(page)).anzahl).toBe(1);
		await expect.poll(async () => (await stored(page)).videoposition).toBeCloseTo(1, 1);

		await cross(page).click();
		await onStart(page);
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});
});

test.describe('the content sheet (spec 2, 8.1)', () => {
	const PC = { width: 1280, height: 720 };
	const SIZES = [['phone', PHONE], ['PC', PC]] as const;
	const NAMES = { fahrt: 'Fahrt', bewerten: 'Bewerten', fazit: 'Fazit', teilen: 'Teilen' };
	const content = (page: Page) => page.getByRole('dialog', { name: /^Report (von|ohne)/ });
	const choice = (page: Page) => page.getByRole('dialog', { name: 'Merkmale wählen' });
	const question = (page: Page) => page.getByRole('dialog', { name: 'Report löschen?' });
	const stations = (page: Page) => content(page).getByRole('navigation', { name: 'Stationen' }).getByRole('link');
	const rows = (page: Page) => content(page).getByRole('list', { name: 'Merkmale' }).getByRole('button');
	const box = (page: Page, name: string) => choice(page).getByRole('checkbox', { name });
	const inStation = (page: Page, station: keyof typeof NAMES) =>
		expect(page.getByRole('heading', { name: NAMES[station], exact: true, level: 1 })).toBeVisible();
	const noSheet = (page: Page) => expect(page.locator('dialog[open]')).toHaveCount(0);
	const rated = (ratings: Record<string, ReportData['bewertungen'][number]['ampel']>) =>
		Object.entries(ratings).map(([merkmal, ampel]) => ({ merkmal, ampel, hinweis: '' }));
	const KURZ = { gb1: 'Rhythmisch und kurvenangepasst', gb2: 'Aktionen aus den Beinen', gb3: 'Skienden folgen den Skispitzen', gb4: 'Früh nach vorne', ksp1: 'Hoch-tief' };

	for (const [where, size] of SIZES) {
		test(`it lists four stations with their state and the features, open at the current one (${where})`, async ({ page }) => {
			await page.setViewportSize(size);
			const bewertungen = rated({ gb1: 'gruen', gb2: 'rot', gb3: 'gelb', gb4: 'orange', gb5: 'gruen', rgp1: 'gruen', rgp2: 'gruen', rgp3: 'gruen' });
			await openStation(page, 'bewerten', { video: 'quer', over: { bewertungen, rangfolge: ['gb2'] } });
			await expect(feature(page, 9)).toBeVisible();
			await openContent(page);
			await settled(page);
			await expect(content(page).getByRole('heading', { name: 'Report von Mara K.' })).toBeFocused();
			await expect(stations(page)).toHaveText([/^Fahrt\s*Video 0:02$/, /^Bewerten\s*8 von 17$/, /^Fazit\s*1 Fehler$/, /^Teilen\s*PDF, Datei$/]);
			await expect(content(page).locator('[aria-current="page"]')).toHaveText(/^Bewerten/);

			// The level is a word, not only a colour.
			await expect(rows(page)).toHaveCount(17);
			await expect(rows(page).nth(1)).toHaveText(/^\s*Aktionen aus den Beinen\s*Rot\s*$/);
			await expect(rows(page).nth(8)).toHaveText(/offen\s*$/);

			// Two rows stand above the current one, which is the ninth, and the stations stay in sight.
			await expect(content(page).locator('[aria-current="true"]')).toHaveCount(1);
			await expect(rows(page).nth(8)).toHaveAttribute('aria-current', 'true');
			for (const n of [6, 8]) await expect(rows(page).nth(n)).toBeInViewport({ ratio: 0.99 });
			await expect(rows(page).nth(5)).not.toBeInViewport();
			await expect(stations(page).first()).toBeInViewport({ ratio: 0.99 });
		});
	}

	test('the state of „Fahrt“ names what is missing', async ({ page }) => {
		for (const [seed, state] of [
			[{}, /^Fahrt\s*kein Video$/],
			[{ fehlt: true }, /^Fahrt\s*Video fehlt$/],
			[{ over: { fahrerin: '' } }, /^Fahrt\s*Name fehlt$/]
		] as const) {
			await openStation(page, 'teilen', { id: crypto.randomUUID(), ...seed });
			await openContent(page);
			await expect(stations(page).first()).toHaveText(state);
		}
		await expect(content(page).getByRole('heading', { name: 'Report ohne Namen' })).toBeVisible();
	});

	test('a jump to a feature from another station lands in Bewerten at that feature; Back leads to the station before', async ({ page }) => {
		await openFromStart(page);
		await tab(page, 'Fazit').click();
		await inStation(page, 'fazit');
		await openContent(page);
		await rows(page).nth(4).click();
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await expect(feature(page, 5)).toBeVisible();
		await noSheet(page);
		await page.goBack();
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await inStation(page, 'fazit');
		await noSheet(page);
		await page.goBack();
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await page.goBack();
		await onStart(page);
	});

	test('a jump within Bewerten leaves no entry; the mouse leaves the space bar to the video', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { video: 'quer', over: { bewertungen: [] } });
		await openApp(page);
		await page.getByRole('link', { name: /^Weiter bei Mara K/ }).click();
		await videoReady(page);
		await openContent(page);
		await rows(page).nth(2).click();
		await noSheet(page);
		await expect(feature(page, 3)).toBeVisible();
		await page.keyboard.press('Space');
		await expect.poll(() => playing(page)).toBe(true);
		await noSheet(page);
		await page.goBack();
		await onStart(page);
	});

	test('a tap on a station goes there with one entry; on the open one it only closes the sheet', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openFromStart(page);
		for (const [i, station] of STATIONS.entries()) {
			await openContent(page);
			await stations(page).nth(i).dblclick();
			await inStation(page, station);
			await noSheet(page);
			await openContent(page);
			await stations(page).nth(i).click();
			await noSheet(page);
			await expect(page).toHaveURL(`/report/${station}#${ID}`);
		}
		for (const station of ['fazit', 'bewerten', 'fahrt', 'bewerten']) {
			await page.goBack();
			await expect(page).toHaveURL(`/report/${station}#${ID}`);
		}
		await page.goBack();
		await onStart(page);
	});

	test('PC: the name in the header opens the sheet in every station', async ({ page }) => {
		await page.setViewportSize(PC);
		await openStation(page, 'fahrt');
		for (const station of STATIONS) {
			await tab(page, NAMES[station]).click();
			await inStation(page, station);
			await page.getByRole('banner').getByText('Mara K.', { exact: true }).click();
			await expect(content(page)).toHaveAttribute('open');
			await page.keyboard.press('Escape');
			await noSheet(page);
		}
		// Opened by a key, the sheet gives the focus back.
		await page.getByRole('banner').getByRole('button', { name: /^Mara K\./ }).press('Enter');
		await expect(content(page)).toHaveAttribute('open');
		await page.keyboard.press('Escape');
		await noSheet(page);
		await expect(page.getByRole('banner').getByRole('button', { name: /^Mara K\./ })).toBeFocused();
	});

	test('phone: the header and the button in the title line open the sheet in every station', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openStation(page, 'fahrt', { over: { bewertungen: [] } });
		for (const station of STATIONS) {
			if (station !== 'fahrt') await openApp(page, `/report/${station}#${ID}`);
			await inStation(page, station);
			const button = page.getByRole('button', { name: 'Alle Merkmale und Stationen' });
			const place = (await button.boundingBox())!;
			expect(place.x).toBe(0);
			expect(place.width).toBeGreaterThanOrEqual(44);
			expect(place.height).toBeGreaterThanOrEqual(40);
			const head = (await page.getByRole('banner').boundingBox())!;
			for (const open of [() => button.click(), () => page.mouse.click(head.width - 20, head.y + 20), () => page.mouse.click(60, head.y + 20)]) {
				await open();
				await expect(content(page)).toHaveAttribute('open');
				await page.keyboard.press('Escape');
				await noSheet(page);
			}
		}
	});

	test('Back closes only the sheet, and nothing of it survives a change of station', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openFromStart(page);
		const tools = page.getByRole('navigation', { name: 'Werkzeuge' });
		await tools.getByRole('button', { name: 'Zur Station Fahrt' }).click();
		await inStation(page, 'fahrt');
		await tools.getByRole('button', { name: 'Zur Station Bewerten' }).click();
		await inStation(page, 'bewerten');
		await openContent(page);
		await page.goBack();
		await noSheet(page);
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await inStation(page, 'bewerten');
		await page.goBack();
		await inStation(page, 'fahrt');
		await noSheet(page);
		await page.goForward();
		await inStation(page, 'bewerten');
		await noSheet(page);
	});

	test.describe('„Merkmale wählen“ (spec 2, 8.2)', () => {
		/** Opens the choice from the sheet of the open station. */
		async function openChoice(page: Page): Promise<void> {
			await (await openContent(page)).getByRole('button', { name: 'Merkmale wählen' }).click();
			await expect(choice(page)).toBeVisible();
		}
		/** Closes the choice, one level, and then the sheet below it. */
		async function finish(page: Page): Promise<void> {
			await choice(page).getByRole('button', { name: 'Fertig' }).click();
			await expect(choice(page)).toBeHidden();
			await expect(content(page)).toBeVisible();
			await page.keyboard.press('Escape');
			await noSheet(page);
		}

		test('lists the features of the discipline with a checkbox each; every change counts at once', async ({ page }) => {
			await openStation(page, 'bewerten', { over: { bewertungen: [] } });
			await openChoice(page);
			await expect(choice(page).getByRole('checkbox')).toHaveCount(17);
			await expect(choice(page).getByRole('status')).toHaveText('17 von 17 gewählt');
			await expect(box(page, KURZ.gb1)).toBeChecked();

			await box(page, KURZ.gb2).click();
			await expect(box(page, KURZ.gb2)).not.toBeChecked();
			await expect.poll(async () => (await stored(page)).auswahl).not.toContain('gb2');
			expect((await stored(page)).auswahl).toHaveLength(16);

			await choice(page).getByRole('button', { name: 'Alle' }).click();
			await expect(choice(page).getByRole('checkbox', { checked: true })).toHaveCount(17);
			await expect.poll(async () => (await stored(page)).auswahl.length).toBe(17);
		});

		test('at least one stays chosen: with none ticked the choice before counts', async ({ page }) => {
			await openStation(page, 'bewerten', { over: { bewertungen: [], auswahl: ['gb2', 'gb3'] } });
			await openChoice(page);
			await box(page, KURZ.gb2).click();
			await expect.poll(async () => (await stored(page)).auswahl).toEqual(['gb3']);
			await choice(page).getByRole('button', { name: 'Keines' }).click();
			await expect(choice(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
			await choice(page).getByRole('button', { name: 'Fertig' }).click();
			await expect(choice(page).getByRole('status')).toHaveText('Wähle mindestens ein Merkmal.');
			await page.keyboard.press('Escape');
			await expect(choice(page)).toBeHidden();
			// One level: the content sheet is back.
			await expect(content(page)).toHaveAttribute('open');
			await page.keyboard.press('Escape');
			await noSheet(page);
			await expect(feature(page, 1, 1)).toContainText(KURZ.gb3);
			expect((await stored(page)).auswahl).toEqual(['gb3']);
		});

		test('a rated feature shows its level, also when it is not chosen', async ({ page }) => {
			await openStation(page, 'bewerten', { over: { auswahl: ['gb2'], bewertungen: rated({ gb1: 'gelb', gb2: 'rot' }) } });
			await openChoice(page);
			const row = (name: string) => choice(page).locator('li', { has: page.getByRole('checkbox', { name }) });
			await expect(box(page, KURZ.gb1)).not.toBeChecked();
			await expect(row(KURZ.gb1)).toContainText('Gelb');
			await expect(row(KURZ.gb2)).toContainText('Rot');
			await expect(row(KURZ.gb3)).not.toContainText(/Gelb|Orange|Rot|Grün/);
		});

		test('deselecting the current feature goes on at the first open one', async ({ page }) => {
			await openStation(page, 'bewerten', { over: { bewertungen: rated({ gb1: 'gruen' }) } });
			for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
			await expect(feature(page, 4)).toBeVisible();
			await openChoice(page);
			await box(page, KURZ.gb4).click();
			await expect(choice(page).getByRole('status')).toHaveText('16 von 17 gewählt');
			await finish(page);
			await expect(feature(page, 2, 16)).toContainText(KURZ.gb2);
		});

		test('a new choice from none goes on at the first open one too; a slip changes nothing', async ({ page }) => {
			await openStation(page, 'bewerten', { over: { bewertungen: rated({ gb1: 'gruen', gb2: 'rot' }) } });
			await expect(feature(page, 3)).toBeVisible();
			await openChoice(page);
			await choice(page).getByRole('button', { name: 'Keines' }).click();
			for (const name of [KURZ.ksp1, KURZ.gb1, KURZ.gb4]) await box(page, name).click();
			await finish(page);
			await expect(feature(page, 2, 3)).toContainText(KURZ.gb4);

			await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
			await expect(feature(page, 3, 3)).toContainText(KURZ.ksp1);
			await openChoice(page);
			for (let i = 0; i < 2; i++) await box(page, KURZ.ksp1).click();
			await finish(page);
			await expect(feature(page, 3, 3)).toContainText(KURZ.ksp1);
		});

		for (const [where, size] of SIZES) {
			test(`deselecting a ranked feature shows "… steht nicht mehr in der Rangfolge." (${where})`, async ({ page }) => {
				await page.setViewportSize(size);
				await openStation(page, 'fazit', { over: { bewertungen: rated({ gb1: 'rot', gb2: 'rot' }), rangfolge: ['gb2', 'gb1'] } });
				await openChoice(page);
				await box(page, KURZ.gb2).click();
				const notice = page.getByText(`${KURZ.gb2} steht nicht mehr in der Rangfolge.`);
				await expect(choice(page).locator(notice)).toBeInViewport({ ratio: 0.99 });
				await expect.poll(async () => (await stored(page)).rangfolge).toEqual(['gb1']);
				await finish(page);
				// It belongs to that change, not to the next choice.
				await openChoice(page);
				await expect(notice).toHaveCount(0);
				// Chosen again, it is back on its rank (spec 2, 7.3).
				await box(page, KURZ.gb2).click();
				await expect.poll(async () => (await stored(page)).rangfolge).toEqual(['gb2', 'gb1']);
				await expect(notice).toHaveCount(0);
			});
		}

		test('a choice of the other discipline stays, hidden', async ({ page }) => {
			await openApp(page);
			const onlySki = await page.evaluate(() => window.__coachreport.catalog.merkmale.find((m) => !m.fassungen.Snowboard?.fassung)!.id);
			await openStation(page, 'bewerten', { over: { disziplin: 'Snowboard', auswahl: ['gb1', 'gb2', onlySki], bewertungen: [] } });
			await openChoice(page);
			await expect(choice(page).getByRole('status')).toHaveText('2 von 16 gewählt');
			await choice(page).getByRole('checkbox', { checked: true }).last().click();
			await expect.poll(async () => (await stored(page)).auswahl.toSorted()).toEqual(['gb1', onlySki].toSorted());
		});

		test('a report file with no chosen feature loads; Bewerten says "Noch keine Merkmale gewählt." with "Merkmale wählen"', async ({ page }) => {
			await openApp(page);
			await dropFile(page, { name: 'r.coachreport.txt', type: 'text/plain', body: await reportFileText(page, { auswahl: [] }) });
			await inRating(page);
			const choose = page.getByRole('main').getByRole('button', { name: 'Merkmale wählen' });
			for (const [, size] of SIZES) {
				await page.setViewportSize(size);
				await expect(page.getByText('Noch keine Merkmale gewählt.')).toBeInViewport();
				await expect(choose).toBeInViewport();
			}
			await choose.click();
			await expect(choice(page).getByRole('status')).toHaveText('0 von 17 gewählt');
			await choice(page).getByRole('button', { name: 'Fertig' }).click();
			await expect(choice(page).getByRole('status')).toHaveText('Wähle mindestens ein Merkmal.');
			// Every other way out leaves the report without a feature.
			await page.keyboard.press('Escape');
			await noSheet(page);
			await expect(choose).toBeVisible();
			expect((await stored(page)).auswahl).toEqual([]);

			await choose.click();
			await box(page, KURZ.gb3).click();
			await choice(page).getByRole('button', { name: 'Fertig' }).click();
			await noSheet(page);
			await expect(feature(page, 1, 1)).toBeVisible();
			await expect(page.getByText('Noch keine Merkmale gewählt.')).toHaveCount(0);
			await expect(choose).toHaveCount(0);
		});
	});

	test('deleting asks, names what is lost and leads to the start page; Back does not return', async ({ page }) => {
		await openApp(page);
		await seedReport(page, { id: OTHER, over: { fahrerin: 'Jona B.', geaendert: '2026-01-01T10:00:00.000Z' } });
		await openFromStart(page);
		await tab(page, 'Teilen').click();
		await inStation(page, 'teilen');
		await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
		await expect(question(page)).toContainText('Der Report von Mara K. wird mit Video, Standbildern und allen Eingaben von diesem Gerät gelöscht.');
		await expect(content(page)).toBeHidden();
		await question(page).getByRole('button', { name: 'Behalten' }).click();
		await noSheet(page);
		await expect(page).toHaveURL(`/report/teilen#${ID}`);

		await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).click();
		await question(page).getByRole('button', { name: 'Report löschen' }).click();
		await onStart(page);
		await noSheet(page);
		await expect(page.getByRole('link', { name: /^Weiter bei Jona B/ })).toBeVisible();
		await expect(page.getByRole('link', { name: /Mara K/ })).toHaveCount(0);
		// The start page is the first entry again.
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});

	test('the second tap of a double tap on "Report löschen" does not answer the question', async ({ page }) => {
		await page.setViewportSize(PHONE);
		await openStation(page, 'bewerten');
		const row = (await openContent(page)).getByRole('button', { name: 'Report löschen' });
		await row.scrollIntoViewIfNeeded();
		await settled(page);
		const from = (await row.boundingBox())!;
		await row.click();
		const confirm = question(page).getByRole('button', { name: 'Report löschen' });
		await expect(question(page)).toHaveAttribute('open');
		const to = (await confirm.boundingBox())!;
		await question(page).getByRole('button', { name: 'Behalten' }).click();
		await noSheet(page);

		// The question takes the place of the sheet, and its red button lies where the row was.
		const [x, y] = [to.x + to.width / 2, (Math.max(from.y, to.y) + Math.min(from.y + from.height, to.y + to.height)) / 2];
		await openContent(page);
		await row.scrollIntoViewIfNeeded();
		await settled(page);
		await page.mouse.click(x, y);
		await expect(question(page)).toHaveAttribute('open');
		expect(await confirm.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y])).toBe(true);
		await page.mouse.down({ clickCount: 2 });
		await page.mouse.up({ clickCount: 2 });
		// Longer than a double tap takes, because the next tap goes to nearly the same place.
		await page.waitForTimeout(600);
		await expect(question(page)).toHaveAttribute('open');
		expect(await stored(page)).toBeTruthy();
		// A tap of its own does.
		await confirm.click();
		await expect(page.getByText('Aus einer Fahrt wird ein Report')).toBeVisible();
	});

	test.describe('a double tap on an opener does nothing in the sheet it opens', () => {
		/** Rates the third feature on the phone; the first one is ranked, so unticking it would cost its rank too. */
		async function start(page: Page): Promise<void> {
			await page.setViewportSize(PHONE);
			await openStation(page, 'bewerten', { over: { bewertungen: rated({ gb1: 'rot', gb2: 'gruen' }), rangfolge: ['gb1'] } });
			await expect(feature(page, 3)).toBeVisible();
		}
		const titleButton = (page: Page) => page.getByRole('button', { name: 'Alle Merkmale und Stationen' });
		const choose = (page: Page) => content(page).getByRole('button', { name: 'Merkmale wählen' });
		const chosen = (page: Page, count: number) => expect(choice(page).getByText(`${count} von 17 gewählt`, { exact: true })).toBeVisible();
		/** Taps the middle of `target` and waits until everything it set off has happened. */
		async function taps(page: Page, target: Locator, ms: number, how: { finger?: boolean; count?: number } = {}): Promise<void> {
			await multiTap(page, ...(await middle(target)), ms, how);
			await page.waitForTimeout(300);
			await settled(page);
		}
		async function staysInRating(page: Page): Promise<void> {
			await expect(content(page)).toHaveAttribute('open');
			await page.keyboard.press('Escape');
			await noSheet(page);
			await expect(page).toHaveURL(`/report/bewerten#${ID}`);
			await expect(feature(page, 3)).toBeVisible();
		}
		async function choiceStays(page: Page): Promise<void> {
			await expect(choice(page)).toHaveAttribute('open');
			await chosen(page, 17);
			const { auswahl, rangfolge } = await stored(page);
			expect(auswahl).toHaveLength(17);
			expect(rangfolge).toEqual(['gb1']);
		}

		for (const ms of [60, 150, 200, 300]) {
			test(`the button in the title line, ${ms} ms apart`, async ({ page }) => {
				await start(page);
				await taps(page, titleButton(page), ms);
				await staysInRating(page);
			});

			test(`"Merkmale wählen", ${ms} ms apart`, async ({ page }) => {
				await start(page);
				await openContent(page);
				await settled(page);
				await taps(page, choose(page), ms);
				await choiceStays(page);
			});
		}

		test('three taps do nothing either; a later one at the same place counts', async ({ page }) => {
			await start(page);
			await openContent(page);
			await settled(page);
			const place = await middle(choose(page));
			await taps(page, choose(page), 300, { count: 3 });
			await choiceStays(page);
			await page.waitForTimeout(500);
			await page.mouse.click(...place);
			await chosen(page, 16);
		});

		test('a quick tap at another place of the new sheet counts, and so does a key', async ({ page }) => {
			await start(page);
			await openContent(page);
			await settled(page);
			const [x, y] = await middle(choose(page));
			await page.mouse.click(x, y);
			await expect(choice(page)).toHaveAttribute('open');
			// The next row, straight below the finger.
			const [, below] = await middle(box(page, KURZ.gb2));
			expect(below - y).toBeGreaterThan(24);
			expect(below - y).toBeLessThan(48);
			await page.mouse.click(x, below);
			await chosen(page, 16);
			await expect(box(page, KURZ.gb2)).not.toBeChecked();

			await page.keyboard.press('Escape');
			await expect(content(page)).toHaveAttribute('open');
			await page.mouse.click(x, y);
			await expect(choice(page)).toHaveAttribute('open');
			await box(page, KURZ.gb1).press('Space');
			await chosen(page, 15);
		});

		test.describe('with a finger', () => {
			test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

			test('both openers', async ({ page }) => {
				await start(page);
				await taps(page, titleButton(page), 200, { finger: true });
				await staysInRating(page);
				await openContent(page);
				await settled(page);
				await taps(page, choose(page), 150, { finger: true });
				await choiceStays(page);
			});
		});
	});

	test.describe('a double tap that closes the sheet does nothing on the page below', () => {
		const level = (page: Page) => page.getByRole('button', { name: 'Rot', exact: true });
		const hits = (target: Locator, [x, y]: readonly [number, number]) => target.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y]);

		/** Opens the content sheet over the rating with a video that stands, and gives the place of `target` below it. */
		async function over(page: Page, target: Locator): Promise<readonly [number, number]> {
			await page.setViewportSize(PHONE);
			await openStation(page, 'bewerten', { video: 'quer', over: { bewertungen: [], rangfolge: [] } });
			const place = await middle(target);
			await openContent(page);
			await settled(page);
			return place;
		}
		async function closed(page: Page): Promise<void> {
			await page.waitForTimeout(300);
			await settled(page);
			await noSheet(page);
		}

		for (const ms of [60, 150, 300]) {
			test(`a feature row over a level, ${ms} ms apart`, async ({ page }) => {
				const place = await over(page, level(page));
				await multiTap(page, ...place, ms);
				await closed(page);
				// The first tap went to a row, the second to a level of the feature it led to.
				await expect(feature(page, 1)).toHaveCount(0);
				expect(await hits(level(page), place)).toBe(true);
				expect((await stored(page)).bewertungen).toEqual([]);
				await page.waitForTimeout(400);
				await page.mouse.click(...place);
				await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['rot']);
			});

			test(`the cross over the video, ${ms} ms apart`, async ({ page }) => {
				await over(page, level(page));
				const place = await middle(content(page).getByRole('button', { name: 'Schließen' }));
				await multiTap(page, ...place, ms);
				await closed(page);
				expect(await playing(page)).toBe(false);
				await page.waitForTimeout(400);
				await page.mouse.click(...place);
				await expect.poll(() => playing(page)).toBe(true);
			});
		}

		test('a feature row over the time bar, which acts on the press', async ({ page }) => {
			const bar = page.getByRole('slider', { name: 'Stelle im Video' });
			const place = await over(page, bar);
			await multiTap(page, ...place, 150);
			await closed(page);
			await expect(feature(page, 1)).toHaveCount(0);
			expect(await hits(bar, place)).toBe(true);
			expect((await video(page)).stelle).toBe(0);
			await page.waitForTimeout(400);
			await page.mouse.click(...place);
			await expect.poll(async () => (await video(page)).stelle).toBeGreaterThan(0.5);
		});

		test('dragging the head down is no tap: one at the same place counts at once', async ({ page }) => {
			const place = await over(page, level(page));
			await page.mouse.move(...(await middle(content(page).getByRole('heading', { level: 2 }))));
			await page.mouse.down();
			await page.mouse.move(...place, { steps: 6 });
			await page.mouse.up();
			await expect(content(page)).not.toHaveAttribute('open');
			await page.mouse.click(...place);
			await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['rot']);
		});

		test.describe('with a finger', () => {
			test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

			test('a feature row over a level', async ({ page }) => {
				const place = await over(page, level(page));
				await multiTap(page, ...place, 200, { finger: true });
				await closed(page);
				expect(await hits(level(page), place)).toBe(true);
				expect((await stored(page)).bewertungen).toEqual([]);
			});

			test('the head of the sheet that opens below the finger can be dragged from 350 ms on', async ({ page }) => {
				await openStation(page, 'fahrt');
				const opener = page.getByRole('button', { name: 'Alle Merkmale und Stationen' });
				const { x, y, height } = (await opener.boundingBox())!;
				const place = [x + 40, y + height - 8] as const;
				/** A tap on the opener, and `ms` later a finger at the same place that goes down 120 px. */
				const tapAndDrag = async (ms: number) => {
					const cdp = await page.context().newCDPSession(page);
					const start = Date.now();
					const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: number, down = 0) =>
						cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: place[0], y: place[1] + down }], timestamp: (start + at) / 1000 });
					await touch('touchStart', 0);
					await touch('touchEnd', 0);
					await page.waitForTimeout(ms);
					await touch('touchStart', ms);
					for (const n of [1, 2, 3, 4, 5, 6]) await touch('touchMove', ms + 20 * n, 20 * n);
					await touch('touchEnd', ms + 140);
					await cdp.detach();
				};
				await tapAndDrag(250);
				await page.waitForTimeout(300);
				await settled(page);
				await expect(content(page)).toHaveAttribute('open');
				expect(await hits(content(page).getByRole('heading', { level: 2 }).locator('..'), place)).toBe(true);
				await page.keyboard.press('Escape');
				await closed(page);
				await page.waitForTimeout(400);

				await tapAndDrag(360);
				await closed(page);
				await expect(page).toHaveURL(`/report/fahrt#${ID}`);
			});

			test('a feature row over the hint, which would open the keyboard', async ({ page }) => {
				const hint = page.getByRole('textbox', { name: /^Hinweis/ });
				const place = await over(page, hint);
				await multiTap(page, ...place, 200, { finger: true });
				await closed(page);
				expect(await hits(hint, place)).toBe(true);
				await expect(hint).not.toBeFocused();
				await page.waitForTimeout(400);
				await page.touchscreen.tap(...place);
				await expect(hint).toBeFocused();
			});
		});
	});

	test('a deletion refused for a copy in another window says so right here; Forward brings back a question that answers', async ({ context }) => {
		const [a, b] = [await context.newPage(), await context.newPage()];
		await a.setViewportSize(PHONE);
		await openStation(a, 'bewerten', { over: { bewertungen: [] } });
		await openApp(b);
		await b.evaluate(async (id) => {
			const c = window.__coachreport;
			c.scratch.copy = await c.holdLock(c.copyLock(id));
		}, ID);
		// The choice leaves an entry of its own behind the one the question takes.
		await (await openContent(a)).getByRole('button', { name: 'Merkmale wählen' }).click();
		await choice(a).getByRole('button', { name: 'Fertig' }).click();
		await content(a).getByRole('button', { name: 'Report löschen' }).click();
		const confirm = question(a).getByRole('button', { name: 'Report löschen' });
		await confirm.click();
		const refused = a.getByText('Der Report ließ sich gerade nicht löschen. Für diesen Report wird gerade ein Video gespeichert.');
		await expect(refused).toBeInViewport({ ratio: 0.99 });
		await noSheet(a);
		await expect(a.getByRole('button', { name: 'grün' })).toBeDisabled();

		await a.goForward();
		await expect(question(a)).toBeVisible();
		for (const button of await question(a).getByRole('button').all()) await expect(button).toBeEnabled();
		await question(a).getByRole('button', { name: 'Schließen' }).click();
		await noSheet(a);
		await a.goForward();
		await expect(question(a)).toBeVisible();
		// Reading only nobody chooses: that sheet goes back to the one before by itself.
		await a.goForward();
		await expect(choice(a)).toBeHidden();
		await expect(question(a)).toBeVisible();
		await confirm.click();
		await noSheet(a);
		await expect(refused).toBeInViewport({ ratio: 0.99 });

		// The sheet offers neither while the report is only shown.
		await openContent(a);
		await expect(rows(a)).toHaveCount(17);
		await expect(content(a).getByRole('button', { name: 'Zur Startseite' })).toBeVisible();
		await expect(content(a).getByRole('button', { name: /Merkmale wählen|Report löschen/ })).toHaveCount(0);
		// The message ends with the station.
		await stations(a).nth(2).click();
		await inStation(a, 'fazit');
		await expect(refused).toHaveCount(0);
	});

	test('imprint and privacy are two taps from every station', async ({ page }) => {
		test.slow();
		for (const [, size] of SIZES) {
			await page.setViewportSize(size);
			await openStation(page, 'fahrt');
			for (const station of STATIONS) {
				for (const [name, address] of [['Impressum', '/impressum'], ['Datenschutz', '/datenschutz']]) {
					await openApp(page, `/report/${station}#${ID}`);
					await inStation(page, station);
					await (await openContent(page)).getByRole('navigation', { name: 'Rechtliches' }).getByRole('link', { name }).click();
					await expect(page).toHaveURL(address);
					await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
					await page.goBack();
					await expect(page).toHaveURL(`/report/${station}#${ID}`);
					await inStation(page, station);
					await noSheet(page);
				}
			}
		}
	});

	test('„Zur Startseite“ leads there; Back does not return into the report', async ({ page }) => {
		await openFromStart(page);
		await tab(page, 'Fazit').click();
		await inStation(page, 'fazit');
		await (await openContent(page)).getByRole('button', { name: 'Zur Startseite' }).click();
		await onStart(page);
		await page.goBack();
		await expect(page).toHaveURL('/impressum');
	});
});

test('phone: each half stands as it was left, the first time at its top', async ({ page }) => {
	await page.setViewportSize(PHONE);
	const over = {
		bewertungen: ['gb1', 'gb2', 'gb3', 'gb4', 'gb5'].map((merkmal) => ({ merkmal, ampel: 'rot' as const, hinweis: '' })),
		korrekturmassnahmen: Array.from({ length: 6 }, (_, i) => `Übung ${i + 1}`)
	};
	await openStation(page, 'fahrt', { video: 'quer', over });
	const sheet = page.getByRole('main');
	const top = (what: Locator) => what.evaluate((el) => el.scrollTop);
	const toEnd = async (what: Locator) => {
		await what.evaluate((el) => (el.scrollTop = el.scrollHeight));
		expect(await top(what)).toBeGreaterThan(0);
	};
	await sheet.locator('summary').click();
	await toEnd(sheet);
	await tab(page, 'Gesamtbild').click();
	await expect.poll(() => top(sheet)).toBe(0);
	await tab(page, 'Angaben').click();
	await expect.poll(() => top(sheet)).toBeGreaterThan(0);
	// Through another station what was unfolded stays open, and so the place is the same.
	const before = await top(sheet);
	await page.getByRole('button', { name: 'Zur Station Bewerten' }).click();
	await expect(page).toHaveURL(/bewerten/);
	await page.goBack();
	await expect(sheet.locator('details')).toHaveAttribute('open');
	await expect.poll(() => top(sheet)).toBe(before);

	await page.goto(`/report/fazit#${ID}`);
	// The features roll by themselves above the ranks.
	const features = page.getByRole('list', { name: 'Bewertete Merkmale' }).locator('..');
	await expect(features).toBeVisible();
	await toEnd(features);
	await tab(page, 'Korrekturmaßnahmen').click();
	await expect.poll(() => top(sheet)).toBe(0);
	await toEnd(sheet);
	await tab(page, 'Fehler').click();
	await expect.poll(() => top(sheet)).toBe(0);
	await expect.poll(() => top(features)).toBeGreaterThan(0);
	// Through another station the half and its place stay, too.
	await tab(page, 'Korrekturmaßnahmen').click();
	await page.getByRole('button', { name: 'Zur Station Teilen' }).click();
	await expect(page).toHaveURL(/teilen/);
	await page.goBack();
	await expect(tab(page, 'Korrekturmaßnahmen')).toHaveAttribute('aria-selected', 'true');
	await expect.poll(() => top(sheet)).toBeGreaterThan(0);
});

test('the header keeps a name of 80 characters on one line at 320 px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	const fahrerin = 'Anna-Magdalena '.repeat(6).slice(0, 80);
	await openStation(page, 'bewerten', { over: { fahrerin } });
	const name = page.getByRole('banner').getByText(fahrerin.trim());
	const box = (await name.boundingBox())!;
	expect(box.height).toBeLessThanOrEqual(24);
	const count = (await page.getByRole('img', { name: /^Merkmal \d+ von 17$/ }).boundingBox())!;
	expect(box.x + box.width).toBeLessThanOrEqual(count.x);
	expect(count.x + count.width).toBeLessThanOrEqual(320);
	expect((await page.getByRole('banner').boundingBox())!.height).toBe(44);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test.describe('the keyboard of the phone (spec 2, 6.3)', () => {
	test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

	test('the bars give way only while a field has the focus and the window is low', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		const line = page.getByRole('slider', { name: 'Stelle im Video' });
		const tools = page.getByRole('navigation', { name: 'Werkzeuge' });
		const hint = page.getByRole('textbox', { name: 'Hinweis' });
		await hint.tap();
		await expect(line).toBeVisible();

		// The limit is 80 % of the full height, here 544 px.
		await page.setViewportSize({ width: 360, height: 540 });
		await expect(line).toBeHidden();
		await expect(tools).toBeHidden();
		await page.setViewportSize({ width: 360, height: 550 });
		await expect(line).toBeVisible();
		await expect(tools).toBeVisible();

		await page.setViewportSize({ width: 360, height: 380 });
		await expect(line).toBeHidden();
		await expect(tools).toBeHidden();
		await expect(hint).toBeInViewport();
		expect((await page.locator('video').boundingBox())!.height).toBeLessThanOrEqual(0.27 * 680 + 1);

		// Android's Back closes the keyboard and leaves the focus in the field.
		await page.setViewportSize(PHONE);
		await expect(hint).toBeFocused();
		await expect(line).toBeVisible();
		await expect(tools).toBeVisible();

		// A low window without a field is only low.
		await hint.blur();
		await page.setViewportSize({ width: 360, height: 380 });
		await expect(line).toBeVisible();
		await expect(tools).toBeVisible();
	});

	test('a tapped button does not move away while the field loses the focus', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: { bewertungen: [] } });
		await page.getByRole('textbox', { name: 'Hinweis' }).tap();
		await page.setViewportSize({ width: 360, height: 380 });
		await expect(page.getByRole('navigation', { name: 'Werkzeuge' })).toBeHidden();
		// The traffic light is away with the keyboard, the wording is not.
		const wording = page.getByRole('button', { name: 'Merkmal im Wortlaut' });
		await wording.tap();
		await expect(wording).toHaveAttribute('aria-expanded', 'true');
	});
});

test.describe('a new report from a video (spec 2, 5.3)', () => {
	const begin = async (page: Page) => {
		await openApp(page);
		await rememberDiscipline(page);
		await openNew(page);
		await chooseVideo(page);
		await inRating(page);
		await videoReady(page);
	};

	test('its video plays by itself, but not after a reload or when it opens later', async ({ page }) => {
		await begin(page);
		await expect.poll(() => playing(page)).toBe(true);
		const [{ kennung }] = await page.evaluate(async () => window.__coachreport.listReports(await window.__coachreport.db()));
		await expect.poll(async () => (await stored(page, kennung)).videoVerweis).not.toBeNull();
		await page.reload();
		await videoReady(page);
		await page.waitForTimeout(300);
		expect(await playing(page)).toBe(false);
		await cross(page).click();
		await page.getByRole('link', { name: /^Weiter bei / }).click();
		await videoReady(page);
		await page.waitForTimeout(300);
		expect(await playing(page)).toBe(false);
	});

	test('if the browser refuses, it stays paused without a message', async ({ page }) => {
		await page.addInitScript(() => (HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('no', 'NotAllowedError'))));
		await begin(page);
		await expect(page.getByRole('button', { name: 'Abspielen' })).toBeVisible();
		expect(await playing(page)).toBe(false);
		await expect(page.getByRole('alert')).toHaveCount(0);
	});
});

test.describe('the states of a report in one band (spec 2, 11.1)', () => {
	const VOLL = 'Änderungen werden nicht gespeichert. Der Speicher ist voll.';
	const VIDEO = 'Das Video ist nicht gespeichert.';
	const FENSTER = 'In einem anderen Fenster geöffnet. Hier kannst du nur lesen.';
	const KOPIE = 'Für diesen Report wird gerade ein Video gespeichert. Hier kannst du nur lesen.';
	/** The one band with its sentence and its button, if it has one. */
	const shows = async (page: Page, sentence: string, button?: string) => {
		await expect(band(page).getByRole('paragraph')).toHaveText(sentence);
		await expect(band(page).getByRole('button')).toHaveText(button ? [button] : []);
	};
	const message = (page: Page) => page.getByRole('dialog', { name: 'Video der Fahrt' });
	const again = (page: Page) => message(page).getByRole('button', { name: 'Altes Video entfernen und noch einmal versuchen' });
	const quer = fileAt(VIDEOS.quer);
	const hoch = fileAt(VIDEOS.hoch);
	/** `hoch` should replace the video of the open report, but could not be saved. The old one stands at 1.2 s. */
	const failedReplacement = async (page: Page) => {
		await refuseCopies(page);
		await dropFile(page, hoch);
		await page.getByRole('dialog', { name: 'Video ersetzen?' }).getByRole('button', { name: 'Ersetzen' }).click();
		await shows(page, VIDEO, 'Ansehen');
		await refuseCopies(page, false);
		await page.waitForFunction(() => {
			const v = document.querySelector('video');
			// The old one, which lies on its side, is back.
			return v && v.videoWidth > v.videoHeight && (v.currentTime = 1.2);
		});
	};
	/** The name of the video that is on the device. */
	const saved = async (page: Page, id = ID) => {
		const r = await stored(page, id);
		return r.videoVerweis && r.video?.dateiname;
	};
	/** The new video is in its report, from the start, and nothing is said any more. */
	const newOneTaken = async (page: Page) => {
		await expect.poll(() => saved(page)).toBe('hoch-2s.mp4');
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(band(page)).toHaveCount(0);
		await videoReady(page);
		expect((await video(page)).stelle).toBe(0);
	};

	test('each band shows its sentence and at most one button; two at once show the first', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openStation(page, 'bewerten');
		await expect(band(page)).toHaveCount(0);

		await refuseCopies(page);
		await dropFile(page, quer);
		await shows(page, VIDEO, 'Ansehen');
		await storageFull(page);
		await shows(page, VOLL, 'Freigeben');
		await storageFull(page, false);
		await shows(page, VIDEO, 'Ansehen');

		await openApp(other, `/report/bewerten#${ID}`);
		await shows(other, FENSTER);
		await storageFull(other);
		await shows(other, VOLL, 'Freigeben');
		await storageFull(other, false);

		await cross(other).click();
		await onStart(other);
		await expect(band(other)).toHaveCount(0);
		await other.evaluate(async (id) => void (await window.__coachreport.holdLock(window.__coachreport.copyLock(id))), ID);
		await page.reload();
		await shows(page, KOPIE);
	});

	test('a video whose file is still being deleted as its window leaves the report: the other window can change it afterwards', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openStation(page, 'fahrt', { video: 'quer' });
		await openApp(other, `/report/bewerten#${ID}`);
		await shows(other, FENSTER);
		// Only the end of the deletion may wake the other window.
		await other.evaluate(() => {
			for (const event of ['focus', 'visibilitychange'])
				window.addEventListener(event, (e) => (e.target === window || e.target === document) && e.stopImmediatePropagation(), true);
		});
		// The file is deleted once the other window has seen the locks held.
		await page.evaluate(() => {
			const { removeEntry } = FileSystemDirectoryHandle.prototype;
			const go = new Promise((resolve) => window.addEventListener('test:delete', resolve, { once: true }));
			FileSystemDirectoryHandle.prototype.removeEntry = async function (...args) {
				await go;
				return removeEntry.apply(this, args);
			};
		});
		await page.getByRole('main').getByRole('button', { name: 'Video entfernen' }).click();
		await page.getByRole('dialog', { name: 'Video entfernen?' }).getByRole('button', { name: 'Video entfernen' }).click();
		await expect.poll(() => saved(page)).toBeNull();
		await page.evaluate(() => window.__coachreport.nav.goStart());
		await onStart(page);
		await shows(other, KOPIE);
		await page.evaluate(() => window.dispatchEvent(new Event('test:delete')));
		await expect(band(other)).toHaveCount(0);
		await expect(other.getByRole('button', { name: 'orange' })).toBeEnabled();
	});

	test('the band stands below the header in every station, over the full width', async ({ page }) => {
		for (const { width, height } of [PHONE, { width: 1280, height: 720 }]) {
			await page.setViewportSize({ width, height });
			await openStation(page, 'fahrt', { id: crypto.randomUUID(), video: 'quer' });
			const without = (await page.locator('header').boundingBox())!;
			await storageFull(page);
			const line = page.getByRole('group', { name: 'Zeitleiste' });
			const tools = page.getByRole('navigation', { name: 'Werkzeuge' });
			const next = page.getByRole('navigation', { name: 'Merkmal wechseln' });
			const phone = width < 900;
			const bars = { fahrt: [line, tools], bewerten: phone ? [line, tools] : [line, tools, next], fazit: [line, tools], teilen: phone ? [tools] : [] };
			for (const station of STATIONS) {
				await page.evaluate((s) => window.__coachreport.nav.go(`/report/${s}${location.hash}`), station);
				await expect(page).toHaveURL(new RegExp(`/report/${station}#`));
				await expect(band(page)).toHaveCount(1);
				const [b, h] = [(await band(page).boundingBox())!, (await page.locator('header').boundingBox())!];
				expect(h).toEqual(without);
				expect([b.x, b.width]).toEqual([0, width]);
				expect(b.y).toBeCloseTo(h.y + h.height, 0);
				// The room for it comes from the station: the bars at the bottom keep their place in the window.
				for (const bar of bars[station]) await expect(bar).toBeInViewport({ ratio: 1 });
			}
		}
	});

	test('outside a report only the full storage has a band', async ({ page }) => {
		await openStation(page, 'bewerten');
		await refuseCopies(page);
		await dropFile(page, quer);
		await shows(page, VIDEO, 'Ansehen');
		await page.evaluate(() => window.__coachreport.nav.go('/ueber'));
		await expect(page).toHaveURL('/ueber');
		await expect(band(page)).toHaveCount(0);
		await storageFull(page);
		await shows(page, VOLL, 'Freigeben');
		await page.evaluate(() => window.__coachreport.nav.goStart());
		await onStart(page);
		await shows(page, VOLL, 'Freigeben');
		await band(page).getByRole('button').click();
		await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
	});

	test('"Ansehen" opens the message about the video that was not saved', async ({ page }) => {
		await openStation(page, 'fazit');
		await refuseCopies(page);
		await dropFile(page, quer);
		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await expect(message(page)).toContainText('passt nicht mehr auf dieses Gerät. Der Report bleibt vorerst ohne Video.');
		await page.goBack();
		await expect(message(page)).toBeHidden();
		// Read, but not over: the band stays as long as the video is not saved.
		await shows(page, VIDEO, 'Ansehen');

		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await message(page).getByRole('button', { name: 'Speicher freigeben' }).click();
		await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
		await expect(message(page)).toBeHidden();
		await page.goBack();
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
	});

	test('a failed replacement: the message leads to a second try without the old video', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await failedReplacement(page);
		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await expect(message(page)).toContainText('Das neue Video konnte nicht gespeichert werden. quer-2s.mp4 ist weiter das Video dieses Reports.');

		// The old video cannot be removed: the sheet says so and keeps the way out.
		await page.evaluate(() => {
			const { put } = IDBObjectStore.prototype;
			(window as unknown as { heal(): void }).heal = () => (IDBObjectStore.prototype.put = put);
			IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['put']>) {
				if (this.name === 'reports') throw new DOMException('Simulated', 'UnknownError');
				return put.apply(this, args);
			};
		});
		await again(page).click();
		await expect(message(page).getByText('Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.')).toBeVisible();
		await expect(again(page)).toBeVisible();
		expect((await stored(page)).video?.dateiname).toBe('quer-2s.mp4');

		await page.evaluate(() => (window as unknown as { heal(): void }).heal());
		await again(page).click();
		await expect(message(page)).toBeHidden();
		await newOneTaken(page);
	});

	const LEAVING = {
		'another report opens': (page: Page) => page.evaluate((id) => void (location.hash = id), OTHER),
		'two Backs lead to the start page': (page: Page) => page.evaluate(() => history.go(-2))
	};
	for (const [when, leave] of Object.entries(LEAVING)) {
		test(`the second try stays with its report: ${when} meanwhile`, async ({ page }) => {
			await openApp(page);
			await seedReport(page, { id: OTHER });
			await seedReport(page, { video: 'quer' });
			await openApp(page);
			const open = () => page.evaluate((id) => window.__coachreport.nav.go(`/report/bewerten#${id}`), ID);
			await open();
			await videoReady(page);
			await failedReplacement(page);
			await band(page).getByRole('button', { name: 'Ansehen' }).click();
			// Deleting the file of the old video takes a second.
			await page.evaluate(() => {
				const { removeEntry } = FileSystemDirectoryHandle.prototype;
				FileSystemDirectoryHandle.prototype.removeEntry = async function (...args) {
					await new Promise((resolve) => setTimeout(resolve, 1000));
					return removeEntry.apply(this, args);
				};
			});
			await again(page).click();
			await leave(page);
			await expect(page).not.toHaveURL(new RegExp(ID));
			await expect.poll(async () => (await stored(page)).videoVerweis).toBeNull();
			await page.waitForTimeout(1500);

			await open();
			await newOneTaken(page);
			expect((await stored(page, OTHER)).video).toBeNull();
		});
	}

	test('a failed replacement: once the old video is removed in „Speicher“, the new one takes its place', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await failedReplacement(page);
		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await message(page).getByRole('button', { name: 'Speicher freigeben' }).click();
		const storage = page.getByRole('dialog', { name: 'Speicher' });
		await removeInStorage(page);
		await expect.poll(() => saved(page)).toBe('hoch-2s.mp4');
		await storage.getByRole('button', { name: 'Schließen' }).click();
		await newOneTaken(page);
	});

	test('a failed replacement: a report that is only shown offers no second try', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openStation(page, 'bewerten', { video: 'quer' });
		await failedReplacement(page);
		await cross(page).click();
		await onStart(page);
		await openApp(other, `/report/bewerten#${ID}`);
		await expect(feature(other, 1)).toBeVisible();
		await page.evaluate((id) => window.__coachreport.nav.go(`/report/bewerten#${id}`), ID);
		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await expect(page.getByRole('button', { name: 'orange', includeHidden: true })).toBeDisabled();
		await expect(message(page)).toContainText('quer-2s.mp4 ist weiter das Video dieses Reports.');
		await expect(message(page).getByRole('button', { name: 'Speicher freigeben' })).toBeVisible();
		await expect(again(page)).toHaveCount(0);
	});

	/** A replacement fails in this window, which then leaves the report. Another one changes the video, and this one comes back. */
	const meanwhile = async (page: Page, other: Page, change: () => Promise<void>) => {
		await openStation(page, 'bewerten', { video: 'quer' });
		await failedReplacement(page);
		await cross(page).click();
		await onStart(page);
		await openApp(other, `/report/fahrt#${ID}`);
		await videoReady(other);
		await change();
		await cross(other).click();
		await onStart(other);
		await page.evaluate((id) => window.__coachreport.nav.go(`/report/bewerten#${id}`), ID);
		await expect(feature(page, 1)).toBeVisible();
	};

	test('a failed replacement: once another window has removed the old video, the new one is not stored unasked', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await meanwhile(page, other, async () => {
			await other.getByRole('main').getByRole('button', { name: 'Video entfernen' }).click();
			await other.getByRole('dialog', { name: 'Video entfernen?' }).getByRole('button', { name: 'Video entfernen' }).click();
			await expect.poll(() => saved(other)).toBeNull();
		});
		await shows(page, VIDEO, 'Ansehen');
		await band(page).getByRole('button', { name: 'Ansehen' }).click();
		await expect(message(page)).toContainText('passt nicht mehr auf dieses Gerät. Der Report bleibt vorerst ohne Video.');
		await expect(again(page)).toHaveCount(0);
		await page.waitForTimeout(500);
		expect(await saved(page)).toBeNull();
	});

	test('a failed replacement: once another window has stored a third video, nothing is said and no second try is offered', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await meanwhile(page, other, async () => {
			await dropFile(other, { ...hoch, name: 'dritt.mp4' });
			await other.getByRole('dialog', { name: 'Video ersetzen?' }).getByRole('button', { name: 'Ersetzen' }).click();
			await expect.poll(() => saved(other)).toBe('dritt.mp4');
		});
		await videoReady(page);
		await page.waitForTimeout(500);
		await expect(band(page)).toHaveCount(0);
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(await saved(page)).toBe('dritt.mp4');
	});
});

test.describe('the video in every station (spec 2, 6.2, 11.2)', () => {
	const stage = (page: Page) => page.getByRole('region', { name: 'Video', exact: true });
	const choose = async (page: Page, file: string) => {
		const chooser = page.waitForEvent('filechooser');
		await stage(page).getByRole('button', { name: 'Video wählen' }).click();
		await (await chooser).setFiles(file);
	};
	const inStation = (page: Page, station: string) => expect(page).toHaveURL(`/report/${station}#${ID}`);

	for (const [where, width, height] of [['phone', 360, 680], ['PC', 1280, 720]] as const) {
		test(`the copy shows "Video: 40 % gespeichert" in the header of every station (${where})`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openStation(page, 'fahrt');
			const file = fileAt(VIDEOS.quer);
			await page.evaluate((at) => (window.__coachreport.hooks.pauseCopyAt = at), Math.ceil(file.body.length * 0.4));
			await dropFile(page, file);
			await page.waitForFunction(() => window.__coachreport.copyPaused());
			const header = page.getByRole('banner');
			for (const station of STATIONS) {
				await page.evaluate((s) => window.__coachreport.nav.go(`/report/${s}${location.hash}`), station);
				await inStation(page, station);
				await expect(header.getByText('Video: 40 % gespeichert')).toBeInViewport({ ratio: 1 });
				// On the phone it takes the place of the name, on the PC the one of the task.
				await expect(header.getByText('Mara K.')).toHaveCount(width < 900 ? 0 : 1);
				await expect(header.getByText('Kurzschwung im Steilhang')).toHaveCount(0);
			}
			await page.evaluate(() => window.__coachreport.releaseCopy());
			await expect(header.getByText(/^Video: /)).toHaveCount(0);
			await expect(header.getByText('Mara K.')).toBeVisible();
		});
	}

	test('"Video wählen" on the stage works in Fahrt, Bewerten and Fazit', async ({ page }) => {
		for (const station of ['fahrt', 'bewerten', 'fazit'] as const) {
			const id = crypto.randomUUID();
			await openStation(page, station, { id });
			await expect(stage(page).getByText('Oder zieh es in dieses Fenster.')).toBeVisible();
			await choose(page, VIDEOS.quer);
			await videoReady(page);
			await expect(page).toHaveURL(`/report/${station}#${id}`);
			await expect.poll(async () => (await stored(page, id)).videoVerweis).not.toBeNull();
			await expect(stage(page).getByText('Kein Video')).toHaveCount(0);
		}
		await page.setViewportSize(PHONE);
		await openStation(page, 'bewerten');
		await expect(stage(page).getByText('Oder zieh es in dieses Fenster.')).toHaveCount(0);
		await choose(page, VIDEOS.quer);
		await videoReady(page);
		await inStation(page, 'bewerten');
	});

	for (const [where, width, height] of [['phone', 320, 568], ['PC', 1280, 720]] as const) {
		test(`the stage names "Kein Video", "Video fehlt", "Video entfernt" and "Video lässt sich nicht abspielen" (${where})`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			/** The stage, and the content sheet at „Fahrt“ (spec 2, 8.1). */
			const says = async (name: string, file?: string) => {
				await stageSays(name, file);
				const content = await openContent(page);
				const row = content.getByRole('navigation', { name: 'Stationen' }).getByRole('link').first();
				await expect(row).toHaveText(new RegExp(`^Fahrt\\s*${name.replace('Kein', 'kein')}$`));
				// However many lines it takes, all of it is in sight.
				const outside = await row.evaluate((a) => {
					const { top, bottom } = a.getBoundingClientRect();
					return [...a.children].map((c) => c.getBoundingClientRect()).filter((c) => c.top < top || c.bottom > bottom).length;
				});
				expect(outside).toBe(0);
				await page.keyboard.press('Escape');
				await expect(content).toBeHidden();
			};
			const stageSays = async (name: string, file?: string) => {
				await expect(stage(page).getByText(name, { exact: true })).toBeVisible();
				if (file) await expect(stage(page).getByText(file, { exact: true })).toBeVisible();
				await expect(stage(page).getByRole('button', { name: 'Video wählen' })).toBeInViewport({ ratio: 1 });
				await expect(page.locator('video')).toHaveCount(0);
				// On the phone the surface is 60 px high; the two lines stay inside, whatever the file is called.
				if (width >= 900) return;
				const [head, text] = [(await page.getByRole('banner').boundingBox())!, (await stage(page).getByRole('paragraph').boundingBox())!];
				expect(text.y).toBeGreaterThanOrEqual(head.y + head.height);
				expect(text.y + text.height).toBeLessThanOrEqual(head.y + head.height + 60);
			};
			await openStation(page, 'bewerten', { id: crypto.randomUUID() });
			await says('Kein Video');
			await openStation(page, 'bewerten', { id: crypto.randomUUID(), fehlt: true });
			await says('Video fehlt', 'IMG_2038.MOV, 0:34');

			await openStation(page, 'fahrt', { video: 'quer' });
			await page.getByRole('button', { name: 'Video entfernen' }).click();
			await page.getByRole('dialog', { name: 'Video entfernen?' }).getByRole('button', { name: 'Video entfernen' }).click();
			await expect(page.getByRole('main').getByText('Video entfernt', { exact: true })).toBeVisible();
			await expect(page.getByRole('main').getByText('quer-2s.mp4, 0:02', { exact: true })).toBeVisible();
			await page.evaluate(() => window.__coachreport.nav.go(`/report/bewerten${location.hash}`));
			await says('Video entfernt', 'quer-2s.mp4, 0:02');

			// The file on the device is no video any more.
			const id = crypto.randomUUID();
			await openApp(page);
			await seedReport(page, { id, over: { videoposition: 1 } });
			await page.evaluate(async (id) => {
				const c = window.__coachreport;
				const info = { dateiname: 'VID_20261222_103145_Kurzschwung_letzte_Abfahrt.MOV', groesse: 2000, dauer: 2 };
				const name = await c.writeVideo(id, new File([new Uint8Array(info.groesse)], info.dateiname), () => {}, new AbortController().signal);
				await c.setVideoRef(await c.db(), id, name, info);
			}, id);
			await openApp(page, `/report/bewerten#${id}`);
			await says('Video lässt sich nicht abspielen', 'VID_20261222_103145_Kurzschwung_letzte_Abfahrt.MOV, 0:02');
			// It is still on the device, so the app asks; the new one starts at 0.
			await choose(page, VIDEOS.quer);
			await page.getByRole('dialog', { name: 'Video ersetzen?' }).getByRole('button', { name: 'Ersetzen' }).click();
			await videoReady(page);
			expect((await video(page)).stelle).toBe(0);
			await expect(stage(page).getByText('Video lässt sich nicht abspielen')).toHaveCount(0);
		});
	}

	test('in "Teilen" no region tells of a video that nobody sees', async ({ page }) => {
		for (const size of [PHONE, { width: 1280, height: 720 }]) {
			await page.setViewportSize(size);
			for (const video of ['quer', undefined] as const) {
				await openStation(page, 'teilen', { id: crypto.randomUUID(), video });
				await expect(stage(page)).toHaveCount(0);
			}
			await openStation(page, 'bewerten', { id: crypto.randomUUID(), video: 'quer' });
			await expect(stage(page)).toHaveCount(1);
		}
	});

	test('one error of the player does not count for good: the video comes back where it stood', async ({ page }) => {
		await openStation(page, 'bewerten', { video: 'quer', over: { videoposition: 1 } });
		const shown = page.locator('video');
		const broken = stage(page).getByText('Video lässt sich nicht abspielen');
		/** The player loses its video, as on a phone that takes the decoder away in the background. */
		const lose = () => shown.evaluate((v: HTMLVideoElement) => void v.dispatchEvent(new Event('error')));
		const source = () => shown.evaluate((v: HTMLVideoElement) => v.currentSrc);
		const back = async (before: string) => {
			await expect.poll(async () => ((await shown.count()) ? source() : before)).not.toBe(before);
			await videoReady(page);
			await expect.poll(async () => (await video(page)).stelle).toBe(1);
			await expect(broken).toHaveCount(0);
		};
		const first = await source();
		await lose();
		await back(first);

		// The same some minutes later.
		await page.evaluate(() => {
			const { now } = Date;
			Date.now = () => now() + 300_000;
		});
		const second = await source();
		await lose();
		await back(second);
		// Right after that it is the video.
		await lose();
		await expect(broken).toBeVisible();
		await expect(shown).toHaveCount(0);
	});

	const READS = [
		['could not be read: the app asks before a new one replaces it', 'UnknownError'],
		['is gone: a new one is taken without a question', 'NotFoundError']
	] as const;
	for (const [what, error] of READS) {
		test(`the file of the video ${what} (ruling R40)`, async ({ page }) => {
			await openStation(page, 'bewerten', { video: 'quer' });
			await cross(page).click();
			await onStart(page);
			await failReads(page, error);
			await page.evaluate((id) => window.__coachreport.nav.go(`/report/bewerten#${id}`), ID);
			await expect(stage(page).getByText('Video fehlt', { exact: true })).toBeVisible();
			await choose(page, VIDEOS.hoch);
			const name = async () => (await stored(page)).video?.dateiname;
			if (error === 'NotFoundError') {
				await expect.poll(name).toBe('hoch-2s.mp4');
				await expect(page.getByRole('dialog')).toHaveCount(0);
				return;
			}
			const question = page.getByRole('dialog', { name: 'Video ersetzen?' });
			await expect(question).toContainText('quer-2s.mp4 verschwindet von diesem Gerät');
			await question.getByRole('button', { name: 'Behalten' }).click();
			await expect(question).toBeHidden();
			expect(await name()).toBe('quer-2s.mp4');
			// The old one was there all the time.
			await page.reload();
			await videoReady(page);
		});
	}

	test('a report that is only shown offers no video on the stage', async ({ context }) => {
		const [page, other] = [await context.newPage(), await context.newPage()];
		await openStation(other, 'bewerten');
		await openApp(page, `/report/bewerten#${ID}`);
		await expect(band(page)).toBeVisible();
		await expect(stage(page).getByText('Kein Video', { exact: true })).toBeVisible();
		await expect(stage(page).getByRole('button')).toHaveCount(0);
		await expect(stage(page).getByText('Oder zieh es in dieses Fenster.')).toHaveCount(0);
	});

	for (const station of ['bewerten', 'fazit', 'teilen'] as const) {
		test(`every message about a chosen video shows as a sheet over the station (${station})`, async ({ page }) => {
			const message = page.getByRole('dialog', { name: 'Video der Fahrt' });
			await openStation(page, station);
			await dropFile(page, fileAt('tests/fixtures/ton.m4a', 'audio/mp4'));
			await expect(message).toContainText('Dieses Video spielt hier nicht ab. Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.');
			// Another one from the message itself, a very large one this time.
			await page.evaluate(() => (window.__coachreport.hooks.largeVideoBytes = 50_000));
			const chooser = page.waitForEvent('filechooser');
			await message.getByRole('button', { name: 'Anderes Video wählen' }).click();
			await (await chooser).setFiles(VIDEOS.quer);
			await expect(message).toContainText('Eine Fahrt reicht, kürzere Videos laden schneller');
			await message.getByRole('button', { name: 'Trotzdem nehmen' }).click();
			await expect(message).toBeHidden();
			await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();

			await dropFile(page, fileAt('tests/fixtures/kurz-1s.mp4'));
			await page.getByRole('dialog', { name: 'Video ersetzen?' }).getByRole('button', { name: 'Ersetzen' }).click();
			await expect(message).toContainText('Dieses Video ist 0:01 lang, das frühere war 0:02 lang.');
			await page.goBack();
			await expect(message).toBeHidden();
			await inStation(page, station);
			await expect.poll(async () => (await stored(page)).video?.dateiname).toBe('kurz-1s.mp4');
		});
	}
});

test('with an open report no outgoing request carries the ID', async ({ page }) => {
	await withFeedback(page);
	const urls: string[] = [];
	page.on('request', (r) => urls.push(r.url() + JSON.stringify(r.headers()) + (r.postData() ?? '')));
	await openStation(page, 'fahrt', { video: 'quer' });
	for (const name of ['Bewerten', 'Fazit', 'Teilen']) {
		await tab(page, name).click();
		await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
	}
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Teilen', level: 1 })).toBeVisible();
	const id = await page.evaluate(() => location.hash.slice(1));
	expect(id).toBe(ID);
	expect(urls.length).toBeGreaterThan(0);
	expect(urls.some((u) => u.includes(id))).toBe(false);
});
