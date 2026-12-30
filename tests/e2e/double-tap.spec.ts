import { expect, test, type Locator, type Page } from '@playwright/test';
import { inRating, multiTap, openApp, openContent, openStation, REPORT_ID as ID, seedReport, settled, stored, type Seed } from './helpers.ts';

// Spec 2, 8.3: the second half of a double tap does nothing on the page that the first half has opened. The ones that open
// or close a sheet stand in stations.spec.ts.

const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const NOTHING_RATED: Seed = { video: 'quer', over: { bewertungen: [], rangfolge: [] } };

const box = async (target: Locator) => (await target.boundingBox())!;
const middle = async (target: Locator): Promise<[number, number]> => {
	const { x, y, width, height } = await box(target);
	return [x + width / 2, y + height / 2];
};
const hits = (target: Locator, [x, y]: readonly [number, number]) => target.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y]);
/** Everything that the taps set off has happened. */
const over = async (page: Page) => {
	await page.waitForTimeout(600);
	await settled(page);
};

test.describe('with a finger', () => {
	test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true, userAgent: ANDROID_UA });

	for (const [width, height] of [[360, 640], [390, 664], [390, 780], [412, 839]]) {
		test(`„Weiter bei …“ rates nothing, ${width} x ${height}`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openStation(page, 'bewerten', NOTHING_RATED);
			const level = page.getByRole('button', { name: 'Gelb', exact: true });
			const light = await box(level);
			await openApp(page);
			await settled(page);
			const bar = await box(page.getByRole('link', { name: /^Weiter bei/ }));
			// Where one lies over the other.
			const [top, bottom] = [Math.max(bar.y, light.y), Math.min(bar.y + bar.height, light.y + light.height)];
			expect(bottom).toBeGreaterThan(top);
			const place: [number, number] = [light.x + light.width / 2, (top + bottom) / 2];

			await multiTap(page, ...place, 150, { finger: true });
			await inRating(page);
			await over(page);
			expect(await hits(level, place)).toBe(true);
			expect((await stored(page)).bewertungen).toEqual([]);
			// A tap of its own does.
			await page.touchscreen.tap(...place);
			await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(['gelb']);
		});
	}

	test.describe('on the way to „Teilen“', () => {
		const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: string[] }).shared);
		test.beforeEach(({ page }) =>
			page.addInitScript(() => {
				const shared: string[] = [];
				Object.assign(window, { shared });
				Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: () => true });
				Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async (d: ShareData) => void shared.push(...(d.files ?? []).map((f) => f.name)) });
			})
		);

		for (const ms of [120, 250, 330]) {
			test(`„Zur Station Teilen“ shares nothing, ${ms} ms apart`, async ({ page }) => {
				await page.setViewportSize({ width: 360, height: 640 });
				await openStation(page, 'fazit', { video: 'quer' });
				await settled(page);
				await multiTap(page, ...(await middle(page.getByRole('button', { name: 'Zur Station Teilen' }))), ms, { finger: true });
				await expect(page).toHaveURL(`/report/teilen#${ID}`);
				await over(page);
				expect(await shared(page)).toEqual([]);
				await expect(page.getByRole('button', { name: 'PDF weitergeben' })).toBeEnabled();
			});
		}

		test('quick taps through the last features end in „Fazit“', async ({ page }) => {
			await page.setViewportSize({ width: 360, height: 640 });
			await openStation(page, 'bewerten', { video: 'quer', over: { auswahl: ['gb1', 'gb2', 'gb3'], bewertungen: [], rangfolge: [] } });
			await settled(page);
			await multiTap(page, ...(await middle(page.getByRole('button', { name: 'Nächstes Merkmal' }))), 200, { finger: true, count: 6 });
			await over(page);
			await expect(page).toHaveURL(`/report/fazit#${ID}`);
			expect(await shared(page)).toEqual([]);
		});
	});

	test('a double tap on a bin takes one measure away and does not bring it back', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await openStation(page, 'fazit', { over: { korrekturmassnahmen: ['eins', 'zwei', 'drei', 'vier'] } });
		await page.getByRole('tab', { name: 'Korrekturmaßnahmen' }).tap();
		const measures = async () => (await stored(page)).korrekturmassnahmen;
		// The left edge of the bin, where „Rückgängig“ comes up; then the next bin, while the offer still stands above it.
		for (const [n, left] of [[1, ['zwei', 'drei', 'vier']], [1, ['drei', 'vier']]] as const) {
			await settled(page);
			const bin = await box(page.getByRole('button', { name: `Korrekturmaßnahme ${n} entfernen` }));
			await multiTap(page, bin.x + 4, bin.y + bin.height / 2, 150, { finger: true });
			await over(page);
			await expect.poll(measures).toEqual([...left]);
			await expect(page.getByRole('button', { name: 'Rückgängig' })).toHaveCount(4 - left.length);
		}
	});

	test('in one station every tap counts, however quick: „Nächstes Merkmal“ four times', async ({ page }) => {
		await openStation(page, 'bewerten', NOTHING_RATED);
		await settled(page);
		await multiTap(page, ...(await middle(page.getByRole('button', { name: 'Nächstes Merkmal' }))), 90, { finger: true, count: 4 });
		await expect(page.getByRole('region', { name: 'Merkmal 5 von 17', exact: true })).toBeVisible();
	});
});

