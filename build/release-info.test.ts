import { expect, test } from 'bun:test';
import { CURRENT_FORMAT } from '../src/lib/format/upgrade.ts';
import { SCHEMA_VERSION } from '../src/lib/storage/db.ts';
import { releaseInfo, releaseInfoPlugin } from './release-info.ts';

test('the release info carries the app version, the commit and the current schema and format', () => {
	expect(releaseInfo('1.2.0', 'a1b2c3d')).toEqual({ app: '1.2.0', schema: SCHEMA_VERSION, format: CURRENT_FORMAT, commit: 'a1b2c3d' });
});

/** Runs the plugin's generateBundle and collects what it emits. */
function emitted(environment: string) {
	const files: { fileName: string; source: string }[] = [];
	const context = { environment: { name: environment }, emitFile: (file: (typeof files)[number]) => files.push(file) };
	const hook = releaseInfoPlugin(() => releaseInfo('1.2.0', 'a1b2c3d')).generateBundle as unknown as (
		this: typeof context,
		options: object,
		bundle: object
	) => void;
	hook.call(context, {}, {});
	return files;
}

test('the plugin writes release.json into the client output only', () => {
	const files = emitted('client');
	expect(files.map((f) => f.fileName)).toEqual(['release.json']);
	expect(JSON.parse(files[0].source)).toEqual(releaseInfo('1.2.0', 'a1b2c3d'));
	expect(emitted('ssr')).toEqual([]);
});
