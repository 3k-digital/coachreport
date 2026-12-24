import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Rollup } from 'vite';
import { pdfText } from '../tests/fixtures/pdf-text.ts';
import { sample } from '../tests/fixtures/pdf.ts';
import { licenseGuard } from './licenses.ts';
import { bundleAliases } from './stubs/aliases.ts';
import { decode } from './stubs/fast-png.ts';

test('the fast-png stand-in refuses PNG with a clear message', () => {
	expect(() => decode()).toThrow('PNG wird in Coachreport nicht unterstützt');
});

// Bundles the PDF module the way the app build does (same aliases, license guard on), then runs
// the bundle: pako must not be in it, and the PDF with JPEG stills must still come out.
test('bundled createPdf leaves pako out, passes the license guard and still writes a PDF', async () => {
	const out = mkdtempSync(join(tmpdir(), 'coachreport-pdf-bundle-'));
	try {
		const result = (await build({
			configFile: false,
			logLevel: 'silent',
			resolve: { alias: bundleAliases },
			plugins: [licenseGuard()],
			build: {
				outDir: out,
				emptyOutDir: true,
				minify: false,
				lib: { entry: 'src/lib/pdf/render.ts', formats: ['es'], fileName: 'render' }
			}
		})) as Rollup.RollupOutput | Rollup.RollupOutput[];
		const output = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output);
		const ids = output.flatMap((o) => (o.type === 'chunk' ? o.moduleIds : [])).map((id) => id.replaceAll('\\', '/'));
		expect(ids.some((id) => id.includes('/node_modules/jspdf/'))).toBe(true);
		expect(ids.some((id) => id.endsWith('/build/stubs/fast-png.ts'))).toBe(true);
		expect(ids.filter((id) => /\/node_modules\/(pako|fast-png)\//.test(id))).toEqual([]);
		// The guard ran (it emits the license list only when every package is allowed).
		expect(output.some((o) => o.fileName === 'drittlizenzen.json')).toBe(true);

		const bundled = await import(pathToFileURL(join(out, 'render.js')).href);
		const input = sample('quer');
		expect(input.stills.length).toBeGreaterThan(0);
		const file: File = await bundled.createPdf(input);
		expect(file.name).toBe('Report-Jona-Muster-2026-12-14.pdf');
		expect(await pdfText(file)).toContain('Report für Jona Muster');
	} finally {
		rmSync(out, { recursive: true, force: true });
	}
}, 120_000);