test.describe('with the mouse', () => {
	test.use({ viewport: { width: 1366, height: 700 } });

	test('a slow double click that leads to another feature sets no focus there', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 680 });
		await openStation(page, 'bewerten', NOTHING_RATED);
		const hint = page.getByRole('textbox', { name: /^Hinweis/ });
		const place = await middle(hint);
		for (const [ms, counted] of [[400, true], [450, true], [600, false]] as const) {
			// A row of the content sheet lies over the hint.
			await openContent(page);
			await settled(page);
			await multiTap(page, ...place, ms, { counted });
			await over(page);
			await expect(page.locator('dialog[open]')).toHaveCount(0);
			expect(await hits(hint, place)).toBe(true);
			// Two clicks that are none for the system do.
			if (counted) await expect(hint).not.toBeFocused();
			else await expect(hint).toBeFocused();
		}
	});

	test('a double click on the bin of a still leaves it removed, one on „Rückgängig“ leaves it there', async ({ page }) => {
		await page.setViewportSize({ width: 1500, height: 800 });
		await openStation(page, 'bewerten', { ...NOTHING_RATED, stills: [{ merkmal: 'gb1', zeit: 0.5 }] });
		const thumbs = page.getByTestId('still-thumb');
		const undo = page.getByRole('button', { name: 'Rückgängig' });
		const bin = await box(page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' }));
		const place = [bin.x + bin.width / 2, bin.y + 8] as const;
		await multiTap(page, ...place, 200);
		await over(page);
		await expect(thumbs).toHaveCount(0);
		await expect(undo).toBeVisible();
		await multiTap(page, ...(await middle(undo)), 200);
		await over(page);
		await expect(thumbs).toHaveCount(1);
		// A key that is held goes no further than the offer.
		await page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' }).focus();
		await page.keyboard.down('Enter');
		await expect(undo).toBeFocused();
		for (let i = 0; i < 3; i++) await page.keyboard.down('Enter');
		await page.keyboard.up('Enter');
		await expect(thumbs).toHaveCount(0);
		await expect(undo).toBeFocused();
	});

	test('a double click on a report starts no video and sets no place in it', async ({ page }) => {
		await openApp(page);
		for (const n of [1, 2, 3, 4, 5, 6]) {
			const id = `5c2d9e1f-3a4b-4c5d-8e6f-7a8b9c0d1e${n}f`;
			await seedReport(page, { ...NOTHING_RATED, id, over: { ...NOTHING_RATED.over, fahrerin: `Fahrer ${n}`, geaendert: `2026-12-2${n}T10:00:00.000Z` } });
		}
		for (const name of ['Weiter bei Fahrer 6', 'Fahrer 4', 'Fahrer 2', 'Fahrer 1']) {
			await openApp(page);
			await settled(page);
			await multiTap(page, ...(await middle(page.getByText(name, { exact: true }))), 200);
			await inRating(page);
			await over(page);
			expect(await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => [v.paused, v.currentTime]))).toEqual([[true, 0]]);
			expect((await stored(page, page.url().split('#')[1])).bewertungen).toEqual([]);
		}
	});
});
