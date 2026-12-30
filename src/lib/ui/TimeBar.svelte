<script lang="ts">
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { WERKZEUG_PC } from '#lib/report/lage.ts';
	import { formatZeit } from '#lib/report/route.ts';
	import { drag } from './drag.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * The time bar (spec 2, 3.3): one frame back, the track with a mark per still, one frame on, the time with
	 * hundredths. On the phone it is 36 px high and takes the finger 8 px further up. On the PC the tools stand
	 * beside it, below it in a narrow stage (spec 2, 6.5), and each button shows its key. A click with the mouse
	 * leaves no focus behind, so the space bar belongs to the video again.
	 */
	const frame = useFrame();
	const { player } = frame;
	const zeit = $derived(player.zeit);
	const dauer = $derived(player.duration);

	/** The row of the layout, on the PC without the part of the tools. */
	const box = $derived.by(() => {
		const { zeit: row } = frame.lage;
		if (!row) return null;
		if (!frame.pc) return { ...row, y: row.y + frame.stellung.blatt - frame.lage.gross.blatt };
		return row.h > 48 ? { ...row, h: row.h - 48 } : { ...row, b: row.b - WERKZEUG_PC };
	});
	/** Half a split screen held sideways: the track keeps the room for the finger, the time gives way. */
	const schmal = $derived(frame.quer && box !== null && box.b < 200);

	const anteil = (s: number) => (dauer > 0 ? Math.min(Math.max(s / dauer, 0), 1) : 0);

	let spur: HTMLElement | undefined = $state();
	let bahn: HTMLElement | undefined = $state();

	function at(x: number): number {
		const { left, width } = bahn!.getBoundingClientRect();
		return Math.min(Math.max((x - left) / width, 0), 1) * dauer;
	}

	const springen = drag({
		press: true,
		on: () => [frame.station, player.src],
		onstart: (_, { x }) => {
			if (dauer <= 0) return false;
			player.hold();
			player.seekTo(at(x), true);
		},
		onmove: ({ x }) => player.seekTo(at(x), false),
		onend: (_, cancelled) => {
			player.letGo(cancelled);
			// Like a button: a pointer leaves no focus on the track (spec 6.8).
			spur?.blur();
		}
	});
</script>

{#snippet bild(dir: 1 | -1, name: string)}
	<button
		type="button"
		aria-label={name}
		aria-keyshortcuts={dir < 0 ? 'ArrowLeft' : 'ArrowRight'}
		onclick={(event) => {
			void player.step(dir);
			releaseAfterPointer(event);
		}}
	>
		<Icon name={dir < 0 ? 'bild-zurueck' : 'bild-vor'} size={20} />
		{#if frame.pc}<kbd class="taste" aria-hidden="true"><Icon name={dir < 0 ? 'links' : 'rechts'} size={12} /></kbd>{/if}
	</button>
{/snippet}

{#if box}
	<div
		class={['zeitleiste', { pc: frame.pc, zwei: box.h === 40, quer: frame.quer }]}
		role="group"
		aria-label="Zeitleiste"
		style:width="{box.b}px"
		style:height="{box.h}px"
		style:transform="translate({box.x}px, {box.y}px)"
	>
		{@render bild(-1, 'Ein Bild zurück')}
		<div
			bind:this={spur}
			class="spur"
			role="slider"
			tabindex="0"
			aria-label="Stelle im Video"
			aria-valuemin={0}
			aria-valuemax={Math.round(dauer * 100) / 100}
			aria-valuenow={Math.round(zeit * 100) / 100}
			aria-valuetext="{formatZeit(zeit)} von {formatZeit(dauer)}"
			{@attach springen}
		>
			<div class="bahn" bind:this={bahn}><i style:transform="scaleX({anteil(zeit)})"></i></div>
			{#each frame.standbild?.marken ?? [] as m, n (n)}<b style:--q={anteil(m)}></b>{/each}
			<span class="marke" style:--q={anteil(zeit)}></span>
		</div>
		{@render bild(1, 'Ein Bild vor')}
		{#if !schmal}<span class="zeit">{formatZeit(zeit)}</span>{/if}
	</div>
{/if}

<style>
	.zeitleiste {
		--mitte: 26px;
		position: absolute;
		left: 0;
		top: 0;
		display: flex;
		align-items: stretch;
		background: var(--color-ground);
	}
	/* Outside, so the bar counts 36 px. */
	.zeitleiste::before {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 1px;
		background: var(--color-divider);
	}
	/* Sideways it stands on the bar that the sheet has become. */
	.quer {
		z-index: 1;
	}
	:global([data-bewegt]) .zeitleiste {
		transition: transform var(--dur-auftritt) var(--ease-cine);
	}
	button {
		--druck: transparent;
		position: relative;
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		width: 40px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
	}
	/* Its sign stands at the edge of the text (16 px). */
	button:first-child {
		margin-left: 6px;
	}
	/* The bar is flatter than what the finger needs (spec 2, 3.2). */
	button::before {
		content: '';
		position: absolute;
		inset: -8px 0 0;
	}
	button > :global(.icon) {
		transition: transform var(--dur-druck) ease-out;
	}
	button:active > :global(.icon) {
		transform: scale(0.88);
	}
	.spur {
		position: relative;
		flex: 1;
		min-width: 0;
		margin-top: -8px;
		touch-action: none;
		user-select: none;
		cursor: pointer;
	}
	.bahn {
		position: absolute;
		inset: calc(var(--mitte) - 2px) 4px auto;
		height: 4px;
		background: var(--color-offen);
	}
	.bahn i {
		display: block;
		height: 100%;
		background: var(--color-pulse-text);
		transform-origin: 0 0;
	}
	/* One mark per still above the track; `--q` runs along the track, which begins 4 px inside. */
	.spur b,
	.marke {
		position: absolute;
		left: calc(4px + var(--q) * (100% - 8px));
		pointer-events: none;
	}
	.spur b {
		top: calc(var(--mitte) - 10px);
		width: 2px;
		height: 6px;
		margin-left: -1px;
		background: var(--color-text-muted);
	}
	.marke {
		top: calc(var(--mitte) - 9px);
		width: 4px;
		height: 18px;
		margin-left: -2px;
		background: var(--color-text-strong);
	}
	.zeit {
		align-self: center;
		flex: none;
		min-width: 3.75rem;
		padding-right: 16px;
		text-align: right;
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 0.875rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
	}
	button:focus-visible,
	.spur:focus-visible {
		outline-offset: -2px;
	}

	.pc {
		--mitte: 24px;
	}
	.pc.zwei {
		--mitte: 20px;
	}
	/* Beside the short title there is no room for more (spec 2, 6.4). */
	.quer button:first-child {
		margin-left: 0;
	}
	.quer .zeit {
		min-width: 58px;
		padding-right: 12px;
		font-size: 12px;
	}
	.pc button {
		margin-left: 0;
		width: 60px;
	}
	.pc button::before {
		display: none;
	}
	.pc .spur {
		margin-top: 0;
	}
	@media (hover: hover) {
		button:hover {
			color: var(--color-text-strong);
		}
	}
</style>
