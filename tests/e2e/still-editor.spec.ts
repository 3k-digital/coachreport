import { expect, test, type Page } from '@playwright/test';
import { accept, openStation, REPORT_ID as ID, settled, stillEditor as editor, stored, type Seed } from './helpers.ts';

// Spec 3: a still before it goes into the report. The part it shows, the marks on it, and editing it again.

const openRate = (page: Page, s?: Seed) => openStation(page, 'bewerten', { video: 'quer', ...s });
const stillButton = (page: Page) => page.getByRole('button', { name: 'Standbild', exact: true });
const pencil = (page: Page) => page.getByRole('button', { name: /^Standbild bei .* bearbeiten$/ });
const tool = (page: Page, name: string) => editor(page).getByRole('button', { name, exact: true });
/** The stage says which part it shows and how many marks there are. */
const stage = (page: Page) => editor(page).getByRole('group', { name: /^Bild, Ausschnitt/ });
const shows = (page: Page, zoom: string, marks: number) => expect(stage(page)).toHaveAccessibleName(`Bild, Ausschnitt ${zoom}-fach, Markierungen: ${marks}`);

async function openEditor(page: Page): Promise<void> {
	await stillButton(page).click();
	await expect(tool(page, 'Übernehmen')).toBeVisible();
	await settled(page);
}
async function editAgain(page: Page): Promise<void> {
	await pencil(page).click();
	await expect(tool(page, 'Übernehmen')).toBeVisible();
	await settled(page);
}

type Point = [x: number, y: number];
/** A place on the picture, as parts of its width and height. */
async function at(page: Page, [x, y]: Point): Promise<Point> {
	const box = (await stage(page).locator('canvas').boundingBox())!;
	return [box.x + x * box.width, box.y + y * box.height];
}
async function drag(page: Page, from: Point, to: Point): Promise<void> {
	await page.mouse.move(...(await at(page, from)));
	await page.mouse.down();
	await page.mouse.move(...(await at(page, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2])));
	await page.mouse.move(...(await at(page, to)));
	await page.mouse.up();
}

/** The stored stills in the order of their time, with the size of the frame kept for editing. */
const stills = (page: Page) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		const list = await c.listStills(await c.db(), id);
		return list
			.sort((a, b) => a.zeit - b.zeit)
			.map(({ kennung, merkmal, zeit, breite, hoehe, quelle }) => ({ kennung, merkmal, zeit, breite, hoehe, bearbeitung: quelle?.bearbeitung ?? null, vollbild: quelle?.bild.size ?? 0 }));
	}, ID);

/** The colour of the first stored still at a place of it. */
const colour = (page: Page, [x, y]: Point) =>
	page.evaluate(
		async ([id, x, y]) => {
			const c = window.__coachreport;
			const [still] = await c.listStills(await c.db(), id);
			const image = await createImageBitmap(still.jpeg);
			const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
			ctx.drawImage(image, 0, 0);
			return [...ctx.getImageData(Math.round(x * image.width), Math.round(y * image.height), 1, 1).data.slice(0, 3)];
		},
		[ID, x, y] as const
	);
/** The magenta of the marks. The fixture has none of it. */
const isMark = ([r, g, b]: number[]) => r > 150 && g < 100 && b > 60 && b < 190;

