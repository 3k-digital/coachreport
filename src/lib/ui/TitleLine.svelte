<script lang="ts">
	import type { Snippet } from 'svelte';
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { stufenwort } from './AmpelRail.svelte';
	import { drag } from './drag.ts';
	import FeatureRow from './FeatureRow.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * The title line of the sheet on the phone (spec 2, 3.3 and 6.3): the button of the content sheet and the short title.
	 * At a feature the title is a button too: it makes the sheet large or small beside an upright video, otherwise it
	 * opens the wording. Beside an upright video the line also pulls the sheet up and down; the swipe to another feature
	 * belongs to the whole sheet (Panel.svelte). While the next feature is about to follow a line runs along the lower
	 * edge; after the last one „Alle Merkmale bewertet“ and „Zum Fazit“ stand here (spec 2, 7.2). Where the title opens
	 * the sheet, that sentence takes only its words: hint and stills of the last feature stay within reach. In „Teilen“
	 * „Ansehen“ at the end of the line opens all pages of the PDF (Preview.svelte).
	 */
	type Props = {
		titel: string;
		/** The level of the feature as a word; empty where the traffic light shows its names (spec 2, 7.1). */
		wort: string;
		laeuft: boolean;
		angebot: boolean;
		/** All titles that can stand here: the line is as high as the longest one needs, so nothing moves with the feature. */
		alle: string[];
		/** In place of the title: the two halves of a station. */
		children?: Snippet;
	};

	let { titel, wort, laeuft, angebot, alle, children }: Props = $props();

	const frame = useFrame();
	const FERTIG = 'Alle Merkmale bewertet';
	const offen = $derived(frame.faltbar ? frame.gross : frame.wortlaut);
	const fertig = $derived(angebot && frame.faltbar);

	const ziehen = drag({
		axis: 'senkrecht',
		on: () => frame.lage.zweiGroessen,
		onstart: () => frame.lage.zweiGroessen && frame.index >= 0,
		onmove: ({ wegY }) => frame.zieheBlatt(wegY),
		onend: ({ vy }, cancelled) => frame.lasseBlatt(cancelled ? null : vy)
	});

	function press(event: MouseEvent): void {
		if (frame.faltbar) frame.falte(!frame.gross);
		else frame.wortlaut = !frame.wortlaut;
		releaseAfterPointer(event);
	}
</script>

