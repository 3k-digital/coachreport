import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';
import type { ReportData } from '../../src/lib/format/types.ts';
import { openApp, openContent, openStation, REPORT_ID as ID, settled, stored, tab, type Seed } from './helpers.ts';

// The station „Fazit“ (spec 2, 6.6): up to three faults in their order, and up to six corrective measures.

const FINGER = { viewport: { width: 360, height: 680 }, hasTouch: true, isMobile: true };

// gb1 to gb4 in the instance catalog, discipline Ski.
const KURZ = {
	gb1: 'Rhythmisch und kurvenangepasst',
	gb2: 'Aktionen aus den Beinen',
	gb3: 'Skienden folgen den Skispitzen',
	gb4: 'Früh nach vorne, früher Druck auf dem Außenski'
};
const FEHLER = {
	gb1: 'Die Aktionen sind nicht rhythmisch dem Kurvenverlauf angepasst.',
	gb2: 'Die Aktionen werden nicht aus den Beinen initiiert.'
};
const STUFEN = { gruen: 'Grün', gelb: 'Gelb', orange: 'Orange', rot: 'Rot' };

type Ampel = keyof typeof STUFEN;
const rated = (ratings: Record<string, Ampel | null>): ReportData['bewertungen'] =>
	Object.entries(ratings).map(([merkmal, ampel]) => ({ merkmal, ampel, hinweis: '' }));
const THREE = { bewertungen: rated({ gb1: 'gelb', gb2: 'rot', gb3: 'orange' }), rangfolge: ['gb1', 'gb2', 'gb3'] };

/** Leaves `b` × `h` px to the app: the band of the test instance comes on top. Gives back the height of the band. */
async function phone(page: Page, b: number, h: number): Promise<number> {
	await page.setViewportSize({ width: b, height: h });
	await openApp(page);
	const band = Math.round((await page.getByText(/^Testinstanz/).boundingBox())!.height);
	await page.setViewportSize({ width: b, height: h + band });
	return band;
}

/** Opens „Fazit“ of a report without ratings. */
const openVerdict = (page: Page, over: Partial<ReportData> = {}, video?: Seed['video']) =>
	openStation(page, 'fazit', { video, over: { bewertungen: [], rangfolge: [], ...over } });

const main = (page: Page) => page.getByRole('main');
const ranks = (page: Page) => main(page).getByRole('list', { name: 'Rangfolge' });
const rank = (page: Page, n: number) => ranks(page).getByRole('listitem').nth(n - 1);
const candidates = (page: Page) => main(page).getByRole('list', { name: 'Bewertete Merkmale' });
const candidate = (page: Page, name: string) => candidates(page).getByRole('button', { name: new RegExp(name) });
const up = (page: Page, n: number) => rank(page, n).getByRole('button', { name: 'Einen Rang nach oben' });
const out = (page: Page, n: number) => rank(page, n).getByRole('button', { name: 'Aus der Rangfolge nehmen' });
const order = async (page: Page) => (await stored(page)).rangfolge;

const half = (page: Page, name: 'Fehler' | 'Korrekturmaßnahmen') => page.getByRole('tab', { name });
const measure = (page: Page, n: number) => main(page).getByRole('textbox', { name: `Korrekturmaßnahme ${n}`, exact: true });
const remove = (page: Page, n: number) => main(page).getByRole('button', { name: `Korrekturmaßnahme ${n} entfernen` });
const add = (page: Page) => main(page).getByRole('button', { name: 'Korrekturmaßnahme hinzufügen' });
const undo = (page: Page) => main(page).getByRole('button', { name: 'Rückgängig' });
const measures = async (page: Page) => (await stored(page)).korrekturmassnahmen;

const box = async (what: Locator) => (await what.boundingBox())!;
/** By code: no focus changes and no pointer moves. */
const press = (button: Locator) => button.evaluate((el: HTMLElement) => el.click());
/** What a screen reader is told. */
const said = (page: Page, text: string) => main(page).getByRole('status').filter({ hasText: text });

/** What goes wrong in the page from now on. */
function pageErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(String(error)));
	return errors;
}

/** The middle of the grip of a rank, which stands at the left of its row. */
async function grip(page: Page, n: number): Promise<{ x: number; y: number }> {
	const row = await box(rank(page, n));
	return { x: row.x + 24, y: row.y + row.height / 2 };
}

/** Every Ski feature in the order of the catalog, with the level `level` gives it. */
async function allRated(page: Page, level: (i: number) => Ampel): Promise<{ id: string; kurz: string; ampel: Ampel }[]> {
	const list = await page.evaluate(() =>
		window.__coachreport.catalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => ({ id: m.id, kurz: m.fassungen.Ski!.kurz }))
	);
	expect(list).toHaveLength(17);
	return list.map((m, i) => ({ ...m, ampel: level(i) }));
}
const ratingsOf = (list: { id: string; ampel: Ampel }[]) => rated(Object.fromEntries(list.map((m) => [m.id, m.ampel])));

type Point = { x: number; y: number; id?: number };
const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...points: Point[]) =>
	cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p) => ({ id: 1, ...p })) });

