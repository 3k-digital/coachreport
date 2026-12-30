import { expect, test, type Locator, type Page } from '@playwright/test';
import { accept, fillIndexedDb, openApp, openStation, REPORT_ID as ID, seedReport, setQuota, stillEditor, stored, videoReady, VIDEOS, tab, type Seed } from './helpers.ts';

// Spec 6.3, 6.4, 6.8, 5.4, 5.5 and spec 2, 6.2 and 6.3: the station „Bewerten“ with player, stills and keys.
// Spec 18: „Klick auf ‚Standbild‘, dann Leertaste: Das Video läuft, und es gibt genau ein Standbild.“; „Das 51.
// Standbild wird bei der Eingabe gesperrt“; „Der 9. Zeilenumbruch im Hinweis … bei der Eingabe“; „Ein Tipp auf ein
// Standbild, dessen Zeit hinter dem Ende des Videos liegt, springt nicht.“

const openRate = (page: Page, s?: Seed) => openStation(page, 'bewerten', s);

const storedStills = (page: Page) => page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, ID);

const playing = (page: Page) => page.evaluate(() => !document.querySelector('video')!.paused);
const time = (page: Page) => page.evaluate(() => document.querySelector('video')!.currentTime);
/** As the app writes a place in the first ten seconds. */
const formatted = (seconds: number) => seconds.toFixed(2).replace('.', ',');

const KURZ = { gb1: 'Rhythmisch und kurvenangepasst', gb2: 'Aktionen aus den Beinen', gb3: 'Skienden folgen den Skispitzen' };
const REST = 'Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.';
const ALL = ['gb1', 'gb2', 'gb3', 'gb4', 'gb5', 'rgp1', 'rgp2', 'rgp3', 'rgp4', 'rgp5', 'ksp1', 'ksp2', 'ksp3', 'kant1', 'kant2', 'dreh1', 'dreh2'];

const stillButton = (page: Page) => page.getByRole('button', { name: 'Standbild', exact: true });
const hint = (page: Page) => page.getByRole('textbox', { name: 'Hinweis' });
/** The rated feature with its place in the list. */
const feature = (page: Page, n: number) => page.getByRole('region', { name: `Merkmal ${n} von 17`, exact: true });

test('click on Standbild, then space: the video plays and there is exactly one still', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await page.getByRole('button', { name: 'Standbild' }).click();
	await accept(page);
	await page.keyboard.press('Space');
	await expect.poll(() => page.evaluate(() => !document.querySelector('video')!.paused)).toBe(true);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	expect(await storedStills(page)).toBe(1);
	await expect(stillButton(page)).toContainText('Standbild 1/2');
});

test('a still taken while the video plays carries the time of its drawn frame, and the video stands from then on (spec 5.5; spec 3)', async ({ page }) => {
	// Records the playhead when the frame is drawn, and makes the JPEG encoding slow, as on a phone.
	await page.addInitScript(() => {
		const draw = CanvasRenderingContext2D.prototype.drawImage as (...args: unknown[]) => void;
		CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
			if (args[0] instanceof HTMLVideoElement) (window as unknown as { drawnAt: number }).drawnAt = args[0].currentTime;
			return draw.apply(this, args);
		} as typeof CanvasRenderingContext2D.prototype.drawImage;
		const toBlob = HTMLCanvasElement.prototype.toBlob;
		HTMLCanvasElement.prototype.toBlob = function (this: HTMLCanvasElement, done: BlobCallback, ...rest: unknown[]) {
			toBlob.call(this, (blob) => setTimeout(() => done(blob), 300), ...(rest as [string?, number?]));
		};
	});
	await openRate(page, { video: 'quer' });
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(true);
	await page.waitForTimeout(200);
	await page.keyboard.press('s');
	await accept(page);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	expect(await playing(page)).toBe(false);
	const { zeit, drawnAt } = await page.evaluate(async (id) => {
		const c = window.__coachreport;
		const [still] = await c.listStills(await c.db(), id);
		return { zeit: still.zeit, drawnAt: (window as unknown as { drawnAt: number }).drawnAt };
	}, ID);
	expect(Math.abs(zeit - drawnAt)).toBeLessThan(0.005);
});

