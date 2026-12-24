// Dev-only: writes the sample report as PDF, stills landscape and portrait, to tests/output/
// (git-ignored), for comparing by hand with docs/design/entwuerfe/pdf-optik/muster/.
// Run: bun scripts/pdf-samples.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { createPdf } from '../src/lib/pdf/render.ts';
import { sample } from '../tests/fixtures/pdf.ts';

mkdirSync('tests/output', { recursive: true });
for (const format of ['quer', 'hoch'] as const) {
	const file = await createPdf(sample(format));
	const path = `tests/output/muster-${format}.pdf`;
	writeFileSync(path, new Uint8Array(await file.arrayBuffer()));
	console.log(`${path}\t${Math.round(file.size / 1024)} KB`);
}
