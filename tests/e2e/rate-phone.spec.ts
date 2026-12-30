import { expect, test, type Locator, type Page } from '@playwright/test';
import { accept, openApp, openContent, openMenu, openStation, REPORT_ID as ID, seedReport, settled, stillEditor, stored, type Seed } from './helpers.ts';

// Rating on the phone, held upright (spec 2, 3.3, 4.1, 6.3 and 7.1 to 7.3): the video as large as possible, one tap per
// feature, and the next open one follows by itself.

test.use({ viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true });

const KURZ = { gb1: 'Rhythmisch und kurvenangepasst', gb2: 'Aktionen aus den Beinen', gb3: 'Skienden folgen den Skispitzen' };

/** Leaves `b` × `h` px to the app: the band of the test instance comes on top. */
async function phone(page: Page, b: number, h: number): Promise<void> {
	await page.setViewportSize({ width: b, height: h });
	await openApp(page);
	const band = (await page.getByText(/^Testinstanz/).boundingBox())!;
	await page.setViewportSize({ width: b, height: h + Math.round(band.height) });
}

const openRate = (page: Page, seed?: Seed) => openStation(page, 'bewerten', seed);
const rated = (levels: Partial<Record<string, 'gruen' | 'gelb' | 'orange' | 'rot'>>) =>
	Object.entries(levels).map(([merkmal, ampel]) => ({ merkmal, ampel: ampel!, hinweis: '' }));

const light = (page: Page) => page.getByRole('group', { name: 'Ampel' });
const level = (page: Page, name: 'Grün' | 'Gelb' | 'Orange' | 'Rot') => light(page).getByRole('button', { name, exact: true });
const counter = (page: Page) => page.getByRole('img', { name: /^Merkmal \d+ von \d+$/ });
/** The short title with its button. */
const title = (page: Page) => page.getByRole('heading', { level: 2 });
const titleButton = (page: Page) => title(page).getByRole('button');
const hint = (page: Page) => page.getByRole('textbox', { name: /^Hinweis/ });
const wording = (page: Page) => page.getByRole('button', { name: 'Merkmal im Wortlaut' });
const still = (page: Page) => page.getByRole('button', { name: 'Standbild', exact: true });
const next = (page: Page) => page.getByRole('button', { name: 'Nächstes Merkmal' });
const previous = (page: Page) => page.getByRole('button', { name: 'Voriges Merkmal' });
const offer = (page: Page) => page.getByText('Alle Merkmale bewertet');
const sheetTop = async (page: Page) => (await page.getByRole('button', { name: 'Alle Merkmale und Stationen' }).boundingBox())!.y;

const box = async (what: Locator) => (await what.boundingBox())!;
const levelOf = async (page: Page, id: string) => (await stored(page)).bewertungen.find((b) => b.merkmal === id)?.ampel;
const storedStills = (page: Page) =>
	page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, ID);

/** Longer than the 500 ms of the advance. */
const wait = (page: Page) => page.waitForTimeout(700);
/** For so long after an advance another level or a still means the feature just rated; a little longer than 250 ms. */
const waitForNew = (page: Page) => page.waitForTimeout(300);

/** What the sheet says at the feature, beside the same words for a screen reader. */
const inSheet = (page: Page, text: string) => page.getByRole('region', { name: /^Merkmal/ }).getByText(text);
/** The words for a screen reader. Their region is always there: one that comes with its text is not read out. */
const spoken = (page: Page) => page.locator('p.sr[role=status]');

/** Rates and presses `then` in the first frame after the advance, faster than a test can tap. */
async function rateAndPress(page: Page, name: string, then: string): Promise<void> {
	await page.evaluate(
		async ([name, then]) => {
			const press = (label: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!.click();
			const place = () => document.querySelector('header [role=img]')!.textContent;
			const before = place();
			press(name);
			while (place() === before) await new Promise(requestAnimationFrame);
			press(then);
		},
		[name, then]
	);
}

/** Every still takes `ms` to encode, and without `ok` it fails. */
const slowStills = (page: Page, ms: number, ok: boolean) =>
	page.evaluate(
		([ms, ok]) => {
			const { toBlob } = HTMLCanvasElement.prototype;
			HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
				setTimeout(() => (ok ? toBlob.call(this, done, ...rest) : done(null)), ms as number);
			};
		},
		[ms, ok]
	);
const stillsAt = (page: Page, merkmal: string) =>
	page.evaluate(
		async ([id, merkmal]) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).filter((s) => s.merkmal === merkmal).length,
		[ID, merkmal]
	);

test('a still that is ready after the way to another report leaves that one as it is', async ({ page }) => {
	const OTHER = '6c2d9e1f-3a4b-4c5d-8e6f-7a8b9c0d1e2f';
	await openApp(page);
	await seedReport(page, { id: OTHER, video: 'quer' });
	await openRate(page, { video: 'quer' });
	const before = await stored(page, OTHER);
	const all = (id: string) => page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, id);
	const count = await all(ID);
	await slowStills(page, 1000, true);
	await still(page).click();
	await stillEditor(page).getByRole('button', { name: 'Übernehmen' }).click();
	await page.evaluate((id) => void (location.hash = id), OTHER);
	await expect.poll(() => page.evaluate(() => window.__coachreport.current.session?.report.kennung)).toBe(OTHER);
	await expect.poll(() => all(ID)).toBe(count + 1);
	// Longer than the session waits before it writes.
	await page.waitForTimeout(1500);
	const { geaendert, zaehler } = await stored(page, OTHER);
	expect({ geaendert, zaehler }).toEqual({ geaendert: before.geaendert, zaehler: before.zaehler });
});

