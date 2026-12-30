<script lang="ts" module>
	import katalog from 'virtual:katalog';

	const ALLE = katalog.merkmale.map((m) => m.id);
	/**
	 * What was chosen for a report that does not exist yet. It stays while the app is open, also when the sheet closes,
	 * until a report comes of it.
	 */
	let entwurf = $state.raw({ disziplin: '', auswahl: ALLE });
</script>

<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { navigating } from '$app/state';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { go, openSheet, sheets, stackSheet } from '#lib/app/nav.svelte.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { featuresOf, mergeSelection, startSelection } from '#lib/report/choice.ts';
	import { createReport, current, type Checked } from '#lib/report/current.svelte.ts';
	import { playOnArrival } from '#lib/report/frame.svelte.ts';
	import { stationHref } from '#lib/report/route.ts';
	import { getPrefs } from '#lib/storage/settings.ts';
	import { videoAccept } from '#lib/video/accept.ts';
	import { VideoChoice } from '#lib/video/choose.svelte.ts';
	import Button from './Button.svelte';
	import DisciplineChoice from './DisciplineChoice.svelte';
	import FeatureChoice from './FeatureChoice.svelte';
	import Icon from './Icon.svelte';
	import { checksReportFile, clearReportNote, leaveReportFile, loadButton, loadMessages, storesReportFile } from './LoadReportFile.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';
	import VideoMessages from './VideoMessages.svelte';

	/**
	 * The sheet „Neuer Report“ (spec 2, 5.3): discipline, features and video, or a report file. The report comes
	 * into being with the checked video or with „Ohne Video beginnen“; whoever closes the sheet leaves nothing
	 * behind. It stands once on the start page, outside its layouts, together with „Merkmale wählen“.
	 */
	type Props = {
		/** Android gets the way through „Dateien“ for the video field (`videoAccept`). */
		android: boolean;
	};

	let { android }: Props = $props();

	/** The discipline used last; empty if there is none or the catalog no longer has it. */
	let known = $state('');
	const disziplin = $derived(entwurf.disziplin || known);
	/** Across all disciplines, so a switch keeps the choice; every new report starts with all features. */
	const auswahl = $derived(entwurf.auswahl);
	/** A way out needed the discipline; the sheet asks for it, right below the choice. */
	let missing = $state(false);
	/** A checked video that waits for the discipline (spec 2, 10). */
	let waiting = $state.raw<Checked | null>(null);
	/** The report is being created, and how. */
	let creating = $state<'mit-video' | 'ohne-video' | null>(null);
	/** The last try created no report; the sheet says so until the next tap (spec 4.3). */
	let failed = $state(false);
	/** The start page has gone. */
	let gone = false;
	/** The sheet has something to say, but held sideways nobody would see it: it opens once the phone is upright (spec 2, 6.4). */
	let toShow = $state(false);

	const merkmale = $derived(featuresOf(katalog, disziplin));
	const chosen = $derived(startSelection(katalog, disziplin, auswahl));
	const row = $derived(
		disziplin === ''
			? 'Alle Merkmale'
			: chosen.length === merkmale.length
				? `Alle ${merkmale.length} Merkmale`
				: `${chosen.length} von ${merkmale.length} Merkmalen`
	);

	let picker: HTMLInputElement | undefined = $state();
	let disciplines: DisciplineChoice | undefined = $state();
	/** The ways out of spec 5.1 for a phone; the main pointer tells. */
	let handy = $state(false);

	/** A checked video that was ready while the user was on the way to another page. It goes on if the user stays here. */
	let held = $state.raw<Checked | null>(null);

	/** A video was dropped on the page while the closed sheet still holds a choice: the user sees that first. */
	let zeigen = false;

	function take(checked: Checked): void {
		if (disziplin && !zeigen) void begin(checked);
		else waiting = checked;
	}
	const video = new VideoChoice((checked) => {
		if (navigating.to) held = checked;
		else take(checked);
	});
	$effect(() => {
		if (!held || navigating.to) return;
		const checked = held;
		held = null;
		untrack(() => take(checked));
		if (waiting) void show();
	});

	async function readKnown(): Promise<void> {
		const last = app.db && (await getPrefs(app.db).catch(() => null))?.disziplin;
		known = last && katalog.disziplinen.some((d) => d.schluessel === last) ? last : '';
	}

	onMount(() => {
		handy = matchMedia('(pointer: coarse)').matches;
		void readKnown();
	});

	const open = $derived(sheets.has('neu'));
	$effect(() => {
		// Read again: the report left a moment ago, or another window, may have stored a new one.
		if (open) return void readKnown();
		missing = false;
		waiting = null;
		zeigen = false;
		held = null;
		failed = false;
		video.clear();
	});

	// A report file takes the place of what there was to say about a video, as a video does with a report file: two messages would push the buttons out of sight.
	$effect(() => {
		if (checksReportFile()) untrack(() => video.clear());
	});

	// A check that ends after the user has gone to another page starts nothing any more.
	onDestroy(() => {
		gone = true;
		video.clear();
	});

	$effect(() => {
		if (toShow && !layout.sideways) untrack(() => void show());
	});

	/** Opens by itself, for something to say. */
	async function show(): Promise<void> {
		toShow = layout.sideways;
		if (!toShow && !gone && !sheets.has('neu')) await openSheet('neu');
	}

	/** Runs what needs the discipline, or asks for it. */
	function withDiscipline(way: () => void): void {
		if (disziplin) return way();
		missing = true;
		disciplines?.focus();
	}

	function choose(key: string): void {
		if (key !== disziplin) feelChoice();
		const fehlte = !disziplin;
		entwurf = { ...entwurf, disziplin: key };
		if (waiting && fehlte) void begin(waiting);
	}

	async function begin(checked?: Checked): Promise<void> {
		// A report file that is being stored opens in a moment.
		if (creating || storesReportFile()) return;
		creating = checked ? 'mit-video' : 'ohne-video';
		// First, or a check that ends now makes a second report.
		leaveReportFile();
		try {
			const id = await createReport(katalog, { disziplin, auswahl, video: checked });
			if (!id) return;
			entwurf = { disziplin: '', auswahl: ALLE };
			if (checked) playOnArrival(id);
			// The user may have gone on meanwhile, to another report or page, and stays there.
			await go(stationHref('bewerten', id), { still: () => !gone && current.id === id });
		} catch (error) {
			reportError(error);
			waiting = null;
			failed = true;
			// A dropped video begins without the sheet.
			await show();
		} finally {
			// Only for this arrival, not for a later one.
			playOnArrival(null);
			creating = null;
		}
	}

	function chosenFile(): void {
		const file = picker?.files?.[0];
		// The same file can be chosen again afterwards.
		if (picker) picker.value = '';
		if (!file) return;
		clearReportNote();
		zeigen = false;
		waiting = null;
		void video.check(file);
	}

	/**
	 * A video dropped on the start page (spec 2, 10) goes the way of a chosen one. The sheet opens only if it has
	 * something to say. Resolves once the check is over.
	 */
	export async function dropVideo(file: File): Promise<void> {
		if (creating) return;
		failed = false;
		toShow = false;
		await readKnown();
		if (gone) return;
		zeigen = !sheets.has('neu') && (chosen.length !== merkmale.length || (entwurf.disziplin !== '' && entwurf.disziplin !== known));
		await video.check(file);
		if (video.note || waiting) await show();
	}

	/** Whether a video is being checked; the start page says so while the sheet is not open. */
	export const checksVideo = (): boolean => video.checking;
