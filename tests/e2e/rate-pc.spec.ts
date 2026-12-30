import { expect, test, type Locator, type Page } from '@playwright/test';
import { accept, openApp, openContent, openStation, REPORT_ID as ID, seedReport, stored, tab, type Seed } from './helpers.ts';

// Spec 2, 6.5 and 7.5: „Bewerten“ on the PC, with the mouse and with the keyboard alone. Spec 2, 15: „voller
// Durchgang allein mit der Tastatur“.

const KURZ = { gb1: 'Rhythmisch und kurvenangepasst', gb2: 'Aktionen aus den Beinen', gb3: 'Skienden folgen den Skispitzen', dreh2: 'Drehen aus dem ganzen Körper' };
const ALL = ['gb1', 'gb2', 'gb3', 'gb4', 'gb5', 'rgp1', 'rgp2', 'rgp3', 'rgp4', 'rgp5', 'ksp1', 'ksp2', 'ksp3', 'kant1', 'kant2', 'dreh1', 'dreh2'];
/** Every feature but the last is rated, so the report opens at the last one. */
const LAST_OPEN = ALL.slice(0, -1).map((merkmal) => ({ merkmal, ampel: 'gruen' as const, hinweis: '' }));
const REST = 'Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.';
const LONG = 'Der Außenski kommt erst spät unter Druck, weil der Oberkörper in die Kurve kippt. '.repeat(7).slice(0, 560);

const openRate = (page: Page, s?: Seed) => openStation(page, 'bewerten', s);

const hint = (page: Page) => page.getByRole('textbox', { name: 'Hinweis' });
const feature = (page: Page, n: number) => page.getByRole('region', { name: `Merkmal ${n} von 17`, exact: true });
const level = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const foot = (page: Page) => page.getByRole('navigation', { name: 'Merkmal wechseln' });
const back = (page: Page) => foot(page).getByRole('button').first();
const forward = (page: Page) => foot(page).getByRole('button').last();
const wording = (page: Page) => page.getByRole('button', { name: 'Merkmal im Wortlaut' });
/** The state on top of the column, which opens the content sheet. */
const all = (page: Page) => page.getByRole('button', { name: /^\d+ von \d+ bewertet Alle Merkmale$/ });
const list = (page: Page) => page.getByRole('complementary', { name: 'Alle Merkmale' });
const content = (page: Page) => page.getByRole('dialog', { name: 'Report von Mara K.' });
const thumbs = (page: Page) => page.getByTestId('still-thumb');

const levelOf = async (page: Page, id: string) => (await stored(page)).bewertungen.find((b) => b.merkmal === id)?.ampel ?? null;
const hintOf = async (page: Page, id: string) => (await stored(page)).bewertungen.find((b) => b.merkmal === id)?.hinweis;
const storedStills = (page: Page) => page.evaluate(async (id) => (await window.__coachreport.listStills(await window.__coachreport.db(), id)).length, ID);
const playing = (page: Page) => page.evaluate(() => !document.querySelector('video')!.paused);
const time = (page: Page) => page.evaluate(() => document.querySelector('video')!.currentTime);
const box = async (what: Locator) => (await what.boundingBox())!;
/** In whole px: the band of the test build above the app is not. */
async function place(what: Locator) {
	const { x, y, width, height } = await box(what);
	return { x, y: Math.round(y), width, height: Math.round(height) };
}

/** Presses Tab and says whether the focus is in the station. Fallen to the page, it would go on at the cross. */
async function tabsIntoStation(page: Page): Promise<boolean> {
	await page.keyboard.press('Tab');
	return page.evaluate(() => !!document.activeElement!.closest('main'));
}

/** A key held down: the first press and `n` repeats, `ms` apart. */
async function hold(page: Page, key: string, n = 4, ms = 0): Promise<void> {
	for (let i = 0; i <= n; i++) {
		await page.keyboard.down(key);
		if (ms) await page.waitForTimeout(ms);
	}
	await page.keyboard.up(key);
}