for (const [width, height] of [[320, 568], [344, 882], [359, 680]]) {
	test(`${width} × ${height}: the chosen level with its check, „Zum Fazit“ and the stations of the content sheet fit`, async ({ page }) => {
		await phone(page, width, height);
		const all = ['gb1', 'gb2', 'gb3', 'gb4', 'gb5', 'rgp1', 'rgp2', 'rgp3', 'rgp4', 'rgp5', 'ksp1', 'ksp2', 'ksp3', 'kant1', 'kant2', 'dreh1'];
		await openRate(page, { video: 'quer', over: { bewertungen: all.map((merkmal) => ({ merkmal, ampel: 'gelb', hinweis: '' })), rangfolge: [] } });
		const orange = page.getByRole('button', { name: 'Orange', exact: true });
		await orange.tap();
		const toVerdict = page.getByRole('button', { name: 'Zum Fazit' });
		await expect(toVerdict).toBeVisible();
		await settled(page);
		/** How far the words and the symbol stand inside the box around them, at the left and at the right, and the lines. */
		const room = (what: Locator) =>
			what.evaluate((el) => {
				const inside = document.createRange();
				inside.selectNodeContents(el);
				const [a, b] = [el.getBoundingClientRect(), inside.getBoundingClientRect()];
				return { left: b.left - a.left, right: a.right - b.right, high: b.height };
			});
		const chosen = await room(orange.locator('span'));
		expect(chosen.left).toBeGreaterThanOrEqual(1);
		expect(chosen.right).toBeGreaterThanOrEqual(1);
		const button = await room(toVerdict.locator('span'));
		expect(button.left).toBeGreaterThanOrEqual(8);
		expect(button.right).toBeGreaterThanOrEqual(8);
		expect(button.high).toBeLessThan(20);

		const sheet = await openContent(page);
		await settled(page);
		for (const name of ['Fahrt', 'Bewerten', 'Fazit', 'Teilen']) {
			const { left, right } = await room(sheet.getByRole('navigation', { name: 'Stationen' }).getByRole('link', { name }).locator('b'));
			expect(left).toBeGreaterThanOrEqual(0);
			expect(right).toBeGreaterThanOrEqual(0);
		}
		const link = sheet.getByRole('navigation', { name: 'Stationen' }).getByRole('link', { name: 'Bewerten' });
		const [cell, word] = [await box(link), await link.locator('b').evaluate((el) => {
			const text = document.createRange();
			text.selectNodeContents(el);
			return text.getBoundingClientRect().right;
		})];
		expect(cell.x + cell.width - word).toBeGreaterThanOrEqual(3);
	});
}

test('360 × 680: upright video at least 285 px wide, all bars together at most 164 px', async ({ page }) => {
	await phone(page, 360, 680);
	await openRate(page, { video: 'hoch' });
	await expect.poll(async () => (await box(page.locator('video'))).width).toBeGreaterThanOrEqual(285);
	const head = await box(page.getByRole('banner'));
	const line = await box(page.getByRole('group', { name: 'Zeitleiste' }));
	// The button of the content sheet has the full height of the title line.
	const bars = [head, line, await box(page.getByRole('button', { name: 'Alle Merkmale und Stationen' })), await box(page.getByRole('navigation', { name: 'Werkzeuge' }))];
	expect(bars.reduce((sum, b) => sum + b.height, 0)).toBeLessThanOrEqual(164);
	// All that is left belongs to the picture.
	const video = await box(page.locator('video'));
	expect(video.y).toBeCloseTo(head.y + head.height, 0);
	expect(video.y + video.height).toBeCloseTo(line.y, 0);
	// The traffic light stands beside it, in the lower half and large enough for the thumb.
	for (const name of ['Grün', 'Gelb', 'Orange', 'Rot'] as const) {
		const field = await box(level(page, name));
		expect(field.x).toBeGreaterThanOrEqual(video.x + video.width - 1);
		expect(field.height).toBeGreaterThanOrEqual(44);
		expect(field.width).toBeGreaterThanOrEqual(44);
		expect(field.y).toBeGreaterThan(340);
	}
});

test('17 ratings take 17 taps, then "Alle Merkmale bewertet" offers "Zum Fazit"', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	for (let n = 0; n < 17; n++) {
		await level(page, 'Gelb').tap();
		if (n < 16) await expect(counter(page)).toHaveText(`${n + 2}/17`);
	}
	await expect(offer(page)).toBeVisible();
	// The sheet has one size here, so the sentence opens nothing.
	await expect(page.getByRole('button', { name: /Alle Merkmale bewertet/ })).toHaveCount(0);
	expect((await stored(page)).bewertungen.filter((b) => b.ampel === 'gelb')).toHaveLength(17);
	await page.getByRole('button', { name: 'Zum Fazit' }).tap();
	await expect(page).toHaveURL(`/report/fazit#${ID}`);
});

