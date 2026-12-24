// Where a dragged rank goes (spec 2, 6.6 and 7.4).

/** The list with the entry from `von` at `nach`. */
export function moved(liste: string[], von: number, nach: number): string[] {
	const neu = liste.filter((_, n) => n !== von);
	neu.splice(nach, 0, liste[von]);
	return neu;
}

/** The row at the height `y`; above the list it is the first, below it the last. */
export function placeAt(y: number, rows: { top: number; bottom: number }[]): number {
	const n = rows.findIndex((row) => y < row.bottom);
	return n < 0 ? rows.length - 1 : n;
}