test.describe('with the mouse', () => {
	test('the wheel and dragging choose the part, and the still has nothing but that', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await shows(page, '1,0', 0);
		await page.mouse.move(...(await at(page, [0, 0])));
		// 500 px of the wheel are twice as near, around the pointer.
		await page.mouse.wheel(0, -500);
		await shows(page, '2,0', 0);
		await drag(page, [0.75, 0.5], [0.25, 0.5]);
		await accept(page);
		const [still] = await stills(page);
		// Half of 960 × 540, never larger than the video has it there.
		expect(still).toMatchObject({ breite: 480, hoehe: 270 });
		expect(still.bearbeitung!.ausschnitt.x).toBeCloseTo(240, -1);
		expect(still.bearbeitung!.ausschnitt.y).toBe(0);
	});

	test('it goes no nearer than 320 px of the video, and no part leaves the picture', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await page.mouse.move(...(await at(page, [1, 1])));
		await page.mouse.wheel(0, -5000);
		await shows(page, '3,0', 0);
		await drag(page, [0.8, 0.8], [0.1, 0.1]);
		await accept(page);
		const [{ bearbeitung }] = await stills(page);
		expect(bearbeitung!.ausschnitt).toEqual({ x: 640, y: 360, zoom: 3 });
	});

	test('line, arrow and circle are in the still, in one fine colour', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await tool(page, 'Linie').click();
		await drag(page, [0.1, 0.2], [0.4, 0.2]);
		await tool(page, 'Pfeil').click();
		await drag(page, [0.1, 0.6], [0.4, 0.6]);
		await tool(page, 'Kreis').click();
		await drag(page, [0.7, 0.5], [0.8, 0.5]);
		await shows(page, '1,0', 3);
		await accept(page);
		for (const place of [[0.25, 0.2], [0.2, 0.6], [0.6, 0.5], [0.8, 0.5]] as Point[]) expect(isMark(await colour(page, place)), place.join()).toBe(true);
		// 0.4 % of the long edge are 4 px here: nothing of the line and no edge of it 5 px beside its middle.
		for (const place of [[0.25, 0.2 + 5 / 540], [0.25, 0.2 - 5 / 540], [0.7, 0.5]] as Point[]) expect(isMark(await colour(page, place)), place.join()).toBe(false);
	});

	test('with marks a small part is as large as the whole picture, so the lines stay fine', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await editor(page).getByRole('slider', { name: 'Vergrößerung' }).fill('1');
		await shows(page, '2,0', 0);
		await tool(page, 'Linie').click();
		await drag(page, [0.2, 0.2], [0.8, 0.8]);
		await accept(page);
		expect((await stills(page))[0]).toMatchObject({ breite: 960, hoehe: 540 });
	});

	test('a tap draws nothing; ends and whole marks move, undo and delete take back', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await expect(tool(page, 'Rückgängig')).toBeDisabled();
		await expect(tool(page, 'Markierung löschen')).toBeDisabled();
		await tool(page, 'Linie').click();
		await page.mouse.click(...(await at(page, [0.5, 0.5])));
		await shows(page, '1,0', 0);
		await drag(page, [0.2, 0.3], [0.5, 0.3]);
		// The next one begins where the first one ends: a knee.
		await drag(page, [0.5, 0.3], [0.5, 0.7]);
		await shows(page, '1,0', 2);
		await page.keyboard.press('Control+z');
		await shows(page, '1,0', 1);

		await tool(page, 'Bewegen').click();
		await drag(page, [0.5, 0.3], [0.6, 0.5]);
		await drag(page, [0.4, 0.4], [0.4, 0.5]);
		await accept(page);
		const [{ bearbeitung }] = await stills(page);
		const [{ von, bis }] = bearbeitung!.markierungen;
		for (const [wert, soll] of [[von.x, 0.2 * 960], [von.y, 0.4 * 540], [bis.x, 0.6 * 960], [bis.y, 0.6 * 540]]) expect(Math.abs(wert - soll)).toBeLessThan(3);

		await editAgain(page);
		await page.mouse.click(...(await at(page, [0.4, 0.5])));
		await page.keyboard.press('Delete');
		await shows(page, '1,0', 0);
		await tool(page, 'Rückgängig').click();
		await shows(page, '1,0', 1);
	});

	test('closed without „Übernehmen“ nothing is taken, and the same picture goes on where it was', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await tool(page, 'Kreis').click();
		await drag(page, [0.5, 0.5], [0.6, 0.5]);
		await page.goBack();
		await expect(editor(page)).toBeHidden();
		expect(await stills(page)).toEqual([]);

		await openEditor(page);
		await shows(page, '1,0', 1);
		await page.keyboard.press('Escape');
		await expect(editor(page)).toBeHidden();
		// A click beside the sheet is one that missed the picture.
		await openEditor(page);
		await page.mouse.click(5, 400);
		await expect(editor(page)).toBeVisible();
		await tool(page, 'Schließen').click();
		await expect(editor(page)).toBeHidden();

		// Another picture begins anew, and Forward finds no picture.
		await page.keyboard.press('Shift+ArrowRight');
		await openEditor(page);
		await shows(page, '1,0', 0);
		await page.keyboard.press('Escape');
		await expect(editor(page)).toBeHidden();
		await page.waitForTimeout(400);
		await page.goForward();
		await page.waitForTimeout(400);
		await expect(editor(page)).toBeHidden();
	});

	test('while the still is being saved the sheet stays', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await page.evaluate(() => {
			const { toBlob } = HTMLCanvasElement.prototype;
			HTMLCanvasElement.prototype.toBlob = function (...args) {
				setTimeout(() => toBlob.apply(this, args), 500);
			};
		});
		await tool(page, 'Übernehmen').click();
		await page.keyboard.press('Escape');
		await page.waitForTimeout(400);
		await expect(editor(page)).toBeVisible();
		await expect(editor(page)).toBeHidden();
		expect(await stills(page)).toHaveLength(1);
	});
});

