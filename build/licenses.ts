import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export interface Pkg {
	name: string;
	version: string;
	license: string;
}

export interface LicensedPkg extends Pkg {
	author: string;
	text: string;
}

const ALLOWED = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', 'MPL-2.0', 'OFL-1.1']);

/** An SPDX expression is fine if every AND part has at least one allowed OR alternative. */
function expressionAllowed(expression: string): boolean {
	const cleaned = expression.replace(/[()]/g, ' ').trim();
	return cleaned
		.split(/\s+AND\s+/)
		.every((part) => part.split(/\s+OR\s+/).some((id) => ALLOWED.has(id.trim())));
}

/** Packages outside the allow list, formatted as `name@version (license)`. */
export function checkLicenses(pkgs: Pkg[]): string[] {
	return pkgs.filter((p) => !expressionAllowed(p.license)).map((p) => `${p.name}@${p.version} (${p.license})`);
}

/** Package directory for a module id inside node_modules, or null. Handles scoped names and nested layouts. */
export function packageDirOf(moduleId: string): string | null {
	const id = moduleId.split('?')[0].replaceAll('\\', '/');
	const marker = '/node_modules/';
	const at = id.lastIndexOf(marker);
	if (at === -1) return null;
	const rest = id.slice(at + marker.length).split('/');
	const nameParts = rest[0].startsWith('@') ? 2 : 1;
	if (rest.length <= nameParts) return null;
	return id.slice(0, at + marker.length) + rest.slice(0, nameParts).join('/');
}

function readJson(path: string): Record<string, unknown> | null {
	try {
		return JSON.parse(readFileSync(path, 'utf8'));
	} catch {
		return null;
	}
}

function licenseOf(json: Record<string, unknown>): string {
	if (typeof json.license === 'string') return json.license;
	if (json.license && typeof (json.license as { type?: string }).type === 'string') return (json.license as { type: string }).type;
	if (Array.isArray(json.licenses)) {
		const types = json.licenses.map((l) => (typeof l === 'string' ? l : (l as { type?: string }).type)).filter(Boolean);
		if (types.length) return types.join(' OR ');
	}
	return 'UNKNOWN';
}

function authorOf(json: Record<string, unknown>, text: string): string {
	const a = json.author;
	if (typeof a === 'string') return a;
	if (a && typeof (a as { name?: string }).name === 'string') return (a as { name: string }).name;
	return text.split(/\r?\n/).find((line) => /^\s*copyright\b/i.test(line))?.trim() ?? '';
}

function licenseTextOf(dir: string): string {
	const file = readdirSync(dir).find((f) => /^(licen[sc]e|copying)(\..*)?$/i.test(f));
	return file ? readFileSync(join(dir, file), 'utf8') : '';
}

/** Reads name, version, license, author notice and license text of the package in `dir`. */
export function readPackage(dir: string): LicensedPkg | null {
	if (!existsSync(join(dir, 'package.json'))) return null;
	const json = readJson(join(dir, 'package.json'));
	if (!json || typeof json.name !== 'string') return null;
	const text = licenseTextOf(dir);
	return {
		name: json.name,
		version: typeof json.version === 'string' ? json.version : '0.0.0',
		license: licenseOf(json),
		author: authorOf(json, text),
		text
	};
}

/** Third-party material that is not an npm package, such as the PDF fonts. */
export interface ExtraEntry {
	name: string;
	version: string;
	license: string;
	notice: string;
	/** Path of the license text, read at build time. */
	textFile: string;
}

/**
 * Collects the node_modules packages that end up in the client bundle, aborts the build if one is
 * outside the allow list, and writes `drittlizenzen.json` next to the app files otherwise.
 * `extraEntries` are checked the same way and appended after the packages.
 */
export function licenseGuard(options: { extraEntries?: ExtraEntry[] } = {}): Plugin {
	return {
		name: 'coachreport-license-guard',
		apply: 'build',
		generateBundle(_options, bundle) {
			if (this.environment?.name !== 'client') return;
			const dirs = new Set<string>();
			for (const output of Object.values(bundle)) {
				if (output.type !== 'chunk') continue;
				for (const id of output.moduleIds) {
					const dir = packageDirOf(id);
					if (dir) dirs.add(dir);
				}
			}
			const found = new Map<string, LicensedPkg>();
			for (const dir of dirs) {
				const pkg = readPackage(dir);
				if (pkg) found.set(`${pkg.name}@${pkg.version}`, pkg);
			}
			const extras: LicensedPkg[] = (options.extraEntries ?? []).map((e) => ({
				name: e.name,
				version: e.version,
				license: e.license,
				author: e.notice,
				text: readFileSync(e.textFile, 'utf8')
			}));
			const pkgs = [...[...found.values()].sort((a, b) => a.name.localeCompare(b.name)), ...extras];
			const rejected = checkLicenses(pkgs);
			if (rejected.length) this.error(`Licenses outside the allow list in the bundle: ${rejected.join(', ')}`);
			this.emitFile({ type: 'asset', fileName: 'drittlizenzen.json', source: JSON.stringify(pkgs, null, 2) });
		}
	};
}
