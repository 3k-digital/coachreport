import { expect, test, type Page } from '@playwright/test';
import type { ReportData } from '../../src/lib/format/types.ts';
import { accept, openApp, openContent, openMenu, openNew, openStation, painted, rememberDiscipline, seedReport, settled, stillEditor, withFeedback, type Seed } from './helpers.ts';

// Spec 2, 3.2 and 16: on every screen nothing to tap is smaller than its size for the finger or the mouse, and at a
// width of 320 px nothing rolls sideways.

const PHONE = { width: 360, height: 680 };
const SMALL = { width: 320, height: 568 };
const FINGER = { hasTouch: true, isMobile: true };

/** The smallest sizes of spec 2, 3.2 in px: with a finger the main targets, then everything else; with the mouse all. */
const MAIN = 44;
const OTHER = 40;
const MOUSE = 32;
/**
 * Named exception (ruling R47): held sideways in a very low window five tools share its height, 44 px each do not fit.
 * They keep the size of everything else. (The other one, R46: with the keyboard open „Gesamtbild“ may be 72 px high
 * instead of 88. That is more than any size here, so nothing is to be excepted; keyboard.spec.ts measures it.)
 */
const LOW_TOOLS = OTHER;

const CONTROLS = 'a[href], button, input, textarea, select, summary, [role="slider"], [role="presentation"]';
const LEVELS = '[role="group"][aria-label^="Ampel"] button';
const TOOLS = 'nav[aria-label="Werkzeuge"] button';
/** Traffic light, tool bar and main button: the one in copper, in a sheet without copper the one in ink. */
const MAIN_TARGETS = `${LEVELS}, ${TOOLS}, .knopf.marke, .knopf.tinte`;

/**
 * What of `selector` takes a tap on less than `min` × `min` px, with the size it has. Counted is the place that reaches
 * the control, not its box: a bar may be flatter than what it takes (spec 2, 3.2). Links in running text do not count,
 * and neither does what a sheet or a notice covers.
 */
function tooSmall(page: Page, min: number, selector = CONTROLS): Promise<string[]> {
	return page.evaluate(
		({ min, selector }) => {
			const top = document.querySelector('[popover]:popover-open') ?? [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
			const found: string[] = [];
			for (const el of top.querySelectorAll<HTMLElement>(selector)) {
				if (el.closest('[inert]') || !el.checkVisibility({ visibilityProperty: true })) continue;
				if (el.matches('a') && getComputedStyle(el).display === 'inline') continue;
				// The words beside a tick take the tap as well.
				const area = el.closest('label') ?? el;
				area.scrollIntoView({ block: 'center', behavior: 'instant' });
				const hits = (x: number, y: number) => area.contains(document.elementFromPoint(x, y));
				const { x, y, width, height } = area.getBoundingClientRect();
				// From the middle; where something lies over that, like the sheet over the stage, from another place of it.
				const parts = [0.5, 0.25, 0.75, 0.1, 0.9];
				const start = parts.flatMap((v) => parts.map((u) => [Math.round(x + u * width), Math.round(y + v * height)] as const)).find(([x, y]) => hits(x, y));
				const reach = (dx: number, dy: number) => {
					let n = 0;
					while (start && n < min && hits(start[0] + dx * (n + 1), start[1] + dy * (n + 1))) n++;
					return n;
				};
				// A pixel at an edge may be the box's only in part, and a neighbour may have it: the box says where the edge is,
				// the pixels how many whole ones it takes beyond that or lacks.
				const extent = (from: number, size: number, first: number, last: number) =>
					Math.round((size + Math.trunc(from - first) + Math.trunc(last + 1 - from - size)) * 100) / 100;
				const b = start ? extent(x, width, start[0] - reach(-1, 0), start[0] + reach(1, 0)) : 0;
				const h = start ? extent(y, height, start[1] - reach(0, -1), start[1] + reach(0, 1)) : 0;
				if (b < min || h < min) found.push(`${el.getAttribute('aria-label') ?? (el.textContent!.trim() || el.id || el.tagName)}: ${b} × ${h}`);
			}
			return found;
		},
		{ min, selector }
	);
}

/** What rolls sideways: the page, or a box in it. */
function rollsSideways(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		[document.documentElement, ...document.querySelectorAll('body *')]
			.filter((el) => el.scrollWidth > el.clientWidth && (el === document.documentElement || /auto|scroll/.test(getComputedStyle(el).overflowX)))
			.map((el) => `${el.tagName}.${el.className}: ${el.scrollWidth} in ${el.clientWidth}`)
	);
}

