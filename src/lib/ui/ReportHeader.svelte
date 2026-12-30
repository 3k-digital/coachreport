<script lang="ts">
	import { followLink, goStart, openSheet } from '#lib/app/nav.svelte.ts';
	import { LIMITS } from '#lib/format/limits.ts';
	import { videoView } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { stationHref, STATIONS, type StationKey } from '#lib/report/route.ts';
	import Band from './Band.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import LightStrip from './LightStrip.svelte';

	/**
	 * The header of a report (spec 2, 3.3 and 6.2) with the band below it. Phone: arrow, station, name and the number of the feature, the
	 * light strip right below them without a row of its own. PC: arrow, name with task, and the links to the four stations.
	 * The content sheet opens by a tap on the header, on the PC on the name (spec 2, 8.1). A phone held sideways
	 * has none, except while the report opens: then nothing else leads back.
	 */
	let { element = $bindable() }: { element?: HTMLElement } = $props();

	const frame = useFrame();
	const report = $derived(frame.report);
	const name = $derived(report ? report.fahrerin.trim() || 'Ohne Namen' : '');
	/** While a video is on its way into the report, every station says so here (spec 2, 11.2). */
	const unterwegs = $derived.by(() => {
		if (frame.videowahl?.prueft) return 'Video wird geprüft';
		const v = videoView();
		return report && v.art === 'kopie' ? `Video: ${Math.round(v.progress * 100)} % gespeichert` : '';
	});
	const titel = $derived(STATIONS.find((s) => s.key === frame.station)!.name);
	const rated = $derived(frame.liste.filter((m) => m.ampel).length);

	/** „11/17“ at „Bewerten“, „2/3“ at „Fazit“ once a fault is ranked. */
	function count(station: StationKey): string {
		if (station === 'bewerten' && frame.liste.length) return `${rated}/${frame.liste.length}`;
		if (station === 'fazit' && report?.rangfolge.length) return `${report.rangfolge.length}/${LIMITS.fehler}`;
		return '';
	}
</script>

