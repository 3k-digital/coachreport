<script lang="ts">
	import { flushSync, untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { outside } from '#lib/app/gestures.ts';
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { Ampel, ReportData } from '#lib/format/types.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { applyRankingRules, rankingEmptyState } from '#lib/rules.ts';
	import { drag, type DragMove } from './drag.ts';
	import FeatureList from './FeatureList.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import { moved, placeAt } from './ranking.ts';

	/**
	 * The first half of „Fazit“ (spec 2, 6.6): three ranks for the faults, and the rated features that can take one, the
	 * worst first; green ones are none. On the phone the ranks stay at the bottom and the features roll above them, on the
	 * PC the ranks stand on top. A rank moves at its grip or with „Einen Rang nach oben“ (spec 2, 7.4).
	 */
	let { report }: { report: ReportData } = $props();

	const ORDER: Record<Ampel, number> = { rot: 0, orange: 1, gelb: 2, gruen: 3 };
	/** As `--dur-ampel` and `--ease-cine`. */
	const SLIDE = { duration: 160, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };

	const id = $props.id();
	const frame = useFrame();

	/** The ranking as the rules let it stand (spec 1, 4.11); the ranks and their buttons count on it. */
	const ranking = (r: ReportData): string[] => applyRankingRules(r).report.rangfolge;
	const ranked = $derived(ranking(report));
	const full = $derived(ranked.length >= LIMITS.fehler);
	const empty = $derived(rankingEmptyState(report));
	/** The features that can take a rank; equal levels keep the order of the catalog. */
	const waiting = $derived(
		frame.liste.filter((m) => m.ampel && m.ampel !== 'gruen' && !ranked.includes(m.id)).sort((a, b) => ORDER[a.ampel!] - ORDER[b.ampel!])
	);

	let list: HTMLElement | undefined = $state();
	let features: HTMLElement | undefined = $state();
	/** What a screen reader hears after a change. */
	let said = $state('');

	const fault = (merkmal: string) => report.katalog.merkmale.find((m) => m.id === merkmal)!.fassungen[report.disziplin].fehler;
	const kurz = (merkmal: string) => frame.liste.find((m) => m.id === merkmal)!.kurz;
	const row = (n: number) => list!.children[n] as HTMLElement;

	/** Every change by hand goes through `set`, so it replaces the ranking the session remembers (spec 2, 7.3). */
	function rank(change: (rangfolge: string[]) => string[]): void {
		feelChoice();
		current.session?.set((r) => ({ ...r, rangfolge: change(ranking(r)) }));
	}

	/** Changes the ranks at once and lets the rows slide from where they stood. */
	function slide(change: () => void): void {
		const tops = () => new Map([...list!.children].map((el) => [el, el.getBoundingClientRect().top]));
		const before = tops();
		flushSync(change);
		for (const el of list!.children) for (const running of el.getAnimations()) running.cancel();
		if (prefersReducedMotion.current) return;
		for (const [el, top] of tops()) {
			const way = (before.get(el) ?? top) - top;
			if (way) el.animate({ transform: [`translateY(${way}px)`, 'none'] }, SLIDE);
		}
	}

	// After a press by key the focus stays near, because the button itself may be gone.

	function take(merkmal: string, event: MouseEvent): void {
		const n = waiting.findIndex((m) => m.id === merkmal);
		flushSync(() => rank((g) => [...g, merkmal]));
		said = `${kurz(merkmal)}: Rang ${ranked.length}`;
		if (event.detail) return;
		const left = features!.querySelectorAll<HTMLElement>('button:enabled');
		(left[Math.min(n, left.length - 1)] ?? row(ranked.length - 1)).focus();
	}

	function up(n: number, event: MouseEvent): void {
		slide(() => rank((g) => moved(g, n, n - 1)));
		said = `${kurz(ranked[n - 1])}: jetzt Rang ${n}`;
		if (event.detail) return releaseAfterPointer(event);
		// The first rank has no way up; the button left in it would take the fault out.
		(n > 1 ? row(n - 1).querySelector('button')! : row(0)).focus();
	}

	function out(n: number, event: MouseEvent): void {
		slide(() => rank((g) => g.filter((_, i) => i !== n)));
		said = current.session?.droppedNotice ?? '';
		if (event.detail) return;
		(ranked.length ? row(Math.min(n, ranked.length - 1)) : features!.querySelector<HTMLElement>('button'))?.focus();
	}

	/** A rank on its way: from which place to which, how far its row is moved and how high it is, in px. */
	let zug = $state<{ von: number; nach: number; weg: number; hoehe: number; daneben: boolean } | null>(null);
	/** The feature whose grip took the last press. */
	let gegriffen: string | null = null;

	const pull = drag({
		axis: 'senkrecht',
		onstart() {
			const von = ranked.indexOf(gegriffen ?? '');
			if (von < 0) return false;
			zug = { von, nach: von, weg: 0, hoehe: row(von).offsetHeight, daneben: false };
		},
		onmove: follow,
		onend(m, cancelled) {
			// It may come while Svelte takes the row out of the page; until that is over nothing can be measured or flushed.
			if (cancelled) return void queueMicrotask(() => list && slide(() => (zug = null)));
			follow(m);
			if (!zug) return;
			const { von, nach } = zug;
			const changed = nach !== von;
			slide(() => {
				zug = null;
				if (changed) rank((g) => moved(g, von, nach));
			});
			if (changed) said = `${kurz(ranked[nach])}: jetzt Rang ${nach + 1}`;
		}
	});

	/** The row goes with the finger, as far as there are ranks; far beside the list it goes back. */
	function follow(m: DragMove): void {
		if (!zug || !list) return;
		const { von, hoehe } = zug;
		const r = list.getBoundingClientRect();
		// Without the moves of the rows, which `getBoundingClientRect` would count.
		const rows = ranked.map((_, n) => {
			const top = r.top + list!.clientTop + row(n).offsetTop;
			return { top, bottom: top + row(n).offsetHeight };
		});
		const daneben = outside(m, r);
		const [min, max] = [rows[0].top - rows[von].top, rows[rows.length - 1].bottom - rows[von].bottom];
		zug = { von, hoehe, daneben, nach: daneben ? von : placeAt(m.y, rows), weg: daneben ? 0 : Math.min(Math.max(m.wegY, min), max) };
	}

	/** While a row is on its way the others make room for it: one place up, one down or none. */
	const ruckt = (n: number, { von, nach }: { von: number; nach: number }) => (n > von && n <= nach ? -1 : n < von && n >= nach ? 1 : 0);
	function shift(n: number): string | undefined {
		return zug ? `translateY(${n === zug.von ? zug.weg : ruckt(n, zug) * zug.hoehe}px)` : undefined;
	}
	/** The rank a row has, or will have where it stands now. */
	const rang = (n: number) => 1 + (!zug ? n : n === zug.von ? zug.nach : n + ruckt(n, zug));

	// If something else changes the ranks or their place, the row on its way may be another one by now: the drag is over.
	const stand = $derived([frame.nurLesen, frame.pc, frame.haelfte, ...ranked].join());
	$effect(() => {
		void stand;
		zug = null;
	});

	// As the sheet itself, the features stand where the user left them.
	$effect(() => {
		if (frame.zeigt(1)) features?.scrollTo(0, untrack(() => frame.gerollt('merkmale')));
	});
</script>

{#snippet ranks()}
	<ol class={{ zieht: zug }} aria-label="Rangfolge" bind:this={list}>
		{#each ranked as merkmal, n (merkmal)}
			<li class={{ gezogen: zug?.von === n, daneben: zug?.daneben }} style:transform={shift(n)} tabindex="-1">
				{#if frame.nurLesen}
					<span class="griff">{rang(n)}</span>
				{:else}
					<span
						class="griff zug"
						role="presentation"
						onpointerdown={() => (gegriffen = merkmal)}
						{@attach pull}>{rang(n)}<Icon name="griff" size={18} /></span
					>
				{/if}
				<!-- Out of sight while a row moves, because it may belong to another one. It keeps its room: `placeAt` reckons with the heights. -->
				<span class="text" id="{id}-{n}">{#if n === 0}<b style:visibility={zug ? 'hidden' : undefined}>Hauptfehler</b>{/if}{fault(merkmal)}</span>
				{#if !frame.nurLesen}
					{#if n > 0}
						<button type="button" aria-label="Einen Rang nach oben" title="Einen Rang nach oben" aria-describedby="{id}-{n}" onclick={(event) => up(n, event)}
							><Icon name="hoch" size={18} /></button
						>
					{/if}
					<button type="button" aria-label="Aus der Rangfolge nehmen" title="Aus der Rangfolge nehmen" aria-describedby="{id}-{n}" onclick={(event) => out(n, event)}
						><Icon name="minus" size={18} /></button
					>
				{/if}
			</li>
		{/each}
		{#each { length: LIMITS.fehler - ranked.length }, i}
			<li class="frei"><span class="griff">{ranked.length + i + 1}</span>frei</li>
		{/each}
	</ol>
{/snippet}

{#if frame.pc}{@render ranks()}{/if}
<div class="merkmale" bind:this={features} onscroll={({ currentTarget }) => frame.zeigt(1) && frame.merkeRolle(currentTarget.scrollTop, 'merkmale')}>
	{#if empty}
		<div class="leer">
			<p>{empty === 'alle-gruen' ? 'Bisher ist alles grün, es gibt keinen Fehler zum Einordnen.' : 'Noch kein Merkmal bewertet.'}</p>
			{#if empty !== 'alle-gruen' && !frame.nurLesen}
				<button type="button" class="weiter textknopf" onclick={() => frame.goTo('bewerten')}>Zum Bewerten<Icon name="winkel" size={18} /></button>
			{/if}
		</div>
	{:else if waiting.length}
		<FeatureList label="Bewertete Merkmale" liste={waiting} symbol="plus" disabled={full || frame.nurLesen} onselect={take} />
	{/if}
</div>
{#if !frame.pc}{@render ranks()}{/if}
<span class="sr" role="status">{said}</span>

<style>
	/* At least two features stay in sight, however long the faults are. */
	.merkmale {
		flex: 1 0 88px;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
	}
	/* Few features stand at the ranks, near the thumb. */
	.merkmale > :global(ul) {
		margin-top: auto;
	}
	.leer {
		margin: auto 0;
		padding: 12px var(--innen, 12px);
	}
	p {
		margin: 0;
		font-size: 14px;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	ol {
		position: relative;
		flex: none;
		margin: 0;
		padding: 0;
		list-style: none;
		border-top: 1px solid var(--color-border);
		background: var(--color-surface);
	}
	li {
		position: relative;
		display: flex;
		align-items: center;
		min-height: 44px;
		background: var(--color-surface);
	}
	li + li {
		box-shadow: inset 0 1px 0 var(--color-border-soft);
	}
	li:focus-visible {
		outline-offset: -2px;
	}
	.griff {
		flex: none;
		align-self: stretch;
		display: flex;
		align-items: center;
		gap: 7px;
		width: 48px;
		padding-left: 12px;
		font-family: var(--font-mono);
		font-size: 15px;
		font-weight: 700;
		line-height: 1;
		color: var(--color-text-strong);
	}
	.griff > :global(.icon) {
		color: var(--color-text-muted);
	}
	.zug {
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		cursor: grab;
	}
	.text {
		flex: 1;
		min-width: 0;
		padding: 5px 4px 5px 0;
		overflow-wrap: anywhere;
		font-size: 13px;
		line-height: 17px;
		color: var(--color-text-strong);
	}
	b {
		display: block;
		font-size: 12px;
		line-height: 15px;
		color: var(--color-text-muted);
	}
	.frei,
	.frei .griff {
		color: var(--color-text-faint);
	}
	.frei {
		font-size: 14px;
	}
	button {
		flex: none;
		align-self: stretch;
		display: grid;
		place-items: center;
		width: 40px;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text-muted);
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.weiter {
		display: flex;
		align-items: center;
		gap: 6px;
		width: auto;
		min-height: var(--ziel-klein);
		font-size: 14px;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	.zieht li:not(.gezogen),
	.daneben {
		transition: transform var(--dur-ampel) var(--ease-cine);
	}
	.gezogen {
		z-index: 1;
		outline: 2px solid var(--color-text-strong);
		outline-offset: -2px;
	}
	.gezogen .zug {
		cursor: grabbing;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.merkmale {
			--innen: 20px;
			flex-basis: 104px;
		}
		.merkmale > :global(ul) {
			margin-top: 0;
		}
		ol {
			border-bottom: 1px solid var(--color-border);
		}
		.griff {
			width: 56px;
			padding-left: 20px;
		}
		.text {
			font-size: 14px;
			line-height: 19px;
		}
	}
	@media (hover: hover) {
		button:hover {
			color: var(--color-text-strong);
		}
	}
</style>
