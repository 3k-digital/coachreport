import { expect, test } from '@playwright/test';

test('test build serves the start page', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});
