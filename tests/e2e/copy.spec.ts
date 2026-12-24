import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { openApp, opfsCount, opfsExists, setQuota } from './helpers.ts';

// Spec 5.2, 5.3, 4.5, 4.8 and 4.9: copying a video in the background and replacing it, under the copy lock.
// Spec 18: „Die App startet in einem zweiten Fenster …“, „Das Ersetzen bricht mitten in der Kopie ab …“,
// „Ein Report wird nach dem Wechsel auf ein kürzeres Video weitergegeben …“, „Zwei Fenster, im ersten läuft eine Kopie …“.

/** A UUID, so the report can go into a report file. */
const ID = '0b6c3c1e-5d2a-4f7e-9a1b-2c3d4e5f6a7b';
const OLD = { dateiname: 'ALT.MOV', groesse: 2000, dauer: 3 };
const NEW = { dateiname: 'NEU.MOV', groesse: 5000, dauer: 3.2 };

/** The report ID; with `video` it points to a copied old video. Resolves with that file name (or null). */
function report(page: Page, video: boolean): Promise<string | null> {
	return page.evaluate(
		async ({ id, video, info }) => {
			const c = window.__coachreport;
			const db = await c.db();
			const record = c.testRecord(id);
			record.katalog.quelle = 'https://example.org/quelle'; // the fixture's source is no link; a report file needs one
			await c.createIfAbsent(db, record, []);
			if (!video) return null;
			const name = await c.writeVideo(id, new File([new Uint8Array(info.groesse)], info.dateiname), () => {}, new AbortController().signal);
			await c.setVideoRef(db, id, name, info);
			return name;
		},
		{ id: ID, video, info: OLD }
	);
}

/** Starts a copy of `size` zero bytes as `scratch.job`; with `pauseAt` it waits there. */
async function startCopy(page: Page, opts: { size?: number; pauseAt?: number; id?: string } = {}): Promise<void> {
	await page.evaluate(
		async ({ size, pauseAt, id, info }) => {
			const c = window.__coachreport;
			if (pauseAt !== undefined) c.hooks.pauseCopyAt = pauseAt;
			const file = new File([new Uint8Array(size)], info.dateiname);
			c.scratch.job = c.startCopy(await c.db(), id, file, { ...info, groesse: size });
		},
		{ size: opts.size ?? NEW.groesse, pauseAt: opts.pauseAt, id: opts.id ?? ID, info: NEW }
	);
	if (opts.pauseAt !== undefined) await page.waitForFunction(() => window.__coachreport.copyPaused());
}

type Job = { progress: number; result: Promise<string>; abort(): Promise<void> };

const result = (page: Page) => page.evaluate(() => (window.__coachreport.scratch.job as Job).result);
const progress = (page: Page) => page.evaluate(() => (window.__coachreport.scratch.job as Job).progress);

const state = (page: Page) =>
	page.evaluate(async (id) => {
		const c = window.__coachreport;
		const r = await c.getReport(await c.db(), id);
		return { verweis: r ? r.videoVerweis : 'kein Report', video: r?.video ?? null };
	}, ID);

const copyHeld = (page: Page) => page.evaluate((id) => window.__coachreport.isHeld(window.__coachreport.copyLock(id)), ID);
const folder = `reports/${ID}`;

test('a copy holds the copy lock, enters the reference only when complete and frees the lock', async ({ page }) => {
	await openApp(page);
	await report(page, false);
	await startCopy(page, { pauseAt: 1000 });

	expect(await copyHeld(page)).toBe(true);
	expect(await progress(page)).toBeCloseTo(0.2);
	expect((await state(page)).verweis).toBeNull();

	await page.evaluate(() => window.__coachreport.releaseCopy());
	expect(await result(page)).toBe('gespeichert');
	const after = await state(page);
	expect(after.video).toEqual(NEW);
	expect(await opfsExists(page, `${folder}/${after.verweis}`)).toBe(true);
	expect(await progress(page)).toBe(1);
	expect(await copyHeld(page)).toBe(false);
});

test('replacing deletes the old video only after the new one is entered', async ({ page }) => {
	await openApp(page);
	const old = await report(page, true);
	await startCopy(page, { pauseAt: 1000 });
	// Room for both during the copy (spec 5.3).
	expect(await opfsCount(page, folder)).toBe(2);
	expect((await state(page)).verweis).toBe(old);

	await page.evaluate(() => window.__coachreport.releaseCopy());
	expect(await result(page)).toBe('gespeichert');
	const after = await state(page);
	expect(after.verweis).not.toBe(old);
	expect(after.video).toEqual(NEW);
	expect(await opfsExists(page, `${folder}/${old}`)).toBe(false);
	expect(await opfsCount(page, folder)).toBe(1);
});

