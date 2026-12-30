import { expect, type CDPSession, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import type { ReportData, ReportRecord } from '../../src/lib/format/types.ts';
import { PREVIEW_PORT } from './ports.ts';

/** The origin of the preview server in playwright.config.ts. */
const ORIGIN = `http://localhost:${PREVIEW_PORT}`;

/** The override lives as long as its DevTools session, so the session stays open per page. */
const quotaSessions = new WeakMap<Page, CDPSession>();

/**
 * Sets a storage quota for the app's origin via CDP (Chromium only, ruling R3); without `bytes` the
 * browser's own quota applies again. Works before the first navigation.
 */
export async function setQuota(page: Page, bytes?: number): Promise<void> {
	let cdp = quotaSessions.get(page);
	if (!cdp) {
		cdp = await page.context().newCDPSession(page);
		quotaSessions.set(page, cdp);
	}
	await cdp.send('Storage.overrideQuotaForOrigin', bytes === undefined ? { origin: ORIGIN } : { origin: ORIGIN, quotaSize: bytes });
}

/**
 * Writes random bytes into the `einstellungen` store under `fill:‹n›` keys, in ever smaller pieces,
 * until even 100 bytes fail with QuotaExceededError. Resolves with the number of pieces written.
 */
export function fillIndexedDb(page: Page): Promise<number> {
	return page.evaluate(async () => {
		const db = await window.__coachreport.db();
		const put = (key: string, value: Uint8Array) =>
			new Promise<void>((resolve, reject) => {
				const tx = db.transaction('einstellungen', 'readwrite');
				tx.objectStore('einstellungen').put(value, key);
				tx.oncomplete = () => resolve();
				tx.onabort = () => reject(tx.error);
			});
		let n = 0;
		for (const size of [1_000_000, 100_000, 10_000, 1_000, 100]) {
			for (let tries = 0; ; tries++) {
				if (tries > 200) throw new Error(`fillIndexedDb: no QuotaExceededError at ${size} bytes`);
				const bytes = new Uint8Array(size);
				for (let i = 0; i < size; i += 65536) crypto.getRandomValues(bytes.subarray(i, i + 65536));
				try {
					await put(`fill:${n}`, bytes);
					n++;
				} catch (error) {
					if ((error as DOMException | null)?.name === 'QuotaExceededError') break;
					throw error;
				}
			}
		}
		return n;
	});
}

/** Number of files (not folders) under an OPFS folder, at any depth; 0 if the folder is missing. */
export function opfsCount(page: Page, path: string): Promise<number> {
	return page.evaluate(async (path) => {
		const count = async (dir: FileSystemDirectoryHandle): Promise<number> => {
			let n = 0;
			for await (const handle of dir.values()) n += handle.kind === 'file' ? 1 : await count(handle as FileSystemDirectoryHandle);
			return n;
		};
		try {
			let dir = await navigator.storage.getDirectory();
			for (const part of path.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part);
			return await count(dir);
		} catch (error) {
			if (error instanceof DOMException && error.name === 'NotFoundError') return 0;
			throw error;
		}
	}, path);
}

/** Opens the app and waits until the startup (probe, database, cleanup) has finished. */
export async function openApp(page: Page, path = '/') {
	await page.goto(path);
	await page.waitForFunction(() => window.__coachreport !== undefined);
	return page.evaluate(() => window.__coachreport.started);
}

/** Opens the menu of the start page (spec 2, 5.2) and gives back its sheet. */
export async function openMenu(page: Page): Promise<Locator> {
	await page.getByRole('button', { name: 'Menü', exact: true }).click();
	const menu = page.getByRole('dialog', { name: 'Menü' });
	await expect(menu).toBeVisible();
	return menu;
}

/**
 * Opens the sheet „Installieren“ from the menu. By key: on the PC its button comes up where the menu row was, and a
 * click there at once would be the second half of a double click (double-tap.ts).
 */
export async function openInstall(page: Page): Promise<Locator> {
	await (await openMenu(page)).getByRole('button', { name: 'Installieren' }).press('Enter');
	const sheet = page.getByRole('dialog', { name: 'Installieren' });
	await expect(sheet).toBeVisible();
	return sheet;
}

/** A tap on a row of the sheet „Speicher“, the first one without a name; gives back the question about its video. */
export async function askInStorage(page: Page, name?: string): Promise<Locator> {
	const row = page.getByRole('dialog', { name: 'Speicher' }).getByRole('listitem').filter({ hasText: name }).first();
	await row.getByRole('button').press('Enter');
	const question = page.getByRole('dialog', { name: 'Video entfernen?' });
	await expect(question).toBeVisible();
	return question;
}

/** Answers it with „Video entfernen“. */
export async function removeInStorage(page: Page, name?: string): Promise<void> {
	await (await askInStorage(page, name)).getByRole('button', { name: 'Video entfernen' }).press('Enter');
	await expect(page.getByRole('dialog', { name: 'Speicher' })).toBeVisible();
}

/**
 * What has just changed is painted. The frame of a report measures its area within the next frame, before that is painted
 * (`measure` in frame.svelte.ts): right after a turn or a band a script still reads the old places, which nobody sees.
 */
export async function painted(page: Page): Promise<void> {
	await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

/** The slide of a sheet is over, so its places on the screen hold still. */
export async function settled(page: Page): Promise<void> {
	await page.waitForFunction(() => !document.getAnimations().some((a) => a instanceof CSSTransition));
}

/**
 * Opens the sheet „Neuer Report“ on the start page (spec 2, 5.3) and gives it back. By key: „Video wählen“ comes up
 * where the button is, and a tap there at once would be the second half of a double tap (double-tap.ts).
 */
export async function openNew(page: Page): Promise<Locator> {
	await page.getByRole('button', { name: 'Neuer Report' }).press('Enter');
	const sheet = page.getByRole('dialog', { name: 'Neuer Report' });
	await expect(sheet).toBeVisible();
	// The discipline used last comes from the database a moment after the sheet, too late for a click by code.
	if (await lastDiscipline(page)) await expect(sheet.getByRole('button', { pressed: true })).not.toHaveCount(0);
	return sheet;
}

/** The editor that „Standbild“ and the pencil beside a still open (spec 3). */
export const stillEditor = (page: Page) => page.getByRole('dialog', { name: 'Standbild', exact: true });

/** „Übernehmen“ in it: the still goes into the report, or a message says why not. */
export async function accept(page: Page): Promise<void> {
	await stillEditor(page).getByRole('button', { name: 'Übernehmen' }).click();
	await expect(stillEditor(page)).toBeHidden();
	await settled(page);
}

type Chosen = string | { name: string; mimeType: string; buffer: Buffer };

/** Chooses a video in the open sheet „Neuer Report“. */
export async function chooseVideo(page: Page, file: Chosen = VIDEOS.quer): Promise<void> {
	const chooser = page.waitForEvent('filechooser');
	await page.getByRole('dialog', { name: 'Neuer Report' }).getByRole('button', { name: 'Video wählen', exact: true }).click();
	await (await chooser).setFiles(file);
}

/** A report is open in „Bewerten“. */
export const inRating = (page: Page) => expect(page).toHaveURL(/\/report\/bewerten#[\w-]+$/);

/** The discipline used last, as a report before would have left it (spec 4.3). */
export function rememberDiscipline(page: Page, disziplin = 'Ski'): Promise<void> {
	return page.evaluate(async (disziplin) => {
		const db = await window.__coachreport.db();
		await new Promise<void>((resolve, reject) => {
			const tx = db.transaction('einstellungen', 'readwrite');
			tx.objectStore('einstellungen').put(disziplin, 'disziplin');
			tx.oncomplete = () => resolve();
			tx.onabort = () => reject(tx.error);
		});
	}, disziplin);
}

function lastDiscipline(page: Page): Promise<string | undefined> {
	return page.evaluate(async () => {
		const request = (await window.__coachreport.db()).transaction('einstellungen').objectStore('einstellungen').get('disziplin');
		return new Promise((resolve, reject) => {
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	});
}

/** A browser that offers no installing: the Chromium of the tests brings `navigator.install()` (Chrome 158+). */
export async function withoutWebInstall(page: Page): Promise<void> {
	await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'install', { configurable: true, value: undefined }));
}

/** The browser says no to persistent storage (spec 4.7). */
export async function persistNo(page: Page): Promise<void> {
	await page.addInitScript(() => Object.defineProperty(StorageManager.prototype, 'persist', { configurable: true, value: async () => false }));
}

/**
 * The test build is a test instance and has no feedback (spec 12.2); the hook `feedback` switches it on. The service
 * is a placeholder address that `page.route` answers, nothing goes to a real endpoint.
 */
export const FEEDBACK_SERVICE = 'https://feedback.example.invalid/rest/v1/feedback';
export async function withFeedback(page: Page): Promise<void> {
	await page.addInitScript((url) => {
		const hooks = JSON.parse(sessionStorage.getItem('coachreport-test-hooks') ?? '{}');
		hooks.feedback = { url, key: 'probe-key', ziel: 'probe_schema' };
		sessionStorage.setItem('coachreport-test-hooks', JSON.stringify(hooks));
	}, FEEDBACK_SERVICE);
}

/** Writes `size` zero bytes to an OPFS path, creating folders on the way. Test-side only. */
export function writeOpfs(page: Page, path: string, size: number): Promise<void> {
	return page.evaluate(
		async ({ path, size }) => {
			const parts = path.split('/');
			const name = parts.pop()!;
			let dir = await navigator.storage.getDirectory();
			for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
			const writable = await (await dir.getFileHandle(name, { create: true })).createWritable();
			await writable.write(new Uint8Array(size));
			await writable.close();
		},
		{ path, size }
	);
}

/** True if a file or folder exists at the OPFS path. */
export function opfsExists(page: Page, path: string): Promise<boolean> {
	return page.evaluate(async (path) => {
		const parts = path.split('/');
		const name = parts.pop()!;
		try {
			let dir = await navigator.storage.getDirectory();
			for (const part of parts) dir = await dir.getDirectoryHandle(part);
			for await (const key of dir.keys()) if (key === name) return true;
			return false;
		} catch (error) {
			if (error instanceof DOMException && error.name === 'NotFoundError') return false;
			throw error;
		}
	}, path);
}

/**
 * Keeps a sync access handle open on an OPFS file in a separate worker, like the old worker after a
 * reload does (spec 4.9). Deleting the file then fails with NoModificationAllowedError.
 */
export function holdOpfsHandle(page: Page, path: string): Promise<void> {
	return page.evaluate(async (path) => {
		const code = `
			let handle;
			onmessage = async (e) => {
				if (e.data === 'close') { handle.close(); postMessage('closed'); return; }
				const parts = e.data.split('/');
				const name = parts.pop();
				let dir = await navigator.storage.getDirectory();
				for (const part of parts) dir = await dir.getDirectoryHandle(part);
				handle = await (await dir.getFileHandle(name)).createSyncAccessHandle();
				postMessage('held');
			};`;
		const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
		window.__coachreport.scratch.holder = worker;
		await new Promise((resolve) => {
			worker.onmessage = resolve;
			worker.postMessage(path);
		});
	}, path);
}

export function releaseOpfsHandle(page: Page): Promise<void> {
	return page.evaluate(async () => {
		const worker = window.__coachreport.scratch.holder as Worker;
		await new Promise((resolve) => {
			worker.onmessage = resolve;
			worker.postMessage('close');
		});
		worker.terminate();
	});
}

/** The ID of the report `seedReport` stores without another one. */
export const REPORT_ID = '5c2d9e1f-3a4b-4c5d-8e6f-7a8b9c0d1e2f';
export const VIDEOS = { quer: 'tests/fixtures/quer-2s.mp4', hoch: 'tests/fixtures/hoch-2s.mp4' };

export type Seed = {
	/** The report ID, `REPORT_ID` without one. */
	id?: string;
	/** A video copied into the device storage and entered in the report (2 s). */
	video?: keyof typeof VIDEOS;
	/** The report knows a video, but the device has none (spec 6.3 „Video fehlt“). */
	fehlt?: boolean;
	over?: Partial<ReportData>;
	/** `n` stills of a feature at `zeit` seconds. */
	stills?: { merkmal: string; zeit?: number; n?: number }[];
};

/** Stores a report with the instance catalog, discipline Ski and every Ski feature chosen, then `over`. */
export async function seedReport(page: Page, s: Seed = {}): Promise<void> {
	const base64 = s.video ? readFileSync(VIDEOS[s.video]).toString('base64') : null;
	await page.evaluate(
		async ({ id, s, base64 }) => {
			const c = window.__coachreport;
			const db = await c.db();
			const katalog = structuredClone(c.catalog);
			const auswahl = katalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => m.id);
			const video = s.fehlt ? { dateiname: 'IMG_2038.MOV', groesse: 5000, dauer: 34 } : null;
			const record = { ...c.testRecord(id, { katalog, disziplin: 'Ski' }), fahrerin: 'Mara K.', fahraufgabe: 'Kurzschwung im Steilhang', auswahl, video, ...s.over };
			await c.createIfAbsent(db, record, []);
			let n = 0;
			for (const still of s.stills ?? []) {
				for (let i = 0; i < (still.n ?? 1); i++) {
					const jpeg = new Blob([new Uint8Array(100)], { type: 'image/jpeg' });
					await c.addStill(db, { reportKennung: id, kennung: `s${n++}`, merkmal: still.merkmal, zeit: still.zeit ?? 1, breite: 16, hoehe: 9, jpeg });
				}
			}
			if (!base64) return;
			const file = new File([Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0))], `${s.video}-2s.mp4`, { type: 'video/mp4' });
			const probe = await c.probeVideo(file);
			if (!probe.ok) throw new Error('probe ' + probe.grund);
			const name = await c.writeVideo(id, file, () => {}, new AbortController().signal);
			await c.setVideoRef(db, id, name, { dateiname: file.name, groesse: file.size, dauer: probe.dauer });
		},
		{ id: s.id ?? REPORT_ID, s, base64 }
	);
}

