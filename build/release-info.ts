import type { Plugin } from 'vite';
import { CURRENT_FORMAT } from '../src/lib/format/upgrade.ts';
import { SCHEMA_VERSION } from '../src/lib/storage/schema-version.ts';

/** The contents of `release.json` in every release folder (spec 10.3, 15). */
export interface ReleaseInfo {
	/** App version from package.json. */
	app: string;
	/** Schema version of the IndexedDB. The deploy script compares this one. */
	schema: number;
	/** Format number of reports and report files. */
	format: number;
	/** Short commit the build came from. */
	commit: string;
}

export function releaseInfo(app: string, commit: string): ReleaseInfo {
	return { app, schema: SCHEMA_VERSION, format: CURRENT_FORMAT, commit };
}

/**
 * Writes `release.json` next to the app files. The app itself never reads it, so it is not in the service
 * worker's store; scripts/deploy.sh reads it from the running release before it moves `current`.
 */
export function releaseInfoPlugin(info: () => ReleaseInfo): Plugin {
	return {
		name: 'coachreport-release-info',
		generateBundle() {
			if (this.environment?.name !== 'client') return;
			this.emitFile({ type: 'asset', fileName: 'release.json', source: JSON.stringify(info(), null, 2) + '\n' });
		}
	};
}