test('three chosen features: the third offers the verdict, a change of feature by hand takes the offer back', async ({ page }) => {
	await openRate(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2', 'gb3'] } });
	// From the middle one: after the last feature the first open one before it follows.
	await next(page).tap();
	for (const n of [3, 1]) {
		await level(page, 'Grün').tap();
		await expect(counter(page)).toHaveText(`${n}/3`);
	}
	await waitForNew(page);
	await expect(offer(page)).toHaveCount(0);
	await level(page, 'Rot').tap();
	await expect(offer(page)).toBeVisible();
	await expect(counter(page)).toHaveText('1/3');

	await next(page).tap();
	await expect(offer(page)).toHaveCount(0);
	await expect(title(page)).toContainText(KURZ.gb2);
	// An older rating changed: nothing follows and nothing is offered.
	await level(page, 'Gelb').tap();
	await wait(page);
	await expect(counter(page)).toHaveText('2/3');
	await expect(offer(page)).toHaveCount(0);
});

for (const width of [360, 320]) {
	test(`"Alle Merkmale bewertet" opens the sheet beside an upright video (${width} px)`, async ({ page }) => {
		await phone(page, width, 640);
		await openRate(page, { video: 'hoch', over: { auswahl: ['gb1'] } });
		await level(page, 'Orange').tap();
		const done = page.getByRole('button', { name: /^Alle Merkmale bewertet/ });
		await expect(done).toBeVisible();
		// Like the title it stands for: the word of the level, and what it opens.
		await expect(done).toContainText('Orange');
		await expect(done).toHaveAttribute('aria-expanded', 'false');
		await expect(done).toHaveAttribute('aria-controls', 'station');
		const { lines, cut } = await done.evaluate((button) => {
			const range = document.createRange();
			range.selectNodeContents(button.firstElementChild!);
			const [rects, room] = [[...range.getClientRects()], button.getBoundingClientRect()];
			return { lines: new Set(rects.map((r) => Math.round(r.top))).size, cut: rects.some((r) => r.top < room.top || r.bottom > room.bottom || r.right > room.right) };
		});
		expect(cut).toBe(false);
		expect(lines).toBeLessThanOrEqual(width < 340 ? 3 : 2);
		const [sentence, verdict] = [await box(done), await box(page.getByRole('button', { name: 'Zum Fazit' }))];
		expect(sentence.x + sentence.width).toBeLessThanOrEqual(verdict.x);
		expect(verdict.x + verdict.width).toBeLessThanOrEqual(width);
		expect(Math.min(sentence.height, verdict.height)).toBeGreaterThanOrEqual(39);

		await done.tap();
		await expect(title(page)).toContainText(KURZ.gb1);
		await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
		await expect(offer(page)).toHaveCount(0);
		await hint(page).fill('Arme ruhig');
		await still(page).tap();
		await accept(page);
		await expect(still(page)).toHaveText('Standbild 1/2');
		await titleButton(page).tap();
		await expect(done).toBeVisible();
		await page.getByRole('button', { name: 'Zum Fazit' }).tap();
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
	});
}

test('any touch within the 500 ms stops the advance, a correction starts it anew', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await level(page, 'Gelb').tap();
	await page.getByRole('banner').getByText('Mara K.').dispatchEvent('pointerdown');
	await wait(page);
	await expect(counter(page)).toHaveText('1/17');

	// The touch before was another one, so this is a change of an older rating.
	await level(page, 'Rot').tap();
	await wait(page);
	await expect(counter(page)).toHaveText('1/17');

	await next(page).tap();
	await level(page, 'Gelb').tap();
	await level(page, 'Orange').tap();
	await expect(counter(page)).toHaveText('3/17');
	await expect.poll(() => levelOf(page, 'gb2')).toBe('orange');
});

test('another level right after the advance corrects the feature just rated, and the 500 ms start anew', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	await rateAndPress(page, 'Gelb', 'Rot');
	await expect(counter(page)).toHaveText('1/17');
	await expect(title(page).first()).toContainText('Rot');
	await expect(counter(page)).toHaveText('2/17');
	await expect.poll(() => levelOf(page, 'gb1')).toBe('rot');
	expect(await levelOf(page, 'gb2')).toBeFalsy();

	// Later it means the feature on the screen.
	await waitForNew(page);
	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('3/17');
	await expect.poll(() => levelOf(page, 'gb2')).toBe('gelb');
	expect(await levelOf(page, 'gb1')).toBe('rot');
});

test('the same level right after the advance counts for the new feature', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	await rateAndPress(page, 'Gelb', 'Gelb');
	await expect(counter(page)).toHaveText('3/17');
	await expect.poll(async () => [await levelOf(page, 'gb1'), await levelOf(page, 'gb2')]).toEqual(['gelb', 'gelb']);
});

test('"Standbild" right after the advance belongs to the feature just rated', async ({ page }) => {
	await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb1' }] });
	await rateAndPress(page, 'Gelb', 'Standbild');
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 2/2');
	await expect(counter(page)).toHaveText('1/17');
	expect(await stillsAt(page, 'gb1')).toBe(2);

	// Full: it is back all the same, and the sheet says why there is no third.
	await level(page, 'Gelb').tap();
	await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'false');
	await rateAndPress(page, 'Gelb', 'Standbild');
	await expect(inSheet(page, 'Höchstens zwei Standbilder. Entferne zuerst eines.')).toBeInViewport();
	await expect(counter(page)).toHaveText('1/17');

});

