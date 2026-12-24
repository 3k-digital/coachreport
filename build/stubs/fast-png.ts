/**
 * Stand-in for `fast-png` in the app bundle (ticket 84). jsPDF imports `decode` from it only to
 * embed PNG images; Coachreport embeds JPEG only. The real package pulls in `pako`
 * (MIT AND Zlib), which is outside the allow list of spec 2.
 */
export function decode(): never {
	throw new Error('PNG wird in Coachreport nicht unterstützt');
}