/** Every stored report. */
export function allReports(page: Page): Promise<ReportRecord[]> {
	return page.evaluate(async () => window.__coachreport.listReports(await window.__coachreport.db()));
}

/**
 * A report file of the report `seedReport` stores, written by the app itself, then `over`; `format` overrides the
 * number of its format.
 */
export function reportFileText(page: Page, over: Partial<ReportData> = {}, format?: number): Promise<string> {
	return page.evaluate(
		async ({ id, over, format }) => {
			const c = window.__coachreport;
			const katalog = structuredClone(c.catalog);
			const auswahl = katalog.merkmale.filter((m) => m.fassungen.Ski?.fassung).map((m) => m.id);
			const record = { ...c.testRecord(id, { katalog, disziplin: 'Ski' }), fahrerin: 'Mara K.', auswahl, bewertungen: [], rangfolge: [], ...over };
			const text = await (await c.createReportFile(record, [], new Date())).text();
			return format === undefined ? text : JSON.stringify({ ...JSON.parse(text), format });
		},
		{ id: REPORT_ID, over, format }
	);
}

export type DroppedFile = { name: string; type: string; body: string | Buffer };

export const fileAt = (path: string, type = 'video/mp4'): DroppedFile => ({ name: basename(path), type, body: readFileSync(path) });

