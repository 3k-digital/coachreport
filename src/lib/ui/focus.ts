/**
 * A click with the mouse or a finger does not leave the focus on the control (spec 6.8, DESIGN.md ›
 * Fokus): the space bar then belongs to the video again. A click from the keyboard (detail 0) keeps it.
 * Call it after the control's own action, so an action that moves the focus elsewhere is not undone.
 * A control that says it opens a sheet (`aria-haspopup="dialog"`) keeps the focus, so it finds its way back there
 * when the sheet closes (spec 2, 8.3). Not for pages with a video.
 */
export function releaseAfterPointer(event: MouseEvent): void {
	const control = event.currentTarget;
	if (!(control instanceof HTMLElement) || control.getAttribute('aria-haspopup') === 'dialog') return;
	if (event.detail > 0 && document.activeElement === control) control.blur();
}

/**
 * A focus that has nowhere to go falls to the page, and the Tab key begins at the top again. Then the station takes it
 * (`<main>` in Panel.svelte), so Tab goes on inside (spec 2, 8.3). Other pages stay as they are.
 */
export function focusStation(): void {
	if (document.activeElement === document.body) document.querySelector<HTMLElement>('main[tabindex]')?.focus({ preventScroll: true });
}

/** For the element of the station: when a control in it goes that has the focus, the station takes it. */
export function takeLostFocus(station: HTMLElement): () => void {
	let last: EventTarget | null = null;
	const into = (event: FocusEvent) => (last = event.target);
	// Chromium says so too for a control that goes, before it does. In a window that loses the focus the control keeps it.
	const out = ({ target }: FocusEvent) =>
		queueMicrotask(() => {
			if (last === target && last instanceof Node && last.isConnected && last !== document.activeElement) last = null;
		});
	const observer = new MutationObserver(() => {
		if (!(last instanceof Node) || last.isConnected) return;
		last = null;
		focusStation();
	});
	station.addEventListener('focusin', into);
	station.addEventListener('focusout', out);
	observer.observe(station, { childList: true, subtree: true });
	return () => {
		station.removeEventListener('focusin', into);
		station.removeEventListener('focusout', out);
		observer.disconnect();
	};
}