test('replacing aborts in the middle of the copy: the old video stays', async ({ page }) => {
	await openApp(page);
	const old = await report(page, true);
	await startCopy(page, { pauseAt: 1000 });

	// abort() resolves only after this window has let go of the copy lock (removeVideo takes it next).
	const heldAfterAbort = await page.evaluate(async (id) => {
		const c = window.__coachreport;
		await (c.scratch.job as Job).abort();
		return c.isHeld(c.copyLock(id));
	}, ID);
	expect(heldAfterAbort).toBe(false);
	expect(await result(page)).toBe('abgebrochen');
	expect(await state(page)).toEqual({ verweis: old, video: OLD });
	await expect.poll(() => opfsCount(page, folder)).toBe(1);
	expect(await opfsExists(page, `${folder}/${old}`)).toBe(true);
});

test('a copy of this window is aborted by remove video, which then gets the copy lock', async ({ page }) => {
	await openApp(page);
	const old = await report(page, true);
	await startCopy(page, { pauseAt: 1000 });

	const removed = await page.evaluate(async (id) => {
		const c = window.__coachreport;
		const job = c.scratch.job as Job;
		return c.removeVideo(await c.db(), id, () => job.abort());
	}, ID);
	expect(removed).toBe('entfernt');
	expect(await result(page)).toBe('abgebrochen');
	expect(await state(page)).toEqual({ verweis: null, video: OLD });
	expect(await opfsExists(page, `${folder}/${old}`)).toBe(false);
	await expect.poll(() => opfsCount(page, folder)).toBe(0);
});

test('a failed copy while replacing returns to the old video', async ({ page }) => {
	await setQuota(page, 8_000_000);
	await openApp(page);
	const old = await report(page, true);
	await startCopy(page, { size: 12_000_000 });

	expect(await result(page)).toBe('zurueck-zum-alten');
	expect(await state(page)).toEqual({ verweis: old, video: OLD });
	await expect.poll(() => opfsCount(page, folder)).toBe(1);
	expect(await copyHeld(page)).toBe(false);
});

test('a copy that does not fit without an old video says so, and nothing stays', async ({ page }) => {
	await setQuota(page, 8_000_000);
	await openApp(page);
	await report(page, false);
	await startCopy(page, { size: 12_000_000 });

	expect(await result(page)).toBe('voll');
	expect(await state(page)).toEqual({ verweis: null, video: null });
	await expect.poll(() => opfsCount(page, 'reports/')).toBe(0);
});

test('a copy into a report that is not stored keeps the video for the session only, and the cleanup removes the file', async ({ page }) => {
	await openApp(page);
	await startCopy(page, { id: 'entwurf' });

	expect(await result(page)).toBe('nur-sitzung');
	expect(await page.evaluate(async () => (await window.__coachreport.getReport(await window.__coachreport.db(), 'entwurf')) ?? null)).toBeNull();
	await expect.poll(() => opfsExists(page, 'reports/entwurf')).toBe(false);
});

test('app starts in a second window while the first copies: the copy survives', async ({ context }) => {
	const a = await context.newPage();
	await openApp(a);
	await report(a, false);
	await startCopy(a, { pauseAt: 1000 });

	// The startup cleanup of B finds the unfinished file and leaves it, because A holds the copy lock.
	const b = await context.newPage();
	expect(await openApp(b)).toEqual({ status: 'ok' });
	expect(await opfsCount(b, folder)).toBe(1);

	await a.evaluate(() => window.__coachreport.releaseCopy());
	expect(await result(a)).toBe('gespeichert');
	const after = await state(b);
	expect(after.video).toEqual(NEW);
	const size = await b.evaluate(async ({ id, name }) => (await window.__coachreport.getVideo(id, name!))?.size, { id: ID, name: after.verweis });
	expect(size).toBe(NEW.groesse);
});

