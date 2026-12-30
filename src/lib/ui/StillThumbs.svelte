<script lang="ts">
	import { tick } from 'svelte';
	import type { StillRecord } from '#lib/format/types.ts';
	import { LIMITS } from '#lib/format/limits.ts';
	import { formatZeit } from '#lib/report/route.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import UndoRow from './UndoRow.svelte';

	/**
	 * The stills of a feature with their time (spec 2, 6.3; spec 1, 5.5). A tap on a picture jumps to its time as long as
	 * there is a video. An empty frame shows that another one fits; without any still a sentence says how to take one.
	 * Every one removed can be brought back at its place until something else changes.
	 */
	type Props = {
		stills: StillRecord[];
		/** The shape of the video, for the frames; null where no still can be taken. */
		video: 'hoch' | 'quer' | null;
		onjump: (still: StillRecord) => void;
		/** Both are missing while the report is only shown. */
		onedit?: (still: StillRecord) => void;
		/** Resolves once the still is gone, or stays. */
		onremove?: (still: StillRecord) => Promise<void>;
		/** The stills that `onundo` brings back. */
		entfernt?: StillRecord[];
		onundo?: (still: StillRecord) => Promise<void>;
	};

	let { stills, video, onjump, onedit, onremove, entfernt = [], onundo }: Props = $props();

	/** Never beside the still itself: it may be back already, or a list read before the removal still has it. */
	const luecken = $derived(entfernt.filter((e) => !stills.some((s) => s.kennung === e.kennung)));
	const plaetze = $derived(luecken.length ? [...stills, ...luecken].sort((a, b) => a.zeit - b.zeit) : stills);
	const frei = $derived(video !== null && !!onremove && plaetze.length < LIMITS.standbilderJeMerkmal);

	let list: HTMLElement | undefined = $state();

	/** After a press by key the focus stays at the place, because the button itself goes. */
	async function wechsle(still: StillRecord, event: MouseEvent, tut: () => Promise<void>): Promise<void> {
		const taste = event.detail === 0;
		releaseAfterPointer(event);
		await tut();
		if (!taste) return;
		await tick();
		// „Rückgängig“ or, last at a still, the button that removes it.
		const buttons = list?.querySelectorAll<HTMLElement>(`[data-platz="${CSS.escape(still.kennung)}"] button`);
		buttons?.item(buttons.length - 1)?.focus();
	}

	// One object URL per still, given back when the still or the component goes.
	let urls = $state<Record<string, string>>({});
	$effect(() => {
		const made: Record<string, string> = {};
		for (const s of stills) made[s.kennung] = URL.createObjectURL(s.jpeg);
		urls = made;
		return () => Object.values(made).forEach((url) => URL.revokeObjectURL(url));
	});
</script>

{#if plaetze.length}
	<ul aria-label="Standbilder" bind:this={list}>
		{#each plaetze as s (s.kennung)}
			{@const zeit = formatZeit(s.zeit)}
			{@const quer = s.breite >= s.hoehe}
			{@const form = ['bild', { quer }]}
			{#if luecken.includes(s)}
				<li class={['entfernt', { quer }]} data-platz={s.kennung}>
					<UndoRow text="Standbild entfernt." onundo={(event) => void wechsle(s, event, () => onundo!(s))} />
				</li>
			{:else}
				<li data-testid="still-thumb" data-platz={s.kennung}>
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
					<div class={['daten', { quer }]}>
						<span>{zeit}</span>
						<div>
							{#if onedit}
								<button
									type="button"
									class="knopf"
									aria-label="Standbild bei {zeit} bearbeiten"
									aria-haspopup="dialog"
									onclick={(event) => {
										onedit(s);
										releaseAfterPointer(event);
									}}><Icon name="stift" size={20} /></button
								>
							{/if}
							{#if onremove}
								<button
									type="button"
									class="knopf"
									aria-label="Standbild bei {zeit} entfernen"
									onclick={(event) => void wechsle(s, event, () => onremove(s))}><Icon name="weg" size={20} /></button
								>
							{/if}
						</div>
					</div>
				</li>
			{/if}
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
		container-type: inline-size;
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
	/* As high as the picture that was here. */
	.entfernt {
		align-items: center;
		min-height: 96px;
	}
	.entfernt.quer {
		min-height: 63px;
	}
	.bild {
		--druck: transparent;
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
		transition: transform var(--dur-druck) ease-out;
	}
	button:active img {
		transform: scale(0.96);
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
	.daten div {
		display: flex;
	}
	.daten span {
		padding-left: 8px;
		font-family: var(--font-mono);
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--color-text);
	}
	.knopf {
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
		.knopf:hover {
			color: var(--color-text-strong);
		}
	}
	/* On the phone a landscape picture has room for one button beside it: one above the other, and the time below the picture. */
	@container (max-width: 380px) {
		li:has(.bild.quer) {
			display: grid;
			grid-template-columns: minmax(0, 112px) auto;
			justify-content: start;
			align-items: start;
		}
		/* As high as the two buttons, or picture and time, that were here. */
		.entfernt.quer {
			min-height: max(2 * var(--ziel-klein), 67px + 0.875rem);
		}
		.bild.quer {
			width: 100%;
			height: auto;
		}
		.daten.quer {
			display: contents;
		}
		.daten.quer span {
			grid-area: 2 / 1;
			padding: 0;
		}
		.daten.quer div {
			grid-area: 1 / 2 / span 2;
			flex-direction: column;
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
		font-size: 1rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
</style>