/**
 * What takes a tap and shows nothing while the finger lies on it: neither it nor anything in it looks different then.
 * The video is not among them, it answers by itself.
 */
async function silent(page: Page): Promise<string[]> {
	const look = () =>
		page.evaluate(() =>
			[...document.querySelectorAll('[data-probe]')].map((el) => ({
				name: `${el.getAttribute('aria-label') ?? (el.textContent!.trim() || el.tagName)}`,
				// The ground of the chosen radio button covers its label, so a veil on that shows nothing.
				look: [...(el.matches('label:has([type=radio]:checked)') ? [] : [el]), ...el.querySelectorAll('*')]
					.flatMap((e) => [getComputedStyle(e), getComputedStyle(e, '::before')])
					.map((s) => {
						// A veil without a colour is none, and neither is one in the colour of its ground.
						const veil = /^linear-gradient\((color\(srgb [^)]*\)|rgba?\([^)]*\))/.exec(s.backgroundImage)?.[1] ?? '';
						const [, r, g, b] = /srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(veil) ?? [];
						const same = r && s.backgroundColor === `rgb(${[r, g, b].map((x) => Math.round(255 * Number(x))).join(', ')})`;
						return [same || veil === 'rgba(0, 0, 0, 0)' ? 'none' : s.backgroundImage, s.backgroundColor, s.transform, s.opacity, s.filter].join();
					})
					.join()
			}))
		);
	await page.evaluate(() => {
		const still = new CSSStyleSheet();
		still.replaceSync('*, *::before { transition: none !important; }');
		document.adoptedStyleSheets.push(still);
		const top = document.querySelector('[popover]:popover-open') ?? [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
		for (const el of top.querySelectorAll<HTMLElement>('a[href], button:not([aria-label^="Video der Fahrt"]), summary, label:has(input)')) {
			if (!el.closest('[inert]') && !el.matches(':disabled') && el.checkVisibility({ visibilityProperty: true })) el.dataset.probe = '';
		}
	});
	const before = await look();
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('DOM.enable');
	await cdp.send('CSS.enable');
	const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
	const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-probe]' });
	for (const nodeId of nodeIds) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] });
	const pressed = await look();
	await cdp.detach();
	expect(before.length).toBeGreaterThan(0);
	return before.filter((b, i) => b.look === pressed[i].look).map((b) => b.name);
}

type Rating = ReportData['bewertungen'][number];
const rated = (levels: Record<string, Rating['ampel']>, hinweis = ''): Rating[] => Object.entries(levels).map(([merkmal, ampel]) => ({ merkmal, ampel, hinweis }));
const FIVE = rated({ gb1: 'gelb', gb2: 'rot', gb3: 'orange', gb4: 'gruen', gb5: 'gelb' }, 'Beim Kurvenwechsel aktiv nach vorne aufrichten.');
const OVER: Partial<ReportData> = { bewertungen: FIVE, rangfolge: ['gb2', 'gb3'], korrekturmassnahmen: ['Kurze Schwünge mit Stockeinsatz', 'Hocke und Strecken im Wechsel'] };
const seed = (more: Seed = {}): Seed => ({ video: 'quer', ...more, over: { ...OVER, ...more.over } });

/** Gives the window another size, and waits until the app has taken it. */
async function resize(page: Page, size: { width: number; height: number }): Promise<void> {
	await page.setViewportSize(size);
	await painted(page);
	await settled(page);
}

