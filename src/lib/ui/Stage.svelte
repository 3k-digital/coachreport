<script lang="ts">
	import { SPULEN } from '#lib/app/gestures.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import type { Stellung } from '#lib/report/lage.ts';
	import { formatDauer } from '#lib/report/route.ts';
	import { measureFrameDuration } from '#lib/video/frame.ts';
	import { drag } from './drag.ts';
	import { releaseAfterPointer } from './focus.ts';

	/**
	 * The dark stage with the one `<video>` of the report (spec 2, 6.2). It lies below header, sheet and bars; the
	 * video keeps its size and its element in every station and moves only by `transform`. Muted and in a loop; a tap
	 * pauses or plays, a horizontal drag seeks. Without a video the stage says why and offers the choice.
	 */
	const frame = useFrame();
	const { player } = frame;

	// Frame duration and stale-frame tracking start once the element exists (spec 5.4).
	$effect(() => {
		if (player.video) measureFrameDuration(player.video);
	});

	/** Where the video stands; hidden, it keeps the last place, so it does not fly in from a corner. */
	let last: NonNullable<Stellung['video']> = { x: 0, y: 0, k: 1 };
	const platz = $derived((last = frame.stellung.video ?? last));

	/**
	 * The tap began while the keyboard was open: it closes that and leaves the video as it is (spec 2, 6.3). A mouse has
	 * none, and a second finger makes no tap.
	 */
	let schliesst = false;
	/** The place in the video a drag began at. */
	let von = 0;
	const spulen = drag({
		axis: 'waagerecht',
		edge: true,
		on: () => [frame.station, player.src],
		onstart: () => {
			// Without its size the video has no picture yet. While someone writes, the picture only closes the keyboard.
			if (!player.breite || schliesst) return false;
			von = player.hold();
		},
		onmove: ({ dx }) => player.seekTo(von + dx * SPULEN, false),
		onend: (_, cancelled) => player.letGo(cancelled),
		onnotap: () => (schliesst = false)
	});

	/** On the phone the other stations take the room of the sentence; „Fahrt“ and „Teilen“ need none. */
	const leer = $derived(frame.station !== 'teilen' && (frame.pc || frame.station === 'bewerten') && frame.buehne.h > 0 ? player.ohne : null);
	/** Below the reason the video the report knows. Held sideways neither header nor sheet tells of a chosen one, so this line does (spec 2, 6.4). */
	const zeile = $derived.by(() => {
		if (frame.quer && frame.videowahl?.prueft) return 'Video wird geprüft';
		if (frame.quer && frame.videowahl?.wartet) return 'Bitte halte das Handy hochkant.';
		return leer?.meta ? `${leer.meta.dateiname}, ${formatDauer(leer.meta.dauer)}` : '';
	});
</script>

<!-- In „Teilen“ nobody sees a video, so there is no region to go to either. -->
<section class={{ pc: frame.pc, quer: frame.quer }} aria-label={frame.station === 'teilen' ? undefined : 'Video'} data-footage>
	{#if player.src}
		<!-- The tap target; the play button of the tools is the one for the keyboard. -->
		<button
			type="button"
			class={['tippen', { fort: !frame.stellung.video }]}
			tabindex="-1"
			aria-label="Video der Fahrt, antippen hält an oder spielt ab"
			onpointerdown={(event) => (schliesst = event.isPrimary && frame.tastaturOffen && frame.schreibt && event.pointerType !== 'mouse')}
			onclick={(event) => {
				// Safari gives a tapped button no focus, so the field would keep it.
				if (schliesst) (document.activeElement as HTMLElement | null)?.blur();
				else player.togglePlay();
				schliesst = false;
				releaseAfterPointer(event);
			}}
			{@attach spulen}
		>
			<video
				bind:this={player.video}
				bind:paused={player.paused}
				bind:currentTime={player.zeit}
				bind:duration={player.dauer}
				bind:videoWidth={player.breite}
				bind:videoHeight={player.hoehe}
				src={player.src}
				style:width="{frame.lage.mass.b}px"
				style:height="{frame.lage.mass.h}px"
				style:transform="translate({platz.x}px, {platz.y}px) scale({platz.k})"
				muted
				loop
				playsinline
				disablepictureinpicture
				preload="auto"
				onloadedmetadata={player.ready}
				onerror={player.failed}
			></video>
		</button>
	{:else if leer}
		{@const { x, y, b, h } = frame.buehne}
		<div class="leer" style:left="{x}px" style:top="{y}px" style:width="{b}px" style:--h="{frame.quer ? Math.min(h, 60) : h}px">
			<p>
				<b>{leer.grund}</b>
				<!-- Held sideways it is always there, so a screen reader hears what comes into it. -->
				{#if zeile || frame.quer}<span role={frame.quer ? 'status' : undefined}>{zeile}</span>{/if}
			</p>
			{#if !frame.nurLesen}
				<button
					type="button"
					class="wahl"
					onclick={(event) => {
						frame.chooseVideo();
						releaseAfterPointer(event);
					}}>Video wählen</button
				>
				{#if frame.pc}<p class="zieh">Oder zieh es in dieses Fenster.</p>{/if}
			{/if}
		</div>
	{/if}
</section>

<style>
	section {
		position: absolute;
		inset: 0;
		overflow: clip;
		background: var(--color-footage);
	}
	/* The video answers by itself: it plays or stops. */
	.tippen {
		--druck: transparent;
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		touch-action: pinch-zoom;
		user-select: none;
	}
	.fort {
		visibility: hidden;
	}
	/*
	 * Its box has the ratio of the video, so nothing is cropped or stretched; the maximum of the base styles would
	 * shrink a box that is larger than the window for a moment.
	 */
	video {
		position: absolute;
		left: 0;
		top: 0;
		max-width: none;
		transform-origin: 0 0;
	}
	:global([data-bewegt]) video {
		transition: transform var(--dur-auftritt) var(--ease-cine);
	}

	.leer {
		position: absolute;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		height: var(--h);
		padding: 0 16px;
		font-size: 1rem;
		line-height: 1.2;
		color: var(--color-footage-text);
	}
	/* In half a split screen the words take more lines; below them the stage is empty. */
	.quer .leer {
		height: auto;
		min-height: var(--h);
		padding-block: 6px;
	}
	p {
		margin: 0;
		min-width: 0;
	}
	b {
		color: var(--color-weiss);
	}
	/* One line on the phone, whose surface is 52 px high: a long file name would grow out of it. */
	.leer span {
		display: block;
		line-height: 1.125rem;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 0.875rem;
		color: var(--color-footage-muted);
	}
	@container (max-width: 17rem) {
		.leer span {
			white-space: normal;
			overflow-wrap: anywhere;
		}
	}
	.wahl {
		flex: 0 1 auto;
		min-height: 40px;
		padding: 4px 12px;
		border: 1px solid var(--color-footage-edge);
		border-radius: var(--radius-micro);
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 0.875rem;
		line-height: 1;
		background: transparent;
		color: var(--color-weiss);
	}
	.pc .leer {
		flex-direction: column;
		justify-content: center;
		font-size: 1rem;
		line-height: 1.3;
		text-align: center;
	}
	.pc .leer span,
	.quer .leer span {
		white-space: normal;
		overflow-wrap: anywhere;
	}
	.zieh {
		font-size: 0.875rem;
		color: var(--color-footage-muted);
	}
	@media (hover: hover) {
		.wahl:hover {
			background: var(--color-footage-press);
		}
	}
</style>