test.describe('the keys (spec 2, 7.5)', () => {
	test('a full round with the keyboard alone', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		for (let n = 0; n < 17; n++) {
			await page.keyboard.press(String((n % 4) + 1));
			await page.keyboard.press('ArrowDown');
		}
		await expect(page).toHaveURL(/\/report\/fazit#/);
		await expect.poll(async () => (await stored(page)).bewertungen.filter((b) => b.ampel).length).toBe(17);
		const { bewertungen } = await stored(page);
		expect(ALL.slice(0, 5).map((id) => bewertungen.find((b) => b.merkmal === id)!.ampel)).toEqual(['gruen', 'gelb', 'orange', 'rot', 'gruen']);
	});

	test('H writes a hint, Esc gives the keys back, S takes a still, the same digit clears the level', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await page.keyboard.press('h');
		await expect(hint(page)).toBeFocused();
		await expect(page.getByText(REST)).toBeVisible();
		await page.keyboard.type('Hüfte hoch 12s');
		await expect(hint(page)).toHaveValue('Hüfte hoch 12s');
		await page.keyboard.press('Escape');
		await expect(hint(page)).not.toBeFocused();
		await expect(page.getByText(REST)).toHaveCount(0);

		await page.keyboard.press('s');
		await accept(page);
		await expect(thumbs(page)).toHaveCount(1);
		await page.keyboard.press('2');
		await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
		await expect.poll(() => levelOf(page, 'gb1')).toBe('gelb');
		await page.keyboard.press('4');
		await expect.poll(() => levelOf(page, 'gb1')).toBe('rot');
		await page.keyboard.press('4');
		await expect.poll(() => levelOf(page, 'gb1')).toBeNull();
		await expect(feature(page, 1)).toBeVisible();
	});

	test('H goes on at the end of the hint that is there', async ({ page }) => {
		await openRate(page, { over: { bewertungen: [{ merkmal: 'gb1', ampel: null, hinweis: 'Hüfte hoch' }] } });
		await page.keyboard.press('Shift+H');
		await page.keyboard.type(', links');
		await expect(hint(page)).toHaveValue('Hüfte hoch, links');
		await page.keyboard.press('Escape');
		await expect.poll(() => hintOf(page, 'gb1')).toBe('Hüfte hoch, links');
	});

	test('up and down walk the features, at the ends to the neighbour station', async ({ page }) => {
		await openRate(page, { over: { bewertungen: [] } });
		await page.keyboard.press('ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		await page.keyboard.press('ArrowUp');
		await expect(feature(page, 1)).toBeVisible();
		await page.keyboard.press('ArrowUp');
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		// There these keys do nothing.
		for (const key of ['ArrowDown', '1', 'h']) await page.keyboard.press(key);
		await page.waitForTimeout(300);
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		expect((await stored(page)).bewertungen.filter((b) => b.ampel)).toEqual([]);
	});

	test('no automatic advance on the PC', async ({ page }) => {
		await openRate(page);
		await page.keyboard.press('1');
		await page.waitForTimeout(700);
		await expect(feature(page, 1)).toBeVisible();
		await level(page, 'Rot').click();
		await page.waitForTimeout(700);
		await expect(feature(page, 1)).toBeVisible();
		await expect.poll(() => levelOf(page, 'gb1')).toBe('rot');
	});

	test('a held key acts once: it does not rate on and off, walk on, take stills or write', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await hold(page, '3');
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'true');
		await hold(page, '3', 3);
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'false');
		await hold(page, 'ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		await hold(page, 's');
		await accept(page);
		await expect(thumbs(page)).toHaveCount(1);
		await hold(page, 'h');
		await expect(hint(page)).toBeFocused();
		await expect(hint(page)).toHaveValue('');
		// Inside the field a held key writes as everywhere.
		await hold(page, 'h', 2);
		await expect(hint(page)).toHaveValue('hhh');
		await page.keyboard.press('Escape');
		// The video steps on while the key is held.
		await hold(page, 'ArrowRight', 4, 100);
		await expect.poll(() => time(page)).toBeGreaterThan(0.09);
		expect(await storedStills(page)).toBe(1);
	});

	test('held at the last feature, the arrow does nothing more in the next station', async ({ page }) => {
		await openRate(page, { over: { bewertungen: LAST_OPEN } });
		await page.keyboard.down('ArrowDown');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		const untouched = await page.evaluate(() => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', repeat: true, bubbles: true, cancelable: true })));
		expect(untouched).toBe(false);
		await page.keyboard.up('ArrowDown');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
	});

	test('digits count with Shift and from the number pad; Ctrl, Alt, Meta and AltGr belong to the system', async ({ page }) => {
		await openRate(page);
		await page.keyboard.press('Shift+Digit2');
		await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
		// `press('Numpad4')` would press the key without Num Lock.
		await page.evaluate(() => void document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '4', code: 'Numpad4', location: 3, bubbles: true, cancelable: true })));
		await expect(level(page, 'Rot')).toHaveAttribute('aria-pressed', 'true');

		// Synthetic, so the browser itself does nothing with them. Chrome reports AltGr without Ctrl and Alt.
		const untouched = await page.evaluate(() =>
			[{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { modifierAltGraph: true }].every((held) =>
				[
					{ key: '1', code: 'Digit1' },
					{ key: '²', code: 'Digit2' },
					{ key: 'ArrowDown', code: 'ArrowDown' },
					{ key: 'h', code: 'KeyH' }
				].every((k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { ...k, ...held, bubbles: true, cancelable: true })))
			)
		);
		expect(untouched).toBe(true);
		await expect(level(page, 'Rot')).toHaveAttribute('aria-pressed', 'true');
		await expect(feature(page, 1)).toBeVisible();
		await expect(hint(page)).not.toBeFocused();
	});

	test('the focused control wins the space bar, the other keys go on', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await level(page, 'Orange').focus();
		await page.keyboard.press('Space');
		await expect(level(page, 'Orange')).toHaveAttribute('aria-pressed', 'true');
		expect(await playing(page)).toBe(false);
		await page.keyboard.press('1');
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'true');
		await expect(level(page, 'Orange')).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		await expect(level(page, 'Orange')).toBeFocused();

		// A click leaves no focus, so the space bar is the video's again.
		await level(page, 'Rot').click();
		await page.keyboard.press('Space');
		await expect.poll(() => playing(page)).toBe(true);
	});

	// Such a press makes no click on the button, and a click is what lets the focus go.
	for (const [name, von, weg, danach] of [
		['a click that slips 12 px', 'Gelb', [[12, 0]], 'Gelb'],
		['a slide to another level', 'Grün', [[60, 0], ['Orange']], 'Orange'],
		['a slide that ends beside the levels', 'Grün', [[-20, 0], [-200, 0]], null],
		['a slide that an arrow cancels', 'Grün', [[60, 0], 'ArrowDown', [80, 0]], null],
		['a press that ends below the button', 'Gelb', [[0, 20], [0, 70]], null]
	] as const) {
		test(`${name} leaves no focus either: the space bar is the video's`, async ({ page }) => {
			await openRate(page, { video: 'quer' });
			const start = await box(level(page, von));
			const [x, y] = [start.x + start.width / 2, start.y + start.height / 2];
			await page.mouse.move(x, y);
			await page.mouse.down();
			await expect(level(page, von)).toBeFocused();
			for (const step of weg) {
				if (typeof step === 'string') await page.keyboard.press(step);
				else if (step.length === 1) {
					const to = await box(level(page, step[0]));
					await page.mouse.move(to.x + to.width / 2, y);
				} else await page.mouse.move(x + step[0], y + step[1]);
			}
			await page.mouse.up();
			await page.keyboard.press('Space');
			await expect.poll(() => playing(page)).toBe(true);
			for (const n of ['Grün', 'Gelb', 'Orange', 'Rot']) await expect(level(page, n)).toHaveAttribute('aria-pressed', `${n === danach}`);
			await expect.poll(async () => (await stored(page)).bewertungen.map((b) => b.ampel)).toEqual(danach ? [danach.toLowerCase()] : []);
		});
	}

	test('a focus that came with the Tab key stays', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await all(page).focus();
		for (const name of ['Grün', 'Gelb']) {
			await page.keyboard.press('Tab');
			await expect(level(page, name)).toBeFocused();
		}
		for (const pressed of ['true', 'false']) {
			await page.keyboard.press('Space');
			await expect(level(page, 'Gelb')).toHaveAttribute('aria-pressed', pressed);
			await expect(level(page, 'Gelb')).toBeFocused();
		}
		expect(await playing(page)).toBe(false);
	});

	test('the keys rest while a sheet is open', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		const sheet = await openContent(page);
		for (const key of ['1', 'ArrowDown', 'h', 's', 'z', 'ArrowRight']) await page.keyboard.press(key);
		await page.waitForTimeout(300);
		expect(await time(page)).toBe(0);
		// A checkbox is no text field: nothing behind the curtain speaks of writing.
		await sheet.getByRole('button', { name: 'Merkmale wählen' }).click();
		const choice = page.getByRole('dialog', { name: 'Merkmale wählen' });
		const box2 = choice.getByRole('checkbox', { name: KURZ.gb2 });
		await box2.click();
		await expect(box2).toBeFocused();
		await expect(page.getByText(REST)).toHaveCount(0);
		await page.keyboard.press('Escape');
		await expect(choice).toBeHidden();
		await page.keyboard.press('Escape');
		await expect(content(page)).toBeHidden();

		await expect(page.getByRole('region', { name: 'Merkmal 1 von 16', exact: true })).toBeVisible();
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'false');
		await expect(page.getByRole('button', { name: 'Zeitlupe' })).toHaveAttribute('aria-pressed', 'false');
		await expect(hint(page)).toHaveValue('');
		expect(await storedStills(page)).toBe(0);
		await page.keyboard.press('1');
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'true');
	});

	test('a report that is only shown: the arrows walk, nothing rates, writes or takes a still', async ({ context }) => {
		const [a, b] = [await context.newPage(), await context.newPage()];
		await openApp(b);
		await openApp(a);
		await seedReport(a, { video: 'quer', over: { bewertungen: [{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' }] } });
		await b.evaluate((id) => window.__coachreport.acquireReportLock(id), ID);
		await a.goto(`/report/bewerten#${ID}`);
		await expect(a.getByText('In einem anderen Fenster geöffnet.')).toBeVisible();
		await expect(feature(a, 2)).toBeVisible();
		await a.keyboard.press('ArrowUp');
		await expect(feature(a, 1)).toBeVisible();
		for (const key of ['1', '2', 'h', 's']) await a.keyboard.press(key);
		await a.waitForTimeout(300);
		await expect(level(a, 'Gelb')).toHaveAttribute('aria-pressed', 'true');
		expect(await levelOf(a, 'gb1')).toBe('gelb');
		expect(await storedStills(a)).toBe(0);
		// No cap at what does nothing now.
		await expect(a.locator('kbd').filter({ visible: true })).toHaveText(['', '', 'Leer', 'Z', '', '']);
	});

	test('no key acts while something covers the app', async ({ page }) => {
		await openRate(page);
		// As the page of another version does (spec 1, 10.4).
		const cover = (on: boolean) => page.evaluate((on) => document.querySelector('.app')!.toggleAttribute('inert', on), on);
		await cover(true);
		for (const key of ['1', 'ArrowDown', 'h']) await page.keyboard.press(key);
		await cover(false);
		await expect(feature(page, 1)).toBeVisible();
		await expect(level(page, 'Grün')).toHaveAttribute('aria-pressed', 'false');
	});
});

test.describe('the focus (spec 2, 8.3)', () => {
	// An error stops the listener it happens in halfway, and nothing on the screen says so.
	let errors: string[] = [];
	test.beforeEach(({ page }) => {
		errors = [];
		// Playwright blocks the service worker, and its registration then comes without a value (versions.svelte.ts).
		page.on('pageerror', ({ message }) => message.includes("reading 'installing'") || errors.push(message));
	});
	test.afterEach(() => expect(errors).toEqual([]));

	test('the link to a station keeps it, and the arrows step the video there', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await expect(page.getByRole('main', { name: 'Bewerten' })).toBeVisible();
		await tab(page, 'Fazit').focus();
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(tab(page, 'Fazit')).toHaveAttribute('aria-current', 'page');
		await expect(page.getByRole('main', { name: 'Fazit' })).toBeVisible();
		await expect(tab(page, 'Fazit')).toBeFocused();
		await page.keyboard.press('ArrowRight');
		await expect.poll(() => time(page)).toBeGreaterThan(0.02);
		await expect(tab(page, 'Fazit')).toBeFocused();
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Space');
		await expect(page).toHaveURL(`/report/bewerten#${ID}`);
		await expect(feature(page, 1)).toBeVisible();
		await expect(tab(page, 'Bewerten')).toBeFocused();
	});

	test('an arrow into the next station leads the Tab key into it', async ({ page }) => {
		await openRate(page, { over: { bewertungen: [{ merkmal: 'gb1', ampel: 'rot', hinweis: '' }, ...LAST_OPEN.slice(1)] } });
		await expect(feature(page, 17)).toBeVisible();
		await page.keyboard.press('ArrowDown');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(page.getByRole('main')).toBeFocused();
		expect(await page.getByRole('main').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
		expect(await tabsIntoStation(page)).toBe(true);
	});

	test('with the button at the foot: it stays there, and the next station takes it', async ({ page }) => {
		await openRate(page, { over: { bewertungen: LAST_OPEN.slice(0, -1) } });
		await expect(feature(page, 16)).toBeVisible();
		await forward(page).focus();
		await page.keyboard.press('Enter');
		await expect(feature(page, 17)).toBeVisible();
		await expect(forward(page)).toBeFocused();
		await expect(forward(page)).toContainText('Zu „Fazit“');
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(page.getByRole('main')).toBeFocused();
	});

	test('a control that goes with its feature or its still leaves it to the station', async ({ page }) => {
		await openRate(page, { video: 'quer', stills: [{ merkmal: 'gb2', zeit: 1 }] });
		await wording(page).focus();
		await page.keyboard.press('ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		await expect(page.getByRole('main')).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(all(page)).toBeFocused();
		const remove = page.getByRole('button', { name: 'Standbild bei 1,00 entfernen' });
		const undo = page.getByRole('button', { name: 'Rückgängig' });
		await remove.focus();
		await page.keyboard.press('Enter');
		await expect(thumbs(page)).toHaveCount(0);
		await expect(undo).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(remove).toBeFocused();
		await page.keyboard.press('Enter');
		await expect(undo).toBeFocused();
		// The offer goes with the next action, and it had the focus.
		await page.keyboard.press('1');
		await expect(undo).toHaveCount(0);
		await expect(page.getByRole('main')).toBeFocused();
	});

	test('a control that goes with its station leaves it to the next one: a link pressed by a script, Back', async ({ page }) => {
		await openRate(page);
		for (const station of ['Fahrt', 'Bewerten']) {
			await tab(page, station).click();
			await expect(tab(page, station)).toHaveAttribute('aria-current', 'page');
		}
		await level(page, 'Rot').focus();
		await tab(page, 'Fazit').evaluate((el: HTMLElement) => el.click());
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(page.getByRole('main')).toBeFocused();
		await page.goBack();
		await expect(feature(page, 1)).toBeVisible();
		await level(page, 'Rot').focus();
		await page.goBack();
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		await expect(page.getByRole('main')).toBeFocused();
		expect(await tabsIntoStation(page)).toBe(true);
	});

	test('a control that had lost it before it went takes nothing along', async ({ page }) => {
		await openRate(page);
		await wording(page).focus();
		await wording(page).blur();
		await page.keyboard.press('ArrowDown');
		await expect(feature(page, 2)).toBeVisible();
		expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
	});

	test('after Esc the Tab key goes on behind the hint', async ({ page }) => {
		await openRate(page);
		await page.keyboard.press('h');
		await expect(hint(page)).toBeFocused();
		await page.keyboard.press('Escape');
		await page.keyboard.press('Tab');
		await expect(back(page)).toBeFocused();
	});

	test('a sheet whose opener has gone leaves it to the station', async ({ page }) => {
		await openRate(page);
		await all(page).focus();
		await page.keyboard.press('Enter');
		await expect(content(page)).toHaveAttribute('open');
		await content(page).getByRole('link', { name: 'Fazit' }).press('Enter');
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
		await expect(content(page)).toBeHidden();
		await expect(page.getByRole('main')).toBeFocused();
	});

	test('so does "Merkmale wählen" of the empty state, once a feature is chosen', async ({ page }) => {
		await openRate(page, { over: { auswahl: [] } });
		await page.getByRole('button', { name: 'Merkmale wählen' }).press('Enter');
		const choice = page.getByRole('dialog', { name: 'Merkmale wählen' });
		await choice.getByRole('checkbox').first().press('Space');
		await choice.getByRole('button', { name: 'Fertig' }).press('Enter');
		await expect(page.getByRole('region', { name: 'Merkmal 1 von 1', exact: true })).toBeVisible();
		await expect(choice).toBeHidden();
		await expect(page.getByRole('main')).toBeFocused();
	});

	test('Back while writing: the hint is saved, and the keys act in the station before', async ({ page }) => {
		await openRate(page, { video: 'quer' });
		await tab(page, 'Fahrt').click();
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		await tab(page, 'Bewerten').click();
		await expect(feature(page, 1)).toBeVisible();
		await page.keyboard.press('h');
		await page.keyboard.type('spät');
		await page.goBack();
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		await expect.poll(() => hintOf(page, 'gb1')).toBe('spät');
		await expect(page.locator('[data-schreibt]')).toHaveCount(0);
		await page.keyboard.press('Space');
		await expect.poll(() => playing(page)).toBe(true);
	});
});

test.describe('the column (spec 2, 6.5)', () => {
	for (const { width, height, video, spalte, liste, zeilen } of [
		{ width: 1280, height: 720, video: 'quer', spalte: 427, liste: 0, zeilen: 1 },
		{ width: 1440, height: 810, video: 'quer', spalte: 480, liste: 0, zeilen: 1 },
		{ width: 1280, height: 720, video: 'hoch', spalte: 427, liste: 320, zeilen: 2 },
		{ width: 1440, height: 810, video: 'hoch', spalte: 440, liste: 320, zeilen: 2 },
		{ width: 1199, height: 810, video: 'hoch', spalte: 400, liste: 0, zeilen: 1 },
		{ width: 900, height: 500, video: 'quer', spalte: 400, liste: 0, zeilen: 2 }
	] as const) {
		test(`${width} × ${height}, video ${video}: column, list and time bar as computed`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openRate(page, { video, over: { bewertungen: [{ merkmal: 'gb1', ampel: 'gelb', hinweis: '' }] } });
			const head = await place(page.getByRole('banner'));
			const bar = await place(page.getByRole('group', { name: 'Zeitleiste' }));
			const tools = await place(page.getByRole('navigation', { name: 'Werkzeuge' }));
			const stage = width - spalte - liste;
			const top = head.y + head.height;
			expect(await place(page.getByRole('main'))).toEqual({ x: stage, y: top, width: spalte, height: height - top });
			if (zeilen === 1) {
				expect(bar).toEqual({ x: 0, y: height - 48, width: stage - 372, height: 48 });
				expect(tools).toEqual({ x: stage - 372, y: height - 48, width: 372, height: 48 });
			} else {
				expect(bar).toEqual({ x: 0, y: height - 88, width: stage, height: 40 });
				expect(tools).toEqual({ x: 0, y: height - 48, width: stage, height: 48 });
			}
			if (liste) expect(await place(list(page))).toEqual({ x: width - liste, y: top, width: liste, height: height - top });
			else await expect(list(page)).toHaveCount(0);

			// Top down: the state with „Alle Merkmale“, group, title, the traffic light with its names, the hint.
			let y = top;
			for (const part of [all(page), page.getByText('Gesamtbild und hochwertige Kurven'), page.getByRole('heading', { name: KURZ.gb2 }), page.getByRole('group', { name: `Ampel: ${KURZ.gb2}` }), hint(page)]) {
				const b = await place(part);
				expect(b.y).toBeGreaterThanOrEqual(y);
				expect(b.x).toBeGreaterThanOrEqual(stage);
				expect(b.x + b.width).toBeLessThanOrEqual(stage + spalte);
				y = b.y + b.height;
			}
			for (const name of ['Grün', 'Gelb', 'Orange', 'Rot']) {
				expect((await box(level(page, name))).height).toBe(44);
				await expect(level(page, name)).toContainText(name);
			}
			expect((await box(hint(page))).height).toBeGreaterThanOrEqual(88);
			expect(await place(foot(page))).toEqual({ x: stage, y: height - 48, width: spalte, height: 48 });
			expect(await page.evaluate(() => document.scrollingElement!.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
		});
	}

	for (const [width, height] of [
		[900, 500],
		[1280, 720],
		[1440, 810]
	]) {
		test(`"Voriges" and "Nächstes" stay in view with a long hint (${width} × ${height})`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openRate(page, {
				video: 'hoch',
				stills: [{ merkmal: 'gb5', n: 2 }],
				over: { bewertungen: [...LAST_OPEN.slice(0, 4), { merkmal: 'gb5', ampel: null, hinweis: LONG }] }
			});
			await expect(feature(page, 5)).toBeVisible();
			await expect(thumbs(page)).toHaveCount(2);
			await wording(page).click();
			// Only the part with the hint rolls: state, title, traffic light and foot stay.
			const fixed = [all(page), page.getByRole('heading', { name: /^Knie und Becken/ }), level(page, 'Rot'), back(page), forward(page)];
			const before = await Promise.all(fixed.map(box));
			const still = thumbs(page).last();
			await still.evaluate((el) => el.scrollIntoView({ block: 'end' }));
			await expect(still).toBeInViewport({ ratio: 1 });
			const { y, height: h } = await box(still);
			expect(y + h).toBeLessThanOrEqual((await box(foot(page))).y);
			for (const part of fixed) await expect(part).toBeInViewport({ ratio: 1 });
			expect(await Promise.all(fixed.map(box))).toEqual(before);
			expect(await page.getByRole('main').evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
			await forward(page).click();
			await expect(feature(page, 6)).toBeVisible();
		});
	}

	test('a click below the field while writing meets what it aims at', async ({ page }) => {
		await page.setViewportSize({ width: 900, height: 500 });
		await openRate(page, { video: 'hoch', stills: [{ merkmal: 'gb1', zeit: 0.5 }, { merkmal: 'gb1', zeit: 1 }] });
		await hint(page).click();
		await expect(page.getByText(REST)).toBeVisible();
		const remove = page.getByRole('button', { name: 'Standbild bei 1,00 entfernen' });
		await remove.scrollIntoViewIfNeeded();
		const { x, y, width, height } = await box(remove);
		await page.mouse.move(x + width / 2, y + height / 2);
		await page.mouse.down();
		await page.waitForTimeout(80);
		await page.mouse.up();
		await expect(thumbs(page)).toHaveCount(1);
		await expect(page.getByText(REST)).toHaveCount(0);
	});

	test('the line to write in stays in sight when the sentence below the field takes some of its room', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await openRate(page, { video: 'quer', over: { bewertungen: [{ merkmal: 'gb1', ampel: null, hinweis: LONG }] } });
		await wording(page).click();
		const read = () => hint(page).evaluate((el) => ({ top: el.scrollTop, room: el.clientHeight, all: el.scrollHeight }));
		const before = await read();
		expect(before.all).toBeGreaterThan(before.room);
		// By key at the end of the text.
		await page.keyboard.press('h');
		await expect(page.getByText(REST)).toBeVisible();
		await expect.poll(async () => { const { top, room, all } = await read(); return Math.round(all - top - room); }).toBe(0);
		await page.keyboard.press('Escape');
		await expect(page.getByText(REST)).toHaveCount(0);

		// By a click into the lowest line.
		await hint(page).evaluate((el) => void (el.scrollTop = 0));
		const { room } = await read();
		await hint(page).click({ position: { x: 60, y: room - 14 } });
		await expect(page.getByText(REST)).toBeVisible();
		const after = await read();
		expect(after.room).toBeLessThan(room);
		expect(room - 14 - after.top).toBeLessThan(after.room - 10);

		// A press while writing changes nothing for the next time.
		await hint(page).click({ position: { x: 60, y: 10 } });
		await page.keyboard.press('Control+End');
		await page.keyboard.press('Escape');
		await expect(page.getByText(REST)).toHaveCount(0);
		await hint(page).evaluate((el) => void (el.scrollTop = 0));
		await page.keyboard.press('h');
		await expect(page.getByText(REST)).toBeVisible();
		await expect.poll(async () => { const { top, room, all } = await read(); return Math.round(all - top - room); }).toBe(0);
	});

	test('rating starts at the first open feature; the level is a toggle; the foot of the PC walks the features', async ({ page }) => {
		await openRate(page, { video: 'quer', over: { bewertungen: [{ merkmal: 'gb1', ampel: 'gruen', hinweis: '' }, { merkmal: 'gb2', ampel: 'rot', hinweis: '' }] } });
		await expect(page.getByRole('heading', { name: KURZ.gb3 })).toBeVisible();
		await expect(feature(page, 3)).toBeVisible();

		await page.getByRole('button', { name: 'gelb' }).click();
		await expect(page.getByRole('button', { name: 'gelb' })).toHaveAttribute('aria-pressed', 'true');
		await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb3')?.ampel).toBe('gelb');
		await page.getByRole('button', { name: 'gelb' }).click();
		await expect(page.getByRole('button', { name: 'gelb' })).toHaveAttribute('aria-pressed', 'false');
		await expect.poll(async () => (await stored(page)).bewertungen.find((b) => b.merkmal === 'gb3')?.ampel).toBeNull();

		await page.getByRole('button', { name: 'Nächstes Merkmal' }).click();
		await expect(feature(page, 4)).toBeVisible();
		await page.getByRole('button', { name: 'Voriges Merkmal' }).click();
		await page.getByRole('button', { name: 'Voriges Merkmal' }).click();
		await expect(page.getByRole('heading', { name: KURZ.gb2 })).toBeVisible();
		await expect(page.getByRole('button', { name: 'rot' })).toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: 'Voriges Merkmal' }).click();
		await expect(page.getByRole('heading', { name: KURZ.gb1 })).toBeVisible();
		// In front of the first feature lies the station before (spec 2, 6.2).
		await page.getByRole('button', { name: 'Zu „Fahrt“' }).click();
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
	});

	test('the last feature leads on to „Fazit“ (spec 2, 6.2)', async ({ page }) => {
		await openRate(page, { over: { bewertungen: LAST_OPEN } });
		await expect(page.getByRole('heading', { name: KURZ.dreh2 })).toBeVisible();
		await page.getByRole('button', { name: 'Zu „Fazit“' }).click();
		await expect(page).toHaveURL(`/report/fazit#${ID}`);
	});

	test('key caps show only in the wide layout; the header names rider and task there (spec 1, 6.6; spec 2, 6.5)', async ({ page }) => {
		const caps = page.locator('kbd');
		const header = page.getByRole('banner');
		await page.setViewportSize({ width: 1440, height: 810 });
		await openRate(page, { video: 'quer' });
		// Those without text show an arrow: a frame back and on, the feature before and after.
		await expect(caps).toHaveText(['', '', 'Leer', 'Z', 'S', '1', '2', '3', '4', 'H', '', '']);
		for (const cap of await caps.all()) await expect(cap).toBeVisible();
		await expect(header).toContainText('Mara K.');
		await expect(header).toContainText('Kurzschwung im Steilhang');
		await expect(page.getByText('0 von 17 bewertet')).toBeVisible();
		// The chosen level has its check in the place of the cap.
		await page.keyboard.press('3');
		await expect(level(page, 'Orange').locator('kbd')).toBeHidden();
		await expect(level(page, 'Rot').locator('kbd')).toBeVisible();

		await page.setViewportSize({ width: 360, height: 680 });
		await expect(caps.filter({ visible: true })).toHaveCount(0);
		await expect(header).toContainText('Mara K.');
		await expect(page.getByText('Kurzschwung im Steilhang')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Standbild', exact: true })).toBeVisible();
	});

	for (const [width, height, video] of [[1440, 900, 'quer'], [1280, 720, 'quer'], [1280, 720, 'hoch'], [900, 500, 'quer']] as const) {
		test(`${width} × ${height}, video ${video}: every tool stands in one line, away from the edges of its field`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openRate(page, { video, stills: [{ merkmal: 'gb1' }] });
			await expect(page.getByRole('button', { name: 'Standbild', exact: true })).toContainText('Standbild 1/2');
			const tools = page.getByRole('navigation', { name: 'Werkzeuge' }).getByRole('button');
			await expect(tools).toHaveCount(3);
			const rooms = await tools.evaluateAll((all) =>
				all.map((el) => {
					const field = el.getBoundingClientRect();
					const parts = [...el.children].map((c) => c.getBoundingClientRect());
					return { left: parts[0].left - field.left, right: field.right - parts.at(-1)!.right, high: Math.max(...[...el.querySelectorAll('small')].map((s) => s.offsetHeight), 0) };
				})
			);
			for (const { left, right, high } of rooms) {
				expect(left).toBeGreaterThanOrEqual(5);
				expect(right).toBeGreaterThanOrEqual(5);
				expect(high).toBeLessThan(20);
			}
		});
	}

	test('the links to the stations stand in the middle; in a narrow window they make room for rider and task', async ({ page }) => {
		const who = page.getByRole('banner').getByRole('button', { name: /Inhalt des Reports öffnen$/ });
		const tabs = page.getByRole('navigation', { name: 'Stationen' });
		const cut = () => who.evaluate((el) => el.scrollWidth - el.clientWidth);
		/** How far the tabs stand right of the middle between the cross and the edge of the window. */
		const off = async () => {
			const { x, width } = await box(tabs);
			return x + width / 2 - (48 + (page.viewportSize()!.width - 48) / 2);
		};
		await page.setViewportSize({ width: 900, height: 500 });
		await openRate(page, { over: { fahrerin: 'Jonna Falk' } });
		await expect(who).toContainText('Kurzschwung im Steilhang');
		expect(await cut()).toBe(0);
		for (const width of [1280, 1440]) {
			await page.setViewportSize({ width, height: 720 });
			expect(Math.abs(await off())).toBeLessThan(1);
			expect(await cut()).toBe(0);
		}

		// More than fits: the task is cut, the tabs stay whole, and with room for all they stay in the middle.
		await seedReport(page, { id: '7d1f0c3a-2b4e-4f6a-9c8d-0e1f2a3b4c5d', over: { fahrerin: 'Anna-Magdalena von Hohenfels', fahraufgabe: 'Kurze Radien am linken Pistenrand, danach drei lange '.repeat(3) } });
		await page.goto('/report/bewerten#7d1f0c3a-2b4e-4f6a-9c8d-0e1f2a3b4c5d');
		await expect(who).toContainText('Anna-Magdalena');
		for (const width of [900, 1280, 1440]) {
			await page.setViewportSize({ width, height: 720 });
			expect(await cut()).toBeGreaterThan(0);
			const { x, width: b } = await box(tabs);
			expect((await box(who)).x + (await box(who)).width).toBeLessThanOrEqual(x);
			expect(x + b).toBeLessThanOrEqual(width);
			if (width > 900) expect(Math.abs(await off())).toBeLessThan(1);
		}
	});

	test('a video filmed upright: the list of all features as third column from 1200 px (spec 2, 6.5)', async ({ page }) => {
		await page.setViewportSize({ width: 1440, height: 810 });
		await openRate(page, { video: 'hoch', over: { bewertungen: [{ merkmal: 'gb2', ampel: 'orange', hinweis: '' }] } });
		await expect(list(page)).toBeVisible();
		await expect(list(page).getByRole('button', { name: KURZ.gb1 })).toHaveAttribute('aria-current', 'true');
		await list(page).getByRole('button', { name: KURZ.gb2 }).click();
		await expect(page.getByRole('heading', { name: KURZ.gb2 })).toBeVisible();
		await expect(list(page).getByRole('button', { name: KURZ.gb2 })).toContainText('Orange');
		// The mouse leaves the space bar to the video.
		await page.keyboard.press('Space');
		await expect.poll(() => playing(page)).toBe(true);

		await page.setViewportSize({ width: 1199, height: 810 });
		await expect(list(page)).toBeHidden();
		await expect(all(page)).toBeVisible();
	});

	test('the list keeps the current feature in sight', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 520 });
		await openRate(page, { video: 'hoch' });
		const rows = list(page).getByRole('button');
		await expect(rows.last()).not.toBeInViewport();
		for (let n = 0; n < 16; n++) await page.keyboard.press('ArrowDown');
		await expect(feature(page, 17)).toBeVisible();
		await expect(rows.last()).toBeInViewport({ ratio: 1 });
		for (let n = 0; n < 16; n++) await page.keyboard.press('ArrowUp');
		await expect(rows.first()).toBeInViewport({ ratio: 1 });
		await expect(list(page).getByRole('heading', { name: 'Merkmale' })).toBeInViewport({ ratio: 1 });
	});

	test('"Alle Merkmale" opens the content sheet and gets the focus back', async ({ page }) => {
		await openRate(page);
		await all(page).press('Enter');
		await expect(content(page)).toHaveAttribute('open');
		await page.keyboard.press('Escape');
		await expect(content(page)).toBeHidden();
		await expect(all(page)).toBeFocused();
	});

	test('the name in the header shows at rest that it opens the content (spec 2, 8.1)', async ({ page }) => {
		await openRate(page);
		for (const station of ['Fahrt', 'Fazit', 'Teilen', 'Bewerten']) {
			await tab(page, station).click();
			await expect(tab(page, station)).toHaveAttribute('aria-current', 'page');
			await expect(page.getByRole('banner').getByRole('button', { name: /^Mara K\./ }).locator('.icon')).toBeVisible();
		}
	});
});

