/**
 * What `drawPlan` draws on (spec 2, 9): the calls of jsPDF it uses, under jsPDF's names. A jsPDF document
 * is one, the canvas of the preview the other. Lengths and positions in mm, font sizes in pt.
 */
export interface DrawTarget {
	setFont(family: string, style: string): unknown;
	setFontSize(pt: number): unknown;
	setCharSpace(mm: number): unknown;
	setTextColor(r: number, g: number, b: number): unknown;
	setDrawColor(r: number, g: number, b: number): unknown;
	setFillColor(r: number, g: number, b: number): unknown;
	setLineWidth(mm: number): unknown;
	/** One line of text, `y` on the baseline. */
	text(s: string, x: number, y: number, o?: { align?: 'right' | 'center' }): unknown;
	line(x1: number, y1: number, x2: number, y2: number): unknown;
	rect(x: number, y: number, w: number, h: number, style: 'F' | 'FD'): unknown;
	addImage(data: Uint8Array, format: 'JPEG', x: number, y: number, w: number, h: number, alias: string, compression: 'NONE'): unknown;
	addPage(): unknown;
	/** 1-based. */
	setPage(n: number): unknown;
}