</script>

<Sheet name="neu" title="Neuer Report" busy={creating !== null || storesReportFile()}>
	<div class="neu" onclickcapture={() => (failed = false)}>
		<div class="disziplin">
			<span class="titel" id="neu-disziplin">Disziplin</span>
			<DisciplineChoice bind:this={disciplines} disziplinen={katalog.disziplinen} value={disziplin} labelledby="neu-disziplin" onchoose={choose} />
			{#if missing && !disziplin}<p class="fehlt" role="alert">Wähle zuerst die Disziplin.</p>{/if}
		</div>
		{#if waiting}<p role="status">{waiting.file.name} {disziplin ? 'ist bereit.' : 'kommt dazu, sobald die Disziplin feststeht.'}</p>{/if}
		<button type="button" class="zeile" aria-haspopup="dialog" disabled={video.checking} onclick={() => withDiscipline(() => stackSheet('auswahl'))}>
			{row}<b>Ändern<Icon name="bogen" size={18} /></b>
		</button>
		{#if video.note}
			<VideoMessages note={video.note} {handy} neu onfree={() => {}} onaccept={() => video.acceptLarge()} />
		{/if}
		{@render loadMessages('bogen')}
		{#if failed}
			<Message art="fehler"><p>Der Report wurde nicht angelegt. Versuche es noch einmal.</p></Message>
		{/if}
		<!-- Always there, whatever else the sheet has to say (spec 2, 12). -->
		<p>Filme nur Personen, die einverstanden sind.</p>
		<div class="paar">
			<Button
				variant="leise"
				busy={creating === 'ohne-video'}
				busyLabel="Wird angelegt"
				disabled={video.checking || creating === 'mit-video'}
				onclick={() => withDiscipline(() => void begin())}>Ohne Video beginnen</Button
			>
			{@render loadButton(video.checking || creating !== null)}
		</div>
		<!-- In the sheet, because everything outside is inert while it is open. -->
		<input bind:this={picker} type="file" accept={videoAccept(android)} hidden onchange={chosenFile} />
	</div>
	{#snippet footer()}
		<Button
			variant="marke"
			gross
			full
			busy={video.checking || creating === 'mit-video'}
			busyLabel={creating ? 'Report wird angelegt' : 'Video wird geprüft'}
			disabled={creating === 'ohne-video'}
			onclick={() => {
				failed = false;
				if (waiting && disziplin) void begin(waiting);
				else withDiscipline(() => picker?.click());
			}}
		>
			{#if waiting && disziplin}Mit diesem Video beginnen{:else}<Icon name="video" />Video wählen{/if}
		</Button>
	{/snippet}
</Sheet>
<FeatureChoice {merkmale} {disziplin} auswahl={chosen} onchange={(neu) => (entwurf = { ...entwurf, auswahl: mergeSelection(auswahl, merkmale.map((m) => m.id), neu) })} />

<style>
	.neu {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.disziplin {
		display: grid;
		gap: 6px;
	}
	.titel {
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.125rem;
		color: var(--color-text-muted);
	}
	p {
		margin: 0;
		overflow-wrap: anywhere;
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	.fehlt {
		font-weight: 700;
		color: var(--color-state-error);
	}
	.zeile {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0 12px;
		flex-wrap: wrap;
		min-height: max(36px, var(--ziel));
		padding: 4px 12px;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-micro);
		background: transparent;
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-text-strong);
		text-align: left;
	}
	.zeile > b {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	/* Side by side from 360 px on, below each other where that is too narrow. */
	.paar {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.paar > :global(.knopf) {
		flex: 1 0 auto;
		min-height: max(36px, var(--ziel));
		padding: 0 8px;
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: normal;
		white-space: nowrap;
	}
	@container (max-width: 17rem) {
		.paar > :global(.knopf) {
			flex-shrink: 1;
			white-space: normal;
		}
	}
	@media (hover: hover) {
		.zeile:hover:not(:disabled) {
			border-color: var(--color-pulse);
		}
	}
</style>
