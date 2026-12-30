<script lang="ts">
	import type { Snippet } from 'svelte';
	import { swipe } from '#lib/app/gestures.ts';
	import type { Ampel } from '#lib/format/types.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { STATIONS } from '#lib/report/route.ts';
	import AmpelRail, { stufenwort } from './AmpelRail.svelte';
	import { drag } from './drag.ts';
	import { releaseAfterPointer, takeLostFocus } from './focus.ts';
	import { durationNotice, warnsOfDuration } from './LoadReportFile.svelte';
	import Message from './Message.svelte';
	import SidewaysTitle from './SidewaysTitle.svelte';
	import TitleLine from './TitleLine.svelte';

	/**
	 * What a station holds (spec 2, 6.2). Phone: the sheet below the stage, on top the title line, below it the rolling
	 * part, and while rating the traffic light beside the video or above the tools (spec 2, 6.3). Phone held sideways: of
	 * the sheet only the title is left, in the lower bar (spec 2, 6.4). PC: the column right of the stage, which
	 * „Bewerten“ fills itself (RatingColumn). While the report is only shown, every control in „Fahrt“ and „Fazit“ is
	 * disabled (spec 4.8); „Bewerten“ and „Teilen“ see to that themselves, because the wording still opens and both files
	 * still go out.
	 */
	let { children }: { children: Snippet } = $props();

	const HAELFTEN: Partial<Record<string, readonly [string, string]>> = {
		fahrt: ['Angaben', 'Gesamtbild'],
		fazit: ['Fehler', 'Korrekturmaßnahmen']
	};

	const frame = useFrame();
	const haelften = $derived(frame.pc ? undefined : HAELFTEN[frame.station]);
	const bewerten = $derived(frame.station === 'bewerten');
	/** The tab of the half that stands here. */
	const reiter = $derived(haelften && `haelfte-${frame.haelfte}`);

	const merkmal = $derived(bewerten ? frame.liste[frame.index] : undefined);
	const titel = $derived(merkmal?.kurz ?? (bewerten ? 'Noch keine Merkmale gewählt.' : 'PDF und Report-Datei'));
	const kurztitel = $derived([...new Set(frame.liste.map((m) => m.kurz))]);
	/** The level below a finger that slides over the traffic light. */
	let unter = $state<Ampel | null>(null);

	/** On the phone, over title line and input: another feature (spec 2, 7.4). */
	const wischen = drag({
		axis: 'waagerecht',
		edge: true,
		rolls: true,
		except: 'textarea',
		on: () => frame.merkmal,
		onstart: () => frame.nimmReihe(),
		onmove: ({ wegX }) => frame.zieheReihe(wegX / frame.lage.titel.b),
		onend: ({ dx, vx }, cancelled) => frame.lasseReihe(cancelled ? 0 : swipe({ dx, vx, breite: frame.lage.titel.b }))
	});

	const box = $derived.by(() => {
		const { titel, koerper, gross } = frame.lage;
		if (frame.pc) return koerper;
		// The colour of the bar goes on below the time bar and into the safe areas.
		if (frame.quer) return { x: 0, y: titel.y, b: null, h: 0 };
		return { x: titel.x, y: titel.y + frame.stellung.blatt - gross.blatt, b: titel.b, h: koerper.h };
	});

	// What the sheet has to say must not wait behind its small size.
	$effect(() => {
		if (frame.loeschfehler || warnsOfDuration(frame.id)) frame.zeigeBlatt();
	});

	let main: HTMLElement | undefined = $state();
	// Another station or half stands as the user left it, the first time at its top, and another feature always does; on
	// the PC the second half, opened by an old address, in sight.
	let zuletzt: string | null = null;
	$effect(() => {
		const { station, haelfte, merkmal } = frame;
		if (!main) return;
		const ort = `${station} ${haelfte}`;
		if (frame.pc && haelfte === 2) main.querySelector('[data-haelfte="2"]')?.scrollIntoView({ block: 'nearest' });
		else if (ort !== zuletzt) main.scrollTop = frame.gerollt();
		else if (station === 'bewerten' && merkmal) main.scrollTop = 0;
		zuletzt = ort;
	});
</script>

