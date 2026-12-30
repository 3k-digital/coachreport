// The history of the browser as the app uses it (spec 2, 8.3, 8.4). Every entry carries in `page.state` how
// many entries lie before it (`tiefe`) and which sheets are open (`bogen`), so Back closes a sheet and the
// cross of a report finds its way to the start page. `persistState` keeps both over a reload. An entry of an
// old page, written without a state, counts as the first one.
import { goto } from '$app/navigation';
import { navigating, page } from '$app/state';
import { untrack } from 'svelte';
import type { SheetKey } from './sheet-key.ts';

export type { SheetKey };

/** False until the sheets of a reloaded entry are taken back; no sheet shows before that. */
let ready = $state(false);

/** The sheets that stay in sight while `go` leaves the page at `href`. */
let leaving = $state.raw<{ bogen: SheetKey[]; href: string } | null>(null);

const open = (): SheetKey[] => page.state.bogen ?? [];
/**
 * While a page loads, the entry it belongs to is not known yet, so 0. Too few only leaves an entry behind, too
 * many would lead out of the app.
 */
const depth = (): number => (navigating.to ? 0 : (page.state.tiefe ?? 0));

const inSight = (): SheetKey[] => (!ready ? [] : leaving?.href === page.url.href ? leaving.bogen : open());

/** The open sheets. Only `top` is on the screen; the ones below it come back when it closes. */
export const sheets = {
	get top(): SheetKey | null {
		return inSight().at(-1) ?? null;
	},
	has(key: SheetKey): boolean {
		return inSight().includes(key);
	}
};

/** What has taken the place of a button in the page or the sheet on top: a question, or one „Rückgängig“ for each removal. */
let instead = $state.raw<string[]>([]);

/** Says so for as long as it stands there; returns the call that ends this. `key` tells it from the others. */
export function noteInstead(key: string): () => void {
	untrack(() => (instead = [...instead, key]));
	return () => untrack(() => (instead = instead.filter((k) => k !== key)));
}

/**
 * What lies under the finger: the page, or the station of a report, the sheet on top of it, and what stands there in the
 * place of a button. A tap that has changed it takes its second half along (double-tap.ts).
 */
export const onTop = (): string => `${page.route.id} ${sheets.top} ${instead}`;

/** No change waits longer than this for a page: one that never comes must not hold up every sheet. */
const PATIENCE_MS = 3000;
const patience = () => new Promise<void>((resolve) => setTimeout(resolve, PATIENCE_MS));

/** Waits for the page the user is on the way to, by Back or by a link. Until then `page.state` is the old one. */
function arrival(): Promise<void> {
	if (!navigating.to) return Promise.resolve();
	let stop = () => {};
	const arrived = new Promise<void>((resolve) => {
		stop = $effect.root(() => {
			$effect(() => {
				if (!navigating.to) resolve();
			});
		});
	});
	return Promise.race([arrived, patience()]).finally(stop);
}

/**
 * Changes of the history run one after the other: each reads the entry the one before it left. Two quick taps
 * on „Speicher“ would otherwise both start from the page without a sheet and leave two entries.
 */
let queue: Promise<void> = Promise.resolve();
function inTurn(change: () => Promise<void> | void): Promise<void> {
	const turn = queue.then(async () => {
		await arrival();
		// The browser made this entry itself, for an address edited by hand. It has no state, and SvelteKit takes it
		// for the entry below, so Back would change the address only. The app goes back and makes the entry anew.
		if (history.state === null && !navigating.to) {
			const { href } = location;
			await back(1);
			await Promise.race([goto(href, { persistState: true, state: { tiefe: depth() + 1 } }), patience()]);
		}
		await change();
	});
	queue = turn.catch(() => {});
	return turn;
}

/**
 * A change that belongs to the page it was asked on. If the user has gone to another one meanwhile, or is still on
 * the way there, it is dropped: a question about one report must not open on the next.
 */
function inTurnHere(change: () => Promise<void> | void): Promise<void> {
	const { pathname, hash } = untrack(() => page.url);
	return inTurn(() => {
		const here = page.url.pathname === pathname && page.url.hash === hash;
		if (here && !navigating.to) return change();
	});
}

/** An entry for sheets on the same page. The address comes from the page, an empty one would lose the fragment. */
const writeSheets = (tiefe: number, bogen: SheetKey[], replace: boolean) =>
	goto(page.url.href, { shallow: true, persistState: true, replace, state: { tiefe, bogen } });

/** How long a way back may take to begin. */
const NO_ENTRY_MS = 1000;

/**
 * Goes back and waits until the page shows that entry. A way longer than the history does nothing at all, and
 * browsers drop the oldest entries (Chrome keeps 50), so the wait ends when no `popstate` comes.
 */