/** As `rateAndPress`, but with a key; says whether the key stayed the browser's. */
const rateAndKey = (page: Page, name: string, key: string) =>
	page.evaluate(
		async ([name, key]) => {
			const place = () => document.querySelector('header [role=img]')!.textContent;
			const before = place();
			document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!.click();
			while (place() === before) await new Promise(requestAnimationFrame);
			return document.body.dispatchEvent(new KeyboardEvent('keydown', { key, code: `Key${key.toUpperCase()}`, bubbles: true, cancelable: true }));
		},
		[name, key]
	);

test('S right after the advance does nothing without a video, H goes back to the feature just rated', async ({ page }) => {
	await openRate(page);
	expect(await rateAndKey(page, 'Gelb', 's')).toBe(true);
	await expect(counter(page)).toHaveText('2/17');
	// S has not used up the way back.
	await page.keyboard.press('h');
	await expect(counter(page)).toHaveText('1/17');
	await expect(hint(page)).toBeFocused();
});

test('"Standbild" right after the advance stays at the new feature while the video is still on its way', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await page.addInitScript(() => (FileSystemFileHandle.prototype.getFile = () => new Promise(() => {})));
	await page.reload();
	await expect(still(page)).toBeVisible();
	await expect(page.locator('video')).toHaveCount(0);
	await rateAndPress(page, 'Gelb', 'Standbild');
	await waitForNew(page);
	await expect(counter(page)).toHaveText('2/17');
});

test('a still of the new feature ends the way back to the one before', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('2/17');
	await waitForNew(page);
	await still(page).tap();
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 1/2');
	await hint(page).tap();
	await expect(counter(page)).toHaveText('2/17');
	expect([await stillsAt(page, 'gb1'), await stillsAt(page, 'gb2')]).toEqual([0, 1]);
});

const PC = { width: 1280, height: 800 };

test('in the layout of the PC nothing follows by itself (spec 2, 6.5)', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await level(page, 'Gelb').tap();
	await page.setViewportSize(PC);
	await wait(page);
	await expect(page.getByRole('region', { name: 'Merkmal 1 von 17', exact: true })).toBeVisible();
});

test('the offer of the phone does not outlive the layout of the PC', async ({ page }) => {
	await openRate(page, { video: 'quer', over: { auswahl: ['gb1', 'gb2'], bewertungen: rated({ gb1: 'rot' }) } });
	await level(page, 'Gelb').tap();
	await expect(offer(page)).toBeVisible();
	await page.setViewportSize(PC);
	await level(page, 'Gelb').click();
	await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'false');
	await page.setViewportSize({ width: 360, height: 680 });
	await expect(counter(page)).toHaveText('2/2');
	await expect(offer(page)).toHaveCount(0);
});

test('leaving within the 500 ms moves nothing', async ({ page }) => {
	const other = crypto.randomUUID();
	await openApp(page);
	await seedReport(page, { id: other, over: { fahrerin: 'Jona B.' } });
	await openRate(page, { over: { auswahl: ['gb1', 'gb2'] } });
	// Every way out by code, as a screen reader does it: no touch before it that would stop the advance.
	await next(page).tap();
	await level(page, 'Gelb').tap();
	await page.getByRole('button', { name: 'Zur Station Fazit' }).dispatchEvent('click');
	await expect(page).toHaveURL(`/report/fazit#${ID}`);
	await wait(page);
	await expect(page).toHaveURL(`/report/fazit#${ID}`);
	await page.getByRole('button', { name: 'Zur Station Bewerten' }).tap();
	await expect(counter(page)).toHaveText('2/2');

	await previous(page).tap();
	await level(page, 'Gelb').tap();
	await page.getByRole('button', { name: 'Zur Startseite' }).dispatchEvent('click');
	await page.getByRole('link', { name: /Jona B\./ }).dispatchEvent('click');
	await expect(page).toHaveURL(`/report/bewerten#${other}`);
	await wait(page);
	await expect(counter(page)).toHaveText('1/17');
	await expect(offer(page)).toHaveCount(0);
});

test('a tap into the hint right after the advance brings the rated feature back', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('2/17');
	await hint(page).tap();
	await expect(counter(page)).toHaveText('1/17');
	await expect(hint(page)).toBeFocused();
	await page.keyboard.type('Arme ruhig');
	await expect(hint(page)).toHaveValue('Arme ruhig');
	await hint(page).blur();
	await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb1')?.hinweis).toBe('Arme ruhig');

	// Later it means the feature on the screen.
	await next(page).tap();
	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('3/17');
	await page.waitForTimeout(1000);
	await hint(page).tap();
	await expect(counter(page)).toHaveText('3/17');
});

test('opening the sheet right after the advance brings the rated feature back; a tap on the next arrow is swallowed', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('2/17');
	await next(page).tap();
	await expect(counter(page)).toHaveText('2/17');
	await page.waitForTimeout(700);
	await next(page).tap();
	await expect(counter(page)).toHaveText('3/17');

	await level(page, 'Gelb').tap();
	await expect(counter(page)).toHaveText('4/17');
	await titleButton(page).tap();
	await expect(counter(page)).toHaveText('3/17');
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
	await expect(hint(page)).toBeInViewport();
});

