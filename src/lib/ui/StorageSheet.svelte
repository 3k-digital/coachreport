<script lang="ts">
	import { tick } from 'svelte';
	import { onReportsChanged } from '#lib/app/changes.ts';
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { noteQuestion, sheets } from '#lib/app/nav.svelte.ts';
	import { formatBytes, loadOverview, videoRows, type OverviewEntry } from '#lib/app/overview.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { removeVideoOf } from '#lib/report/current.svelte.ts';
	import { isHeld, reportLock } from '#lib/storage/locks.ts';
	import { copyRunningElsewhere } from '#lib/video/copy.svelte.ts';
	import Button from './Button.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * The sheet „Speicher“ (spec 6.1, 4.4, 4.6): total, the videos by size, „Video entfernen“ with the question in
	 * the row. Opened from the menu, in the wide layout also by the storage display of the start page, and by
	 * „Freigeben“ in the band on every page (4.5).
	 */

	type Note = { text: string; art: 'gesperrt' | 'fehler' };
	const ANDERES_FENSTER = 'In einem anderen Fenster geöffnet.';
	const KOPIE = 'Für diesen Report wird gerade ein Video gespeichert.';

	let entries = $state<OverviewEntry[]>([]);
	/** The row that asks „Behalten“ or „Entfernen“. */
	let asking = $state<string | null>(null);
	// „Entfernen“ comes up where „Video entfernen“ was, so a double tap must not reach it.
	$effect(() => {
		noteQuestion(asking);
		return () => noteQuestion(null);
	});
	let working = $state<string | null>(null);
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

	$effect(() => {
		if (!sheets.has('speicher')) return;
		asking = null;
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

	/** Keyboard users keep their place when the buttons of a row change; a tap leaves no focus (spec 6.8). */
	async function focusIn(id: string, name: string, keyboard: boolean): Promise<void> {
		if (!keyboard) return;
		await tick();
		list?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"] [data-knopf="${name}"]`)?.focus();
	}

	function ask(event: MouseEvent, id: string): void {
		asking = id;
		const { [id]: _old, ...rest } = notes;
		notes = rest;
		void focusIn(id, 'behalten', event.detail === 0);
	}

	function keep(event: MouseEvent, id: string): void {
		asking = null;
		void focusIn(id, 'fragen', event.detail === 0);
	}

	async function remove(id: string): Promise<void> {
		if (!app.db || working) return;
		working = id;
		try {
			// A copy of this window into the report goes first (spec 4.4). A lock held only for a moment by a
			// cleanup elsewhere gets one more try.
			let result = await removeVideoOf(id);
			if (result === 'gesperrt' && !(await copyRunningElsewhere(id)) && !(await isHeld(reportLock(id)))) {
				result = await removeVideoOf(id);
			}
			asking = null;
			// The list follows the broadcast of the removal.
			if (result === 'gesperrt') {
				notes = { ...notes, [id]: { art: 'gesperrt', text: (await copyRunningElsewhere(id)) ? KOPIE : ANDERES_FENSTER } };
			} else feelDone();
		} catch {
			asking = null;
			notes = { ...notes, [id]: { art: 'fehler', text: 'Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.' } };
		} finally {
			working = null;
		}
	}
</script>

<Sheet name="speicher" title="Speicher">
	{#if rows.length}
		<p><strong>{total}</strong> belegt, fast alles davon sind Videos. Entfernst du eines, bleiben Bewertung und Standbilder.</p>
		<ul class="liste" bind:this={list}>
			{#each rows as row (row.id)}
				<li class="zeile" data-row={row.id}>
					<span class="text">
						<span class="item">{row.fahrerin}</span>
						<span class="angaben">{row.datum} · <span class="ganz">{row.video}</span></span>
						{#if notes[row.id]}
							<span class={['klein', 'hinweis', notes[row.id].art]} role="status">{notes[row.id].text}</span>
						{/if}
					</span>
					<span class="knoepfe">
						{#if asking === row.id}
							<Button variant="flach" data-knopf="behalten" onclick={(event) => keep(event, row.id)}>Behalten</Button>
							<Button variant="weg" busy={working === row.id} busyLabel="Wird entfernt" onclick={() => remove(row.id)}>Entfernen</Button>
						{:else}
							<Button variant="leise" data-knopf="fragen" onclick={(event) => ask(event, row.id)}>Video entfernen</Button>
						{/if}
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p><strong>{total}</strong> belegt. Kein Report hat ein Video.</p>
	{/if}
</Sheet>

<style>
	p {
		margin: 0;
		font-size: 14px;
		line-height: 1.4;
	}
	strong {
		font-weight: 650;
		color: var(--color-text-strong);
	}
	/* The rows reach the edges of the sheet, over the padding of its content. */
	.liste {
		--innen: 12px;
		margin: 0 calc(-1 * var(--innen));
		padding: 0;
		list-style: none;
	}
	.zeile {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 12px;
		min-height: 56px;
		padding: 8px var(--innen);
		border-top: 1px solid var(--color-border-soft);
	}
	.text {
		flex: 1 1 140px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.item {
		overflow-wrap: anywhere;
	}
	.angaben {
		font-size: 13px;
		line-height: 18px;
		color: var(--color-text-muted);
	}
	.ganz {
		white-space: nowrap;
	}
	.knoepfe {
		display: flex;
		gap: 4px;
		margin-left: auto;
	}
	.knoepfe > :global(.knopf) {
		min-height: var(--ziel-klein);
		padding-inline: 12px;
	}
	.hinweis.gesperrt {
		color: var(--color-state-warning);
	}
	.hinweis.fehler {
		color: var(--color-state-error);
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.liste {
			--innen: 24px;
		}
	}
</style>