test.describe('the faults on the phone', () => {
	test.use(FINGER);

	test('phone: three ranks stay at the bottom, the rated features roll above, the worst first', async ({ page }) => {
		await phone(page, 360, 680);
		const levels: Ampel[] = ['gelb', 'orange', 'rot'];
		const all = await allRated(page, (i) => levels[i % 3]);
		await openVerdict(page, { bewertungen: ratingsOf(all) }, 'quer');
		// Equal levels keep the order of the catalog.
		const sorted = ['rot', 'orange', 'gelb'].flatMap((level) => all.filter((m) => m.ampel === level));
		const rows = candidates(page).getByRole('listitem');
		await expect(rows).toHaveText(sorted.map((m) => new RegExp(`^\\s*${m.kurz}\\s*${STUFEN[m.ampel]}\\s*$`)));
		await expect(ranks(page).getByRole('listitem')).toHaveText([/^1\s*frei$/, /^2\s*frei$/, /^3\s*frei$/]);

		const sheet = await box(main(page));
		const place = await box(ranks(page));
		expect(place.y + place.height).toBeCloseTo(sheet.y + sheet.height, 0);
		await expect(rows.first()).toBeInViewport({ ratio: 1 });
		// Only the features roll, the sheet itself does not.
		expect(await main(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
		await rows.last().scrollIntoViewIfNeeded();
		const last = await box(rows.last());
		expect(last.y + last.height).toBeCloseTo(place.y, 0);
		expect(await box(ranks(page))).toEqual(place);
	});

	test('few features stand right above the ranks, near the thumb', async ({ page }) => {
		await phone(page, 360, 680);
		await openVerdict(page, { bewertungen: rated({ gb1: 'gelb', gb2: 'rot' }) }, 'quer');
		const last = await box(candidate(page, KURZ.gb1));
		expect(last.y + last.height).toBeCloseTo((await box(ranks(page))).y, 0);
		expect(last.height).toBeGreaterThanOrEqual(44);
	});

	test('drag at the handle and "Einen Rang nach oben" give the same order', async ({ page }) => {
		await phone(page, 360, 680);
		await openVerdict(page, THREE, 'quer');
		const cdp = await page.context().newCDPSession(page);
		const [first, third] = [await grip(page, 1), await grip(page, 3)];
		const place = [await box(rank(page, 1)), await box(rank(page, 2)), await box(rank(page, 3))];

		await touch(cdp, 'touchStart', third);
		await touch(cdp, 'touchMove', { x: third.x, y: third.y - 20 });
		// The row follows the finger, less the 12 px that begin the gesture.
		await expect.poll(async () => (await box(rank(page, 3))).y).toBeCloseTo(place[2].y - 8, 0);
		await touch(cdp, 'touchMove', { x: third.x, y: first.y + 20 });
		await touch(cdp, 'touchMove', first);
		// The others have made room, though nothing is stored yet.
		await expect.poll(async () => (await box(rank(page, 1))).y).toBeCloseTo(place[0].y + place[2].height, 0);
		await expect.poll(async () => (await box(rank(page, 2))).y).toBeCloseTo(place[1].y + place[2].height, 0);
		expect(await order(page)).toEqual(['gb1', 'gb2', 'gb3']);
		// Each row has the number it will get, and until then no one is „Hauptfehler“. No row gets another height by that.
		await expect(rank(page, 1)).toHaveText(/^2/);
		await expect(rank(page, 2)).toHaveText(/^3/);
		await expect(rank(page, 3)).toHaveText(/^1/);
		await expect(main(page).getByText('Hauptfehler')).toBeHidden();
		for (const n of [1, 2, 3]) expect((await box(rank(page, n))).height).toBe(place[n - 1].height);
		await touch(cdp, 'touchEnd');
		await expect.poll(() => order(page)).toEqual(['gb3', 'gb1', 'gb2']);
		await expect(rank(page, 1)).toContainText('Hauptfehler');
		await expect(main(page).getByText('Hauptfehler')).toBeVisible();
		for (const n of [1, 2, 3]) await expect(rank(page, n)).toHaveText(new RegExp(`^${n}`));
		await expect(rank(page, 2)).toContainText(FEHLER.gb1);
		await expect(rank(page, 3)).toContainText(FEHLER.gb2);

		// And back, a little below the last row.
		await still(page);
		const [from, to] = [await grip(page, 1), await grip(page, 3)];
		await touch(cdp, 'touchStart', from);
		await touch(cdp, 'touchMove', { x: from.x, y: from.y + 20 });
		await touch(cdp, 'touchMove', { x: to.x, y: to.y + 40 });
		await touch(cdp, 'touchEnd');
		await expect.poll(() => order(page)).toEqual(['gb1', 'gb2', 'gb3']);

		await up(page, 3).tap();
		await expect.poll(() => order(page)).toEqual(['gb1', 'gb3', 'gb2']);
		await up(page, 2).tap();
		await expect.poll(() => order(page)).toEqual(['gb3', 'gb1', 'gb2']);
		await expect(up(page, 1)).toHaveCount(0);
	});

	test('a drag that ends outside or is cancelled changes nothing', async ({ page }) => {
		await phone(page, 360, 680);
		await openVerdict(page, THREE, 'quer');
		const cdp = await page.context().newCDPSession(page);
		const [first, third] = [await grip(page, 1), await grip(page, 3)];
		const list = await box(ranks(page));
		const place = [await box(rank(page, 1)), await box(rank(page, 2)), await box(rank(page, 3))];
		const back = async () => {
			for (const n of [1, 2, 3]) {
				await expect.poll(() => box(rank(page, n))).toEqual(place[n - 1]);
				await expect(rank(page, n)).toHaveText(new RegExp(`^${n}`));
			}
		};
		const same = async () => {
			await back();
			await expect(rank(page, 1)).toContainText(FEHLER.gb1);
			expect(await order(page)).toEqual(['gb1', 'gb2', 'gb3']);
		};
		const begin = async () => {
			await touch(cdp, 'touchStart', third);
			await touch(cdp, 'touchMove', { x: third.x, y: third.y - 20 });
			await touch(cdp, 'touchMove', first);
			await expect.poll(async () => (await box(rank(page, 1))).y).toBeGreaterThan(place[0].y + 20);
		};

		await begin();
		await touch(cdp, 'touchMove', { x: first.x, y: list.y - 80 });
		// The rows say so before the finger lifts.
		await back();
		await touch(cdp, 'touchEnd');
		await same();

		await begin();
		await touch(cdp, 'touchCancel');
		await same();

		// A second finger ends it, whatever the first one does then.
		const second = { x: 180, y: list.y - 60, id: 2 };
		await begin();
		await touch(cdp, 'touchStart', first, second);
		await touch(cdp, 'touchMove', { x: first.x, y: first.y + 4 }, second);
		await touch(cdp, 'touchEnd');
		await same();

		// Less than 12 px is no drag.
		await touch(cdp, 'touchStart', third);
		await touch(cdp, 'touchMove', { x: third.x, y: third.y - 10 });
		await touch(cdp, 'touchEnd');
		await same();
	});

	test('320 px: with three long faults nothing sticks out, and the features keep their room', async ({ page }) => {
		await phone(page, 320, 568);
		const all = await allRated(page, () => 'orange');
		const long = await page.evaluate(() =>
			window.__coachreport.catalog.merkmale
				.filter((m) => m.fassungen.Ski?.fassung)
				.sort((a, b) => b.fassungen.Ski!.fehler.length - a.fassungen.Ski!.fehler.length)
				.slice(0, 3)
				.map((m) => m.id)
		);
		await openVerdict(page, { bewertungen: ratingsOf(all), rangfolge: long }, 'quer');
		await expect(ranks(page).getByRole('button', { name: 'Aus der Rangfolge nehmen' })).toHaveCount(3);
		await expect(candidates(page).getByRole('listitem')).toHaveCount(14);
		for (const what of [main(page), candidates(page), ranks(page)]) expect(await what.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
		for (const n of [1, 2, 3]) {
			const row = await box(rank(page, n));
			for (const button of await rank(page, n).getByRole('button').all()) {
				const own = await box(button);
				expect(own.width).toBeGreaterThanOrEqual(40);
				expect(own.height).toBeGreaterThanOrEqual(40);
				expect(own.x + own.width).toBeLessThanOrEqual(320);
				expect(own.y + own.height).toBeLessThanOrEqual(row.y + row.height + 0.5);
			}
		}
		// Two features stay in sight above them; where the sheet is too low for all that, it rolls itself.
		expect(await candidates(page).evaluate((el) => el.parentElement!.clientHeight)).toBeGreaterThanOrEqual(88);
		await rank(page, 3).scrollIntoViewIfNeeded();
		await expect(rank(page, 3)).toBeInViewport({ ratio: 1 });
	});

	test('the ranks change places without a slide if the system asks for less motion', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await phone(page, 360, 680);
		await openVerdict(page, THREE, 'quer');
		await page.evaluate(() => {
			const w = window as unknown as { slides: number };
			w.slides = 0;
			const { animate } = Element.prototype;
			Element.prototype.animate = function (...args) {
				w.slides++;
				return animate.apply(this, args);
			};
		});
		const slides = () => page.evaluate(() => (window as unknown as { slides: number }).slides);
		await up(page, 3).tap();
		await expect.poll(() => order(page)).toEqual(['gb1', 'gb3', 'gb2']);
		expect(await slides()).toBe(0);
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await up(page, 3).tap();
		await expect.poll(() => order(page)).toEqual(['gb1', 'gb2', 'gb3']);
		expect(await slides()).toBeGreaterThan(0);
	});
});

/** No row slides any more. */
async function still(page: Page): Promise<void> {
	await page.waitForFunction(() => document.getAnimations().length === 0);
}

test('a tap takes the next free rank; "Hauptfehler" stands at rank 1; the fourth is blocked', async ({ page }) => {
	await openVerdict(page, { bewertungen: rated({ gb1: 'gelb', gb2: 'rot', gb3: 'orange', gb5: 'rot' }) });
	await expect(ranks(page).getByRole('listitem')).toHaveCount(3);

	await candidate(page, KURZ.gb1).click();
	await expect(rank(page, 1)).toContainText('Hauptfehler');
	await expect(rank(page, 1)).toContainText(FEHLER.gb1);
	await expect.poll(() => order(page)).toEqual(['gb1']);
	// A ranked feature leaves the list.
	await expect(candidate(page, KURZ.gb1)).toHaveCount(0);

	await candidate(page, KURZ.gb2).click();
	await expect(rank(page, 2)).toContainText(FEHLER.gb2);
	await expect(rank(page, 2)).not.toContainText('Hauptfehler');
	await candidate(page, KURZ.gb3).click();
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb2', 'gb3']);

	// Three ranks are taken: the rest stays in sight and cannot be added.
	const rest = candidates(page).getByRole('button');
	await expect(rest).toHaveCount(1);
	await expect(rest).toBeDisabled();
	await rest.click({ force: true });
	expect(await order(page)).toEqual(['gb1', 'gb2', 'gb3']);

	await out(page, 1).click();
	await expect(rank(page, 1)).toContainText(FEHLER.gb2);
	await expect(rank(page, 1)).toContainText('Hauptfehler');
	await expect.poll(() => order(page)).toEqual(['gb2', 'gb3']);
	await expect(candidate(page, KURZ.gb1)).toBeEnabled();
});

test('green features are missing; both empty states have their sentence', async ({ page }) => {
	const none = main(page).getByText('Noch kein Merkmal bewertet.');
	const green = main(page).getByText('Bisher ist alles grün, es gibt keinen Fehler zum Einordnen.');
	await openVerdict(page);
	await expect(main(page).getByRole('heading', { name: 'Fehler', exact: true })).toBeVisible();
	await expect(none).toBeVisible();
	await expect(green).toHaveCount(0);

	await openStation(page, 'fazit', { id: '6d3e0f2a-4b5c-4d6e-9f70-8b9c0d1e2f3a', over: { bewertungen: rated({ gb1: 'gruen', gb2: 'gruen', gb3: null }) } });
	await expect(green).toBeVisible();
	await expect(none).toHaveCount(0);
	await expect(candidates(page)).toHaveCount(0);

	const over = { bewertungen: rated({ gb1: 'gelb', gb2: 'gruen', gb3: 'orange', gb4: null }) };
	await openStation(page, 'fazit', { id: '7e4f1a3b-5c6d-4e7f-8a81-9c0d1e2f3a4b', over });
	await expect(candidates(page).getByRole('listitem')).toHaveText([new RegExp(KURZ.gb3), new RegExp(KURZ.gb1)]);
	await expect(green).toHaveCount(0);

	// On the PC they begin where the heading and the ranks do.
	await page.setViewportSize({ width: 1440, height: 900 });
	const left = (what: Locator) =>
		what.evaluate((el) => {
			const text = document.createRange();
			text.selectNodeContents(el);
			return text.getBoundingClientRect().left;
		});
	for (const [bewertungen, sentence] of [[[], none], [rated({ gb1: 'gruen' }), green]] as const) {
		await openVerdict(page, { bewertungen: [...bewertungen] });
		await openStation(page, 'fazit', { id: crypto.randomUUID(), over: { bewertungen: [...bewertungen], rangfolge: [] } });
		await expect(sentence).toBeVisible();
		expect(await left(sentence)).toBeCloseTo(await left(main(page).getByRole('heading', { name: 'Fehler', exact: true })), 0);
	}
});

test('without a rated feature the way to rating is one tap away', async ({ page }) => {
	await openVerdict(page, { bewertungen: [], rangfolge: [] });
	await main(page).getByRole('button', { name: 'Zum Bewerten' }).click();
	await expect(page).toHaveURL(`/report/bewerten#${ID}`);
	// With all of them green there is nothing to do.
	await openStation(page, 'fazit', { id: crypto.randomUUID(), over: { bewertungen: rated({ gb1: 'gruen' }) } });
	await expect(main(page).getByText('Bisher ist alles grün')).toBeVisible();
	await expect(main(page).getByRole('button', { name: 'Zum Bewerten' })).toHaveCount(0);
});

test('PC: the ranks stand above the list', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await openApp(page);
	const all = await allRated(page, () => 'rot');
	await openVerdict(page, { bewertungen: ratingsOf(all), rangfolge: [all[0].id], korrekturmassnahmen: ['Hüfte nach vorn'] }, 'quer');
	const heading = (name: string) => box(main(page).getByRole('heading', { name, exact: true }));
	const [title, top, list, second] = [await heading('Fehler'), await box(ranks(page)), await box(candidates(page)), await heading('Korrekturmaßnahmen')];
	expect(title.y + title.height).toBeLessThanOrEqual(top.y);
	expect(top.y + top.height).toBeCloseTo(list.y, 0);
	// The features roll in the room between, so the measures stay in sight.
	expect(second.y).toBeGreaterThan(top.y + top.height + 100);
	await expect(measure(page, 1)).toBeInViewport({ ratio: 1 });
	await candidates(page).getByRole('listitem').last().scrollIntoViewIfNeeded();
	expect(await box(ranks(page))).toEqual(top);
	// And the video stands beside it all.
	const video = await box(page.locator('video'));
	expect(video.x + video.width).toBeLessThanOrEqual(title.x);
	expect(video.width).toBeGreaterThan(600);
});

test('PC: the mouse drags at the handle, too; the click after it takes and removes no rank', async ({ page }) => {
	await openVerdict(page, { bewertungen: [...THREE.bewertungen, ...rated({ gb4: 'rot' })], rangfolge: THREE.rangfolge });
	/** Drags a rank and lets go of it in the middle of `on`. */
	const drop = async (from: number, on: Locator) => {
		await still(page);
		const [start, target] = [await grip(page, from), await box(on)];
		const [x, y] = [target.x + target.width / 2, target.y + target.height / 2];
		await page.mouse.move(start.x, start.y);
		await page.mouse.down();
		await page.mouse.move(start.x, start.y + Math.sign(y - start.y) * 20, { steps: 3 });
		await page.mouse.move(x, y, { steps: 5 });
		await page.mouse.up();
	};
	await drop(3, out(page, 1));
	await expect.poll(() => order(page)).toEqual(['gb3', 'gb1', 'gb2']);
	await drop(1, up(page, 3));
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb2', 'gb3']);
	// With a free rank, on a feature that could take it.
	await out(page, 3).click();
	const waiting = candidates(page).getByRole('button');
	await expect(waiting).toHaveCount(2);
	await drop(1, waiting.first());
	await still(page);
	expect((await order(page)).toSorted()).toEqual(['gb1', 'gb2']);
	// The next click counts again.
	await candidate(page, KURZ.gb4).click();
	await expect.poll(async () => (await order(page)).at(2)).toBe('gb4');
});

test('PC: a ranking changed by key in the middle of a drag stays as the key left it', async ({ page }) => {
	await openVerdict(page, THREE);
	const [first, third] = [await grip(page, 1), await grip(page, 3)];
	await page.mouse.move(first.x, first.y);
	await page.mouse.down();
	await page.mouse.move(first.x, first.y + 20, { steps: 3 });
	await page.mouse.move(third.x, third.y, { steps: 3 });
	await press(up(page, 3));
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb3', 'gb2']);
	await page.mouse.move(third.x, third.y + 5, { steps: 2 });
	await page.mouse.up();
	await still(page);
	expect(await order(page)).toEqual(['gb1', 'gb3', 'gb2']);
	const tops = await Promise.all([1, 2, 3].map(async (n) => (await box(rank(page, n))).y));
	expect(tops).toEqual(tops.toSorted((a, b) => a - b));
});

test('PC: a rank taken out by key in the middle of its own drag is gone, and everything else stays', async ({ page }) => {
	await openVerdict(page, THREE);
	const errors = pageErrors(page);
	const [first, third] = [await grip(page, 1), await grip(page, 3)];
	await page.mouse.move(first.x, first.y);
	await page.mouse.down();
	await page.mouse.move(first.x, first.y + 20, { steps: 3 });
	await page.mouse.move(third.x, third.y, { steps: 3 });
	// The row on its way is still the first one in the list.
	await out(page, 1).focus();
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual(['gb2', 'gb3']);
	await page.mouse.move(third.x, third.y + 5, { steps: 2 });
	await page.mouse.up();
	await still(page);
	expect(await order(page)).toEqual(['gb2', 'gb3']);
	await expect(ranks(page).getByRole('listitem')).toHaveCount(3);
	await expect(rank(page, 1)).toContainText(FEHLER.gb2);
	await expect(rank(page, 3)).toContainText('frei');
	await expect(candidate(page, KURZ.gb1)).toBeEnabled();
	const rows = await Promise.all([1, 2, 3].map((n) => box(rank(page, n))));
	expect(rows[1].y).toBeCloseTo(rows[0].y + rows[0].height, 0);
	expect(rows[2].y).toBeCloseTo(rows[1].y + rows[1].height, 0);

	// The next drag works.
	const [from, to] = [await grip(page, 2), await grip(page, 1)];
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move(to.x, to.y, { steps: 5 });
	await page.mouse.up();
	await expect.poll(() => order(page)).toEqual(['gb3', 'gb2']);
	expect(errors).toEqual([]);
});

test('PC: a rank that is moved, taken or taken out while it has the focus leaves no error in the page', async ({ page }) => {
	await openVerdict(page, THREE);
	const errors = pageErrors(page);
	/** By key and by mouse, because the focus goes different ways. */
	const both = async (button: Locator, by: 'key' | 'mouse', now: string[]) => {
		await still(page);
		if (by === 'mouse') await button.click();
		else {
			await button.focus();
			await page.keyboard.press('Enter');
		}
		await expect.poll(() => order(page)).toEqual(now);
	};
	// The press at the grip gives the row the focus, and the drag moves it.
	const [first, third] = [await grip(page, 1), await grip(page, 3)];
	await page.mouse.move(first.x, first.y);
	await page.mouse.down();
	await page.mouse.move(third.x, third.y, { steps: 5 });
	await page.mouse.up();
	await expect.poll(() => order(page)).toEqual(['gb2', 'gb3', 'gb1']);

	await both(up(page, 3), 'mouse', ['gb2', 'gb1', 'gb3']);
	await both(up(page, 2), 'key', ['gb1', 'gb2', 'gb3']);
	await both(out(page, 3), 'mouse', ['gb1', 'gb2']);
	await both(out(page, 1), 'key', ['gb2']);
	await both(candidate(page, KURZ.gb1), 'mouse', ['gb2', 'gb1']);
	await both(candidate(page, KURZ.gb3), 'key', ['gb2', 'gb1', 'gb3']);
	await still(page);
	expect(errors).toEqual([]);
});

test('PC: a report that is only shown from the middle of a drag on keeps its order', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openVerdict(a, THREE);
	await openApp(b);
	// While a copy runs in the other window, the report cannot be deleted and opens again, only to be read.
	await b.evaluate(async (id) => {
		const c = window.__coachreport;
		c.scratch.copy = await c.holdLock(c.copyLock(id));
	}, ID);
	const [first, third] = [await grip(a, 1), await grip(a, 3)];
	await a.mouse.move(third.x, third.y);
	await a.mouse.down();
	await a.mouse.move(third.x, third.y - 20, { steps: 3 });
	await a.mouse.move(first.x, first.y, { steps: 3 });
	await press(a.getByRole('banner').getByRole('button', { name: /Inhalt des Reports öffnen$/ }));
	await press(a.getByRole('dialog', { name: /^Report von/ }).getByRole('button', { name: 'Report löschen' }));
	await press(a.getByRole('dialog', { name: 'Report löschen?' }).getByRole('button', { name: 'Report löschen' }));
	await expect(main(a).getByText(/^Der Report ließ sich gerade nicht löschen/)).toBeVisible();
	await a.mouse.move(first.x, first.y + 4, { steps: 2 });
	await a.mouse.up();
	await expect(rank(a, 1)).toContainText(FEHLER.gb1);
	expect(await order(a)).toEqual(['gb1', 'gb2', 'gb3']);

	// Now there is nothing to press and nothing to drag.
	await expect(ranks(a).getByRole('button')).toHaveCount(0);
	const [from, to] = [await grip(a, 3), await grip(a, 1)];
	await a.mouse.move(from.x, from.y);
	await a.mouse.down();
	await a.mouse.move(to.x, to.y, { steps: 5 });
	expect((await grip(a, 3)).y).toBe(from.y);
	await a.mouse.up();
	expect(await order(a)).toEqual(['gb1', 'gb2', 'gb3']);
});