/**
 * Drags the files over the window with synthetic events: dragenter and dragover on the body, then the drop unless
 * `hover`. Resolves with whether the app cancelled the drop, so the browser does not open the file.
 */
export function dragFiles(page: Page, files: DroppedFile[], hover = false): Promise<boolean> {
	const payload = files.map((f) => ({ name: f.name, type: f.type, base64: Buffer.from(f.body).toString('base64') }));
	return page.evaluate(
		({ payload, hover }) => {
			const dt = new DataTransfer();
			for (const f of payload) dt.items.add(new File([Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0))], f.name, { type: f.type }));
			const fire = (type: string) => {
				const event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt });
				document.body.dispatchEvent(event);
				return event.defaultPrevented;
			};
			fire('dragenter');
			fire('dragover');
			return hover ? false : fire('drop');
		},
		{ payload, hover }
	);
}

export const dropFile = (page: Page, file: DroppedFile): Promise<boolean> => dragFiles(page, [file]);

/** From now on reading a file takes `ms` longer, so the check of a report file does. */
export function slowFileCheck(page: Page, ms: number): Promise<void> {
	return page.evaluate((ms) => {
		const read = Blob.prototype.text;
		Blob.prototype.text = async function () {
			await new Promise((resolve) => setTimeout(resolve, ms));
			return read.call(this);
		};
	}, ms);
}

