import { expect, test } from '@playwright/test';
import { holdOpfsHandle, openApp, opfsExists, releaseOpfsHandle, writeOpfs } from './helpers.ts';

test('a rest in OPFS is deleted at start, also when the first attempt fails', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'reports/r1/rest.mp4', 1000);
	await page.evaluate(() => (window.__coachreport.hooks.failNextDelete = true));
	await page.reload();
	await expect.poll(() => opfsExists(page, 'reports/r1/rest.mp4')).toBe(false);
	// The simulated failure was really hit, and the folder of the missing report is gone as well.
	expect(await page.evaluate(() => window.__coachreport.hooks.failNextDelete)).toBe(false);
	await expect.poll(() => opfsExists(page, 'reports/r1')).toBe(false);
});

test('a file outside reports/ survives cleanup', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'fremd.bin', 10);
	await writeOpfs(page, 'reports/r1/rest.mp4', 10);
	await page.reload();
	await expect.poll(() => opfsExists(page, 'reports/r1/rest.mp4')).toBe(false);
	expect(await opfsExists(page, 'fremd.bin')).toBe(true);
});

test('a copy that finishes between detection and deletion stays', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);

	// Window A: report r1, copy lock held by the window, the copy pauses after 1000 of 5000 bytes.
	await a.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1'), []);
		const lock = await c.holdLock(c.copyLock('r1'));
		c.hooks.pauseCopyAt = 1000;
		const file = new File([new Uint8Array(5000)], 'IMG_1.MOV');
		c.scratch.copy = c.writeVideo('r1', file, () => {}, new AbortController().signal).then(async (name) => {
			await c.setVideoRef(db, 'r1', name, { dateiname: file.name, groesse: file.size, dauer: 2 });
			lock!.release();
			return name;
		});
	});
	await a.waitForFunction(() => window.__coachreport.copyPaused());

	// Window B: cleanup sees the half file as a rest and stops right before deleting it.
	await b.evaluate(() => {
		const c = window.__coachreport;
		c.scratch.reached = false;
		c.hooks.beforeCleanupDelete = () => {
			c.scratch.reached = true;
			return new Promise<void>((resolve) => (c.scratch.go = resolve));
		};
		c.scratch.run = c.db().then((db) => c.cleanup(db));
	});
	await b.waitForFunction(() => window.__coachreport.scratch.reached === true);

	// A finishes the copy and sets the reference; then B goes on.
	const name = await a.evaluate(() => {
		window.__coachreport.releaseCopy();
		return window.__coachreport.scratch.copy as Promise<string>;
	});
	await b.evaluate(async () => {
		const c = window.__coachreport;
		(c.scratch.go as () => void)();
		await c.scratch.run;
	});

	expect(await opfsExists(b, `reports/r1/${name}`)).toBe(true);
	const ref = await b.evaluate(async () => {
		const c = window.__coachreport;
		return (await c.getReport(await c.db(), 'r1'))?.videoVerweis;
	});
	expect(ref).toBe(name);
	const size = await b.evaluate(async (name) => (await window.__coachreport.getVideo('r1', name))?.size, name);
	expect(size).toBe(5000);
});

test('a full cleanup run leaves a paused copy alone, and the finished file stays', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);

	// Window A holds the copy lock; its copy pauses after 1000 of 5000 bytes.
	await a.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1'), []);
		const lock = await c.holdLock(c.copyLock('r1'));
		c.hooks.pauseCopyAt = 1000;
		const file = new File([new Uint8Array(5000)], 'IMG_1.MOV');
		c.scratch.copy = c.writeVideo('r1', file, () => {}, new AbortController().signal).then(async (name) => {
			await c.setVideoRef(db, 'r1', name, { dateiname: file.name, groesse: file.size, dauer: 2 });
			lock!.release();
			return name;
		});
	});
	await a.waitForFunction(() => window.__coachreport.copyPaused());
	const half = await a.evaluate(async () => (await window.__coachreport.listEntries()).find((e) => e.reportId === 'r1' && e.name)!.name!);

	// Window B runs a whole cleanup while the copy stays paused: the half file is left, the run ends.
	await b.evaluate(async () => {
		const c = window.__coachreport;
		await c.cleanup(await c.db(), { retryDelays: [20, 40] });
	});
	expect(await a.evaluate(() => window.__coachreport.copyPaused())).toBe(true);
	expect(await opfsExists(b, `reports/r1/${half}`)).toBe(true);

	// The copy goes on and finishes; another cleanup keeps the file, which is now the report's video.
	const name = await a.evaluate(() => {
		window.__coachreport.releaseCopy();
		return window.__coachreport.scratch.copy as Promise<string>;
	});
	expect(name).toBe(half);
	await b.evaluate(async () => {
		const c = window.__coachreport;
		await c.cleanup(await c.db());
	});
	expect(await opfsExists(b, `reports/r1/${name}`)).toBe(true);
	const size = await b.evaluate(async (name) => (await window.__coachreport.getVideo('r1', name))?.size, name);
	expect(size).toBe(5000);
});

