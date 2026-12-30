<script lang="ts">
	import { followLink } from '#lib/app/nav.svelte.ts';
	import type { RowView } from '#lib/app/overview.ts';
	import Icon from './Icon.svelte';
	import LightStrip from './LightStrip.svelte';

	/**
	 * One report in the list of the start page (spec 2, 5.1); the whole row opens it where it goes on (`href`).
	 * Phone: name with one line below, at the right how far it is, as a number and as a strip. Wide layout: the columns
	 * of the table, whose heads the start page sets.
	 */
	let { row, href, wide = false }: { row: RowView; href: string; wide?: boolean } = $props();
</script>

<!-- The space stands before the span: at its start it would be trimmed. -->
{#snippet stand()}{row.bewertet} von {row.gewaehlt} <span class="sr">Merkmalen bewertet</span>{/snippet}

<a {href} class={['report', { wide }]} onclick={followLink}>
	{#if wide}
		<span class="text">
			<span class={['wer', { ohne: row.namenlos }]}>{row.fahrerin}</span>
			{#if row.fahraufgabe}<span class="zeile">{row.fahraufgabe}</span>{/if}
			{#if row.katalog}<span class="zeile">{row.katalog}</span>{/if}
		</span>
		<span class="angabe">{row.disziplin}</span>
		<span class="zahl">{row.datum}</span>
		<span class="angabe">{row.speicher}</span>
		<LightStrip levels={row.levels} />
		<span class="zahl rechts">{@render stand()}</span>
	{:else}
		<span class="text">
			<span class={['wer', { ohne: row.namenlos }]}>{row.fahrerin}</span>
			<!-- The day without the year; the table of the wide layout has both. -->
			<span class="zeile">{row.datum.slice(0, 6)} · {row.fahraufgabe || row.disziplin}</span>
		</span>
		<span class="wert">
			<span class="zahl">{@render stand()}</span>
			<LightStrip levels={row.levels} />
		</span>
		<span class="zeichen"><Icon name="winkel" size={18} /></span>
	{/if}
</a>

<style>
	.report {
		--streifen: 6px;
		--streifen-luecke: 1px;
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		column-gap: 12px;
		min-height: 60px;
		padding: 9px 16px;
		color: inherit;
		text-decoration: none;
	}
	.report:focus-visible {
		outline-offset: -2px;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.wer,
	.zeile {
		overflow-wrap: anywhere;
	}
	.wer {
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.3125rem;
		color: var(--color-text-strong);
	}
	.ohne {
		font-weight: 500;
		color: var(--color-text-muted);
	}
	.zeile {
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	/* As wide as „17 von 17“, so the strips of all rows stand below each other. */
	.wert {
		display: flex;
		flex-direction: column;
		gap: 5px;
		min-width: 6.5rem;
		text-align: right;
	}
	.zahl {
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 0.875rem;
		line-height: 1.125rem;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
	}
	.rechts {
		text-align: right;
	}
	.zeichen {
		margin-right: -4px;
		color: var(--color-text-muted);
	}
	/* Large type on a narrow phone: the value stands below its name. */
	@container (max-width: 17rem) {
		.report {
			grid-template-columns: minmax(0, 1fr) auto;
			row-gap: 6px;
		}
		.wert {
			grid-area: 2 / 1;
			text-align: left;
		}
		.zeichen {
			grid-area: 1 / 2 / 3;
		}
	}

	/* The table of the wide layout: the same columns as the heads on the start page. */
	.wide {
		--streifen: 8px;
		--streifen-luecke: 2px;
		grid-template-columns: var(--spalten);
		column-gap: 16px;
		min-height: 54px;
		padding: 8px 16px;
	}
	.wide .text {
		gap: 0;
	}
	.angabe {
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text);
	}

	@media (hover: hover) {
		.report:hover {
			background: var(--color-surface);
		}
	}
</style>