test.describe('editing again', () => {
	test('the pencil goes on with the same part and marks, and the still gets a new ID', async ({ page }) => {
		await openRate(page);
		await page.keyboard.press('Shift+ArrowRight');
		await openEditor(page);
		await editor(page).getByRole('slider', { name: 'Vergrößerung' }).fill('1');
		await tool(page, 'Linie').click();
		await drag(page, [0.2, 0.2], [0.8, 0.2]);
		await accept(page);
		const [before] = await stills(page);
		expect(before.vollbild).toBeGreaterThan(0);

		await page.reload();
		await editAgain(page);
		await shows(page, '2,0', 1);
		// Accepted as it is: nothing to store.
		const { zaehler } = await stored(page);
		await accept(page);
		expect(await stills(page)).toEqual([before]);
		expect((await stored(page)).zaehler).toBe(zaehler);

		await editAgain(page);
		await tool(page, 'Pfeil').click();
		await drag(page, [0.2, 0.8], [0.5, 0.5]);
		await accept(page);
		await expect(page.locator('p.sr[role=status]').filter({ hasText: 'Standbild geändert' })).toBeAttached();
		const [after, ...more] = await stills(page);
		expect(more).toEqual([]);
		expect(after.kennung).not.toBe(before.kennung);
		expect(after).toMatchObject({ merkmal: before.merkmal, zeit: before.zeit, vollbild: before.vollbild });
		expect(after.bearbeitung!.markierungen.map((m) => m.art)).toEqual(['linie', 'pfeil']);
		await expect.poll(async () => (await stored(page)).zaehler).toBeGreaterThan(zaehler);
		// Tab goes on where the user was.
		await expect(pencil(page)).toBeFocused();
	});

	test('a still that was removed and brought back still has its part and marks', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await editor(page).getByRole('slider', { name: 'Vergrößerung' }).fill('1');
		await tool(page, 'Linie').click();
		await drag(page, [0.2, 0.2], [0.8, 0.2]);
		await accept(page);
		const before = await stills(page);
		await page.getByRole('button', { name: /^Standbild bei .* entfernen$/ }).click();
		await expect.poll(() => stills(page)).toEqual([]);
		await page.getByRole('button', { name: 'Rückgängig' }).click();
		await expect.poll(() => stills(page)).toEqual(before);
		await editAgain(page);
		await shows(page, '2,0', 1);
	});

	test('a way back that failed on a full storage loses nothing: the next one brings part and marks', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await tool(page, 'Linie').click();
		await drag(page, [0.2, 0.2], [0.8, 0.2]);
		await accept(page);
		const before = await stills(page);
		await page.getByRole('button', { name: /^Standbild bei .* entfernen$/ }).click();
		const undo = page.getByRole('button', { name: 'Rückgängig' });
		await expect(undo).toBeVisible();
		await page.evaluate(() => {
			const { add } = IDBObjectStore.prototype;
			let times = 2;
			IDBObjectStore.prototype.add = function (...args) {
				if (times-- > 0) throw new DOMException('Simulated', 'QuotaExceededError');
				return add.apply(this, args);
			};
		});
		await undo.press('Enter');
		await expect(page.getByText('Der Speicher dieses Geräts ist voll.').first()).toBeVisible();
		await undo.press('Enter');
		await expect.poll(() => stills(page)).toEqual(before);
	});

	test('a still without its frame is edited as it is, also without a video', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await accept(page);
		// As it comes from a report file or from version 1.1.
		await page.evaluate(async (id) => {
			const c = window.__coachreport;
			const db = await c.db();
			const [{ quelle, ...still }] = await c.listStills(db, id);
			await new Promise((done) => {
				const tx = db.transaction('standbilder', 'readwrite');
				tx.objectStore('standbilder').put(still);
				tx.oncomplete = done;
			});
			await c.clearVideoRef(db, id);
		}, ID);
		await page.reload();
		await expect(page.locator('video')).toHaveCount(0);
		await editAgain(page);
		await tool(page, 'Linie').click();
		await drag(page, [0.2, 0.5], [0.8, 0.5]);
		await accept(page);
		const [still, ...more] = await stills(page);
		expect(more).toEqual([]);
		expect(still).toMatchObject({ breite: 960, hoehe: 540 });
		expect(still.vollbild).toBeGreaterThan(0);
		expect(isMark(await colour(page, [0.5, 0.5]))).toBe(true);
	});

	test('a still that the browser cannot read says so', async ({ page }) => {
		await openRate(page, { stills: [{ merkmal: 'gb1' }] });
		await pencil(page).click();
		await expect(page.getByText('Das Standbild ließ sich nicht öffnen. Versuche es noch einmal.').first()).toBeVisible();
		await expect(editor(page)).toBeHidden();
	});

	test('with too little space for the frame the still is taken without it', async ({ page }) => {
		await openRate(page);
		await page.evaluate(() => {
			const { add } = IDBObjectStore.prototype;
			IDBObjectStore.prototype.add = function (value, ...rest) {
				if (value.quelle) throw new DOMException('Simulated', 'QuotaExceededError');
				return add.call(this, value, ...rest);
			};
		});
		await openEditor(page);
		await accept(page);
		expect(await stills(page)).toMatchObject([{ vollbild: 0 }]);
		await expect(pencil(page)).toBeVisible();
	});

	test('another window that only shows the report has no pencil', async ({ context }) => {
		const [a, b] = [await context.newPage(), await context.newPage()];
		await openRate(a);
		await openEditor(a);
		await accept(a);
		await b.goto(`/report/bewerten#${ID}`);
		await expect(b.getByTestId('still-thumb')).toHaveCount(1);
		await expect(pencil(b)).toHaveCount(0);
	});
});