test('taking and removing a still raise the counter and „geändert“ of the report (spec 4.2)', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	const before = await stored(page);
	await stillButton(page).click();
	await accept(page);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	await expect.poll(async () => (await stored(page)).zaehler).toBeGreaterThan(before.zaehler);
	const taken = await stored(page);
	expect(taken.geaendert > before.geaendert).toBe(true);
	await page.getByRole('button', { name: /^Standbild bei .* entfernen$/ }).click();
	await expect(page.getByTestId('still-thumb')).toHaveCount(0);
	await expect.poll(async () => (await stored(page)).zaehler).toBeGreaterThan(taken.zaehler);
});

test('a removed still can be brought back at its place until something else changes', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 0.5 }, { merkmal: 'gb1', zeit: 1 }] });
	const thumbs = page.getByTestId('still-thumb');
	const remove = (time: string) => page.getByRole('button', { name: `Standbild bei ${time} entfernen` });
	const undo = page.getByRole('button', { name: 'Rückgängig' });
	const records = () =>
		page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).map(({ jpeg, ...s }) => ({ ...s, size: jpeg.size })), ID);
	const box = async (what: Locator) => (await what.boundingBox())!;
	await expect(thumbs).toHaveCount(2);
	const before = await records();
	const [first, second] = [await box(thumbs.first()), await box(thumbs.last())];

	await remove('0,50').click();
	await expect(thumbs).toHaveCount(1);
	await expect(page.getByRole('listitem').filter({ hasText: 'Standbild entfernt.' })).toBeVisible();
	expect(await records()).toEqual(before.slice(1));
	// At its place, and the other still stays where it was.
	const offer = await box(undo);
	expect(offer.x).toBeGreaterThanOrEqual(first.x);
	expect(offer.x + offer.width).toBeLessThanOrEqual(second.x);
	expect(offer.y).toBeGreaterThanOrEqual(first.y);
	expect(await box(thumbs.first())).toEqual(second);

	const { zaehler } = await stored(page);
	await undo.click();
	await expect(thumbs).toHaveCount(2);
	await expect(undo).toHaveCount(0);
	expect(await records()).toEqual(before);
	await expect.poll(async () => (await stored(page)).zaehler).toBeGreaterThan(zaehler);

	const goneAfter = async (time: string, action: () => Promise<unknown>) => {
		await remove(time).click();
		await expect(undo).toBeVisible();
		await action();
		await expect(undo).toHaveCount(0);
	};
	await goneAfter('1,00', () => page.keyboard.press('1'));
	await stillButton(page).click();
	await accept(page);
	await expect(thumbs).toHaveCount(2);
	await goneAfter('0,50', () => hint(page).fill('Hüfte vorn'));
	await goneAfter(formatted(await time(page)), async () => {
		await page.keyboard.press('Escape');
		await page.keyboard.press('ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		await page.keyboard.press('ArrowUp');
		await expect(feature(page, 1)).toBeVisible();
	});
	expect(await records()).toEqual([]);
});

test('two removed stills can both be brought back, in any order', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 0.5 }, { merkmal: 'gb1', zeit: 1 }] });
	const thumbs = page.getByTestId('still-thumb');
	const undo = page.getByRole('button', { name: 'Rückgängig' });
	for (const time of ['0,50', '1,00']) await page.getByRole('button', { name: `Standbild bei ${time} entfernen` }).click();
	await expect(thumbs).toHaveCount(0);
	await expect(undo).toHaveCount(2);
	await undo.first().click();
	await expect(thumbs).toHaveCount(1);
	await expect(page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' })).toBeVisible();
	await undo.click();
	await expect(thumbs).toHaveCount(2);
	expect(await storedStills(page)).toBe(2);
});