test('missing file resets the reference only under the report lock', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	const video = { dateiname: 'IMG_1.MOV', groesse: 5000, dauer: 2 };

	await a.evaluate(async (video) => {
		const c = window.__coachreport;
		await c.createIfAbsent(await c.db(), c.testRecord('r1', { videoVerweis: 'weg.mov', video }), []);
		c.scratch.lock = await c.holdLock(c.reportLock('r1'));
	}, video);

	const read = () =>
		b.evaluate(async () => {
			const c = window.__coachreport;
			const db = await c.db();
			await c.cleanup(db);
			const r = await c.getReport(db, 'r1');
			return { verweis: r?.videoVerweis, video: r?.video };
		});

	// A holds the report lock: B leaves the reference until the next cleanup.
	expect(await read()).toEqual({ verweis: 'weg.mov', video });

	await a.evaluate(() => (window.__coachreport.scratch.lock as { release(): void }).release());
	// Free lock: the reference goes, the video info stays for "Video fehlt: name, duration".
	expect(await read()).toEqual({ verweis: null, video });
});

test('a delete blocked by an open handle is retried, then left for the next run', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'reports/r1/rest.mp4', 1000);
	await holdOpfsHandle(page, 'reports/r1/rest.mp4');

	const run = () =>
		page.evaluate(async () => {
			const c = window.__coachreport;
			await c.cleanup(await c.db(), { retryDelays: [20, 40, 80] });
		});
	await run();
	expect(await opfsExists(page, 'reports/r1/rest.mp4')).toBe(true);

	await releaseOpfsHandle(page);
	await run();
	expect(await opfsExists(page, 'reports/r1/rest.mp4')).toBe(false);
	expect(await opfsExists(page, 'reports/r1')).toBe(false);
});

test('a handle released between two attempts of one run: that run deletes the file', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'reports/r1/rest.mp4', 1000);
	await holdOpfsHandle(page, 'reports/r1/rest.mp4');

	const calls = await page.evaluate(async () => {
		const c = window.__coachreport;
		let calls = 0;
		// Called before every delete attempt. The first one (the file) fails on the open handle; the
		// handle goes before the second, so only a retry within this run can delete the file.
		c.hooks.beforeCleanupDelete = async () => {
			if (++calls !== 2) return;
			const worker = c.scratch.holder as Worker;
			await new Promise((resolve) => {
				worker.onmessage = resolve;
				worker.postMessage('close');
			});
			worker.terminate();
		};
		try {
			await c.cleanup(await c.db(), { retryDelays: [20, 40, 80] });
		} finally {
			c.hooks.beforeCleanupDelete = undefined;
		}
		return calls;
	});
	expect(calls).toBeGreaterThan(2);
	expect(await opfsExists(page, 'reports/r1/rest.mp4')).toBe(false);
	expect(await opfsExists(page, 'reports/r1')).toBe(false);
});

test('an aborted cleanup returns at once from a long retry pause', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'reports/r1/rest.mp4', 1000);
	await holdOpfsHandle(page, 'reports/r1/rest.mp4');

	const { waited, attempts } = await page.evaluate(async () => {
		const c = window.__coachreport;
		const stop = new AbortController();
		let attempts = 0;
		c.hooks.beforeCleanupDelete = async () => {
			attempts++;
		};
		try {
			const run = c.cleanup(await c.db(), { retryDelays: [60_000], signal: stop.signal });
			// Both first attempts (file, then its folder) failed; the run now waits 60 s.
			while (attempts < 2) await new Promise((r) => setTimeout(r, 10));
			await new Promise((r) => setTimeout(r, 100));
			const start = performance.now();
			stop.abort();
			await run;
			return { waited: performance.now() - start, attempts };
		} finally {
			c.hooks.beforeCleanupDelete = undefined;
		}
	});
	expect(waited).toBeLessThan(1000);
	// No delete was tried after the abort.
	expect(attempts).toBe(2);
	expect(await opfsExists(page, 'reports/r1/rest.mp4')).toBe(true);
	await releaseOpfsHandle(page);
});

