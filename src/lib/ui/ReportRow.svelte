<script lang="ts">
	import { followLink } from '#lib/app/nav.svelte.ts';
	import type { RowView } from '#lib/app/overview.ts';
	import Icon from './Icon.svelte';
	import LightStrip from './LightStrip.svelte';

	/**
	 * One report in the list of the start page (spec 2, 5.1); the whole row opens it where it goes on (`href`).
	 * Phone: the lines under each other with the strip below. Wide layout: the columns of the table, whose
	 * heads the start page sets.
	 */
	let { row, href, wide = false }: { row: RowView; href: string; wide?: boolean } = $props();
</script>

{#snippet wer()}
	<span class={['wer', { ohne: row.namenlos }]}>{row.fahrerin}</span>
	{#if row.fahraufgabe}<span class="zeile">{row.fahraufgabe}</span>{/if}
{/snippet}
<!-- The space stands before the span: at its start it would be trimmed. -->
{#snippet stand()}{row.bewertet} von {row.gewaehlt} <span class="sr">Merkmalen bewertet</span>{/snippet}

<a {href} class={['report', { wide }]} onclick={followLink}>
	{#if wide}
		<span class="text">
			{@render wer()}
			{#if row.katalog}<span class="zeile ganz">{row.katalog}</span>{/if}
		</span>
		<span class="angabe">{row.disziplin}</span>
		<span class="zahl">{row.datum}</span>
		<span class="angabe">{row.speicher}</span>
		<LightStrip levels={row.levels} />
		<span class="zahl rechts">{@render stand()}</span>
	{:else}
		<span class="text">
			{@render wer()}
			<span class="zeile klein">{row.disziplin} · {row.speicher}</span>
			{#if row.katalog}<span class="zeile klein ganz">{row.katalog}</span>{/if}
		</span>
		<span class="text rechts">
			<!-- The day without the year, as in the draft; the table of the wide layout has both. -->
			<span class="zahl">{row.datum.slice(0, 6)}</span>
			<span class="zahl">{@render stand()}</span>
		</span>
		<span class="zeichen"><Icon name="winkel" size={18} /></span>
		<span class="streifen"><LightStrip levels={row.levels} /></span>
	{/if}
</a>

<style>
	.report {
		--streifen: 4px;
		--streifen-luecke: 2px;
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		column-gap: 12px;
		padding: 9px 12px 10px;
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
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.wer {
		font-size: 16px;
		font-weight: 600;
		line-height: 20px;
		color: var(--color-text-strong);
	}
	.ohne {
		font-weight: 500;
		color: var(--color-text-muted);
	}
	.zeile {
		font-size: 14px;
		line-height: 18px;
		color: var(--color-text-muted);
	}
	.klein {
		font-size: 13px;
	}
	/* The version at its end counts, so this line may break. */
	.ganz {
		overflow-wrap: anywhere;
		white-space: normal;
	}
	.zahl {
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 12px;
		line-height: 18px;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
	}
	.rechts {
		text-align: right;
	}
	.zeichen {
		align-self: center;
		margin-right: -4px;
		color: var(--color-text-muted);
	}
	/* On the line of the name. */
	.text > .zahl:first-child {
		line-height: 20px;
	}
	.streifen {
		grid-column: 1 / -1;
		margin-top: 5px;
	}

	/* The table of the wide layout: the same columns as the heads on the start page. */
	.wide {
		--streifen: 8px;
		grid-template-columns: var(--spalten);
		column-gap: 16px;
		align-items: center;
		min-height: 54px;
		padding: 8px 16px;
	}
	.wide .text {
		gap: 0;
	}
	.angabe {
		font-size: 14px;
		line-height: 18px;
		color: var(--color-text);
	}
	.wide .zahl {
		font-size: 13px;
	}

	@media (hover: hover) {
		.report:hover {
			background: var(--color-surface);
		}
	}
</style>