test.describe('with fingers', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 680 } });

	/** `play` gets the places of one or two fingers, as parts of the picture. */
	async function fingers(page: Page, play: (move: (...points: Point[]) => Promise<void>) => Promise<void>): Promise<void> {
		const cdp = await page.context().newCDPSession(page);
		let down = 0;
		await play(async (...points) => {
			const touchPoints = await Promise.all(points.map(async (p, id) => { const [x, y] = await at(page, p); return { x, y, id }; }));
			const type = !points.length || points.length < down ? 'touchEnd' : points.length > down ? 'touchStart' : 'touchMove';
			down = points.length;
			await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
		});
		await cdp.detach();
	}

	test('two fingers zoom with every tool and never draw, one draws; the next tap on a tool counts at once', async ({ page }) => {
		await openRate(page, { video: 'hoch' });
		await openEditor(page);
		await tool(page, 'Linie').tap();
		await fingers(page, async (move) => {
			await move([0.4, 0.5]);
			await move([0.4, 0.5], [0.6, 0.5]);
			for (const d of [0.12, 0.15, 0.2]) await move([0.5 - d, 0.5], [0.5 + d, 0.5]);
			// One finger goes first. What the other one does then is no line.
			await move([0.3, 0.5]);
			await move([0.3, 0.8]);
			await move();
		});
		await shows(page, '2,0', 0);
		const line = async (from: Point, to: Point) =>
			fingers(page, async (move) => {
				await move(from);
				for (const t of [0.3, 0.6, 1]) await move([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
				await move();
			});
		await line([0.2, 0.2], [0.6, 0.4]);
		await shows(page, '2,0', 1);
		// Chrome swallows the tap after a drag that it takes for a fling.
		await tool(page, 'Kreis').tap();
		await expect(tool(page, 'Kreis')).toHaveAttribute('aria-pressed', 'true');
		await line([0.6, 0.7], [0.7, 0.7]);
		await accept(page);
		const [{ bearbeitung }] = await stills(page);
		expect(bearbeitung!.markierungen.map((m) => m.art)).toEqual(['linie', 'kreis']);
	});

	test('the editor stays when the phone is turned', async ({ page }) => {
		await openRate(page);
		await openEditor(page);
		await tool(page, 'Pfeil').tap();
		await page.setViewportSize({ width: 680, height: 360 });
		await settled(page);
		await expect(tool(page, 'Übernehmen')).toBeInViewport({ ratio: 1 });
		await expect(tool(page, 'Pfeil')).toHaveAttribute('aria-pressed', 'true');
		const picture = (await stage(page).locator('canvas').boundingBox())!;
		expect(picture.width).toBeGreaterThan(350);
		await accept(page);
		expect(await stills(page)).toHaveLength(1);
	});
});