/** The next `times` requests for the lock of a report throw. */
export function refuseReportLocks(page: Page, times = 1): Promise<void> {
	return page.evaluate((times) => {
		const { request } = LockManager.prototype;
		Object.defineProperty(LockManager.prototype, 'request', {
			configurable: true,
			value(this: LockManager, name: string, ...rest: unknown[]) {
				if (name.startsWith('report:') && times-- > 0) throw new Error('lock refused');
				return Reflect.apply(request, this, [name, ...rest]);
			}
		});
	}, times);
}

/** For `ms` no report can be opened to change it: that needs the preferences, and a transaction holds them so long. */
export function slowSession(page: Page, ms: number): Promise<void> {
	return page.evaluate(async (ms) => {
		const store = (await window.__coachreport.db()).transaction('einstellungen', 'readwrite').objectStore('einstellungen');
		const end = performance.now() + ms;
		const hold = () => {
			if (performance.now() < end) store.get('').onsuccess = hold;
		};
		hold();
	}, ms);
}

/** For `ms` no report can be written or read: a transaction holds them so long. */
export function holdReports(page: Page, ms: number): Promise<void> {
	return page.evaluate(async (ms) => {
		const store = (await window.__coachreport.db()).transaction('reports', 'readwrite').objectStore('reports');
		const end = performance.now() + ms;
		const hold = () => {
			if (performance.now() < end) store.get('').onsuccess = hold;
		};
		hold();
	}, ms);
}