test('a second tap on the bin while the storage is slow takes one still away and nothing else', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 0.5 }, { merkmal: 'gb1', zeit: 1 }] });
	const bin = page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' });
	await expect(bin).toBeVisible();
	errors.length = 0;
	await page.evaluate(async () => {
		const store = (await window.__coachreport.db()).transaction('standbilder', 'readwrite').objectStore('standbilder');
		const end = performance.now() + 500;
		const hold = () => {
			if (performance.now() < end) store.get(['', '']).onsuccess = hold;
		};
		hold();
	});
	await bin.evaluate(async (b: HTMLElement) => {
		b.click();
		await new Promise((done) => setTimeout(done, 100));
		b.click();
	});
	await expect(page.getByRole('button', { name: 'Rückgängig' })).toHaveCount(1);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	expect(errors).toEqual([]);
	await page.getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByTestId('still-thumb')).toHaveCount(2);
});

test('a jump, playing and an editor closed without "Übernehmen" leave the offer to bring a still back', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 0.5 }, { merkmal: 'gb1', zeit: 1 }] });
	const undo = page.getByRole('button', { name: 'Rückgängig' });
	await page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' }).click();
	await page.getByRole('button', { name: 'Zum Standbild bei 1,00 springen' }).click();
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(true);
	await page.keyboard.press('Space');
	await page.keyboard.press('ArrowRight');
	await stillButton(page).click();
	await expect(stillEditor(page)).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(stillEditor(page)).toBeHidden();
	await undo.click();
	await expect(page.getByTestId('still-thumb')).toHaveCount(2);
});

test('a still that cannot be brought back says why, and the offer stays', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 0.5 }] });
	await page.getByRole('button', { name: 'Standbild bei 0,50 entfernen' }).click();
	const undo = page.getByRole('button', { name: 'Rückgängig' });
	await expect(undo).toBeVisible();
	await page.evaluate(() => {
		const { add } = IDBObjectStore.prototype;
		IDBObjectStore.prototype.add = function () {
			IDBObjectStore.prototype.add = add;
			throw new DOMException('Simulated', 'QuotaExceededError');
		};
	});
	await undo.click();
	await expect(page.getByText('Der Speicher dieses Geräts ist voll.').first()).toBeVisible();
	expect(await storedStills(page)).toBe(0);
	await undo.click();
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	expect(await storedStills(page)).toBe(1);
	await expect(page.getByText('Der Speicher dieses Geräts ist voll.')).toHaveCount(0);
});

test('the still button is blocked with 50 stills in the report', async ({ page }) => {
	await openRate(page, {
		video: 'quer',
		over: { auswahl: ALL.filter((id) => id !== 'gb2') },
		stills: [
			{ merkmal: 'gb2', n: 3 },
			{ merkmal: 'gb3', n: 47 }
		]
	});
	await expect(page.getByRole('heading', { name: KURZ.gb1 })).toBeVisible();
	await expect(stillButton(page)).toBeDisabled();
	await expect(page.getByText(/Der Report ist voll: 50 Standbilder\. Lösche zuerst ein anderes Standbild\./)).toBeVisible();
	await expect(page.getByText(/3 davon gehören zu abgewählten Merkmalen\./)).toBeVisible();
	await page.keyboard.press('s');
	await page.waitForTimeout(300);
	await expect(stillEditor(page)).toBeHidden();
	expect(await storedStills(page)).toBe(50);
});

test('the still button is blocked with two stills at the feature (spec 5.5)', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', n: 2 }] });
	await expect(page.getByTestId('still-thumb')).toHaveCount(2);
	await expect(stillButton(page)).toContainText('Standbild 2/2');
	await expect(stillButton(page)).toBeDisabled();
	await expect(page.getByText(/Der Report ist voll/)).toHaveCount(0);
	await page.keyboard.press('s');
	await page.waitForTimeout(300);
	await expect(stillEditor(page)).toBeHidden();
	expect(await storedStills(page)).toBe(2);

	// Removing one frees the button again.
	await page.getByRole('button', { name: 'Standbild bei 1,00 entfernen' }).first().click();
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	await expect(stillButton(page)).toBeEnabled();
	expect(await storedStills(page)).toBe(1);
});

