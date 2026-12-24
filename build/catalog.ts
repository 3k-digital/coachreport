import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { CatalogError, parseCatalog } from '../src/lib/catalog/parse.ts';

const ID = 'virtual:katalog';
const RESOLVED = `\0${ID}`;

/** Reads katalog/merkmale.md, aborts the build on a broken catalog and serves it as `virtual:katalog`. */
export function catalogPlugin(file = resolve('katalog/merkmale.md')): Plugin {
	function read(ctx: { error(message: string): never }) {
		try {
			return parseCatalog(readFileSync(file, 'utf8'));
		} catch (e) {
			if (e instanceof CatalogError) ctx.error(`Katalog ${file} ist ungültig:\n${e.message}`);
			throw e;
		}
	}
	return {
		name: 'coachreport-catalog',
		// Check at the start so the build aborts even if no module imports the catalog yet.
		buildStart() {
			read(this);
		},
		resolveId(id) {
			return id === ID ? RESOLVED : null;
		},
		load(id) {
			if (id !== RESOLVED) return null;
			this.addWatchFile(file);
			return `export default ${JSON.stringify(read(this))};`;
		}
	};
}