{#snippet halbe()}
	<div class="haelften" role="tablist" aria-label="Teile">
		{#each haelften ?? [] as name, i (name)}
			<button
				type="button"
				class="textknopf"
				role="tab"
				id="haelfte-{i + 1}"
				aria-selected={frame.haelfte === i + 1}
				aria-controls="station"
				onclick={(event) => {
					frame.haelfte = i === 0 ? 1 : 2;
					releaseAfterPointer(event);
				}}>{name}</button
			>
		{/each}
	</div>
{/snippet}

{#if !frame.pc && merkmal && frame.stellung.ampel}
	{@const { x, y, b, h } = frame.stellung.ampel}
	<div class={['schiene', frame.lage.ampelForm]} style:width="{b}px" style:height="{h}px" style:transform="translate({x}px, {y}px)">
		<AmpelRail
			merkmal={merkmal.kurz}
			wert={merkmal.ampel}
			form={frame.lage.ampelForm}
			namen={frame.lage.ampelForm === 'reihe'}
			disabled={frame.nurLesen}
			onwert={(wert, gezogen) => frame.rate(wert, gezogen)}
			bind:unter
		/>
	</div>
{/if}
<!-- `<main>` takes a focus whose control has gone, also out of the title line (focus.ts). -->
<div class={['blatt', { pc: frame.pc, quer: frame.quer }]} hidden={!frame.report} style:width={box.b === null ? '100%' : `${box.b}px`} style:height={frame.pc ? `${box.h}px` : '100%'} style:transform="translate({box.x}px, {box.y}px)" {@attach !frame.pc && merkmal && wischen} {@attach takeLostFocus}>
	{#if frame.quer}
		{#if bewerten}<SidewaysTitle wort={merkmal ? stufenwort(unter ?? merkmal.ampel) : ''} />{/if}
	{:else if !frame.pc}
		<TitleLine
			{titel}
			wort={merkmal && frame.lage.ampelForm === 'spalte' ? stufenwort(unter ?? merkmal.ampel) : ''}
			laeuft={frame.laeuft}
			angebot={frame.angebot && !frame.gross}
			alle={haelften ? [...haelften] : bewerten && merkmal ? kurztitel : [titel]}
			children={haelften ? halbe : undefined}
		/>
	{/if}
	<main bind:this={main} onscroll={({ currentTarget }) => frame.merkeRolle(currentTarget.scrollTop)} tabindex="-1" aria-label={STATIONS.find((s) => s.key === frame.station)!.name} style:height={frame.pc ? undefined : `${box.h}px`}>
		{#if frame.loeschfehler}
			<!-- The report has opened anew, and its station may be rolled down. -->
			<div class="hinweis" {@attach (el) => el.scrollIntoView({ block: 'nearest' })}><Message art="fehler"><p>{frame.loeschfehler}</p></Message></div>
		{/if}
		<div class="hinweis">{@render durationNotice(frame.id)}</div>
		<fieldset disabled={frame.nurLesen && (frame.station === 'fahrt' || frame.station === 'fazit')}>
			<div id="station" class={{ fest: bewerten, tastatur: frame.tastaturOffen }} role={reiter ? 'tabpanel' : undefined} aria-labelledby={reiter}>
				{@render children()}
			</div>
		</fieldset>
	</main>
</div>

<style>
	/* The row lies on the sheet, the column on the stage, below the sheet. Both move with it. */
	.schiene {
		position: absolute;
		left: 0;
		top: 0;
	}
	.schiene.reihe {
		z-index: 1;
		padding: 0 16px;
		border-top: 1px solid var(--color-border-soft);
		background: var(--color-ground);
	}
	/* As high as the frame, so its lower edge stays out of sight while it slides. */
	.blatt {
		position: absolute;
		left: 0;
		top: 0;
		flex-direction: column;
		background: var(--color-ground);
	}
	.blatt:not([hidden]) {
		display: flex;
	}
	:global([data-bewegt]) :is(.blatt, .schiene) {
		transition: transform var(--dur-auftritt) var(--ease-cine);
	}
	.haelften {
		flex: 1;
		align-self: stretch;
		display: flex;
		flex-wrap: wrap;
		min-width: 0;
	}
	.haelften button {
		position: relative;
		min-height: 36px;
		max-width: 100%;
		overflow-wrap: anywhere;
		hyphens: auto;
		margin-right: 12px;
		padding: 0 12px 0 0;
		border: 0;
		background: transparent;
		font: inherit;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.125rem;
		text-align: left;
		color: var(--color-text-muted);
	}
	.haelften [aria-selected='true'] {
		color: var(--color-text-strong);
	}
	.haelften [aria-selected='true']::after {
		content: '';
		position: absolute;
		inset: auto 12px 0 0;
		height: 2px;
		background: var(--color-text-strong);
	}
	.haelften button:focus-visible {
		outline-offset: -2px;
	}
	main {
		flex: none;
		display: flex;
		flex-direction: column;
		border-top: 1px solid var(--color-border-soft);
		overflow-y: auto;
		overscroll-behavior: contain;
		outline: none;
	}
	.hinweis {
		padding: 12px 16px 0;
	}
	.hinweis:not(:has(> :global(*))) {
		display: none;
	}
	/* Only its `disabled` counts. */
	fieldset {
		display: contents;
	}
	#station {
		flex: 1 0 auto;
		display: flex;
		flex-direction: column;
	}
	/* While rating only the input rolls, in the room that is left; a message above it may take part of that. */
	#station.fest {
		position: relative;
		flex-basis: min(132px, 100%);
	}

	/* The line on top of the lower bar, outside it like the one of the time bar. */
	.quer::before {
		content: '';
		position: absolute;
		inset: -1px 0 auto;
		height: 1px;
		background: var(--color-divider);
	}
	/* The input stays as it is, out of sight; what it has to say to a screen reader is still heard. */
	.quer main {
		visibility: hidden;
		border-top: 0;
	}
	.quer main :global(.sr[role='status']) {
		visibility: visible;
	}

	.pc main {
		flex: 1;
		min-height: 0;
		border-top: 0;
	}
	/* The whole column with some room to write in. */
	.pc #station.fest {
		flex-basis: min(320px, 100%);
	}
	/* On a tablet the open keyboard leaves less than that. Then the column rolls, so the whole field fits above it. */
	.pc #station.fest.tastatur {
		flex-basis: 390px;
	}
	/* The line at its left lies outside, over the edge of the stage. */
	.pc::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 -1px;
		width: 1px;
		background: var(--color-border-soft);
	}
	.pc .hinweis {
		padding: 16px 20px 0;
	}
	@media (hover: hover) {
		.haelften button:hover {
			color: var(--color-text-strong);
		}
	}
</style>
