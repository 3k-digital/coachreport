// Dev-only: regenerates the two symbol sets in symbole/instanz/ and symbole/test/ (spec 13.1, 13.2) from the
// approved sources. Chromium from Playwright (already a dev dependency) rasterises the SVGs on a canvas;
// PNG and ICO are written here, so nothing else is needed.
// Run: bun scripts/make-icons.ts
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const SETS = {
	instanz: {
		grundform: 'docs/design/entwuerfe/app-symbol/symbole/e-spur-c.svg',
		favicon: 'docs/design/entwuerfe/app-symbol/symbole/e-spur-c-favicon.svg'
	},
	test: {
		grundform: 'docs/design/entwuerfe/symbol-testinstanz/symbole/t1-tinte.svg',
		favicon: 'docs/design/entwuerfe/symbol-testinstanz/symbole/t1-tinte-favicon.svg'
	}
} as const;

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
	let c = 0xffffffff;
	for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
	const out = new Uint8Array(12 + data.length);
	const view = new DataView(out.buffer);
	view.setUint32(0, data.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(data, 8);
	view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
	return out;
}

/** A PNG from RGBA pixels: RGB when every pixel is opaque, else RGBA. */
function png(rgba: Uint8Array, size: number): Uint8Array {
	let opaque = true;
	for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) opaque = false;
	const channels = opaque ? 3 : 4;
	const raw = new Uint8Array(size * (1 + size * channels));
	for (let y = 0; y < size; y++) {
		const row = y * (1 + size * channels);
		for (let x = 0; x < size; x++) {
			const from = (y * size + x) * 4;
			raw.set(rgba.subarray(from, from + channels), row + 1 + x * channels);
		}
	}
	const ihdr = new Uint8Array(13);
	const view = new DataView(ihdr.buffer);
	view.setUint32(0, size);
	view.setUint32(4, size);
	ihdr.set([8, opaque ? 2 : 6, 0, 0, 0], 8);
	const parts = [
		new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', ihdr),
		chunk('IDAT', new Uint8Array(deflateSync(raw, { level: 9 }))),
		chunk('IEND', new Uint8Array())
	];
	return concat(parts);
}

function concat(parts: Uint8Array[]): Uint8Array {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of parts) {
		out.set(p, at);
		at += p.length;
	}
	return out;
}

/** An ICO with the PNGs as images, as every browser since Windows Vista reads them. */
function ico(images: { size: number; png: Uint8Array }[]): Uint8Array {
	const header = new Uint8Array(6 + 16 * images.length);
	const view = new DataView(header.buffer);
	view.setUint16(2, 1, true);
	view.setUint16(4, images.length, true);
	let offset = header.length;
	images.forEach(({ size, png }, i) => {
		const at = 6 + 16 * i;
		header[at] = size >= 256 ? 0 : size;
		header[at + 1] = size >= 256 ? 0 : size;
		view.setUint16(at + 4, 1, true);
		view.setUint16(at + 6, 32, true);
		view.setUint32(at + 8, png.length, true);
		view.setUint32(at + 12, offset, true);
		offset += png.length;
	});
	return concat([header, ...images.map((i) => i.png)]);
}

/** The draft's title names the design direction; the shipped favicon keeps only its label. */
const withoutTitle = (svg: string) => svg.replace(/\s*<title>[^<]*<\/title>/, '');

const browser = await chromium.launch();
const page = await browser.newPage();

async function rasterise(svg: string, size: number): Promise<Uint8Array> {
	const pixels = await page.evaluate(
		async ({ svg, size }) => {
			const image = new Image();
			image.src = `data:image/svg+xml;base64,${btoa(svg)}`;
			await image.decode();
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = size;
			const ctx = canvas.getContext('2d')!;
			ctx.drawImage(image, 0, 0, size, size);
			return Array.from(ctx.getImageData(0, 0, size, size).data);
		},
		{ svg, size }
	);
	return png(new Uint8Array(pixels), size);
}

for (const [set, sources] of Object.entries(SETS)) {
	const dir = join('symbole', set);
	mkdirSync(dir, { recursive: true });
	const grundform = withoutTitle(readFileSync(sources.grundform, 'utf8'));
	const favicon = withoutTitle(readFileSync(sources.favicon, 'utf8'));
	writeFileSync(join(dir, 'symbol-192.png'), await rasterise(grundform, 192));
	writeFileSync(join(dir, 'symbol-512.png'), await rasterise(grundform, 512));
	// The ground reaches the edge and the drawing keeps to the safe zone, so the same image is maskable.
	writeFileSync(join(dir, 'symbol-maskable-512.png'), await rasterise(grundform, 512));
	writeFileSync(join(dir, 'apple-touch-icon.png'), await rasterise(grundform, 180));
	writeFileSync(join(dir, 'favicon.svg'), favicon);
	const sizes = [16, 32, 48];
	writeFileSync(join(dir, 'favicon.ico'), ico(await Promise.all(sizes.map(async (size) => ({ size, png: await rasterise(favicon, size) })))));
	console.log(`${dir}: symbol-192.png, symbol-512.png, symbol-maskable-512.png, apple-touch-icon.png, favicon.svg, favicon.ico`);
}

await browser.close();
