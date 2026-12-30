<script lang="ts">
	import { tick } from 'svelte';
	import { onReportsChanged } from '#lib/app/changes.ts';
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, openSheet, sheets, stackSheet } from '#lib/app/nav.svelte.ts';
	import { formatBytes, loadOverview, videoRows, type OverviewEntry, type VideoRow } from '#lib/app/overview.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { removeVideoOf } from '#lib/report/current.svelte.ts';
	import { isHeld, reportLock } from '#lib/storage/locks.ts';
	import { copyRunningElsewhere } from '#lib/video/copy.svelte.ts';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * The sheet „Speicher“ (spec 6.1, 4.4, 4.6): total and the videos by size. A row opens the question „Video entfernen?“
	 * above it. Opened from the menu, in the wide layout also by the storage display of the start page, and by
	 * „Freigeben“ in the band on every page (4.5).
	 */

	type Note = { text: string; art: 'gesperrt' | 'fehler' };
	const ANDERES_FENSTER = 'In einem anderen Fenster geöffnet.';
	const KOPIE = 'Für diesen Report wird gerade ein Video gespeichert.';

	let entries = $state<OverviewEntry[]>([]);
	/** The row in question; its sheet needs it until it has closed. */
	let asking = $state.raw<VideoRow | null>(null);
	let working = $state(false);
	let notes = $state<Record<string, Note>>({});
	let list: HTMLElement | undefined = $state();

	const rows = $derived(videoRows(entries));
	const total = $derived(formatBytes(entries.reduce((sum, e) => sum + e.bytes, 0)));

	let loads = 0;
	async function load(): Promise<void> {
		const db = app.db;
		if (!db) return;
		const n = ++loads;
		try {
			const next = await loadOverview(db);
			if (n === loads) entries = next;
		} catch {
			// The connection closed for another version (spec 10.4); the list stays as it was.
		}
	}

	/** A note about a lock goes once the lock is free; there is no event for that, so look again. */
	async function recheckNotes(): Promise<void> {
		for (const [id, note] of Object.entries(notes)) {
			if (note.art !== 'gesperrt') continue;
			const busy = (await copyRunningElsewhere(id)) || (await isHeld(reportLock(id)));
			if (!busy) {
				const { [id]: _gone, ...rest } = notes;
				notes = rest;
			}
		}
	}

	const offen = $derived(sheets.has('speicher') || sheets.has('speicher-video'));
	$effect(() => {
		if (!offen) return;
		notes = {};
		void load();
		// Changes of this window and the others, the own removal included (spec 4.8).
		return onReportsChanged(
			async () => {
				void recheckNotes();
				await load();
			},
			{ focus: true }
		);
	});

	// There are never three sheets: over „Neuer Report“ the question takes the place of „Speicher“ and gives it back.
	const drittes = $derived(sheets.has('neu'));

	function ask(row: VideoRow): void {
		asking = row;
		const { [row.id]: _old, ...rest } = notes;
		notes = rest;
		void (drittes ? openSheet : stackSheet)('speicher-video');
	}

	/** Not once the user has gone back himself: „Speicher“ must not come up by itself over what stands there now. */
	function back(): void {
		if (sheets.top !== 'speicher-video') return;
		if (drittes) void openSheet('speicher');
		else closeSheet('speicher-video');
	}

	// Forward leads to a question whose video is gone, or that nobody asked since the app was loaded.
	$effect(() => {
		if (sheets.top === 'speicher-video' && !working && !rows.some((r) => r.id === asking?.id)) back();
	});

	/** The row below the one that went takes the focus, or the one above it. */
	let danach: string | null = null;
	$effect(() => {
		if (sheets.top !== 'speicher' || danach === null || rows.some((r) => r.id === asking?.id)) return;
		const id = danach;
		danach = null;
		void tick().then(() => list?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"] button`)?.focus({ preventScroll: true }));
	});

	async function remove(): Promise<void> {
		if (!app.db || !asking || working) return;
		const { id } = asking;
		const n = rows.findIndex((r) => r.id === id);
		working = true;
		try {
			// A copy of this window into the report goes first (spec 4.4). A lock held only for a moment by a
			// cleanup elsewhere gets one more try.
			let result = await removeVideoOf(id);
			if (result === 'gesperrt' && !(await copyRunningElsewhere(id)) && !(await isHeld(reportLock(id)))) {
				result = await removeVideoOf(id);
			}
			// The list follows the broadcast of the removal.
			if (result === 'gesperrt') {
				notes = { ...notes, [id]: { art: 'gesperrt', text: (await copyRunningElsewhere(id)) ? KOPIE : ANDERES_FENSTER } };
			} else {
				feelDone();
				danach = (rows[n + 1] ?? rows[n - 1])?.id ?? null;
			}
		} catch {
			notes = { ...notes, [id]: { art: 'fehler', text: 'Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.' } };
		} finally {
			working = false;
		}
		back();
	}
</script>

<Sheet name="speicher" title="Speicher">
	{#if rows.length}
		<p><strong>{total}</strong> belegt, fast alles davon sind Videos. Tippe auf einen Report, um sein Video zu entfernen.</p>
		<ul class="liste" bind:this={list}>
			{#each rows as row (row.id)}
				<li data-row={row.id}>
					<button type="button" class="zeile" aria-haspopup="dialog" onclick={() => ask(row)}>
						<span class="text">
							<span class="item">{row.fahrerin}</span>
							<span class="angaben">{row.datum}</span>
						</span>
						<span class="groesse">{row.video}</span>
						<Icon name="bogen" size={18} />
					</button>
					{#if notes[row.id]}<p class={['hinweis', notes[row.id].art]} role="status">{notes[row.id].text}</p>{/if}
				</li>
			{/each}
		</ul>
	{:else}
		<p><strong>{total}</strong> belegt. Kein Report hat ein Video.</p>
	{/if}
</Sheet>
<Sheet name="speicher-video" title="Video entfernen?" busy={working}>
	{#if asking}<p>Das Video aus dem Report {asking.fahrerin === 'Ohne Namen' ? 'ohne Namen' : `von ${asking.fahrerin}`} vom {asking.datum} wird von diesem Gerät gelöscht. Bewertung und Standbilder bleiben.</p>{/if}
	{#snippet footer()}
		<Button variant="leise" disabled={working} onclick={back}>Behalten</Button>
		<Button variant="weg" busy={working} busyLabel="Wird entfernt" onclick={remove}>Video entfernen</Button>
	{/snippet}
</Sheet>

<style>
	p {
		margin: 0;
		font-size: 1rem;
		line-height: 1.4;
	}
	strong {
		font-weight: 650;
		color: var(--color-text-strong);
	}
	/* The rows reach the edges of the sheet, over the padding of its content. */
	.liste {
		--innen: 16px;
		margin: 0 calc(-1 * var(--innen));
		padding: 0;
		list-style: none;
	}
	li {
		border-top: 1px solid var(--color-border-soft);
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: 8px 12px;
		width: 100%;
		min-height: 60px;
		padding: 8px var(--innen);
		border: 0;
		background: transparent;
		text-align: left;
		font: inherit;
		color: var(--color-text-muted);
	}
	.zeile:focus-visible {
		outline-offset: -2px;
	}
	.text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.item {
		overflow-wrap: anywhere;
	}
	.angaben {
		font-size: 0.875rem;
		line-height: 1.125rem;
	}
	.groesse {
		font-family: var(--font-mono);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		color: var(--color-text-strong);
	}
	.hinweis {
		padding: 0 var(--innen) 10px;
	}
	.hinweis.gesperrt {
		color: var(--color-state-warning);
	}
	.hinweis.fehler {
		color: var(--color-state-error);
	}
	@media (hover: hover) {
		.zeile:hover {
			background: var(--color-surface);
		}
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.liste {
			--innen: 24px;
		}
	}
</style>
