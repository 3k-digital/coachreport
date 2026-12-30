// Where the user was on the start page, for the way back to it: the list stands where it stood, and the focus goes to the
// door he went through (spec 2, 5.1). As long as the app is open; a reload begins at the top.

let top = 0;
/** What he left by: a report by its ID, or the menu. */
let door: { report: string } | 'menue' | null = null;

/** The list has rolled. */
export function keepPlace(event: Event & { currentTarget: HTMLElement }): void {
	top = event.currentTarget.scrollTop;
}

/** Another page than the start page is open. `report`: the ID in its address. */
export function leftBy(report: string | null): void {
	door = report === null ? 'menue' : { report };
}

/** The start page shows its reports again in `list`. */
export function comeBack(list: HTMLElement): void {
	list.scrollTop = top;
	const by = door;
	door = null;
	if (!by || document.activeElement !== document.body) return;
	const find = (selector: string) => document.querySelector<HTMLElement>(selector);
	// Without its row the report is gone; the heading is the nearest thing then.
	const target = by === 'menue' ? find('header [aria-haspopup="dialog"]') : (find(`a[href$="#${CSS.escape(encodeURIComponent(by.report))}"]`) ?? find('main h1[tabindex]'));
	target?.focus({ preventScroll: true });
	// A report that was changed stands on top now, maybe out of sight.
	if (target?.matches('a')) target.scrollIntoView({ block: 'nearest' });
}