async function back(levels: number): Promise<void> {
	await new Promise<void>((resolve) => {
		const begun = () => {
			clearTimeout(timer);
			removeEventListener('popstate', begun);
			// SvelteKit first looks up the page. In a new task the state has changed or `navigating` is set, and if
			// neither is, it has nothing to do for this entry.
			setTimeout(resolve);
		};
		const timer = setTimeout(begun, NO_ENTRY_MS);
		addEventListener('popstate', begun);
		history.go(-levels);
	});
	await arrival();
}

/** The sheets whose work must not be interrupted. */
const working = new Set<SheetKey>();

/** `Sheet` says that its work must not be interrupted; returns the call that ends this. */
export function holdSheet(key: SheetKey): () => void {
	working.add(key);
	return () => void working.delete(key);
}

/**
 * Opens a sheet with an entry of its own; if one is open, the new one takes its place and its entry. Nothing
 * happens while that one works: who has to know asks `sheets.has(key)` afterwards.
 */
export function openSheet(key: SheetKey): Promise<void> {
	return inTurnHere(() => {
		const now = open();
		const top = now.at(-1);
		if (top === key || (top && working.has(top))) return;
		if (now.length) return writeSheets(depth(), [...now.slice(0, -1), key], true);
		return writeSheets(depth() + 1, [key], false);
	});
}

/** Opens a sheet one level above the open one, which comes back when it closes („Merkmale wählen“). */
export function stackSheet(key: SheetKey): Promise<void> {
	return inTurnHere(() => {
		const now = open();
		if (now.at(-1) !== key) return writeSheets(depth() + 1, [...now, key], false);
	});
}

/**
 * Closes a sheet, one level: the one on top at the call, so a double tap closes one level. Work that ends later
 * names its own sheet, because the user may have opened another one meanwhile.
 */
export function closeSheet(key: SheetKey | undefined = untrack(() => open().at(-1))): void {
	void inTurnHere(async () => {
		if (key && open().at(-1) === key) await back(1);
	});
}

/**
 * Goes to a page of the app; out of an open sheet the page takes the entry of the sheet. Not with `replace`:
 * SvelteKit counts the entry of a sheet as the page below it, also after a page has replaced it, and Back would
 * then change the address only. So it goes back first, and the sheet stays in sight until the new page is there.
 * `replace` is for a page that has nothing to show; it does nothing once the user has gone on from there.
 * `still` is for work that ends later: asked in its turn, and nothing happens if it says no or the user is on the
 * way to another page.
 */
export function go(href: string, { replace = false, still }: { replace?: boolean; still?: () => boolean } = {}): Promise<void> {
	return (replace ? inTurnHere : inTurn)(async () => {
		if (still && (navigating.to || !still())) return;
		const bogen = open();
		if (bogen.length) {
			leaving = { bogen, href: page.url.href };
			await back(bogen.length);
		}
		// The fragment is the ID of a report: between its stations header and video stay, and so does the focus.
		const { hash } = new URL(href, page.url.href);
		const reset = !hash || hash !== page.url.hash;
		try {
			await Promise.race([goto(href, { replace, reset, persistState: true, state: { tiefe: replace ? depth() : depth() + 1 } }), patience()]);
		} finally {
			leaving = null;
		}
	});
}

let following = false;

/** `go` for a tap: until the page is there, further taps do nothing, so a double click leaves one entry. */
export function goOnce(href: string): void {
	if (following) return;
	following = true;
	void go(href).finally(() => (following = false));
}

/**
 * For links: a plain click goes with `go`, so the entry knows how many lie before it. One to the page that is open does
 * nothing, or Back would lead from it to itself. With a key held down the browser opens its own tab or window.
 */
export function followLink(event: MouseEvent & { currentTarget: HTMLAnchorElement }): void {
	if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
	event.preventDefault();
	if (event.currentTarget.href !== page.url.href) goOnce(event.currentTarget.href);
}

/**
 * Leaves the report for the start page: back to the first entry, so Back does not lead into the report again. A
 * report opened by a link has another page there, which the start page replaces.
 */
export function goStart(): void {
	void inTurn(async () => {
		// Browsers drop the oldest entries, and a way longer than the history does nothing.
		const way = Math.min(depth(), history.length - 1);
		if (way > 0) await back(way);
		if (page.url.pathname === '/' && !open().length && !navigating.to) return;
		await Promise.race([goto('/', { replace: true, persistState: true, state: { tiefe: 0 } }), patience()]);
	});
}

/** After a reload no sheet is open (spec 2, 8.3): the app goes back to the page below them. Runs once at the start. */
export function dropRestoredSheets(): void {
	// The address of another report by hand or by a bookmark: `inTurn` makes the entry the app's own, and a sheet of
	// the report before closes. In a new task, because after a click on a link SvelteKit does so in this event itself.
	addEventListener('hashchange', () => setTimeout(() => void inTurn(() => {})));
	void inTurn(async () => {
		if (open().length) await back(open().length);
		ready = true;
	});
}
