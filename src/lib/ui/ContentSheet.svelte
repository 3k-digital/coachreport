<script lang="ts">
	import { untrack } from 'svelte';
	import { page } from '$app/state';
	import katalog from 'virtual:katalog';
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, followLink, goStart, openSheet, sheets, stackSheet } from '#lib/app/nav.svelte.ts';
	import { mergeSelection } from '#lib/report/choice.ts';
	import { current, deleteOpenReport } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { reportIdFromHash, stationHref, STATIONS, stationStatus, type StationKey } from '#lib/report/route.ts';
	import { inDiscipline } from '#lib/rules.ts';
	import DeleteReportSheet from './DeleteReportSheet.svelte';
	import FeatureChoice from './FeatureChoice.svelte';
	import FeatureList from './FeatureList.svelte';
	import Icon from './Icon.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * The one place to jump inside a report (spec 2, 8.1): its stations with their state, the features with their level,
	 * and the two sheets that open from here, „Merkmale wählen“ and „Report löschen?“. It stands beside the panel, not
	 * in it: the panel disables what it holds while the report is only shown.
	 */
	const frame = useFrame();

	/** The list below the stations, which rolls. */
	let rollt: HTMLElement | undefined = $state();
	// It opens at the current feature with two rows of context above it, never in the middle of a row.
	$effect(() => {
		if (sheets.top !== 'inhalt' || !rollt) return;
		const row = untrack(() => rollt!.querySelectorAll('li')[Math.max(0, frame.index - 2)]);
		rollt.scrollTop = row?.offsetTop ?? 0;
	});

	/** The station that is open only closes the sheet: going there anew would leave a second entry (spec 2, 8.4). */
	function toStation(event: MouseEvent & { currentTarget: HTMLAnchorElement }, station: StationKey): void {
		if (station !== frame.station) return followLink(event);
		event.preventDefault();
		closeSheet('inhalt');
	}

	function toFeature(id: string): void {
		const here = frame.station === 'bewerten';
		frame.select(id);
		// Into another station the sheet closes on the way.
		if (here) closeSheet('inhalt');
	}

	// ---- „Merkmale wählen“ (spec 2, 8.2): every change counts at once.

	const hier = $derived(frame.report ? inDiscipline(frame.report) : []);
	/** The current feature as the choice opened. */
	let before: string | null = null;
	/** The sentence of a fault that dropped out of the ranking through the last change (spec 4.11). */
	let dropped = $state<string | null>(null);

	$effect(() => {
		if (sheets.top !== 'auswahl') return;
		// Reading only nobody chooses, but after a deletion that was refused Forward leads here again.
		if (frame.nurLesen) return closeSheet('auswahl');
		before = untrack(() => frame.merkmal);
		dropped = null;
	});

	function choose(neu: string[]): void {
		const { session } = current;
		if (!session) return;
		session.set((r) => ({ ...r, auswahl: mergeSelection(r.auswahl, hier.map((m) => m.id), neu) }));
		dropped = session.droppedNotice;
		// Once it is deselected the report goes on at the first open one, whatever was ticked first; without a feature
		// the frame looks for that one.
		frame.merkmal = before !== null && neu.includes(before) ? before : null;
	}

	// ---- „Report löschen“ (spec 4.4). The report closes for a moment meanwhile; the question keeps its name.

	let fahrerin = $state<string | null>(null);
	$effect.pre(() => {
		if (frame.report) fahrerin = frame.report.fahrerin;
	});
	let deleting = $state(false);
	let deleted = false;

	async function remove(): Promise<void> {
		if (deleted) return;
		deleting = true;
		frame.loeschfehler = null;
		try {
			if ((await deleteOpenReport()) === 'geloescht') {
				deleted = true;
				feelDone();
				// The files take a moment, and by then the user may have gone somewhere else.
				if (reportIdFromHash(page.url.hash) === frame.id) goStart();
				return;
			}
			const grund = current.readOnly === 'anderes-fenster' ? 'Er ist in einem anderen Fenster geöffnet.' : 'Für diesen Report wird gerade ein Video gespeichert.';
			frame.loeschfehler = `Der Report ließ sich gerade nicht löschen. ${grund}`;
		} catch {
			frame.loeschfehler = 'Der Report ließ sich gerade nicht löschen. Versuche es noch einmal.';
		} finally {
			// Before the way to the start page: a sheet that works would take its entry back.
			deleting = false;
		}
		closeSheet('loeschen');
	}
</script>

