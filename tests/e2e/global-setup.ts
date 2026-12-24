// Builds before any server starts (the servers are project web servers, which Playwright starts after the
// global setup): two test builds with different commits for versions.spec.ts and one without the value
// „Testinstanz“ for test-instance.spec.ts (all served by server.ts), then the test build in dist/ for the
// preview server of every other spec. One build at a time, because all of them pass through
// .svelte-kit/output.
import { execSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { BUILDS, ECHT_BUILD } from './server.ts';

/** Stand-ins for the short commit, so the two builds differ as two releases of one app version do. */
export const COMMITS = { a: 'aaaaaaa', b: 'bbbbbbb' } as const;

function build(env: Record<string, string> = {}): void {
	execSync('bun run build:test', { stdio: 'inherit', env: { ...process.env, ...env } });
}

function keep(target: string): void {
	rmSync(target, { recursive: true, force: true });
	cpSync('dist', target, { recursive: true });
}

export default function globalSetup(): void {
	for (const name of ['a', 'b'] as const) {
		build({ COACHREPORT_COMMIT: COMMITS[name] });
		keep(BUILDS[name]);
	}
	// A real environment variable wins over .env.test (build/instance-env.ts); empty means „not set“. The
	// names carry no „Test“, so the spec can look for any trace of the test instance.
	build({ PUBLIC_TESTINSTANZ: '', PUBLIC_INSTANZ_NAME: 'Coachreport Echt-Build', PUBLIC_INSTANZ_KURZNAME: 'Echt-Build', PUBLIC_INSTANZ_ZUSATZ: '' });
	keep(ECHT_BUILD);
	build();
}