test('PC: the second half of a double tap that closes a sheet begins no drag', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await openVerdict(page, THREE);
	// The right edge of the grips looks out beside the sheet.
	const [first, third] = [await grip(page, 1), await grip(page, 3)].map((p) => ({ x: p.x + 28, y: p.y }));
	const sheet = await openContent(page);
	await settled(page);
	const { x, width } = await box(sheet);
	expect(first.x).toBeGreaterThan(x + width);
	const cdp = await page.context().newCDPSession(page);
	const start = Date.now();
	/** The events carry their time, because a slow machine would pull the two taps apart. */
	const mouse = (type: 'mousePressed' | 'mouseReleased' | 'mouseMoved', { x, y }: Point, ms: number) =>
		cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, timestamp: (start + ms) / 1000 });
	const pull = async (ms: number) => {
		await mouse('mousePressed', third, ms);
		await mouse('mouseMoved', { x: third.x, y: third.y - 20 }, ms + 40);
		await mouse('mouseMoved', first, ms + 80);
		await mouse('mouseReleased', first, ms + 120);
	};
	await mouse('mousePressed', third, 0);
	await mouse('mouseReleased', third, 20);
	await expect(sheet).not.toHaveAttribute('open');
	await pull(150);
	await still(page);
	expect(await order(page)).toEqual(['gb1', 'gb2', 'gb3']);
	await pull(5000);
	await expect.poll(() => order(page)).toEqual(['gb3', 'gb1', 'gb2']);
});

