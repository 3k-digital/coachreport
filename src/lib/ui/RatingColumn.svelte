<script lang="ts">
	import type { Snippet } from 'svelte';
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { STATIONS } from '#lib/report/route.ts';
	import AmpelRail from './AmpelRail.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import LightStrip from './LightStrip.svelte';

	/**
	 * „Bewerten“ on the PC (spec 2, 6.5): the column right of the video, from the state of all features down to the way to
	 * the next one. Only the input (`children`) rolls, so everything else keeps its place with a long hint too. Each key
	 * of spec 2, 7.5 has its cap here.
	 */
	type Props = {
		/** Name of the current feature for a screen reader, „Merkmal 5 von 17“. */
		name: string;
		gruppe: string;
		children: Snippet;
	};

	let { name, gruppe, children }: Props = $props();

	const frame = useFrame();
	const merkmal = $derived(frame.liste[frame.index]);
	const rated = $derived(frame.liste.filter((m) => m.ampel).length);
</script>

{#snippet weiter(dir: 1 | -1)}
	{@const to = frame.nachbar(dir)}
	{@const station = to && 'station' in to ? STATIONS.find((s) => s.key === to.station)!.name : null}
	<button
		type="button"
		aria-label={station ? undefined : dir < 0 ? 'Voriges Merkmal' : 'Nächstes Merkmal'}
		aria-keyshortcuts={dir < 0 ? 'ArrowUp' : 'ArrowDown'}
		onclick={(event) => {
			frame.step(dir);
			releaseAfterPointer(event);
		}}
	>
		{station ? `Zu „${station}“` : dir < 0 ? 'Voriges' : 'Nächstes'}
		<kbd class="taste" aria-hidden="true"><Icon name={dir < 0 ? 'auf' : 'ab'} size={12} /></kbd>
	</button>
{/snippet}

<div class="spalte">
	<!-- No `aria-haspopup`: after a click the space bar belongs to the video (focus.ts). -->
	<button
		type="button"
		class="stand"
		onclick={(event) => {
			void openSheet('inhalt');
			releaseAfterPointer(event);
		}}
	>
		<b>{rated} von {frame.liste.length} bewertet</b>
		<span><Icon name="inhalt" size={18} />Alle Merkmale</span>
	</button>
	<div class="streifen"><LightStrip levels={frame.liste.map((m) => m.ampel)} current={frame.index} /></div>
	<section aria-label={name}>
		<div class="merkmal">
			<p>{gruppe}</p>
			<h2>{merkmal.kurz}</h2>
		</div>
		<div class="ampelplatz">
			<AmpelRail merkmal={merkmal.kurz} wert={merkmal.ampel} form="reihe" namen tasten disabled={frame.nurLesen} onwert={(wert) => frame.rate(wert)} />
		</div>
		<div class="eingabe">{@render children()}</div>
	</section>
	<nav aria-label="Merkmal wechseln">{@render weiter(-1)}{@render weiter(1)}</nav>
</div>

<style>
	/* As high as the station (Panel.svelte), so the foot stands at the lower edge of the window. */
	.spalte {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
	}
	.stand {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 40px;
		padding: 0 20px;
		border: 0;
		background: transparent;
		font: inherit;
		font-size: 0.875rem;
		color: var(--color-text-strong);
	}
	b {
		font-weight: 600;
	}
	.stand span {
		display: flex;
		align-items: center;
		gap: 6px;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	.streifen {
		--streifen: 6px;
		--streifen-luecke: 2px;
		flex: none;
		padding: 0 20px;
	}
	section {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.merkmal {
		flex: none;
		min-height: 76px;
		padding: 16px 20px 12px;
	}
	p {
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	h2 {
		margin: 2px 0 0;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.25rem;
		line-height: 1.5rem;
		letter-spacing: -0.01em;
		text-wrap: balance;
		color: var(--color-text-strong);
	}
	.ampelplatz {
		flex: none;
		padding: 0 20px;
	}
	.eingabe {
		flex: 1;
		min-height: 0;
	}
	nav {
		flex: none;
		display: grid;
		grid-template-columns: 1fr 1fr;
		height: 48px;
		border-top: 1px solid var(--color-border-soft);
	}
	nav button {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 0 20px;
		border: 0;
		background: transparent;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1rem;
		line-height: 1;
		color: var(--color-text-strong);
	}
	/* The caps stand at the outer edges. */
	nav button:first-child {
		flex-direction: row-reverse;
		justify-content: flex-end;
	}
	nav button:last-child {
		justify-content: flex-end;
		border-left: 1px solid var(--color-border-soft);
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	@media (hover: hover) {
		nav button:hover {
			background: var(--color-surface);
		}
		.stand:hover span {
			color: var(--color-text-strong);
		}
	}
</style>
