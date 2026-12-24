import { expect, test } from '@playwright/test';
import { openApp, opfsExists } from './helpers.ts';

test('startup probe passes and leaves nothing in OPFS', async ({ page }) => {
	expect(await openApp(page)).toEqual({ status: 'ok' });
	expect(await page.evaluate(() => window.__coachreport.checkStartup())).toEqual({ status: 'ok' });
	expect(await opfsExists(page, 'reports/.startprobe')).toBe(false);
	const keys = await page.evaluate(async () => {
		const db = await window.__coachreport.db();
		return new Promise<IDBValidKey[]>((resolve) => {
			const req = db.transaction('einstellungen').objectStore('einstellungen').getAllKeys();
			req.onsuccess = () => resolve(req.result);
		});
	});
	expect(keys).toEqual([]);
});

test('two windows probing at the same time both pass', async ({ context }) => {
	const a = await context.newPage();
	const b = await context.newPage();
	await openApp(a);
	await openApp(b);
	const results = await Promise.all(
		[a, b].map((p) => p.evaluate(() => Promise.all([1, 2, 3].map(() => window.__coachreport.checkStartup()))))
	);
	expect(results.flat()).toEqual(Array(6).fill({ status: 'ok' }));
	expect(await opfsExists(a, 'reports/.startprobe')).toBe(false);
});
