<script lang="ts">
	import { followLink } from '#lib/app/nav.svelte.ts';
	import type { RowView } from '#lib/app/overview.ts';
	import Icon from './Icon.svelte';
	import LightStrip from './LightStrip.svelte';

	/**
	 * „Weiter bei ‹Fahrer*in›“ (spec 2, 5.1): the report changed last, one tap away. On the phone a bar over
	 * „Neuer Report“, in the wide layout a panel beside it. `href` leads where the report goes on.
	 */
	let { row, href }: { row: RowView; href: string } = $props();

	const stand = $derived(row.gewaehlt > 0 && row.bewertet === row.gewaehlt ? 'Alles bewertet' : `${row.bewertet} von ${row.gewaehlt} bewertet`);
</script>

<a {href} class="karte" onclick={followLink}>
	<span class="wer">Weiter bei {row.fahrerin}</span>
	{#if row.fahraufgabe}<span class="aufgabe">{row.fahraufgabe}</span>{/if}
	<span class="stand">{stand}</span>
	{#if row.katalog}<span class="katalog">{row.katalog}</span>{/if}
	<span class="pfeil"><Icon name="winkel" /></span>
	<span class="streifen"><LightStrip levels={row.levels} /></span>
</a>

<style>
	.karte {
		--streifen: 6px;
		--streifen-luecke: 2px;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto 22px;
		column-gap: 10px;
		padding: 12px 16px;
		border-top: 1px solid var(--color-border);
		background: var(--color-surface-2);
		color: var(--color-text-strong);
		text-decoration: none;
	}
	.karte:focus-visible {
		outline-offset: -2px;
	}
	/* The name has the whole width up to the arrow, so an ordinary one is never cut. */
	.wer {
		grid-column: 1 / 3;
		overflow-wrap: anywhere;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.0625rem;
		line-height: 1.375rem;
	}
	.aufgabe {
		overflow-wrap: anywhere;
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	.stand {
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	/* As in the rows of the list: the version at its end counts, so it may break. */
	.katalog {
		grid-column: 1 / 3;
		margin-top: 2px;
		overflow-wrap: anywhere;
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	.pfeil {
		grid-area: 1 / 3 / 3 / 4;
		align-self: center;
	}
	.streifen {
		grid-column: 1 / -1;
		margin-top: 8px;
	}
	/* Large type on a narrow phone. */
	@container (max-width: 17rem) {
		.aufgabe,
		.stand {
			grid-column: 1 / 3;
		}
		.pfeil {
			grid-row-end: 4;
		}
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.karte {
			padding: 14px 16px;
			border: 1px solid var(--color-border);
			border-radius: var(--radius-micro);
			background: var(--color-ground);
		}
	}
	@media (hover: hover) {
		.karte:hover {
			border-color: var(--color-text-strong);
		}
	}
</style>