/** The second half of a station; on the PC both stand there. */
async function half(page: Page, name: string): Promise<void> {
	const tab = page.getByRole('tab', { name, exact: true });
	if (await tab.count()) await tab.click();
	await settled(page);
}

/** Every screen, opened anew. Where the PC has a layout of its own, it shows the same content in that. */
const VIEWS: Record<string, (page: Page) => Promise<unknown>> = {
	'start without reports': (page) => openApp(page),
	async 'start with reports'(page) {
		await openApp(page);
		for (const [i, fahrerin] of ['Mara K.', 'Jona B.', ''].entries()) await seedReport(page, { id: `r${i}`, over: { ...OVER, fahrerin } });
		await openApp(page);
		await expect(page.getByRole('link', { name: /Jona B\./ })).toBeVisible();
	},
	async menu(page) {
		await withFeedback(page);
		await openApp(page);
		await openMenu(page);
	},
	async storage(page) {
		await openApp(page);
		await seedReport(page, seed());
		await openApp(page);
		await (await openMenu(page)).getByRole('button', { name: /^Speicher/ }).press('Enter');
		await expect(page.getByRole('dialog', { name: 'Speicher' }).getByRole('listitem').first()).toBeVisible();
	},
	async feedback(page) {
		await withFeedback(page);
		await openApp(page);
		await (await openMenu(page)).getByRole('button', { name: 'Feedback geben' }).press('Enter');
		await expect(page.getByRole('dialog', { name: 'Feedback geben' })).toBeVisible();
	},
	async 'new report'(page) {
		await openApp(page);
		await openNew(page);
	},
	async 'choice of features'(page) {
		await openApp(page);
		await rememberDiscipline(page);
		await (await openNew(page)).getByRole('button', { name: /Ändern/ }).press('Enter');
		await expect(page.getByRole('dialog', { name: 'Merkmale wählen' })).toBeVisible();
	},
	async 'Fahrt, Angaben'(page) {
		await openStation(page, 'fahrt', seed());
		const row = page.locator('summary');
		if (await row.isVisible()) await row.click();
		await expect(page.getByRole('textbox', { name: 'Coach' })).toBeVisible();
	},
	async 'Fahrt, Gesamtbild'(page) {
		await openStation(page, 'fahrt', seed());
		await half(page, 'Gesamtbild');
	},
	'Bewerten, upright video': (page) => openStation(page, 'bewerten', seed({ video: 'hoch' })),
	async 'Bewerten, large sheet'(page) {
		await openStation(page, 'bewerten', seed({ video: 'hoch' }));
		await page.getByRole('button', { name: 'Standbild', exact: true }).click();
		await accept(page);
		await page.keyboard.press('h');
		await page.getByRole('button', { name: 'Merkmal im Wortlaut' }).click();
		await expect(page.getByRole('button', { name: /^Zum Standbild bei/ })).toBeVisible();
	},
	async 'Bewerten, two stills of a landscape video'(page) {
		await openStation(page, 'bewerten', seed({ stills: [{ merkmal: 'rgp1', n: 2 }] }));
		await expect(page.getByRole('button', { name: /^Standbild bei .* bearbeiten$/ })).toHaveCount(2);
	},
	async 'still editor'(page) {
		await openStation(page, 'bewerten', seed());
		await page.getByRole('button', { name: 'Standbild', exact: true }).click();
		await expect(stillEditor(page).getByRole('button', { name: 'Übernehmen' })).toBeVisible();
		await settled(page);
	},
	'Bewerten, landscape video': (page) => openStation(page, 'bewerten', seed()),
	'Bewerten, without a video': (page) => openStation(page, 'bewerten', seed({ video: undefined, fehlt: true })),
	'Fazit, Fehler': (page) => openStation(page, 'fazit', seed()),
	async 'Fazit, Korrekturmaßnahmen'(page) {
		await openStation(page, 'fazit', seed());
		await half(page, 'Korrekturmaßnahmen');
	},
	async Teilen(page) {
		await openStation(page, 'teilen', seed({ over: { fahrerin: '' } }));
		await expect(page.locator('[aria-label="Vorschau des PDF"] canvas').first()).toBeVisible();
	},
	async 'content sheet'(page) {
		await openStation(page, 'bewerten', seed());
		await openContent(page);
	},
	async 'question about deleting'(page) {
		await openStation(page, 'bewerten', seed());
		await (await openContent(page)).getByRole('button', { name: 'Report löschen' }).press('Enter');
		await expect(page.getByRole('dialog', { name: 'Report löschen?' })).toBeVisible();
	},
	Über: (page) => openApp(page, '/ueber'),
	Datenschutz: (page) => openApp(page, '/datenschutz'),
	Zusatzerlaubnis: (page) => openApp(page, '/zusatzerlaubnis'),
	async Drittlizenzen(page) {
		await openApp(page, '/drittlizenzen');
		await page.getByText('Lizenztext', { exact: true }).first().click();
	}
};

