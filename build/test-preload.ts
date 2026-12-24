// Preload for `bun test` (see bunfig.toml): compiles runes in *.svelte.ts and provides a DOM.
// Test only; nothing here is bundled into the app.
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { plugin } from 'bun';
import { readFileSync } from 'node:fs';
import { compileModule } from 'svelte/compiler';

// happy-dom replaces Blob and File with its own classes. fake-indexeddb copies values with Bun's
// structuredClone, which keeps only Bun's own Blob, so the native classes stay.
const { Blob, File } = globalThis;
GlobalRegistrator.register();
Object.assign(globalThis, { Blob, File });

const transpiler = new Bun.Transpiler({ loader: 'ts' });

plugin({
	name: 'svelte-runes',
	setup(build) {
		build.onLoad({ filter: /\.svelte\.ts$/ }, ({ path }) => {
			const js = transpiler.transformSync(readFileSync(path, 'utf8'));
			const { js: out } = compileModule(js, { filename: path, generate: 'client', dev: false });
			return { contents: out.code, loader: 'js' };
		});
	}
});
