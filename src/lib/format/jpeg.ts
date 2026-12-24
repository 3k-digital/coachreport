/** Reads width and height from the first SOF marker. Returns null for a broken header; never decodes the image. */
export function readJpegSize(bytes: Uint8Array): { width: number; height: number } | null {
	if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
	let i = 2;
	while (i < bytes.length) {
		if (bytes[i] !== 0xff) return null;
		while (i < bytes.length && bytes[i] === 0xff) i++; // fill bytes
		if (i >= bytes.length) return null;
		const marker = bytes[i++];
		if (marker === 0x00) return null;
		// Markers without a length: TEM, RSTn, SOI.
		if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
		// EOI or start of scan before any frame header: no size.
		if (marker === 0xd9 || marker === 0xda) return null;
		if (i + 2 > bytes.length) return null;
		const length = (bytes[i] << 8) | bytes[i + 1];
		if (length < 2) return null;
		// SOF0 to SOF15, except DHT (C4), JPG (C8) and DAC (CC).
		if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
			if (length < 8 || i + 7 > bytes.length) return null;
			const height = (bytes[i + 3] << 8) | bytes[i + 4];
			const width = (bytes[i + 5] << 8) | bytes[i + 6];
			return width > 0 && height > 0 ? { width, height } : null;
		}
		i += length;
	}
	return null;
}