test('the ranking works by key: the focus stays with the fault, and a screen reader hears its rank', async ({ page }) => {
	await openVerdict(page, { ...THREE, rangfolge: ['gb1', 'gb2'] });
	await candidate(page, KURZ.gb3).focus();
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb2', 'gb3']);
	await expect(said(page, `${KURZ.gb3}: Rang 3`)).toHaveCount(1);
	// No feature is left, so the focus goes to the new rank.
	await expect(rank(page, 3)).toBeFocused();

	await page.keyboard.press('Tab');
	await expect(up(page, 3)).toBeFocused();
	await expect(up(page, 2)).toHaveAccessibleDescription(FEHLER.gb2);
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb3', 'gb2']);
	await expect(up(page, 2)).toBeFocused();
	await expect(said(page, `${KURZ.gb3}: jetzt Rang 2`)).toHaveCount(1);
	await page.keyboard.press('Space');
	await expect.poll(() => order(page)).toEqual(['gb3', 'gb1', 'gb2']);
	// The first rank has no way up, and one more Enter must not take the fault out.
	await expect(rank(page, 1)).toBeFocused();
	await page.keyboard.press('Enter');
	expect(await order(page)).toEqual(['gb3', 'gb1', 'gb2']);

	await out(page, 1).focus();
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual(['gb1', 'gb2']);
	await expect(said(page, `${KURZ.gb3} steht nicht mehr in der Rangfolge.`)).toHaveCount(1);
	await expect(rank(page, 1)).toBeFocused();
	await out(page, 2).focus();
	await page.keyboard.press('Enter');
	await expect(rank(page, 1)).toBeFocused();
	await out(page, 1).focus();
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual([]);
	await expect(candidates(page).getByRole('button').first()).toBeFocused();
	// With features left the next one has the focus.
	await page.keyboard.press('Enter');
	await expect.poll(() => order(page)).toEqual(['gb2']);
	await expect(candidates(page).getByRole('button').first()).toBeFocused();
});