test('the short title makes the sheet large and small; small, its content is out of reach; large, nothing follows by itself', async ({ page }) => {
	await openRate(page, { video: 'hoch', over: { auswahl: ['gb1', 'gb2'] } });
	await expect.poll(async () => (await box(page.locator('video'))).height).toBeGreaterThan(400);
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'false');
	// The sheet goes on below the tool bar, which covers it.
	expect((await box(hint(page))).y).toBeGreaterThan((await box(page.getByRole('navigation', { name: 'Werkzeuge' }))).y);
	expect(await page.locator('textarea').evaluate((el) => el.closest('[inert]') !== null)).toBe(true);
	const low = await sheetTop(page);

	await titleButton(page).tap();
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
	await settled(page);
	expect(await sheetTop(page)).toBeLessThan(low - 200);
	expect((await box(page.locator('video'))).height).toBeLessThanOrEqual(0.36 * 680 + 1);
	await expect(hint(page)).toBeInViewport({ ratio: 1 });
	await level(page, 'Gelb').tap();
	await wait(page);
	await expect(counter(page)).toHaveText('1/2');
	await next(page).tap();
	await level(page, 'Grün').tap();
	await wait(page);
	await expect(offer(page)).toHaveCount(0);

	// The offer waits for the title line of the small sheet.
	await titleButton(page).tap();
	await expect(offer(page)).toBeVisible();
	await settled(page);
	expect(await sheetTop(page)).toBeCloseTo(low, 0);
});

for (const scheme of ['light', 'dark'] as const) {
	test(`the level stands as a word in the title line, the field has frame and check; every field has its name (${scheme})`, async ({ page }) => {
		await page.emulateMedia({ colorScheme: scheme });
		await openRate(page, { video: 'hoch', over: { bewertungen: rated({ gb1: 'gruen' }) } });
		const fields = light(page).getByRole('button');
		await expect(fields).toHaveCount(4);
		for (const [i, name] of ['Grün', 'Gelb', 'Orange', 'Rot'].entries()) await expect(fields.nth(i)).toHaveAccessibleName(name);
		// Beside the video the names are not to be seen, so the title line carries the word.
		expect((await light(page).innerText()).trim()).toBe('');
		await expect(title(page)).toContainText('offen');
		await previous(page).tap();
		await expect(title(page)).toContainText('Grün');
		await level(page, 'Rot').tap();
		await expect(title(page)).toContainText('Rot');
		await expect(level(page, 'Rot')).toHaveAttribute('aria-pressed', 'true');
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'false');
		await settled(page);
		const look = (name: 'Grün' | 'Rot') =>
			level(page, name).evaluate((el) => ({ frame: getComputedStyle(el.firstElementChild!).boxShadow, check: getComputedStyle(el.querySelector('svg')!).opacity }));
		// White in both schemes (spec 2, 4.1).
		expect((await look('Rot')).frame).toContain('rgb(255, 255, 255)');
		expect((await look('Rot')).check).toBe('1');
		expect(await look('Grün')).toEqual({ frame: 'none', check: '0' });
	});
}

test('beside a landscape video the fields carry their names, the title line no word', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await expect(light(page)).toHaveText(/Grün\s*Gelb\s*Orange\s*Rot/);
	await expect(title(page)).toHaveText(KURZ.gb1);
	const tops = await Promise.all((['Grün', 'Gelb', 'Orange', 'Rot'] as const).map(async (name) => Math.round((await box(level(page, name))).y)));
	expect(new Set(tops).size).toBe(1);
	// Directly above the tool bar.
	const rail = await box(level(page, 'Rot'));
	const tools = await box(page.getByRole('navigation', { name: 'Werkzeuge' }));
	expect(tools.y - rail.y - rail.height).toBeLessThanOrEqual(8);
	expect(rail.height).toBeGreaterThanOrEqual(44);
});

for (const width of [360, 320]) {
	for (const disziplin of ['Ski', 'Snowboard']) {
		test(`every short title shows whole (${disziplin}, ${width} px)`, async ({ page }) => {
			await phone(page, width, 640);
			const auswahl = await page.evaluate((d) => window.__coachreport.catalog.merkmale.filter((m) => m.fassungen[d]?.fassung).map((m) => m.id), disziplin);
			await openRate(page, { video: 'hoch', over: { disziplin, auswahl } });
			for (let n = 1; n <= auswahl.length; n++) {
				await expect(counter(page)).toHaveText(`${n}/${auswahl.length}`);
				const { cut, ellipsis, lines } = await titleButton(page).evaluate((button) => {
					const text = button.firstElementChild!;
					const range = document.createRange();
					range.selectNodeContents(text);
					const room = button.getBoundingClientRect();
					const column = text.getBoundingClientRect();
					const rects = [...range.getClientRects()];
					return {
						cut: rects.some((r) => r.top < room.top || r.bottom > room.bottom || r.right > column.right + 1),
						ellipsis: getComputedStyle(text).textOverflow === 'ellipsis',
						lines: new Set(rects.map((r) => Math.round(r.top))).size
					};
				});
				expect({ n, cut, ellipsis }).toEqual({ n, cut: false, ellipsis: false });
				expect(lines).toBeLessThanOrEqual(width < 340 ? 3 : 2);
				if (n < auswahl.length) await next(page).dispatchEvent('click');
			}
		});
	}
}

