<script lang="ts">
	import type { StillRecord } from '#lib/format/types.ts';
	import { LIMITS } from '#lib/format/limits.ts';
	import { formatZeit } from '#lib/report/route.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * The stills of a feature with their time (spec 2, 6.3; spec 1, 5.5). A tap on a picture jumps to its time as long as
	 * there is a video. An empty frame shows that another one fits; without any still a sentence says how to take one.
	 */
	type Props = {
		stills: StillRecord[];
		/** The shape of the video, for the frames; null where no still can be taken. */
		video: 'hoch' | 'quer' | null;
		onjump: (still: StillRecord) => void;
		/** Missing while the report is only shown. */
		onremove?: (still: StillRecord) => void;
	};

	let { stills, video, onjump, onremove }: Props = $props();

	const frei = $derived(video !== null && !!onremove && stills.length < LIMITS.standbilderJeMerkmal);

	// One object URL per still, given back when the still or the component goes.
	let urls = $state<Record<string, string>>({});
	$effect(() => {
		const made: Record<string, string> = {};
		for (const s of stills) made[s.kennung] = URL.createObjectURL(s.jpeg);
		urls = made;
		return () => Object.values(made).forEach((url) => URL.revokeObjectURL(url));
	});
</script>

{#if stills.length}
	<ul aria-label="Standbilder">
		{#each stills as s (s.kennung)}
			{@const zeit = formatZeit(s.zeit)}
			{@const form = ['bild', { quer: s.breite >= s.hoehe }]}
			<li data-testid="still-thumb">
				{#if video}
					<button
						type="button"
						class={form}
						style:aspect-ratio="{s.breite} / {s.hoehe}"
						aria-label="Zum Standbild bei {zeit} springen"
						onclick={(event) => {
							onjump(s);
							releaseAfterPointer(event);
						}}
					>
						<img src={urls[s.kennung]} alt="" />
					</button>
				{:else}
					<span class={form} style:aspect-ratio="{s.breite} / {s.hoehe}"><img src={urls[s.kennung]} alt="Standbild bei {zeit}" /></span>
				{/if}
				<div class={['daten', { quer: s.breite >= s.hoehe }]}>
					<span>{zeit}</span>
					{#if onremove}
						<button
							type="button"
							class="weg"
							aria-label="Standbild bei {zeit} entfernen"
							onclick={(event) => {
								onremove(s);
								releaseAfterPointer(event);
							}}><Icon name="weg" size={20} /></button
						>
					{/if}
				</div>
			</li>
		{/each}
		{#if frei}<li aria-hidden="true"><span class={['rahmen', video]}></span></li>{/if}
	</ul>
{:else if frei}
	<div class="leer">
		<span class={['rahmen', video]}></span>
		{#if video === 'hoch'}<span class={['rahmen', video]}></span>{/if}
		<p>„Standbild“ übernimmt das Bild, das gerade steht.</p>
	</div>
{/if}

<style>
	ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 4px;
		min-width: 0;
	}
	.bild {
		flex: none;
		display: block;
		height: 96px;
		max-width: 86px;
		padding: 0;
		border: 0;
		background: var(--color-footage);
	}
	.bild.quer {
		height: 63px;
		max-width: 112px;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		outline: 1px solid var(--color-divider);
		outline-offset: -1px;
		object-fit: contain;
	}
	.daten {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		height: 96px;
	}
	.daten.quer {
		height: 63px;
	}
	.daten span {
		padding-left: 8px;
		font-family: var(--font-mono);
		font-size: 12px;
		font-weight: 500;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
	}
	.weg {
		display: grid;
		place-items: center;
		width: var(--ziel-klein);
		height: var(--ziel-klein);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
	}
	@media (hover: hover) {
		.weg:hover {
			color: var(--color-text-strong);
		}
	}
	/* The four corners of a frame. */
	.rahmen {
		--e: linear-gradient(var(--color-border) 0 0);
		flex: none;
		width: 54px;
		height: 96px;
		background:
			var(--e) 0 0 / 12px 1px,
			var(--e) 0 0 / 1px 12px,
			var(--e) 100% 0 / 12px 1px,
			var(--e) 100% 0 / 1px 12px,
			var(--e) 0 100% / 12px 1px,
			var(--e) 0 100% / 1px 12px,
			var(--e) 100% 100% / 12px 1px,
			var(--e) 100% 100% / 1px 12px;
		background-repeat: no-repeat;
	}
	.rahmen.quer {
		width: 112px;
		height: 63px;
	}
	.leer {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 12px;
	}
	.leer .rahmen + .rahmen {
		margin-left: -4px;
	}
	p {
		margin: 0;
		font-size: 14px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
</style>