test('9th line break in the hint is not accepted', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await hint(page).fill('a\n'.repeat(9));
	expect((await hint(page).inputValue()).split('\n')).toHaveLength(9);
	await hint(page).press('End');
	await hint(page).press('Enter');
	expect((await hint(page).inputValue()).split('\n')).toHaveLength(9);
	await hint(page).press('Escape');
	await expect
		.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb1')?.hinweis.split('\n').length)
		.toBe(9);
});

test('keys rest while a text field has focus', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await expect(page.getByText(REST)).toHaveCount(0);
	await hint(page).click();
	await expect(page.getByText(REST)).toBeVisible();
	await page.keyboard.press('s');
	await page.keyboard.press('Space');
	await page.keyboard.press('z');
	await expect(hint(page)).toHaveValue('s z');
	expect(await playing(page)).toBe(false);
	await expect(page.getByRole('button', { name: 'Zeitlupe' })).toHaveAttribute('aria-pressed', 'false');
	await page.waitForTimeout(300);
	await expect(stillEditor(page)).toBeHidden();
	expect(await storedStills(page)).toBe(0);

	await page.keyboard.press('Escape');
	await expect(hint(page)).not.toBeFocused();
	await expect(page.getByText(REST)).toHaveCount(0);
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(true);
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(false);
});

test('the keys of the video (spec 6.8)', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await page.keyboard.press('Shift+ArrowRight');
	await expect.poll(() => time(page)).toBeCloseTo(1, 1);
	const before = await time(page);
	await page.keyboard.press('ArrowRight');
	await expect.poll(async () => (await time(page)) - before).toBeGreaterThan(0.02);
	expect((await time(page)) - before).toBeLessThan(0.1);
	await page.keyboard.press('Shift+ArrowLeft');
	await expect.poll(() => time(page)).toBeLessThan(0.2);

	// Right after the jump: with parallel workers its frame came before its `seeking` event, and the still
	// waited for a frame that never came (frame.ts, fixed in Task 21).
	await page.keyboard.press('z');
	await expect(page.getByRole('button', { name: 'Zeitlupe' })).toHaveAttribute('aria-pressed', 'true');
	expect(await page.evaluate(() => document.querySelector('video')!.playbackRate)).toBe(0.5);
	await page.keyboard.press('s');
	await accept(page);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
});

test('Shift + arrow at the end of the video stays there', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	for (const at of [1, 2]) {
		await page.keyboard.press('Shift+ArrowRight');
		await expect.poll(() => time(page)).toBeCloseTo(at, 1);
	}
	// Chrome once took the second jump to the same place for the end of the loop and went back to 0.
	for (let i = 0; i < 2; i++) {
		await page.waitForTimeout(200);
		await page.keyboard.press('Shift+ArrowRight');
	}
	await page.waitForTimeout(300);
	expect(await time(page)).toBeCloseTo(2, 1);
});

test('the focused control wins the space bar; a mouse click leaves no focus on the button (spec 6.8)', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await page.getByRole('button', { name: 'Zeitlupe' }).focus();
	await page.keyboard.press('Space');
	await expect(page.getByRole('button', { name: 'Zeitlupe' })).toHaveAttribute('aria-pressed', 'true');
	expect(await playing(page)).toBe(false);

	await page.getByRole('button', { name: 'Zeitlupe' }).click();
	await expect(page.getByRole('button', { name: 'Zeitlupe' })).toHaveAttribute('aria-pressed', 'false');
	await expect(page.getByRole('button', { name: 'Zeitlupe' })).not.toBeFocused();
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(true);

	// A tap on the video pauses and plays (spec 5.4).
	await page.locator('video').click();
	await expect.poll(() => playing(page)).toBe(false);
});

