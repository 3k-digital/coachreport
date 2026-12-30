<script lang="ts">
	import type { Snippet } from 'svelte';
	import { provideFrame } from '#lib/report/frame.svelte.ts';
	import ContentSheet from './ContentSheet.svelte';
	import FeatureList from './FeatureList.svelte';
	import { focusStation } from './focus.ts';
	import { clearDurationWarning } from './LoadReportFile.svelte';
	import Panel from './Panel.svelte';
	import RemoveVideoSheet from './RemoveVideoSheet.svelte';
	import ReportHeader from './ReportHeader.svelte';
	import Stage from './Stage.svelte';
	import TimeBar from './TimeBar.svelte';
	import ToolBar from './ToolBar.svelte';
	import VideoSheet from './VideoSheet.svelte';

	/**
	 * The frame of one report (spec 2, 6.2): header, stage with the one video, bars and the content of the station,
	 * each at the place `lage` computes. The layout of the stations makes a new one for another report, so nothing
	 * of the one before stays.
	 */
	let { children }: { children: Snippet } = $props();

	const frame = provideFrame();

	let area: HTMLElement | undefined = $state();
	let head: HTMLElement | undefined = $state();
	$effect(() => {
		if (area && head) return frame.measure(area, head);
	});

	// The warning about the video's duration after replacing from a report file shows once (spec 8.4).
	$effect(() => {
		void frame.station;
		return clearDurationWarning;
	});

	/**
	 * The one listener for the keys (spec 2, 7.5). None acts over an open sheet or while a notice covers the app
	 * (+layout.svelte), and during a composition (IME) they belong to the input method. A sheet that waits for a phone to
	 * be turned back is closed for that time (Sheet.svelte), so it does not count.
	 */
	function onkeydown(event: KeyboardEvent): void {
		if (event.isComposing) return;
		if (!frame.report || event.defaultPrevented || area?.closest('[inert]') || document.querySelector('dialog[open]')) return;
		frame.key(event);
	}

	// The keys lead on to another station without any focus, and a button that leads there may be gone. The Tab key has to
	// begin in the station then, not at the cross, and a screen reader goes on there.
	let before = frame.station;
	$effect(() => {
		if (frame.station === before) return;
		before = frame.station;
		focusStation();
	});

	let liste: HTMLElement | undefined = $state();
	// The list goes along with the current feature.
	$effect(() => {
		void [frame.merkmal, frame.lage.liste];
		liste?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
	});
</script>

<!-- Every touch and key stops an automatic advance, before it does anything else (spec 2, 7.2). -->
<svelte:window {onkeydown} onkeydowncapture={() => frame.beruehrt()} onpointerdowncapture={() => frame.beruehrt()} />

<!-- `data-wartet` hides the sheet. Not in „Teilen“: there nothing depends on the video, and the sheet covers the lower part of the preview. -->
<div
	bind:this={area}
	class={['rahmen', { leer: !frame.report }]}
	data-schreibt={frame.schreibt || undefined}
	data-bewegt={(frame.bewegt && frame.anordnung === 'handy') || undefined}
	data-wartet={(!frame.steht && frame.station !== 'teilen') || undefined}
>
	<ReportHeader bind:element={head} />
	{#if frame.gemessen}
		{#if frame.report}
			<Stage />
			{@render frame.vorschau?.buehne()}
			<TimeBar />
			<ToolBar />
		{/if}
		<!-- It stays while the report closes for a moment: a deletion that fails opens it again, with its message. -->
		<Panel>{@render children()}</Panel>
		{#if frame.report && frame.lage.liste && frame.index >= 0}
			{@const { x, y, b, h } = frame.lage.liste}
			<aside bind:this={liste} class="liste" aria-label="Alle Merkmale" style:width="{b}px" style:height="{h}px" style:transform="translate({x}px, {y}px)">
				<h2>Merkmale</h2>
				<FeatureList liste={frame.liste} aktuell={frame.merkmal} onselect={(id) => frame.select(id)} />
			</aside>
		{/if}
	{/if}
</div>
<ContentSheet />
<VideoSheet />
<RemoveVideoSheet />
{@render frame.bogen?.()}

<style>
	/*
	 * Everything inside stands at a computed place and moves only by `transform`. `clip`, not `hidden`: a field with
	 * the focus must never scroll the frame itself. The padding only carries the safe areas for `measure`.
	 */
	.rahmen {
		container-type: inline-size;
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: clip;
		padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
		background: var(--color-footage);
	}
	.leer {
		background: var(--color-ground);
	}
	[data-wartet] > :global(:is(.blatt, .schiene, .zeitleiste)) {
		visibility: hidden;
	}
	.liste {
		position: absolute;
		left: 0;
		top: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		border-left: 1px solid var(--color-border-soft);
		background: var(--color-ground);
	}
	/* A little of what lies before and after the current feature shows too. */
	.liste :global(button) {
		scroll-margin-block: 40px;
	}
	h2 {
		display: flex;
		align-items: center;
		height: 40px;
		margin: 0;
		padding: 0 16px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}
</style>