test.describe('the corrective measures', () => {
	test('add, type and remove a corrective measure (spec 1, 6.2)', async ({ page }) => {
		await openVerdict(page);
		await expect(main(page).getByRole('heading', { name: 'Korrekturmaßnahmen' })).toBeVisible();
		await expect(main(page).getByRole('textbox')).toHaveCount(0);
		await add(page).click();
		await expect(measure(page, 1)).toBeFocused();
		await page.keyboard.type('Stöcke früher einsetzen');
		await expect.poll(() => measures(page)).toEqual(['Stöcke früher einsetzen']);

		await add(page).click();
		await page.keyboard.type('Hüfte nach vorn');
		await expect.poll(() => measures(page)).toEqual(['Stöcke früher einsetzen', 'Hüfte nach vorn']);

		await remove(page, 1).click();
		await expect(main(page).getByRole('textbox')).toHaveCount(1);
		await expect(measure(page, 1)).toHaveValue('Hüfte nach vorn');
		await expect.poll(() => measures(page)).toEqual(['Hüfte nach vorn']);
	});

	test('removing a written measure offers "Rückgängig" until something else changes and brings it back to its place', async ({ page }) => {
		await openVerdict(page, { bewertungen: rated({ gb1: 'rot' }), korrekturmassnahmen: ['eins', 'zwei'] });
		const sentence = main(page).getByRole('listitem').filter({ hasText: '“ entfernt.' });
		await expect(sentence).toHaveCount(0);
		await add(page).click();
		await page.keyboard.type('drei');
		await remove(page, 2).click();
		await expect(sentence).toBeVisible();
		await expect.poll(() => measures(page)).toEqual(['eins', 'drei']);
		await undo(page).click();
		await expect.poll(() => measures(page)).toEqual(['eins', 'zwei', 'drei']);
		await expect(measure(page, 2)).toHaveValue('zwei');
		await expect(sentence).toHaveCount(0);

		/** Removes a written measure, does something else, and the offer is gone. */
		const goneAfter = async (action: () => Promise<void>) => {
			await remove(page, 1).click();
			await expect(undo(page)).toBeVisible();
			await action();
			await expect(undo(page)).toHaveCount(0);
			await expect(sentence).toHaveCount(0);
		};
		await goneAfter(() => add(page).click());
		await expect.poll(() => measures(page)).toEqual(['zwei', 'drei', '']);
		// Taking out the empty one leaves the offer, another change does not.
		await remove(page, 1).click();
		await remove(page, 2).click();
		await expect(undo(page)).toHaveCount(1);
		await expect.poll(() => measures(page)).toEqual(['drei']);
		await add(page).click();
		await expect(undo(page)).toHaveCount(0);
		await page.keyboard.type('vier');
		await goneAfter(() => measure(page, 1).pressSequentially('!'));
		await expect.poll(() => measures(page)).toEqual(['vier!']);
		await goneAfter(() => candidate(page, KURZ.gb1).click());
		await add(page).click();
		await page.keyboard.type('fünf');
		await goneAfter(async () => {
			await tab(page, 'Fahrt').click();
			await tab(page, 'Fazit').click();
			await expect(add(page)).toBeVisible();
		});
		expect(await measures(page)).toEqual([]);
	});

	test('"Rückgängig" stands where the measure was, and nothing else moves', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: ['eins', 'zwei', 'drei'] });
		for (const n of [1, 3]) {
			const { y, height } = await box(measure(page, n));
			const others = [1, 2, 3].filter((m) => m !== n);
			const before = await Promise.all(others.map(async (m) => (await box(measure(page, m))).y));
			await remove(page, n).click();
			const offer = await box(undo(page));
			expect(offer.y).toBeGreaterThanOrEqual(y);
			expect(offer.y + offer.height).toBeLessThanOrEqual(y + height);
			expect([(await box(measure(page, 1))).y, (await box(measure(page, 2))).y]).toEqual(before);
			await undo(page).click();
			await expect(measure(page, 3)).toHaveValue('drei');
		}
		await remove(page, 1).click();
		await remove(page, 1).click();
		await remove(page, 1).click();
		await expect(main(page).getByRole('textbox')).toHaveCount(0);
		// Each has its own line at its own place, and they come back in any order.
		await expect(main(page).getByRole('listitem').filter({ hasText: 'entfernt.' })).toHaveText([/„eins“ entfernt/, /„zwei“ entfernt/, /„drei“ entfernt/]);
		await undo(page).nth(1).click();
		await undo(page).last().click();
		await undo(page).click();
		await expect.poll(() => measures(page)).toEqual(['eins', 'zwei', 'drei']);
	});

	test('by key the focus goes to "Rückgängig" and back into the measure', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: ['eins', ' ', 'drei'] });
		await remove(page, 1).focus();
		await page.keyboard.press('Enter');
		await expect(undo(page)).toBeFocused();
		await expect(said(page, '„eins“ entfernt.')).toHaveCount(1);
		await page.keyboard.press('Enter');
		await expect.poll(() => measures(page)).toEqual(['eins', ' ', 'drei']);
		await expect(measure(page, 1)).toBeFocused();
		await remove(page, 2).focus();
		await page.keyboard.press('Enter');
		await expect.poll(() => measures(page)).toEqual(['eins', 'drei']);
		// An empty one leaves no line: the focus goes on to the next one.
		await expect(remove(page, 2)).toBeFocused();
	});

	test('a seventh measure cannot be added; an empty one goes without a question', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: ['1', '2', '3', '4', '5'] });
		await expect(main(page).getByRole('textbox')).toHaveCount(5);
		await add(page).click();
		await expect(main(page).getByRole('textbox')).toHaveCount(6);
		await expect(add(page)).toHaveCount(0);
		await expect.poll(() => measures(page)).toHaveLength(6);

		await page.keyboard.type('  ');
		await remove(page, 6).click();
		await expect.poll(() => measures(page)).toEqual(['1', '2', '3', '4', '5']);
		await expect(undo(page)).toHaveCount(0);

		// The sixth written one comes back, too.
		await add(page).click();
		await page.keyboard.type('6');
		await remove(page, 6).click();
		await expect(add(page)).toBeVisible();
		await undo(page).click();
		await expect.poll(() => measures(page)).toEqual(['1', '2', '3', '4', '5', '6']);
		await expect(add(page)).toHaveCount(0);
	});

	test('text not stored yet survives a removal, "Rückgängig" and leaving the station', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: ['eins', 'zwei'] });
		await measure(page, 1).fill('Hüfte nach vorn');
		await press(remove(page, 2));
		await press(undo(page));
		await expect(measure(page, 1)).toHaveValue('Hüfte nach vorn');
		await expect.poll(() => measures(page)).toEqual(['Hüfte nach vorn', 'zwei']);

		await measure(page, 2).fill('Blick voraus');
		await press(remove(page, 2));
		await press(undo(page));
		await expect.poll(() => measures(page)).toEqual(['Hüfte nach vorn', 'Blick voraus']);

		await measure(page, 2).fill('Blick weit voraus');
		await press(tab(page, 'Fahrt'));
		await expect(page).toHaveURL(`/report/fahrt#${ID}`);
		await expect.poll(() => measures(page)).toEqual(['Hüfte nach vorn', 'Blick weit voraus']);
	});

	test('a measure takes at most 200 characters and no line break; Enter ends it (spec 1, 4.2)', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: [''] });
		const text = measure(page, 1);
		await text.fill('x'.repeat(205));
		await expect(text).toHaveValue('x'.repeat(200));
		await expect(main(page).getByText('200 / 200')).toBeVisible();

		await text.fill('');
		await text.click();
		await page.keyboard.type('Stöcke früher');
		await page.keyboard.press('Enter');
		await expect(text).not.toBeFocused();
		await expect(text).toHaveValue('Stöcke früher');
		await expect(text).toHaveAttribute('enterkeyhint', 'done');
		// A pasted break becomes a space, as the browser does it in a field of one line.
		await text.fill('Stöcke früher\nHüfte vor');
		await expect(text).toHaveValue('Stöcke früher Hüfte vor');
		await expect.poll(() => measures(page)).toEqual(['Stöcke früher Hüfte vor']);
	});

	test('a long measure wraps and stands in sight as a whole', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: ['kurz', 'Die Hüfte nach vorn bringen und den Oberkörper ruhig halten. '.repeat(3)] });
		const [short, long] = [await box(measure(page, 1)), await box(measure(page, 2))];
		expect(short.height).toBe(36);
		expect(long.height).toBeGreaterThan(60);
		expect(await measure(page, 2).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
	});
});