/**
 * Every text that shows: too small ones, and what a box cuts off at a side. What only waits below the edge of a list that
 * rolls is not cut. The words below the tools count as names in a bar (DESIGN.md › Typography).
 */
function texts(page: Page): Promise<{ small: string[]; cut: string[] }> {
	return page.evaluate(() => {
		const top = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.querySelector('.app')!;
		const small: string[] = [];
		const cut: string[] = [];
		const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
		while (walk.nextNode()) {
			const text = walk.currentNode.textContent!.trim();
			const el = walk.currentNode.parentElement!;
			if (!text || !el.checkVisibility({ visibilityProperty: true }) || el.closest('.sr, [inert], [aria-hidden="true"], textarea')) continue;
			const range = document.createRange();
			range.selectNodeContents(walk.currentNode);
			const box = range.getBoundingClientRect();
			if (!box.width) continue;
			if (parseFloat(getComputedStyle(el).fontSize) < 14 && !el.closest('nav[aria-label="Werkzeuge"], .werkzeuge, .taste')) small.push(text);
			let [left, right] = [0, innerWidth];
			for (let up: Element | null = el; up; up = up.parentElement) {
				const { overflowX, textOverflow } = getComputedStyle(up);
				if (overflowX === 'visible') continue;
				const b = up.getBoundingClientRect();
				[left, right] = [Math.max(left, b.left), Math.min(right, b.right)];
				if (textOverflow === 'ellipsis' && up.scrollWidth > up.clientWidth) cut.push(`${text} …`);
			}
			if (box.left < left - 1 || box.right > right + 1) cut.push(text);
		}
		return { small, cut };
	});
}

test.describe('on the phone', () => {
	test.use({ ...FINGER, viewport: PHONE });

	for (const [view, open] of Object.entries(VIEWS)) {
		test(`${view}: text of 14 px at least, and with double the font size nothing is cut at 320 px`, async ({ page }) => {
			await open(page);
			await settled(page);
			expect((await texts(page)).small).toEqual([]);
			// As Chrome on Android hands on the font size of the phone (app.html): the root has it, and everything counts in rem.
			await page.evaluate(() => (document.documentElement.style.fontSize = '32px'));
			await resize(page, { width: 320, height: 640 });
			await painted(page);
			expect((await texts(page)).cut).toEqual([]);
			expect(await rollsSideways(page)).toEqual([]);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
		});
	}

	for (const [view, open] of Object.entries(VIEWS)) {
		for (const colorScheme of ['light', 'dark'] as const) {
			test(`${view}, ${colorScheme}: whatever takes a tap answers while it is pressed`, async ({ page }) => {
				await page.emulateMedia({ colorScheme });
				await open(page);
				await settled(page);
				expect(await silent(page)).toEqual([]);
			});
		}
	}

	for (const [view, open] of Object.entries(VIEWS)) {
		for (const scheme of ['light', 'dark'] as const) {
			test(`${view}, ${scheme}: no target below its size, nothing rolls sideways`, async ({ page }) => {
				await page.emulateMedia({ colorScheme: scheme });
				await open(page);
				for (const size of [PHONE, SMALL]) {
					await resize(page, size);
					expect(await tooSmall(page, OTHER)).toEqual([]);
					expect(await tooSmall(page, MAIN, MAIN_TARGETS)).toEqual([]);
					expect(await rollsSideways(page)).toEqual([]);
				}
				expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(SMALL.width);
			});
		}
	}
});

