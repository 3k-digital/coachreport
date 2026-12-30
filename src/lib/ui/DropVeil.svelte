<script lang="ts">
	import { dragItems, dropDecision, dropItems, dropTarget, type DropDecision } from '#lib/app/drop.ts';
	import Icon from './Icon.svelte';

	// Dropping a file anywhere in the window (spec 6.7, DESIGN.md › Ablegen): a veil over the window
	// with four corner marks, steel blue or grey when the file does not fit, and a panel in the middle
	// that says what happens. The window always takes the file, so the browser never opens it.

	/** The decision while a file hangs over the window. */
	let dragging = $state<DropDecision | null>(null);
	/** A grey decision stays shown for a moment after the drop: with a neutral veil it is the only answer. */
	let after = $state<DropDecision | null>(null);
	let afterTimer: ReturnType<typeof setTimeout> | undefined;
	/** dragenter and dragleave come for every element on the way; the veil goes at 0. */
	let depth = 0;

	const shown = $derived(dragging ?? after);

	const hasFiles = (event: DragEvent) => !!event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files');
	const decide = (event: DragEvent) => dropDecision(dropTarget()?.page() ?? 'andere', dragItems(event.dataTransfer!));

	function clearAfter(): void {
		clearTimeout(afterTimer);
		after = null;
	}

	function ondragenter(event: DragEvent): void {
		if (!hasFiles(event)) return;
		event.preventDefault();
		depth++;
		clearAfter();
		dragging = decide(event);
	}

	function ondragover(event: DragEvent): void {
		if (!hasFiles(event)) return;
		event.preventDefault();
		event.dataTransfer!.dropEffect = 'copy';
		dragging ??= decide(event);
	}

	function ondragleave(event: DragEvent): void {
		if (!hasFiles(event)) return;
		depth = Math.max(0, depth - 1);
		if (depth === 0) dragging = null;
	}

	function ondrop(event: DragEvent): void {
		if (!hasFiles(event)) return;
		event.preventDefault();
		depth = 0;
		dragging = null;
		const target = dropTarget();
		const { items, file } = dropItems(event.dataTransfer!);
		const decision = dropDecision(target?.page() ?? 'andere', items);
		if (decision.veil === 'grau') {
			after = decision;
			clearTimeout(afterTimer);
			afterTimer = setTimeout(clearAfter, 4000);
		}
		if (!file) return;
		if (decision.action === 'report-datei') target?.reportFile?.(file);
		else if (decision.action !== 'nichts') target?.video?.(file);
	}

	const icon = $derived(
		shown?.veil === 'grau' ? 'warn' : shown?.action === 'report-datei' || shown?.veil === 'neutral' ? 'datei' : 'video'
	);
</script>

<svelte:window {ondragenter} {ondragover} {ondragleave} {ondrop} onpointerdown={clearAfter} onkeydown={clearAfter} />

{#if shown && shown.veil !== 'keiner'}
	<div class="ablage" data-art={shown.veil} data-testid="ablage" role="status">
		<div class="rahmen">
			<span class="ecke ol"></span><span class="ecke or"></span><span class="ecke ul"></span><span class="ecke ur"></span>
			<div class="tafel">
				<Icon name={icon} size={40} />
				<p class="title">{shown.text}</p>
				{#if shown.satz}<p class="muted">{shown.satz}</p>{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	/* Above the page, below the notice for a phone held sideways; clicks go through to the page. */
	.ablage {
		--a: var(--color-pulse);
		position: fixed;
		inset: 0;
		z-index: 90;
		display: grid;
		padding: 24px;
		background: var(--color-drop-veil);
		pointer-events: none;
		animation: ein var(--dur-zustand) ease-out;
	}
	.ablage[data-art='grau'] {
		--a: var(--color-text-faint);
	}
	.rahmen {
		position: relative;
		display: grid;
		place-items: center;
	}
	/* Four corner marks, 32 px long and 3 px strong (DESIGN.md › Shapes). */
	.ecke {
		position: absolute;
		width: 32px;
		height: 32px;
		border: 0 solid var(--a);
	}
	.ol {
		left: 0;
		top: 0;
		border-top-width: 3px;
		border-left-width: 3px;
	}
	.or {
		right: 0;
		top: 0;
		border-top-width: 3px;
		border-right-width: 3px;
	}
	.ul {
		left: 0;
		bottom: 0;
		border-bottom-width: 3px;
		border-left-width: 3px;
	}
	.ur {
		right: 0;
		bottom: 0;
		border-bottom-width: 3px;
		border-right-width: 3px;
	}
	/* The panel: icon 40 px, title and sentence; its edge turns grey with the corners. */
	.tafel {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		max-width: 480px;
		padding: 32px 40px;
		text-align: center;
		background: var(--color-ground);
		border: 1px solid color-mix(in srgb, var(--a) 45%, transparent);
	}
	.tafel > :global(.icon) {
		margin-bottom: 8px;
		color: var(--a);
	}
	.ablage[data-art='blau'] .tafel > :global(.icon),
	.ablage[data-art='neutral'] .tafel > :global(.icon) {
		color: var(--color-pulse-text);
	}
	p {
		margin: 0;
	}
	@keyframes ein {
		from {
			opacity: 0;
		}
	}
</style>
