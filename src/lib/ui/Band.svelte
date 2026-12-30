<script lang="ts">
	import { layout } from '#lib/app/layout.svelte.ts';
	import { page } from '$app/state';
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { openOrReload } from '#lib/app/startup.svelte.ts';
	import type { SheetKey } from '#lib/app/sheet-key.ts';
	import { bandOf, type BandArt } from '#lib/report/band.ts';
	import { current, videoNote } from '#lib/report/current.svelte.ts';
	import { saveState } from '#lib/report/save-state.svelte.ts';
	import Icon from './Icon.svelte';

	/**
	 * A state of the report in one line below the header, which holds it, with at most one button (spec 2, 11.1): it opens a sheet, or
	 * does something at once (`tut`). On a phone held sideways there is none: a sheet would wait for the phone to be
	 * turned back.
	 */
	/** The states of a report count in its stations only; a page that is opened from there keeps it open. */
	const inReport = $derived(page.route.id?.startsWith('/report/(stationen)') ?? false);
	const art = $derived(
		bandOf({
			voll: saveState.full,
			gestoert: saveState.failed,
			note: inReport ? videoNote() : null,
			readOnly: inReport ? current.readOnly : null
		})
	);

	const NUR_LESEN = 'Hier kannst du nur lesen.';
	const BANDS: Record<BandArt, { was: string; dazu?: string; knopf?: { text: string } & ({ bogen: SheetKey } | { tut: () => void }) }> = {
		voll: { was: 'Änderungen werden nicht gespeichert.', dazu: 'Der Speicher ist voll.', knopf: { text: 'Freigeben', bogen: 'speicher' } },
		gestoert: { was: 'Änderungen werden nicht gespeichert.', knopf: { text: 'Neu laden', tut: () => void openOrReload() } },
		video: { was: 'Das Video ist nicht gespeichert.', knopf: { text: 'Ansehen', bogen: 'video' } },
		'anderes-fenster': { was: 'In einem anderen Fenster geöffnet.', dazu: NUR_LESEN },
		kopie: { was: 'Für diesen Report wird gerade ein Video gespeichert.', dazu: NUR_LESEN }
	};
</script>

{#if art}
	{@const { was, dazu, knopf } = BANDS[art]}
	<!-- What gets lost is announced at once, the rest politely. -->
	<div class="band" role={knopf ? 'alert' : 'status'} data-testid="band">
		<Icon name={knopf ? 'fehler' : 'info'} size={20} />
		<p><strong>{was}</strong>{dazu ? ` ${dazu}` : ''}</p>
		{#if knopf && !layout.sideways}
			{#if 'bogen' in knopf}
				<button type="button" class="textknopf" aria-haspopup="dialog" onclick={() => openSheet(knopf.bogen)}>{knopf.text}<Icon name="bogen" size={18} /></button>
			{:else}
				<button type="button" class="textknopf" onclick={knopf.tut}>{knopf.text}</button>
			{/if}
		{/if}
	</div>
{/if}

<style>
	.band {
		flex: none;
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 40px;
		padding: 4px max(16px, env(safe-area-inset-right)) 4px max(16px, env(safe-area-inset-left));
		border-bottom: 1px solid var(--color-border-soft);
		background: var(--color-surface-2);
		font-size: 1rem;
		line-height: 1.3125rem;
		color: var(--color-text);
	}
	.band > :global(.icon) {
		flex: none;
		color: var(--color-text-muted);
	}
	p {
		flex: 1;
		min-width: 0;
		margin: 0;
	}
	strong {
		font-weight: 600;
		color: var(--color-text-strong);
	}
	button {
		flex: none;
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		margin: -4px;
		padding: 0 4px;
		border: 0;
		background: transparent;
		font-weight: 700;
		color: var(--color-pulse-text);
	}
</style>
