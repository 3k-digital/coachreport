const TRANSLIT: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' };

/**
 * ASCII form of a name for file names (spec 7.1): umlauts and ß transliterated, other accents
 * removed, every other character a separator, runs of separators one `-`, none at the ends.
 */
export function asciiName(s: string): string {
	return s
		.normalize('NFC')
		.replace(/[äöüÄÖÜß]/g, (c) => TRANSLIT[c])
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/[^A-Za-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function base(fahrerin: string, datum: string): string {
	return ['Report', asciiName(fahrerin), datum].filter(Boolean).join('-');
}

/** `Report-Jona-Muster-2026-12-14.pdf`, without a usable name `Report-2026-12-14.pdf`. */
export function pdfFilename(fahrerin: string, datum: string): string {
	return `${base(fahrerin, datum)}.pdf`;
}

/** `Report-Jona-Muster-2026-12-14.coachreport.txt` (spec 8.1). */
export function reportFileName(fahrerin: string, datum: string): string {
	return `${base(fahrerin, datum)}.coachreport.txt`;
}