<div class="oben" bind:this={element}>
	<header class={{ pc: frame.pc }} hidden={frame.quer && report !== null}>
		<button type="button" class="zu" aria-label="Zur Startseite" onclick={goStart}><Icon name="links" size={20} /></button>
		<h1 class={{ sr: frame.pc }}>{titel}</h1>
		{#if frame.pc}
			<p class="wer">
				{#if report}
					<!-- No `aria-haspopup`: after a click the space bar belongs to the video (focus.ts). -->
					<button
						type="button"
						aria-label={[name, unterwegs || report.fahraufgabe, 'Inhalt des Reports öffnen'].filter(Boolean).join(', ')}
						onclick={(event) => {
							void openSheet('inhalt');
							releaseAfterPointer(event);
						}}><Icon name="inhalt" size={18} /><b>{name}</b>{unterwegs || report.fahraufgabe}</button
					>
				{/if}
			</p>
			<!-- Links, not tabs: a tab promises the arrow keys, and those belong to the video (spec 2, 7.5). -->
			<nav aria-label="Stationen">
				{#each STATIONS as s (s.key)}
					<a
						href={stationHref(s.key, frame.id)}
						aria-current={s.key === frame.station ? 'page' : undefined}
						onclick={(event) => {
							followLink(event);
							releaseAfterPointer(event);
						}}
						onkeydown={(event) => {
							// Like everything else in the header it also takes the space bar, which else did nothing here.
							if (event.key !== ' ') return;
							event.preventDefault();
							event.currentTarget.click();
						}}>{s.name}{#if count(s.key)}<span>{count(s.key)}</span>{/if}</a
					>
				{/each}
			</nav>
		{:else}
			<p class="wer">{unterwegs || name}</p>
			{#if frame.station === 'bewerten' && frame.index >= 0}
				<span class="zaehler" role="img" aria-label="Merkmal {frame.index + 1} von {frame.liste.length}"
					><b>{frame.index + 1}</b>/{frame.liste.length}</span
				>
			{/if}
			{#if report}<button type="button" class="alles" aria-label="Inhalt des Reports öffnen" aria-haspopup="dialog" onclick={() => openSheet('inhalt')}></button>{/if}
			<div class="streifen"><LightStrip levels={frame.liste.map((m) => m.ampel)} current={frame.station === 'bewerten' ? frame.index : undefined} /></div>
		{/if}
	</header>
	<Band />
</div>

<style>
	/* Header and band, above the sheet, which slides below them. */
	.oben {
		position: absolute;
		inset: 0 0 auto;
		z-index: 2;
	}
	/* The line lies outside, so the header counts 44 px (spec 2, 3.3). */
	header {
		position: relative;
		/* Held sideways the arrow stands beside the notch. */
		margin: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 16px 10px 48px;
		background: var(--color-ground);
	}
	header[hidden] {
		display: none;
	}
	header::after {
		content: '';
		position: absolute;
		inset: auto 0 -1px;
		height: 1px;
		background: var(--color-divider);
		z-index: 1;
		pointer-events: none;
	}
	h1,
	p {
		margin: 0;
	}
	h1 {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1rem;
		line-height: 1;
		color: var(--color-text-strong);
	}
	.zu {
		position: absolute;
		left: 0;
		top: 0;
		display: grid;
		place-items: center;
		width: 48px;
		height: 100%;
		padding: 0 0 10px 4px;
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
	}
	.wer {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.2;
		color: var(--color-text-muted);
	}
	.zaehler {
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 0.875rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
	}
	.zaehler b {
		font-weight: 700;
		color: var(--color-text-strong);
	}
	/* The whole header beside the cross opens the sheet. */
	.alles {
		position: absolute;
		inset: 0 0 0 48px;
		padding: 0;
		border: 0;
		background: transparent;
	}
	/* The veil of a press begins before the name of the station, not at its first letter. */
	.alles:active {
		box-shadow: -8px 0 var(--druck);
	}
	.alles:focus-visible,
	.zu:focus-visible {
		outline-offset: -2px;
	}
	.streifen {
		--streifen: 4px;
		--streifen-luecke: 2px;
		position: absolute;
		inset: auto 16px 4px;
		pointer-events: none;
	}

	/* Large type on a narrow phone: the name has a line of its own. */
	@container (max-width: 17rem) {
		header:not(.pc) {
			flex-wrap: wrap;
			align-content: center;
			gap: 2px 8px;
			padding-top: 4px;
		}
		header:not(.pc) h1 {
			flex: 1;
		}
		header:not(.pc) .wer {
			order: 1;
			flex-basis: 100%;
			overflow-wrap: anywhere;
			white-space: normal;
		}
	}

	.pc {
		display: grid;
		grid-template-columns: 48px 1fr auto 1fr;
		align-items: stretch;
		gap: 0;
		height: 48px;
		padding: 0;
	}
	.pc .zu {
		position: static;
		width: 48px;
		height: 48px;
		padding: 0;
	}
	.pc .wer {
		font-size: 1rem;
	}
	/* Beside the links in the middle there is little room, so they give way as far as rider and task need it. */
	@media (max-width: 1199px) {
		.pc .wer {
			min-width: auto;
			max-width: calc(100vw - 448px);
			overflow: clip;
		}
	}
	.wer button {
		position: relative;
		max-width: 100%;
		height: 100%;
		padding: 0 12px 0 0;
		overflow: hidden;
		text-overflow: ellipsis;
		border: 0;
		background: transparent;
		font: inherit;
		color: inherit;
	}
	.wer button:focus-visible {
		outline-offset: -4px;
	}
	/* The sign that the name opens the content, as at the title line of the phone. */
	.wer :global(.icon) {
		display: inline-block;
		margin-right: 8px;
		vertical-align: -4px;
	}
	.pc .wer b {
		margin-right: 10px;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1rem;
		color: var(--color-text-strong);
	}
	nav {
		display: flex;
	}
	nav a {
		position: relative;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 16px;
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1rem;
		line-height: 1;
		text-decoration: none;
		color: var(--color-text-muted);
	}
	nav span {
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-muted);
	}
	[aria-current] {
		color: var(--color-text-strong);
	}
	[aria-current]::after {
		content: '';
		position: absolute;
		inset: auto 16px 0;
		height: 3px;
		background: var(--color-text-strong);
	}
	nav a:focus-visible {
		outline-offset: -4px;
	}
	@media (hover: hover) {
		.zu:hover,
		nav a:hover {
			color: var(--color-text-strong);
		}
		.wer button:hover b {
			text-decoration: underline;
			text-underline-offset: 3px;
		}
	}
</style>