{#snippet merkmal(kurz: string, stufe: string)}
	<h2>
		<button type="button" class="titel textknopf" aria-expanded={offen} aria-controls={frame.faltbar ? 'station' : undefined} onclick={press}>
			<span class={['kurz', { fertig }]}>{fertig ? FERTIG : kurz}</span>
			{#if stufe}
				<span class={['wort', { offen: stufe === 'offen', gross: frame.gross }]}>
					{#if frame.faltbar}<Icon name="hoch" size={16} />{/if}{stufe}
				</span>
			{/if}
		</button>
	</h2>
{/snippet}

<div class="titelzeile" style:height="{frame.lage.titel.h}px" {@attach frame.station === 'bewerten' && ziehen}>
	{#if frame.faltbar}<span class="griff" aria-hidden="true"></span>{/if}
	<button type="button" class="inhalt" aria-label="Alle Merkmale und Stationen" aria-haspopup="dialog" onclick={() => openSheet('inhalt')}
		><Icon name="inhalt" size={20} /></button
	>
	{#if children}
		{@render children()}
	{:else if frame.station === 'bewerten' && frame.index >= 0}
		<div class="fenster" aria-live="polite" inert={angebot && !fertig}>
			<FeatureRow>
				{#snippet children(id, jetzt)}
					{@const andere = jetzt ? undefined : frame.liste.find((m) => m.id === id)}
					{#if andere}{@render merkmal(andere.kurz, wort && stufenwort(andere.ampel))}{:else}{@render merkmal(titel, wort)}{/if}
				{/snippet}
			</FeatureRow>
		</div>
		<div role="status">
			{#if angebot}
				<div class={['angebot', { neben: fertig }]}>
					{#if !fertig}<span>{FERTIG}</span>{/if}
					<button type="button" onclick={() => frame.goTo('fazit')}><span>Zum Fazit</span></button>
				</div>
			{/if}
		</div>
	{:else}
		<h2 class="nur">{titel}</h2>
		{#if frame.vorschau?.bereit}
			<button type="button" class="ansehen" aria-haspopup="dialog" onclick={() => openSheet('vorschau')}>Ansehen<Icon name="bogen" size={18} /></button>
		{/if}
	{/if}
	<!-- Above and below 2 px of air. -->
	<div class={['mass', { stufe: wort, haelften: children, ansehen: frame.vorschau?.bereit }]} aria-hidden="true" bind:offsetHeight={null, (h) => (frame.titelzeile = (h ?? 0) + 4)}>
		{#each alle as t (t)}<span data-t={t}></span>{/each}
	</div>
	<span class={['lauf', { laeuft }]} aria-hidden="true"></span>
</div>

<style>
	.titelzeile {
		position: relative;
		flex: none;
		display: flex;
		align-items: center;
		touch-action: pinch-zoom;
		user-select: none;
	}
	/* The line on top lies over the buttons, so they keep the whole height of the row for the finger. */
	.titelzeile::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 1px;
		background: var(--color-border-soft);
		pointer-events: none;
	}
	/* On the edge between the bars: this line can be moved. */
	.griff {
		position: absolute;
		z-index: 1;
		left: 50%;
		top: -2px;
		width: 36px;
		height: 3px;
		margin-left: -18px;
		background: var(--color-border);
		pointer-events: none;
	}
	button {
		padding: 0;
		border: 0;
		background: transparent;
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.inhalt {
		flex: none;
		display: grid;
		place-items: center;
		align-self: stretch;
		width: 48px;
		padding-left: 4px;
		color: var(--color-text-muted);
	}
	.fenster {
		flex: 1;
		align-self: stretch;
		min-width: 0;
		overflow: clip;
	}
	h2 {
		height: 100%;
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.125rem;
		color: var(--color-text-strong);
	}
	.nur {
		height: auto;
	}
	.ansehen {
		align-self: stretch;
		display: flex;
		align-items: center;
		gap: 6px;
		margin-left: auto;
		padding: 0 16px 0 12px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	.titel {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 100%;
		font: inherit;
		color: inherit;
		text-align: left;
	}
	.kurz {
		flex: 1;
		min-width: 0;
		letter-spacing: -0.01em;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.fertig {
		line-height: 1.0625rem;
	}
	.kurz:last-child {
		padding-right: 16px;
	}
	.wort {
		flex: none;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		width: calc(3rem + 16px);
		padding-right: 16px;
		font-size: 0.875rem;
		font-weight: 700;
		line-height: 1.125rem;
	}
	.wort.offen {
		font-weight: 500;
		color: var(--color-text-faint);
	}
	.wort > :global(.icon) {
		stroke-width: 2.5;
		color: var(--color-text-muted);
		transition: transform var(--dur-auftritt) var(--ease-cine);
	}
	.wort.gross > :global(.icon) {
		transform: rotate(180deg);
	}
	/* Out of sight, as wide as the title. */
	.mass {
		position: absolute;
		inset: 0 0 auto 48px;
		display: grid;
		padding-right: 16px;
		visibility: hidden;
		pointer-events: none;
	}
	.mass > span {
		grid-area: 1 / 1;
		letter-spacing: -0.01em;
		overflow-wrap: anywhere;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.125rem;
	}
	.mass > span::before {
		content: attr(data-t);
	}
	.mass.stufe {
		padding-right: calc(3rem + 24px);
	}
	.mass.ansehen {
		padding-right: calc(4rem + 52px);
	}
	/* As the tabs in Panel.svelte: below each other where they do not fit side by side. */
	.mass.haelften {
		display: flex;
		flex-wrap: wrap;
		padding-right: 0;
	}
	.mass.haelften > span {
		min-height: 36px;
		max-width: 100%;
		padding: 0 12px 0 0;
		hyphens: auto;
		margin-right: 12px;
	}
	/* Large type: a long word gets a hyphen. */
	@container (max-width: 17rem) {
		.kurz,
		.mass > span {
			hyphens: auto;
		}
	}
	.lauf {
		position: absolute;
		inset: auto 0 0;
		height: 2px;
		background: var(--color-pulse);
		transform: scaleX(0);
		transform-origin: 0 0;
		pointer-events: none;
	}
	/* As long as the time to the next feature (weiter.ts). */
	.laeuft {
		transform: none;
		transition: transform 500ms linear;
	}
	.angebot {
		position: absolute;
		inset: 0 0 0 48px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		background: var(--color-ground);
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.125rem;
		color: var(--color-text-strong);
	}
	.angebot,
	.fertig {
		animation: auf var(--dur-auftritt) var(--ease-cine);
	}
	.neben {
		position: static;
		background: none;
	}
	@keyframes auf {
		from {
			opacity: 0;
		}
	}
	/* 40 px for the finger, drawn 28 px high. */
	.angebot button {
		flex: none;
		height: 40px;
		padding: 0 16px 0 12px;
		white-space: nowrap;
		color: inherit;
	}
	.neben button {
		padding-left: 0;
	}
	.angebot button span {
		display: flex;
		align-items: center;
		height: 28px;
		padding: 0 12px;
		border: 1px solid currentColor;
		border-radius: var(--radius-micro);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 0.875rem;
		line-height: 1;
	}
	@media (hover: hover) {
		.inhalt:hover {
			color: var(--color-text-strong);
		}
	}
</style>