/** From now on every video of the page takes `ms` longer until it shows a picture. */
export function slowVideoCheck(page: Page, ms: number): Promise<void> {
	return page.evaluate((ms) => {
		const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
		Object.defineProperty(HTMLMediaElement.prototype, 'src', {
			...src,
			set(this: HTMLMediaElement, value: string) {
				setTimeout(() => src.set!.call(this, value), ms);
			}
		});
	}, ms);
}

/** From the next page on the video on the stage gets its file `ms` later. Svelte sets the attribute, not the property. */
export function slowVideo(page: Page, ms: number): Promise<unknown> {
	return page.addInitScript((ms) => {
		const { setAttribute } = Element.prototype;
		HTMLVideoElement.prototype.setAttribute = function (name, value) {
			if (name === 'src') setTimeout(() => setAttribute.call(this, name, value), ms);
			else setAttribute.call(this, name, value);
		};
	}, ms);
}

/** The next `times` checks of a video take `ms` longer, the ones after that no longer than usual. */
export function slowVideoChecks(page: Page, times: number, ms: number): Promise<void> {
	return page.evaluate(
		({ times, ms }) => {
			const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
			Object.defineProperty(HTMLMediaElement.prototype, 'src', {
				...src,
				set(this: HTMLMediaElement, value: string) {
					if (times-- > 0) setTimeout(() => src.set!.call(this, value), ms);
					else src.set!.call(this, value);
				}
			});
		},
		{ times, ms }
	);
}

/**
 * From now on a copy of a video fails with this error, unless told otherwise as on a full storage; with `false` it works
 * again. `copies()` in the page counts the copies begun since the first call.
 */