test('tap on a still behind the end does not jump', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1', zeit: 5 }, { merkmal: 'gb1', zeit: 1.2 }] });
	await page.getByRole('button', { name: 'Zum Standbild bei 5,00 springen' }).click();
	await expect(feature(page, 1).getByText('Diese Stelle gibt es im jetzigen Video nicht.')).toBeVisible();
	await expect(page.locator('p.sr[role=status]')).toHaveText('Diese Stelle gibt es im jetzigen Video nicht.');
	expect(await time(page)).toBe(0);

	await page.getByRole('button', { name: 'Zum Standbild bei 1,20 springen' }).click();
	await expect.poll(() => time(page)).toBeCloseTo(1.2, 1);
	await expect(page.getByText('Diese Stelle gibt es im jetzigen Video nicht.')).toHaveCount(0);
});

test('the content sheet lists all chosen features to jump, on the PC from „Alle Merkmale“ too (spec 2, 8.1)', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 680 });
	await openRate(page, { video: 'quer', over: { bewertungen: [{ merkmal: 'gb2', ampel: 'orange', hinweis: '' }] } });
	await page.getByRole('button', { name: 'Alle Merkmale und Stationen' }).click();
	const sheet = page.getByRole('dialog', { name: 'Report von Mara K.' });
	const rows = sheet.getByRole('list', { name: 'Merkmale' }).getByRole('button');
	await expect(rows).toHaveCount(17);
	await expect(rows.filter({ hasText: KURZ.gb2 })).toContainText('Orange');
	// Keys rest while the sheet is open.
	await expect(sheet.getByRole('heading', { name: 'Report von Mara K.' })).toBeFocused();
	await page.keyboard.press('z');
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('button', { name: 'Zeitlupe', includeHidden: true })).toHaveAttribute('aria-pressed', 'false');
	expect(await time(page)).toBe(0);
	// 17 rows are longer than 88 % of the window: the list scrolls inside, the title and the stations stay.
	expect((await sheet.boundingBox())!.height).toBeCloseTo(0.88 * 680, 0);
	await sheet.getByRole('link', { name: 'Datenschutz' }).scrollIntoViewIfNeeded();
	await expect(rows.first()).not.toBeInViewport();
	await expect(sheet.getByRole('heading', { name: 'Report von Mara K.' })).toBeInViewport();
	await expect(sheet.getByRole('link', { name: 'Bewerten' })).toBeInViewport();
	await rows.filter({ hasText: KURZ.gb3 }).click();
	await expect(sheet).toBeHidden();
	await expect(page.getByRole('heading', { name: KURZ.gb3 })).toBeVisible();
	await expect(page.getByRole('img', { name: 'Merkmal 3 von 17' })).toBeVisible();

	await page.setViewportSize({ width: 1280, height: 800 });
	await page.getByRole('button', { name: '1 von 17 bewertet Alle Merkmale' }).click();
	await expect(sheet).toHaveAttribute('open');
	expect((await sheet.boundingBox())!.height).toBeCloseTo(0.88 * 800, 0);
	await rows.filter({ hasText: KURZ.gb1 }).click();
	await expect(sheet).toBeHidden();
	await expect(page.getByRole('heading', { name: KURZ.gb1 })).toBeVisible();
});

test('a fault that loses its condition leaves the ranking without a sentence here (spec 2, 7.3)', async ({ page }) => {
	await openRate(page, { over: { bewertungen: [{ merkmal: 'gb1', ampel: 'rot', hinweis: '' }, { merkmal: 'gb2', ampel: 'rot', hinweis: '' }], rangfolge: ['gb1'] } });
	await expect(page.getByRole('heading', { name: KURZ.gb3 })).toBeVisible();
	await page.getByRole('button', { name: 'Voriges Merkmal' }).click();
	await page.getByRole('button', { name: 'Voriges Merkmal' }).click();
	await page.getByRole('button', { name: 'grün' }).click();
	await expect.poll(async () => (await stored(page)).rangfolge).toEqual([]);
	await expect(page.getByText(/steht nicht mehr in der Rangfolge/)).toHaveCount(0);
});