test('two windows, first copies and stands on the overview: second can only read', async ({ context }) => {
	const a = await context.newPage();
	await openApp(a);
	const old = await report(a, true);
	await startCopy(a, { pauseAt: 1000 });
	// A stands on the overview: it holds no report lock, only the copy lock.
	expect(await a.evaluate((id) => window.__coachreport.isHeld(window.__coachreport.reportLock(id)), ID)).toBe(false);

	const b = await context.newPage();
	await openApp(b);
	const out = await b.evaluate(async (id) => {
		const c = window.__coachreport;
		const db = await c.db();
		const text = await (await c.createReportFile((await c.getReport(db, id))!, [], new Date())).text();
		const read = await c.readReportFile(new File([text], 'r.coachreport.txt'), c.decodeJpeg);
		if (!read.ok) throw new Error(read.reason);
		return {
			elsewhere: await c.copyRunningElsewhere(id),
			remove: await c.removeVideo(db, id),
			del: await c.deleteReportFully(db, id),
			replace: (await c.resolveConflict(db, read.file, 'ersetzen', (await c.getReport(db, id))!.zaehler)).status
		};
	}, ID);
	expect(out).toEqual({ elsewhere: true, remove: 'gesperrt', del: 'gesperrt', replace: 'gesperrt' });
	// The copying window itself may open and change the report.
	expect(await a.evaluate((id) => window.__coachreport.copyRunningElsewhere(id), ID)).toBe(false);
	expect(await state(b)).toEqual({ verweis: old, video: OLD });

	await a.evaluate(() => window.__coachreport.releaseCopy());
	expect(await result(a)).toBe('gespeichert');
	expect(await b.evaluate((id) => window.__coachreport.copyRunningElsewhere(id), ID)).toBe(false);
});

test('a copy lock held only for a moment, as the cleanup does while deleting a rest, is no copy elsewhere', async ({ page }) => {
	await openApp(page);
	const out = await page.evaluate(async (id) => {
		const c = window.__coachreport;
		// Taken with holdLock directly, outside this window's copies: plays the cleanup of any window.
		const blip = (await c.holdLock(c.copyLock(id)))!;
		setTimeout(() => blip.release(), 20);
		const short = await c.copyRunningElsewhere(id);
		const held = (await c.holdLock(c.copyLock(id)))!;
		const long = await c.copyRunningElsewhere(id);
		held.release();
		return { short, long };
	}, ID);
	expect(out).toEqual({ short: false, long: true });
});

test('report is shared after switching to a shorter video and loaded again', async ({ page }) => {
	await openApp(page);
	await report(page, false);
	const quer = readFileSync('tests/fixtures/quer-2s.mp4').toString('base64');
	const kurz = readFileSync('tests/fixtures/kurz-1s.mp4').toString('base64');

	const out = await page.evaluate(
		async ({ id, quer, kurz }) => {
			const c = window.__coachreport;
			const db = await c.db();
			const fileOf = (base64: string, name: string) => new File([Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0))], name, { type: 'video/mp4' });
			const copy = async (file: File) => {
				const probe = await c.probeVideo(file);
				if (!probe.ok) throw new Error('probe ' + probe.grund);
				const meta = { dateiname: file.name, groesse: file.size, dauer: probe.dauer };
				return { result: await c.startCopy(db, id, file, meta).result, dauer: probe.dauer };
			};

			const first = await copy(fileOf(quer, 'quer-2s.mp4'));
			// A still at 1.8 s from the stored video.
			const stored = (await c.getReport(db, id))!;
			const video = document.createElement('video');
			video.muted = true;
			video.width = 320;
			document.body.append(video);
			video.src = URL.createObjectURL((await c.getVideo(id, stored.videoVerweis!))!);
			await new Promise((resolve) => (video.onloadeddata = resolve));
			await c.seekSeconds(video, 1.8);
			const capture = await c.captureStill(video);
			if (!capture.ok) throw new Error(capture.grund);
			const still = capture.still;
			await c.addStill(db, { reportKennung: id, kennung: crypto.randomUUID(), merkmal: 'gb1', zeit: 1.8, breite: still.breite, hoehe: still.hoehe, jpeg: still.blob });
			video.remove();

			const second = await copy(fileOf(kurz, 'kurz-1s.mp4'));
			const replaced = (await c.getReport(db, id))!;
			const text = await (await c.createReportFile(replaced, await c.listStills(db, id), new Date())).text();
			await c.deleteReportFully(db, id);
			const read = await c.readReportFile(new File([text], 'r.coachreport.txt'), c.decodeJpeg);
			if (!read.ok) return { error: read.reason };
			const loaded = await c.importReport(db, read.file);
			const back = (await c.getReport(db, id))!;
			const stills = await c.listStills(db, id);
			return {
				first: first.result,
				second: second.result,
				mismatch: c.durationMismatch(first.dauer, second.dauer),
				loaded: loaded.status,
				video: back.video,
				verweis: back.videoVerweis,
				zeiten: stills.map((s) => s.zeit),
				jumps: c.canJumpTo(stills[0].zeit, back.video!.dauer)
			};
		},
		{ id: ID, quer, kurz }
	);

	expect(out).toMatchObject({ first: 'gespeichert', second: 'gespeichert', mismatch: true, loaded: 'angelegt', verweis: null, zeiten: [1.8], jumps: false });
	expect(out.video).toMatchObject({ dateiname: 'kurz-1s.mp4' });
	expect((out.video as { dauer: number }).dauer).toBeLessThan(1.3);
});
