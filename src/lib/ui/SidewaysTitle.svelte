<script lang="ts">
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { stufenwort } from './AmpelRail.svelte';
	import FeatureRow from './FeatureRow.svelte';

	/**
	 * The lower bar of a phone held sideways, right of the time bar (spec 2, 6.4): number, short title and level of the
	 * feature. Nothing opens here. While the next feature is about to follow a line runs along the lower edge; after the
	 * last one the bar says so in place of the title. A message about a still stands there for a moment. As long as one
	 * about the video waits for the phone upright, a second line says so and the title keeps to the first, because rating
	 * goes on. Without a video the stage says it (Stage.svelte).
	 */
	let { wort }: { /** The level of the feature as a word, or the one below the finger. */ wort: string } = $props();

	const VIDEOMELDUNG = 'Videomeldung: hochkant drehen';

	const frame = useFrame();
	const { x, b, h } = $derived(frame.lage.titel);
	const meldung = $derived(frame.standbild?.meldung ?? null);
	const video = $derived(!frame.player.ohne && (frame.videowahl?.wartet ?? false));
	/** Beside the number the longest short title needs this width; in half a split screen the number gives way (`TITEL_QUER` in lage.ts). */
	const nummer = $derived(b >= 230);

	/** Type size and line height in px, the first that shows a text whole: two lines, two smaller ones, three. */
	const SCHRIFT = [[13, 15], [12, 15], [11, 12]] as const;
	/** Fits a text into the height of the bar, anew in another width and once the font is there. */
	const passend = (el: HTMLElement) => {
		void b;
		const fit = () => {
			for (const [size, line] of SCHRIFT) {
				el.style.fontSize = `${size}px`;
				el.style.lineHeight = `${line}px`;
				if (el.offsetHeight <= h) break;
			}
		};
		fit();
		if (document.fonts.status === 'loading') void document.fonts.ready.then(fit);
	};
</script>

<!-- What is read out stands below, in a region of its own: here it would come again with every feature. -->
{#snippet videomeldung()}
	<small aria-hidden="true">{VIDEOMELDUNG}</small>
{/snippet}

<!-- The header with the name of the station is gone. -->
<h1 class="sr">Bewerten</h1>
<section aria-label="Merkmal" class={{ allein: !frame.lage.zeit }} style:margin-left="{x}px" style:width="{b}px" style:height="{h}px">
	{#if frame.index >= 0}
		<div class={['fenster', { fort: meldung !== null }]} aria-live="polite">
			<FeatureRow>
				{#snippet children(id, jetzt)}
					{@const n = frame.liste.findIndex((m) => m.id === id)}
					{#if n >= 0}
						{@const { kurz, ampel } = frame.liste[n]}
						{@const stufe = jetzt ? wort : stufenwort(ampel)}
						<div class="merkmal">
							<span class={['nr', { sr: !nummer }]} role="img" aria-label="Merkmal {n + 1} von {frame.liste.length}">{n + 1}/{frame.liste.length}</span>
							{#if video}
								<div class="zeilen" {@attach passend}>
									{#if jetzt && frame.angebot}<p>Alle Merkmale bewertet</p>{:else}<h2 title={kurz}>{kurz}</h2>{/if}
									{@render videomeldung()}
								</div>
							{:else if jetzt && frame.angebot}
								<p class="fertig" {@attach passend}>Alle Merkmale bewertet <small>Fürs Fazit hochkant drehen</small></p>
							{:else}
								{#key kurz}<h2 {@attach passend}>{kurz}</h2>{/key}
							{/if}
							<span class={['wort', { offen: stufe === 'offen' }]}>{stufe}</span>
						</div>
					{/if}
				{/snippet}
			</FeatureRow>
		</div>
		{#if meldung !== null}<div class="meldung">{#key meldung}<p {@attach passend}>{meldung}</p>{/key}</div>{/if}
	{:else}
		<div class="nur" aria-live="polite">
			<div class="zeilen" {@attach passend}>
				<h2>Noch keine Merkmale gewählt.</h2>
				{#if video}{@render videomeldung()}{/if}
			</div>
		</div>
	{/if}
	<p class="sr" role="status">{video ? VIDEOMELDUNG : ''}</p>
	<span class={['lauf', { laeuft: frame.laeuft }]} aria-hidden="true"></span>
</section>

<style>
	section {
		position: relative;
		flex: none;
		overflow: clip;
		border-left: 1px solid var(--color-border-soft);
		font-size: 13px;
		font-weight: 600;
		line-height: 15px;
		color: var(--color-text-strong);
		touch-action: pinch-zoom;
		user-select: none;
	}
	.allein {
		border-left: 0;
	}
	h2,
	p {
		margin: 0;
		font: inherit;
		color: inherit;
	}
	.fenster {
		height: 100%;
	}
	.fort {
		visibility: hidden;
	}
	.merkmal {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 100%;
		padding-left: 10px;
	}
	.nr {
		flex: none;
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 12px;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-faint);
	}
	h2,
	.fertig,
	.zeilen {
		flex: 1;
		min-width: 0;
		text-wrap: balance;
		hyphens: manual;
	}
	small {
		font-size: inherit;
		font-weight: 400;
		color: var(--color-text-muted);
	}
	/* The first line is cut where it does not fit, but not below, where letters reach out of the tight line; the second goes on. */
	.merkmal .zeilen :is(h2, p) {
		overflow-x: clip;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.zeilen small {
		display: block;
	}
	.wort {
		flex: none;
		width: 52px;
		padding-right: 12px;
		text-align: right;
		font-size: 12px;
		font-weight: 700;
		line-height: 14px;
	}
	.offen {
		font-weight: 500;
		color: var(--color-text-faint);
	}
	.nur,
	.meldung {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		padding: 0 12px 0 10px;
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
</style>