test.describe('the video beside the input', () => {
	const paused = (page: Page) => page.evaluate(() => document.querySelector('video')!.paused);
	const bar = (page: Page) => page.getByRole('group', { name: 'Zeitleiste' });

	test('the video plays by button and key, without „Standbild“; in a measure the space writes', async ({ page }) => {
		await openVerdict(page, { korrekturmassnahmen: [''] }, 'quer');
		await expect(bar(page)).toBeVisible();
		await expect(page.getByRole('button', { name: 'Standbild' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Abspielen' }).click();
		await expect.poll(() => paused(page)).toBe(false);
		await page.keyboard.press('Space');
		await expect.poll(() => paused(page)).toBe(true);

		await measure(page, 1).click();
		await page.keyboard.type('Hüfte vor');
		await expect(measure(page, 1)).toHaveValue('Hüfte vor');
		expect(await paused(page)).toBe(true);
		await page.keyboard.press('Escape');
		await page.keyboard.press('Space');
		await expect.poll(() => paused(page)).toBe(false);
	});

	test('without a video the station says so and stays usable', async ({ page }) => {
		await openVerdict(page);
		await expect(page.getByText('Kein Video', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Video wählen' })).toBeVisible();
		await add(page).click();
		await page.keyboard.type('Sicher.');
		await expect.poll(() => measures(page)).toEqual(['Sicher.']);
	});

	test.describe('on the phone', () => {
		test.use(FINGER);

		for (const name of ['quer', 'hoch'] as const) {
			test(`the video stays at 27 % while writing a measure (${name})`, async ({ page }) => {
				const band = await phone(page, 360, 680);
				await openVerdict(page, { korrekturmassnahmen: ['1', '2', '3', '4', '5', '6'] }, name);
				await half(page, 'Korrekturmaßnahmen').tap();
				await expect(page.locator('video')).toBeInViewport({ ratio: 1 });
				await measure(page, 6).scrollIntoViewIfNeeded();
				await measure(page, 6).tap();
				// The keyboard opens.
				await page.setViewportSize({ width: 360, height: 380 + band });
				await expect(bar(page)).toHaveCount(0);
				await expect(page.getByRole('navigation', { name: 'Werkzeuge' })).toHaveCount(0);
				await expect.poll(async () => (await box(page.locator('video'))).height).toBeCloseTo(0.27 * 680, 0);
				await expect(page.locator('video')).toBeInViewport({ ratio: 1 });
				await expect(measure(page, 6)).toBeFocused();
				await expect(measure(page, 6)).toBeInViewport({ ratio: 1 });
				await page.setViewportSize({ width: 360, height: 680 + band });
				await expect(bar(page)).toBeVisible();
			});
		}

		test('a button tapped while writing takes the tap; the other half ends the offer to undo', async ({ page }) => {
			await phone(page, 360, 680);
			await openVerdict(page, { korrekturmassnahmen: ['eins', 'zwei'] }, 'quer');
			await half(page, 'Korrekturmaßnahmen').tap();
			await measure(page, 1).tap();
			await page.setViewportSize({ width: 360, height: 380 });
			await expect(bar(page)).toHaveCount(0);
			await remove(page, 1).tap();
			await expect.poll(() => measures(page)).toEqual(['zwei']);
			await expect(undo(page)).toBeInViewport({ ratio: 1 });
			await page.setViewportSize(FINGER.viewport);
			await expect(undo(page)).toBeVisible();
			await half(page, 'Fehler').tap();
			await half(page, 'Korrekturmaßnahmen').tap();
			await expect(measure(page, 1)).toBeVisible();
			await expect(undo(page)).toHaveCount(0);
		});

		test('the fields and buttons of the measures suit the thumb', async ({ page }) => {
			await phone(page, 320, 568);
			await openVerdict(page, { korrekturmassnahmen: ['Hüfte nach vorn', ''] }, 'quer');
			await half(page, 'Korrekturmaßnahmen').tap();
			const field = await box(measure(page, 1));
			expect(field.height).toBe(44);
			await expect(measure(page, 1)).toHaveCSS('font-size', '16px');
			const cross = await box(remove(page, 1));
			expect(cross.width).toBeGreaterThanOrEqual(40);
			expect(cross.height).toBeGreaterThanOrEqual(40);
			expect(cross.x + cross.width).toBeLessThanOrEqual(320);
			expect((await box(add(page))).height).toBeGreaterThanOrEqual(40);
			expect(await main(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
		});
	});
});
