import { defineConfig, devices } from '@playwright/test';
import { FIRST_PORT, PREVIEW_PORT } from './tests/e2e/ports.ts';

export default defineConfig({
	testDir: 'tests/e2e',
	outputDir: 'test-results',
	// Builds dist/ and the two builds of versions.spec.ts before the servers start.
	globalSetup: './tests/e2e/global-setup.ts',
	// The service worker stays out of every spec except versions.spec.ts, which allows it: it would answer
	// requests that a spec routes or counts in the page.
	use: { baseURL: `http://localhost:${PREVIEW_PORT}`, serviceWorkers: 'block' },
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
			// Project web servers start after the global setup, so they find the builds.
			webServer: [
				{ command: `bun run preview --port ${PREVIEW_PORT} --strictPort`, url: `http://localhost:${PREVIEW_PORT}`, reuseExistingServer: false },
				{ command: 'bun tests/e2e/server.ts', url: `http://localhost:${FIRST_PORT}/__wurzel/a`, reuseExistingServer: false }
			]
		}
	]
});