// The answers side by side below a question, each about half of the sheet.
test.describe('the answers of a question', () => {
	test.use({ ...FINGER, viewport: SMALL });

	const QUESTIONS: Record<string, (page: Page) => Promise<unknown>> = {
		'Report löschen': VIEWS['question about deleting'],
		async 'Video entfernen'(page) {
			await VIEWS['Fahrt, Angaben'](page);
			await page.getByRole('main').getByRole('button', { name: 'Video entfernen' }).press('Enter');
		}
	};
	for (const [answer, open] of Object.entries(QUESTIONS)) {
		test(`„${answer}“ stands in one line at 320 px`, async ({ page }) => {
			await open(page);
			const buttons = page.locator('dialog[open]').getByRole('button', { name: new RegExp(`^(Behalten|${answer})$`) });
			await expect(buttons).toHaveCount(2);
			const lines = (el: Element) => {
				const text = document.createRange();
				text.selectNodeContents(el);
				return new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size;
			};
			for (const button of await buttons.all()) expect(await button.evaluate(lines)).toBe(1);
		});
	}
});

test.describe('on a phone held sideways (spec 2, 6.4)', () => {
	test.use({ ...FINGER, viewport: PHONE });
	const SIDE = { width: 680, height: 360 };

	for (const video of ['hoch', 'quer', undefined] as const) {
		test(`„Bewerten“ keeps its sizes, ${video ? `video ${video}` : 'without a video'}`, async ({ page }) => {
			await openStation(page, 'bewerten', seed({ video }));
			await resize(page, SIDE);
			await expect(page.getByRole('banner')).toBeHidden();
			expect(await tooSmall(page, OTHER)).toEqual([]);
			expect(await tooSmall(page, MAIN, MAIN_TARGETS)).toEqual([]);
			expect(await rollsSideways(page)).toEqual([]);
		});
	}

	for (const station of ['fahrt', 'fazit', 'teilen'] as const) {
		test(`„${station}“ shows only the way back to rating`, async ({ page }) => {
			await openStation(page, station, seed());
			await resize(page, SIDE);
			await expect(page.getByRole('button', { name: 'Zurück zum Bewerten' })).toBeVisible();
			expect(await tooSmall(page, OTHER)).toEqual([]);
			expect(await rollsSideways(page)).toEqual([]);
		});
	}

	test('in a very low window the tools are the one exception', async ({ page }) => {
		await openStation(page, 'bewerten', seed());
		await resize(page, { width: 680, height: 280 });
		await expect(page.getByRole('banner')).toBeHidden();
		expect(await tooSmall(page, OTHER)).toEqual([]);
		expect(await tooSmall(page, LOW_TOOLS, TOOLS)).toEqual([]);
		expect(await tooSmall(page, MAIN, LEVELS)).toEqual([]);
	});
});

test.describe('PC with a mouse', () => {
	test.use({ viewport: { width: 1280, height: 720 } });

	for (const [view, open] of Object.entries(VIEWS)) {
		test(`${view}: 32 px`, async ({ page }) => {
			await open(page);
			await settled(page);
			expect(await tooSmall(page, MOUSE)).toEqual([]);
			expect(await rollsSideways(page)).toEqual([]);
		});
	}
});

test.describe('the wide layout with touch, a tablet', () => {
	test.use({ hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } });

	for (const [view, open] of Object.entries(VIEWS)) {
		test(`${view}: as on the phone`, async ({ page }) => {
			await open(page);
			await settled(page);
			await expect(page.locator('.app')).toHaveAttribute('data-layout', 'breit');
			expect(await tooSmall(page, OTHER)).toEqual([]);
			expect(await tooSmall(page, MAIN, MAIN_TARGETS)).toEqual([]);
			expect(await rollsSideways(page)).toEqual([]);
		});
	}
});