test('the wording opens behind "Merkmal im Wortlaut" and stays open at the next feature', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	const texts = await page.evaluate(() => {
		const of = (id: string) => window.__coachreport.catalog.merkmale.find((m) => m.id === id)!.fassungen.Ski;
		return { gb1: of('gb1'), gb2: of('gb2') };
	});
	await expect(page.getByText(texts.gb1.fassung)).toHaveCount(0);
	await wording(page).tap();
	await expect(wording(page)).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByText(texts.gb1.fassung)).toBeVisible();
	await expect(page.getByText(texts.gb1.fehler)).toBeVisible();
	await next(page).tap();
	await expect(page.getByText(texts.gb2.fassung)).toBeVisible();
	// With one size of the sheet the short title does the same.
	await titleButton(page).tap();
	await expect(page.getByText(texts.gb2.fassung)).toHaveCount(0);
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'false');
	await next(page).tap();
	await expect(wording(page)).toHaveAttribute('aria-expanded', 'false');
});

test('the counter at the hint shows from 500 of 600 characters', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await hint(page).fill('a'.repeat(499));
	await expect(hint(page)).toHaveAccessibleName('Hinweis');
	await hint(page).press('End');
	await hint(page).press('a');
	await expect(hint(page)).toHaveAccessibleName('Hinweis, noch 100 Zeichen');
	await expect(page.getByText('Hinweis, noch 100 Zeichen')).toBeVisible();
	await hint(page).fill('a'.repeat(600));
	await hint(page).press('End');
	await hint(page).press('b');
	await expect(hint(page)).toHaveAccessibleName('Hinweis, noch 0 Zeichen');
	await expect(hint(page)).toHaveValue('a'.repeat(600));
});

test('the third still opens the sheet and says "Höchstens zwei Standbilder. Entferne zuerst eines."', async ({ page }) => {
	const FULL = 'Höchstens zwei Standbilder. Entferne zuerst eines.';
	await openRate(page, { video: 'hoch', stills: [{ merkmal: 'gb1', n: 2 }] });
	await expect(still(page)).toHaveText('Standbild 2/2');
	await expect(spoken(page)).toHaveText('');
	await still(page).tap();
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
	await expect(inSheet(page, FULL)).toBeInViewport();
	await expect(page.locator('.meldung[data-art=info]')).toHaveText(FULL);
	await expect(spoken(page)).toHaveText(FULL);
	expect(await storedStills(page)).toBe(2);

	await page.getByRole('button', { name: 'Standbild bei 1,00 entfernen' }).first().tap();
	await expect(page.getByText(FULL)).toHaveCount(0);
	await expect(still(page)).toHaveText('Standbild 1/2');
	await still(page).tap();
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 2/2');
	expect(await storedStills(page)).toBe(2);
});

test('a removed still leaves its place as high as it was, also the only one', async ({ page }) => {
	for (const [id, video] of [['h1', 'hoch'], ['h2', 'quer']] as const) {
		await openRate(page, { id, video });
		await still(page).tap();
		await accept(page);
		if (video === 'hoch') await titleButton(page).tap();
		await settled(page);
		const place = page.getByRole('list', { name: 'Standbilder' });
		const before = await box(place);
		await page.getByRole('button', { name: /^Standbild bei .* entfernen$/ }).tap();
		await expect(page.getByRole('button', { name: 'Rückgängig' })).toBeVisible();
		const after = await box(place);
		expect(after.height).toBeCloseTo(before.height, 0);
		// In a low sheet it rolls as far as „Rückgängig“ needs to be in sight.
		expect(before.y - after.y).toBeGreaterThanOrEqual(0);
		expect(before.y - after.y).toBeLessThanOrEqual(16);
	}
});

test('with 50 stills in the report the sheet says so (spec 1, 5.5)', async ({ page }) => {
	await openRate(page, { video: 'hoch', stills: [{ merkmal: 'gb3', n: 50 }] });
	await still(page).tap();
	await expect(titleButton(page)).toHaveAttribute('aria-expanded', 'true');
	const FULL = 'Der Report ist voll: 50 Standbilder. Lösche zuerst ein anderes Standbild.';
	await expect(inSheet(page, FULL)).toBeInViewport();
	await expect(spoken(page)).toHaveText(FULL);
	expect(await storedStills(page)).toBe(50);
});

test('the same picture is not taken twice', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	await expect(still(page)).toHaveText('Standbild');
	await still(page).tap();
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 1/2');
	await still(page).tap();
	await expect(page.getByText('Dieses Bild ist schon übernommen.')).toHaveCount(1);
	await expect(stillEditor(page)).toBeHidden();
	expect(await storedStills(page)).toBe(1);
	// The next feature may have it, and so may the next picture.
	await next(page).tap();
	await still(page).tap();
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 1/2');
	await page.getByRole('button', { name: 'Ein Bild vor' }).tap();
	await still(page).tap();
	await accept(page);
	await expect(still(page)).toHaveText('Standbild 2/2');
	expect(await storedStills(page)).toBe(3);
});