test('without a chosen feature: the empty state leads to „Merkmale wählen“ (spec 6.2)', async ({ page }) => {
	await openRate(page, { over: { auswahl: [] } });
	await expect(page.getByText('Noch keine Merkmale gewählt.')).toBeVisible();
	await page.getByRole('button', { name: 'Merkmale wählen' }).click();
	const choice = page.getByRole('dialog', { name: 'Merkmale wählen' });
	await choice.getByRole('checkbox').first().click();
	await choice.getByRole('button', { name: 'Fertig' }).click();
	await expect(page.getByRole('region', { name: 'Merkmal 1 von 1', exact: true })).toBeVisible();
	await expect(page.getByText('Noch keine Merkmale gewählt.')).toHaveCount(0);
});

test('without a video: „Kein Video“, rating and hint go on (spec 6.3, 6.4)', async ({ page }) => {
	await openRate(page, { stills: [{ merkmal: 'gb1', zeit: 1 }] });
	await expect(page.getByText('Kein Video', { exact: true })).toBeVisible();
	await expect(page.getByText('Oder zieh es in dieses Fenster.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Video wählen' })).toBeVisible();
	await expect(page.locator('video')).toHaveCount(0);
	await expect(stillButton(page)).toHaveCount(0);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	await page.getByRole('button', { name: 'orange' }).click();
	await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb1')?.ampel).toBe('orange');
});

test('at 320 px each bar keeps its buttons in one row, large enough for the finger (spec 2, 3.2 and 3.3, ticket 92)', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	await openRate(page, { video: 'quer' });
	for (const [names, size] of [
		[['Zur Station Fahrt', 'Zeitlupe', 'Abspielen', 'Standbild', 'Nächstes Merkmal'], 44],
		[['Ein Bild zurück', 'Ein Bild vor'], 40]
	] as const) {
		const buttons = names.map((name) => page.getByRole('button', { name, exact: true }));
		const boxes = await Promise.all(buttons.map(async (button) => (await button.boundingBox())!));
		expect(new Set(boxes.map((b) => Math.round(b.y))).size).toBe(1);
		for (const [i, b] of boxes.entries()) {
			expect(b.width).toBeGreaterThanOrEqual(size);
			expect(b.x).toBeGreaterThanOrEqual(i ? boxes[i - 1].x + boxes[i - 1].width : 0);
			expect(b.x + b.width).toBeLessThanOrEqual(320);
			// The time bar is flatter than its buttons, which reach into the video.
			const taken = await buttons[i].evaluate((el, size) => {
				const { left, width, bottom } = el.getBoundingClientRect();
				return el.contains(document.elementFromPoint(left + width / 2, bottom - size + 1));
			}, size);
			expect(taken).toBe(true);
		}
	}
});

test('a missing video names file and duration (spec 6.3)', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 680 });
	await openRate(page, { fehlt: true });
	await expect(page.getByRole('region', { name: 'Video' }).getByText('Video fehlt', { exact: true })).toBeVisible();
	await expect(page.getByText('IMG_2038.MOV, 0:34')).toBeVisible();
	await expect(page.getByText('Oder zieh es in dieses Fenster.')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Video wählen' })).toBeVisible();
});

test('the video plays from the chosen file while its copy still runs (spec 5.2)', async ({ page }) => {
	await openApp(page);
	await seedReport(page);
	await page.evaluate(() => (window.__coachreport.hooks.pauseCopyAt = 1000));
	await openApp(page, `/report/fahrt#${ID}`);
	const chooser = page.waitForEvent('filechooser');
	await page.getByRole('main').getByRole('button', { name: 'Video wählen' }).click();
	await (await chooser).setFiles(VIDEOS.quer);
	await page.waitForFunction(() => window.__coachreport.copyPaused());

	for (const name of ['Fazit', 'Bewerten']) await tab(page, name).click();
	await videoReady(page);
	const src = await page.evaluate(() => document.querySelector('video')!.src);
	await page.keyboard.press('Space');
	await expect.poll(() => playing(page)).toBe(true);

	await page.evaluate(() => window.__coachreport.releaseCopy());
	await expect.poll(async () => (await stored(page)).videoVerweis).not.toBeNull();
	// The player keeps its source and keeps playing.
	expect(await page.evaluate(() => document.querySelector('video')!.src)).toBe(src);
	expect(await playing(page)).toBe(true);
});