test.describe('with a finger (spec 2, 3.2)', () => {
	test.use({ hasTouch: true, isMobile: true });

	for (const { width, height, video } of [
		{ width: 1180, height: 820, video: 'quer' },
		{ width: 1180, height: 820, video: 'hoch' },
		{ width: 1366, height: 1024, video: 'hoch' }
	] as const) {
		test(`${width} × ${height}, video ${video}: every target is as large as on the phone`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await openRate(page, { video, stills: [{ merkmal: 'gb1', n: 2 }] });
			await expect(thumbs(page)).toHaveCount(2);
			await wording(page).tap();
			const targets = await page.evaluate(() =>
				[...document.querySelectorAll('.rahmen :is(button, a, textarea, [role=slider])')].map((el) => {
					const { width, height } = el.getBoundingClientRect();
					const large = !!el.closest('nav[aria-label=Werkzeuge], [role=group][aria-label^=Ampel]');
					const name = el.getAttribute('aria-label') ?? el.textContent!.trim();
					return { name: name || el.tagName, width: Math.round(width), height: Math.round(height), least: large ? 44 : 40 };
				})
			);
			expect(targets.length).toBeGreaterThan(18);
			expect(targets.filter((t) => t.width < t.least || t.height < t.least)).toEqual([]);
			expect(await hint(page).evaluate((el) => getComputedStyle(el).fontSize)).toBe('16px');
		});
	}
});