for (const video of ['hoch', 'quer'] as const) {
	test(`a message about a still stays to be read, at the feature it is for (${video})`, async ({ page }) => {
		await openRate(page, { video });
		await slowStills(page, 350, false);
		await rateAndPress(page, 'Gelb', 'Standbild');
		await accept(page);
		const message = page.getByText('Das Standbild wurde nicht übernommen.');
		await expect(message).toBeInViewport();
		await wait(page);
		await expect(message).toBeInViewport();
		await expect(counter(page)).toHaveText('1/17');
	});
}

/** Reading the stored video takes `ms`. */
const slowVideo = (page: Page, ms: number) =>
	page.addInitScript((ms) => {
		const { getFile } = FileSystemFileHandle.prototype;
		FileSystemFileHandle.prototype.getFile = async function () {
			await new Promise((done) => setTimeout(done, ms));
			return getFile.call(this);
		};
	}, ms);

for (const video of ['hoch', 'quer', undefined] as const) {
	test(`a report opens in its own arrangement and nothing moves any more (${video ?? 'no video'})`, async ({ page }) => {
		await openApp(page);
		await seedReport(page, { video });
		await slowVideo(page, 150);
		await page.addInitScript(() => {
			const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
			const look = () => {
				const light = document.querySelector('[aria-label^=Ampel]');
				if (light && getComputedStyle(light).visibility === 'visible') {
					const [a, b] = [...light.querySelectorAll('button')].map((el) => el.getBoundingClientRect());
					const now = `${a.top === b.top ? 'row' : 'column'} at ${Math.round(a.top)}`;
					if (seen.at(-1) !== now) seen.push(now);
				}
				requestAnimationFrame(look);
			};
			requestAnimationFrame(look);
		});
		await page.goto(`/report/bewerten#${ID}`);
		await expect(light(page)).toBeVisible();
		await page.waitForTimeout(400);
		const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
		expect(seen).toHaveLength(1);
		expect(seen[0]).toMatch(video === 'hoch' ? /^column/ : /^row/);
	});
}

test('a video that never tells its size does not hold the sheet back', async ({ page }) => {
	await openApp(page);
	await seedReport(page, { video: 'hoch' });
	await slowVideo(page, 60_000);
	await page.goto(`/report/bewerten#${ID}`);
	await expect(light(page)).toBeVisible({ timeout: 2000 });
	await expect(hint(page)).toBeVisible();
	await expect(page.getByRole('group', { name: 'Zeitleiste' })).toBeVisible();
});

test('the group of the traffic light names its feature', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	await expect(page.getByRole('group', { name: `Ampel: ${KURZ.gb1}`, exact: true })).toBeVisible();
	await page.setViewportSize(PC);
	await expect(page.getByRole('group', { name: `Ampel: ${KURZ.gb1}`, exact: true })).toBeVisible();
});

