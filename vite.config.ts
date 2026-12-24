import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import { prepareInstanceEnv } from './build/instance-env.ts';
import { catalogPlugin } from './build/catalog.ts';
import { licenseGuard } from './build/licenses.ts';
import { manifestPlugin } from './build/manifest.ts';
import { releaseInfo, releaseInfoPlugin } from './build/release-info.ts';
import { bundleAliases } from './build/stubs/aliases.ts';
import { configFromEnv } from './src/lib/config-env.ts';

// The PDF fonts are not npm packages; their notices come from the fonts' name tables (see NOTICE.md there).
const OFL = 'src/lib/pdf/schriften/OFL.txt';
const PDF_FONTS = [
	{ name: 'Bricolage Grotesque', version: '1.001', license: 'OFL-1.1', notice: 'Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)', textFile: OFL },
	{ name: 'Hanken Grotesk', version: '3.013', license: 'OFL-1.1', notice: 'Copyright 2021 The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk)', textFile: OFL },
	{ name: 'JetBrains Mono', version: '2.211', license: 'OFL-1.1', notice: 'Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)', textFile: OFL }
];

function gitCommit(): string {
	// The e2e setup builds two releases of one version with stand-in commits (tests/e2e/global-setup.ts).
	if (process.env.COACHREPORT_COMMIT) return process.env.COACHREPORT_COMMIT;
	try {
		return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
	} catch {
		return 'unbekannt';
	}
}

export default defineConfig(({ mode, command }) => {
	prepareInstanceEnv(mode, process.cwd(), command === 'build');
	const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
	const commit = gitCommit();
	// The values the app reads, here for the manifest and the symbols of this instance (spec 12.2, 13).
	const instance = configFromEnv(loadEnv(mode, process.cwd(), 'PUBLIC_'), pkg.version, commit);
	return {
		plugins: [
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
				},
				// Static output without a fallback: every page is prerendered. The output goes to dist/
				// because build/ holds the build scripts and adapter-static empties its target.
				adapter: adapter({ pages: 'dist', assets: 'dist' }),
				// The app registers src/service-worker.ts itself, to follow its state (src/lib/app/versions.svelte.ts).
				serviceWorker: { register: false }
			}),
			catalogPlugin(),
			licenseGuard({ extraEntries: PDF_FONTS }),
			manifestPlugin(() => instance),
			// release.json with app version, schema version and format number, read by scripts/deploy.sh (spec 10.3, 15).
			releaseInfoPlugin(() => releaseInfo(pkg.version, commit))
		],
		// fast-png (PNG only, pulls in pako under MIT AND Zlib) is replaced by a stub (ticket 84).
		resolve: { alias: bundleAliases },
		define: {
			__APP_VERSION__: JSON.stringify(pkg.version),
			__COMMIT__: JSON.stringify(commit)
		}
	};
});