export function refuseCopies(page: Page, refuse: string | false = 'QuotaExceededError'): Promise<void> {
	return page.evaluate((refuse) => {
		const w = window as unknown as { refuse?: string | false; copies?: () => number };
		w.refuse = refuse;
		if (w.copies) return;
		let begun = 0;
		w.copies = () => begun;
		const { postMessage } = Worker.prototype;
		Worker.prototype.postMessage = function (this: Worker, message: { type: string }, ...rest: []) {
			if (message.type === 'write') {
				begun++;
				if (w.refuse) throw new DOMException('Simulated', w.refuse);
			}
			return postMessage.call(this, message, ...rest);
		};
	}, refuse);
}

/** From now on the page cannot read a stored video: `NotFoundError` as if it were gone, `UnknownError` though it is there. */
export function failReads(page: Page, error: 'NotFoundError' | 'UnknownError'): Promise<void> {
	return page.evaluate((error) => {
		FileSystemFileHandle.prototype.getFile = () => Promise.reject(new DOMException('Simulated', error));
	}, error);
}

/** The band of the states of a report above the header (spec 2, 11.1). */
export const band = (page: Page): Locator => page.getByTestId('band');

/** Shows or takes back the band „Änderungen werden nicht gespeichert.“, on every page. */
export const storageFull = (page: Page, full = true): Promise<void> => page.evaluate((full) => void (window.__coachreport.saveState.full = full), full);

/** What leads to a station on the PC, a link in the header, or to a half of one on the phone, a tab (spec 2, 6.2). */
export const tab = (page: Page, name: string): Locator => page.getByRole('banner').getByRole('link', { name }).or(page.getByRole('tab', { name }));

const STATIONS = { fahrt: 'Fahrt', bewerten: 'Bewerten', fazit: 'Fazit', teilen: 'Teilen' };

/** Stores the report and opens one of its stations (spec 2, 6.1), with its video ready to play. */
export async function openStation(page: Page, station: keyof typeof STATIONS, seed: Seed = {}): Promise<void> {
	await openApp(page);
	await seedReport(page, seed);
	await openApp(page, `/report/${station}#${seed.id ?? REPORT_ID}`);
	await expect(page.getByRole('heading', { name: STATIONS[station], exact: true, level: 1 })).toBeVisible();
	if (seed.video) await videoReady(page);
}

/**
 * Opens the content sheet of the open report from its header (spec 2, 8.1), on the phone the whole of it, on the PC
 * the name, and gives it back.
 */
export async function openContent(page: Page): Promise<Locator> {
	await page.getByRole('banner').getByRole('button', { name: /Inhalt des Reports öffnen$/ }).click();
	const sheet = page.getByRole('dialog', { name: /^Report (von|ohne)/ });
	// Still in sight is not open: a sheet that closes slides out.
	await expect(sheet).toHaveAttribute('open');
	return sheet;
}

/** The video knows its size and length. */
export async function videoReady(page: Page): Promise<void> {
	await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 1);
}

/**
 * Taps `count` times at one place, `ms` apart. The events carry that time themselves: on a slow machine a double tap
 * would otherwise fall apart into single ones. As on some phones, the mouse here counts none of them as a double click,
 * unless told so with `counted`.
 */
export async function multiTap(page: Page, x: number, y: number, ms: number, { finger = false, count = 2, counted = false } = {}): Promise<void> {
	const cdp = await page.context().newCDPSession(page);
	const start = Date.now();
	for (let i = 0; i < count; i++) {
		if (i) await page.waitForTimeout(ms);
		const timestamp = (start + i * ms) / 1000;
		if (finger) {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp });
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp });
		} else {
			const clickCount = counted ? i + 1 : 1;
			await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount, timestamp });
			await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount, timestamp });
		}
	}
	await cdp.detach();
}

/** The report `seedReport` stores, as it is now. */
export function stored(page: Page, id = REPORT_ID): Promise<ReportRecord> {
	return page.evaluate(async (id) => (await window.__coachreport.getReport(await window.__coachreport.db(), id))!, id);
}