{#if frame.report}
	{@const report = frame.report}
	{@const stand = stationStatus(report, { ohne: frame.player.ohne?.grund ?? null, dauer: frame.player.duration })}
	<Sheet name="inhalt" title={report.fahrerin.trim() ? `Report von ${report.fahrerin.trim()}` : 'Report ohne Namen'}>
		<div class="inhalt">
			<nav class="stationen" aria-label="Stationen">
				{#each STATIONS as s (s.key)}
					<a href={stationHref(s.key, frame.id)} aria-current={s.key === frame.station ? 'page' : undefined} onclick={(event) => toStation(event, s.key)}>
						<b>{s.name}</b>
						<span>{stand[s.key]}</span>
					</a>
				{/each}
			</nav>
			<div class="kopf">
				<h3>Merkmale</h3>
				{#if !frame.nurLesen}<button type="button" onclick={() => stackSheet('auswahl')}>Merkmale wählen<Icon name="bogen" size={18} /></button>{/if}
			</div>
			<div class="rollt" bind:this={rollt}>
				<FeatureList liste={frame.liste} aktuell={frame.merkmal} onselect={toFeature} />
				<div class="schluss">
					{#if report.katalog.name !== katalog.name || report.katalog.version !== katalog.version}
						<p>Katalog „{report.katalog.name}“, Version {report.katalog.version}</p>
					{/if}
					<button type="button" onclick={goStart}>Zur Startseite<Icon name="winkel" size={18} /></button>
					{#if !frame.nurLesen}<button type="button" class="weg" onclick={() => openSheet('loeschen')}>Report löschen<Icon name="bogen" size={18} /></button>{/if}
					<nav aria-label="Rechtliches">
						<a href="/impressum" onclick={followLink}>Impressum</a>
						<a href="/datenschutz" onclick={followLink}>Datenschutz</a>
					</nav>
				</div>
			</div>
		</div>
	</Sheet>
	<FeatureChoice
		merkmale={hier}
		disziplin={report.disziplin}
		auswahl={frame.liste.map((m) => m.id)}
		stufen={Object.fromEntries(report.bewertungen.map((b) => [b.merkmal, b.ampel]))}
		hinweis={dropped}
		onchange={choose}
	/>
{/if}
{#if fahrerin !== null}<DeleteReportSheet {fahrerin} busy={deleting} onconfirm={remove} />{/if}

<style>
	/* Everything reaches the edges of the sheet, over the padding of its content; only the list rolls. */
	.inhalt {
		--innen: 16px;
		display: flex;
		flex-direction: column;
		min-height: 0;
		margin: -4px calc(-1 * var(--innen)) -16px;
	}
	.stationen {
		flex: none;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		border-block: 1px solid var(--color-border-soft);
	}
	.stationen a {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-width: 0;
		/* „Video lässt sich nicht abspielen“ takes three lines on the phone. */
		min-height: 52px;
		padding: 5px 4px 5px var(--innen);
		text-decoration: none;
		color: var(--color-text-strong);
	}
	.stationen a + a {
		padding-left: 12px;
		border-left: 1px solid var(--color-border-soft);
	}
	.stationen b {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 0.875rem;
		line-height: 1.125rem;
	}
	.stationen span {
		font-size: 0.875rem;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	.stationen [aria-current] {
		background: var(--color-surface-2);
	}
	.kopf {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		min-height: 44px;
		padding-left: var(--innen);
		border-bottom: 1px solid var(--color-border-soft);
	}
	h3 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1;
		color: var(--color-text-muted);
	}
	.kopf button {
		min-height: 44px;
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 var(--innen);
		border: 0;
		background: transparent;
		text-align: right;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	.rollt {
		position: relative;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	.schluss {
		border-top: 1px solid var(--color-border-soft);
	}
	.schluss p {
		margin: 0;
		padding: 12px var(--innen);
		border-bottom: 1px solid var(--color-border-soft);
		font-size: 0.875rem;
		line-height: 1.125rem;
		overflow-wrap: anywhere;
		color: var(--color-text-muted);
	}
	.schluss button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		min-height: 48px;
		padding: 0 var(--innen);
		border: 0;
		border-bottom: 1px solid var(--color-border-soft);
		background: transparent;
		text-align: left;
		font-weight: 600;
		color: var(--color-text-strong);
	}
	.schluss button:not(.weg) > :global(.icon) {
		color: var(--color-text-muted);
	}
	.schluss .weg {
		color: var(--color-state-error);
	}
	.schluss nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0 20px;
		padding: 0 var(--innen);
	}
	.schluss a {
		display: flex;
		align-items: center;
		min-height: var(--ziel-klein);
		font-size: 0.875rem;
	}
	.inhalt :is(a, button):focus-visible {
		outline-offset: -2px;
	}

	/* Large type: two and two. */
	@container (max-width: 21rem) {
		.stationen {
			grid-template-columns: 1fr 1fr;
		}
		.stationen a:nth-child(odd) {
			padding-left: var(--innen);
			border-left: 0;
		}
		.stationen a:nth-child(n + 3) {
			border-top: 1px solid var(--color-border-soft);
		}
	}
	/* „Bewerten“ just fits its quarter of the smallest phone. */
	@media (max-width: 339px) {
		.stationen a + a {
			padding-left: 8px;
		}
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.inhalt {
			--innen: 24px;
			margin-bottom: -24px;
		}
	}
	@media (hover: hover) {
		.stationen a:not([aria-current]):hover,
		.schluss button:hover {
			background: var(--color-surface);
		}
		.kopf button:hover {
			color: var(--color-text-strong);
		}
	}
</style>