test('a report open in another window: rating is read-only, the video still plays (spec 4.8)', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(b);
	await openApp(a);
	await seedReport(a, { video: 'quer' });
	await b.evaluate((id) => window.__coachreport.acquireReportLock(id), ID);

	await a.goto(`/report/bewerten#${ID}`);
	await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await expect(a.getByRole('button', { name: 'grün' })).toBeDisabled();
	await expect(a.getByRole('textbox', { name: 'Hinweis' })).toBeDisabled();
	await expect(stillButton(a)).toHaveCount(0);
	await expect(a.getByText(/„Standbild“ übernimmt/)).toHaveCount(0);
	await a.keyboard.press('Space');
	await expect.poll(() => playing(a)).toBe(true);
	await a.keyboard.press('s');
	await a.waitForTimeout(300);
	await expect(stillEditor(a)).toBeHidden();
	expect(await storedStills(a)).toBe(0);
});

test('the stills follow the other window, and the limit of two holds once this one may write (spec 4.8, 5.5)', async ({ context }) => {
	const [a, b] = [await context.newPage(), await context.newPage()];
	await openRate(a, { video: 'quer' });
	await openApp(b, `/report/bewerten#${ID}`);
	await expect(b.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	const thumbs = (page: Page) => page.getByTestId('still-thumb');
	await expect(thumbs(b)).toHaveCount(0);

	await stillButton(a).click();
	await accept(a);
	await expect(thumbs(a)).toHaveCount(1);
	await a.keyboard.press('Shift+ArrowRight');
	await stillButton(a).click();
	await accept(a);
	await expect(thumbs(a)).toHaveCount(2);
	await expect(thumbs(b)).toHaveCount(2);
	await a.getByRole('button', { name: /^Standbild bei .* entfernen$/ }).first().click();
	await expect(thumbs(b)).toHaveCount(1);
	// The one that stays shows the picture of this moment, and nobody takes that twice (spec 2, 6.3).
	await a.keyboard.press('Shift+ArrowLeft');
	await stillButton(a).click();
	await accept(a);
	await expect(thumbs(b)).toHaveCount(2);

	// The report closes, not the window: the browser frees the lock of a closed window only once its process has
	// ended, which took up to 14 s on a starved machine. This window then opens the report by itself all the same.
	await a.evaluate(() => window.__coachreport.nav.goStart());
	await expect(b.getByRole('button', { name: 'grün' })).toBeEnabled();
	await expect(thumbs(b)).toHaveCount(2);
	await expect(stillButton(b)).toBeDisabled();
	await b.keyboard.press('s');
	await b.waitForTimeout(300);
	await expect(stillEditor(b)).toBeHidden();
	expect(await storedStills(b)).toBe(2);
});

test.describe('full storage', () => {
	test('a still that does not fit is not taken; the message offers „Speicher freigeben“ (spec 4.5)', async ({ page }) => {
		await setQuota(page, 8_000_000);
		await openRate(page, { video: 'quer' });
		await fillIndexedDb(page);
		await stillButton(page).click();
		await accept(page);
		await expect(page.getByText(/Das Standbild wurde nicht übernommen\. Der Speicher dieses Geräts ist voll\./)).toBeVisible();
		await expect(page.getByTestId('still-thumb')).toHaveCount(0);
		await page.getByRole('button', { name: 'Speicher freigeben' }).click();
		await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
	});
});