test('read-only: the traffic light is a frame, the chosen level stays filled, nothing can be changed', async ({ context }) => {
	const [page, holder] = [await context.newPage(), await context.newPage()];
	await openApp(holder);
	await openApp(page);
	await seedReport(page, { video: 'quer', over: { bewertungen: rated({ gb1: 'gelb' }) }, stills: [{ merkmal: 'gb1' }] });
	await holder.evaluate((id) => window.__coachreport.acquireReportLock(id), ID);
	await page.goto(`/report/bewerten#${ID}`);
	await expect(page.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
	await previous(page).tap();
	await expect(title(page)).toContainText(KURZ.gb1);

	const fill = (name: 'Grün' | 'Gelb') => level(page, name).evaluate((el) => getComputedStyle(el.firstElementChild!).backgroundColor);
	expect(await fill('Gelb')).toBe('rgb(255, 204, 0)');
	expect(await fill('Grün')).toBe('rgba(0, 0, 0, 0)');
	for (const name of ['Grün', 'Gelb', 'Orange', 'Rot'] as const) await expect(level(page, name)).toBeDisabled();
	await level(page, 'Rot').tap({ force: true });
	await expect(hint(page)).toBeDisabled();
	await expect(still(page)).toHaveCount(0);
	await expect(page.getByTestId('still-thumb')).toHaveCount(1);
	await expect(page.getByRole('button', { name: /^Standbild bei .* entfernen$/ })).toHaveCount(0);
	expect(await levelOf(page, 'gb1')).toBe('gelb');
	// Reading goes on: the wording and the other features.
	await wording(page).tap();
	await expect(wording(page)).toHaveAttribute('aria-expanded', 'true');
});

test('without a video: 60 px surface, no time bar, rating and hint go on', async ({ page }) => {
	await openRate(page);
	const stage = page.getByRole('button', { name: 'Video wählen' });
	await expect(stage).toBeVisible();
	const head = await box(page.getByRole('banner'));
	expect((await sheetTop(page)) - head.y - head.height).toBeCloseTo(60, 0);
	await expect(page.getByRole('group', { name: 'Zeitleiste' })).toHaveCount(0);
	await expect(still(page)).toHaveCount(0);
	await hint(page).tap();
	await page.keyboard.type('Blick voraus');
	await level(page, 'Orange').tap();
	await expect(counter(page)).toHaveText('2/17');
	await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb1')).toEqual({ merkmal: 'gb1', ampel: 'orange', hinweis: 'Blick voraus' });
});

test('a report without a chosen feature leads to „Merkmale wählen“, also beside an upright video', async ({ page }) => {
	await openRate(page, { video: 'hoch', over: { auswahl: [] } });
	await expect(title(page)).toHaveText('Noch keine Merkmale gewählt.');
	await expect(light(page)).toHaveCount(0);
	await page.getByRole('button', { name: 'Merkmale wählen' }).tap();
	await expect(page.getByRole('dialog', { name: 'Merkmale wählen' })).toBeVisible();
});

test('a feature chosen from the content sheet shows without the offer of the last one', async ({ page }) => {
	await openRate(page, { video: 'quer', over: { auswahl: ['gb1', 'gb2'], bewertungen: rated({ gb1: 'rot' }) } });
	await level(page, 'Gelb').tap();
	await expect(offer(page)).toBeVisible();
	await (await openContent(page)).getByRole('list', { name: 'Merkmale' }).getByRole('button', { name: new RegExp(KURZ.gb1) }).tap();
	await expect(counter(page)).toHaveText('1/2');
	await expect(offer(page)).toHaveCount(0);
});

test('with a keyboard at the phone the keys act too, a level leads on as with a tap (spec 2, 7.2 and 7.5)', async ({ page }) => {
	await openRate(page, { video: 'hoch' });
	const small = await sheetTop(page);
	await expect(page.locator('kbd').filter({ visible: true })).toHaveCount(0);
	await page.keyboard.press('2');
	await expect(counter(page)).toHaveText('2/17');
	await expect.poll(() => levelOf(page, 'gb1')).toBe('gelb');
	// Right after the advance an arrow still means the step that has just happened.
	await wait(page);
	await page.keyboard.press('ArrowDown');
	await expect(counter(page)).toHaveText('3/17');
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await expect(counter(page)).toHaveText('1/17');
	// The same digit takes the level back, and nothing follows.
	await page.keyboard.press('2');
	await expect.poll(() => levelOf(page, 'gb1')).toBeNull();
	await wait(page);
	await expect(counter(page)).toHaveText('1/17');

	// H opens the sheet for the hint, and Esc gives the keys back.
	await page.keyboard.press('h');
	await expect(hint(page)).toBeFocused();
	await expect.poll(() => sheetTop(page)).toBeLessThan(small);
	await page.keyboard.type('spät 4');
	await page.keyboard.press('Escape');
	await expect(hint(page)).not.toBeFocused();
	await expect.poll(async () => (await stored(page)).bewertungen).toEqual([{ merkmal: 'gb1', ampel: null, hinweis: 'spät 4' }]);
	await page.keyboard.press('ArrowDown');
	await expect(counter(page)).toHaveText('2/17');
});

test('a tapped control that goes with its feature takes no focus along', async ({ page }) => {
	await openRate(page, { video: 'quer' });
	await wording(page).tap();
	await next(page).tap();
	await expect(counter(page)).toHaveText('2/17');
	// The feature before is still there while it slides out.
	await expect(page.locator('main textarea')).toHaveCount(1);
	expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('reduced motion: no transition runs, the 500 ms stay', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await openRate(page, { video: 'hoch' });
	const { ms, animations } = await page.evaluate(async () => {
		const place = () => document.querySelector('header [role=img]')!.textContent;
		const before = place();
		let animations = 0;
		document.querySelector<HTMLButtonElement>('[aria-label^=Ampel] button')!.click();
		const start = performance.now();
		while (place() === before && performance.now() - start < 5000) {
			await new Promise(requestAnimationFrame);
			animations += document.getAnimations().length;
		}
		const ms = performance.now() - start;
		// The change of feature itself, and the sheet.
		for (let i = 0; i < 20; i++) {
			await new Promise(requestAnimationFrame);
			animations += document.getAnimations().length;
			if (i === 5) document.querySelector<HTMLButtonElement>('h2 button')!.click();
		}
		return { ms, animations };
	});
	expect(ms).toBeGreaterThanOrEqual(490);
	expect(ms).toBeLessThan(5000);
	expect(animations).toBe(0);
});

test('„Mit Tipp“ in the menu: after a level the feature stays, also after a reload', async ({ page }) => {
	await openRate(page, { video: 'quer', over: { bewertungen: [] } });
	await page.getByRole('button', { name: 'Zur Startseite' }).tap();
	const choice = (await openMenu(page)).getByRole('group', { name: 'Nach der Ampel weiter' });
	await expect(choice.getByRole('radio', { name: 'Von selbst' })).toBeChecked();
	await choice.getByRole('radio', { name: 'Mit Tipp' }).check();
	await page.reload();
	await page.getByRole('link', { name: /^Weiter bei/ }).tap();
	await expect(counter(page)).toHaveText('1/17');
	await level(page, 'Gelb').tap();
	await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
	await page.waitForTimeout(900);
	await expect(counter(page)).toHaveText('1/17');
	await next(page).tap();
	await expect(counter(page)).toHaveText('2/17');
});