test('the startup cleanup gives way to a new schema version in another window', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	await writeOpfs(a, 'reports/r1/rest.mp4', 1000);
	// B keeps the file open, so A's startup cleanup after the reload waits between its retries.
	await holdOpfsHandle(b, 'reports/r1/rest.mp4');

	await a.reload();
	await a.waitForFunction(() => window.__coachreport !== undefined);
	// The first attempt failed and the cleanup pauses (500 ms, then 2 s, ...): still not started.
	await a.waitForTimeout(1000);
	expect(await a.evaluate(() => Promise.race([window.__coachreport.started.then(() => 'fertig'), 'laeuft']))).toBe('laeuft');

	// B lifts the schema: A closes its connection instead of blocking the upgrade for the retries.
	const upgradeMs = await b.evaluate(async () => {
		const start = performance.now();
		await new Promise<void>((resolve, reject) => {
			const req = indexedDB.open('coachreport', 2);
			req.onsuccess = () => {
				req.result.close();
				resolve();
			};
			req.onerror = () => reject(req.error);
		});
		return performance.now() - start;
	});
	expect(upgradeMs).toBeLessThan(2000);
	expect(await a.evaluate(() => window.__coachreport.started)).toEqual({ status: 'ok' });
	await releaseOpfsHandle(b);
});

test('a referenced video and its folder stay', async ({ page }) => {
	await openApp(page);
	await writeOpfs(page, 'reports/r1/gilt.mov', 100);
	await writeOpfs(page, 'reports/r1/alt.mov', 100);
	await page.evaluate(async () => {
		const c = window.__coachreport;
		const db = await c.db();
		await c.createIfAbsent(db, c.testRecord('r1', { videoVerweis: 'gilt.mov' }), []);
		await c.cleanup(db);
	});
	expect(await opfsExists(page, 'reports/r1/gilt.mov')).toBe(true);
	expect(await opfsExists(page, 'reports/r1/alt.mov')).toBe(false);
});

test('writeVideo stores all bytes, and an abort removes the started file', async ({ page }) => {
	await openApp(page);
	const stored = await page.evaluate(async () => {
		const c = window.__coachreport;
		const progress: number[] = [];
		const file = new File([new Uint8Array(3000).fill(7)], 'clip.MP4');
		const name = await c.writeVideo('r1', file, (p) => progress.push(p), new AbortController().signal);
		const back = await c.getVideo('r1', name);
		const bytes = new Uint8Array(await back!.arrayBuffer());
		return { name, size: back!.size, allSeven: bytes.every((b) => b === 7), last: progress.at(-1) };
	});
	expect(stored.name).toMatch(/^[0-9a-f-]{36}\.mp4$/);
	expect(stored).toMatchObject({ size: 3000, allSeven: true, last: 1 });

	await page.evaluate(() => {
		const c = window.__coachreport;
		c.hooks.pauseCopyAt = 1000;
		const ctrl = new AbortController();
		c.scratch.ctrl = ctrl;
		c.scratch.copy = c
			.writeVideo('r2', new File([new Uint8Array(5000)], 'b.mov'), () => {}, ctrl.signal)
			.then(() => 'fertig', (e: DOMException) => e.name);
	});
	await page.waitForFunction(() => window.__coachreport.copyPaused());
	expect(await opfsExists(page, 'reports/r2')).toBe(true);
	const outcome = await page.evaluate(() => {
		(window.__coachreport.scratch.ctrl as AbortController).abort();
		return window.__coachreport.scratch.copy as Promise<string>;
	});
	expect(outcome).toBe('AbortError');
	const left = await page.evaluate(async () => (await window.__coachreport.listEntries()).filter((e) => e.reportId === 'r2' && e.name));
	expect(left).toEqual([]);
});

test('reports-geaendert reaches the other window', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	await b.evaluate(() => {
		const c = window.__coachreport;
		c.scratch.got = new Promise((resolve) => c.onBroadcast(resolve));
	});
	await a.evaluate(() => window.__coachreport.broadcast({ kind: 'reports-geaendert' }));
	expect(await b.evaluate(() => window.__coachreport.scratch.got)).toEqual({ kind: 'reports-geaendert' });
});
