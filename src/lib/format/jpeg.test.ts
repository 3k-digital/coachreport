import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { headerOnlyJpeg } from '../../../tests/fixtures/report-file.ts';
import { readJpegSize } from './jpeg.ts';

const quer = new Uint8Array(readFileSync('tests/fixtures/quer.jpg'));
const hoch = new Uint8Array(readFileSync('tests/fixtures/hoch.jpg'));

describe('readJpegSize', () => {
	test('reads a real landscape JPEG', () => expect(readJpegSize(quer)).toEqual({ width: 960, height: 540 }));
	test('reads a real portrait JPEG', () => expect(readJpegSize(hoch)).toEqual({ width: 540, height: 960 }));
	test('reads a header-only JPEG', () => expect(readJpegSize(headerOnlyJpeg(96, 960))).toEqual({ width: 96, height: 960 }));
	test('skips a DHT segment before the frame header', () => {
		const dht = [0xff, 0xc4, 0x00, 0x04, 0x00, 0x00];
		const sof = Array.from(headerOnlyJpeg(320, 200).slice(2));
		expect(readJpegSize(Uint8Array.from([0xff, 0xd8, ...dht, ...sof]))).toEqual({ width: 320, height: 200 });
	});
	test('reads a progressive frame header (SOF2)', () => {
		const b = headerOnlyJpeg(320, 200);
		b[3] = 0xc2;
		expect(readJpegSize(b)).toEqual({ width: 320, height: 200 });
	});
	test('is null for a truncated file', () => expect(readJpegSize(quer.slice(0, 10))).toBeNull());
	test('is null when the header is cut inside the frame header', () => expect(readJpegSize(headerOnlyJpeg(96, 96).slice(0, 9))).toBeNull());
	test('is null without SOI', () => expect(readJpegSize(new TextEncoder().encode('not a jpeg'))).toBeNull());
	test('is null for empty input', () => expect(readJpegSize(new Uint8Array())).toBeNull());
	test('is null when the scan starts before any frame header', () => {
		expect(readJpegSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]))).toBeNull();
	});
	test('is null for zero dimensions', () => expect(readJpegSize(headerOnlyJpeg(0, 0))).toBeNull());
	test('is null for a segment length that points past the end', () => {
		expect(readJpegSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xff, 0x00]))).toBeNull();
	});
});
