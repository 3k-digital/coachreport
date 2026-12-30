<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import katalog from 'virtual:katalog';
	import { onReportsChanged } from '#lib/app/changes.ts';
	import { registerDropTarget } from '#lib/app/drop.ts';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import { comeBack, keepPlace } from '#lib/app/start-place.ts';
	import { loadOverview, releaseSettledLocks, rowView, storageLine, zeitgruppe, type OverviewEntry } from '#lib/app/overview.ts';
	import { app, openOrReload } from '#lib/app/startup.svelte.ts';
	import { applyUpdate, versions } from '#lib/app/versions.svelte.ts';
	import { closeReport, current } from '#lib/report/current.svelte.ts';
	import { leaveReport } from '#lib/report/frame.svelte.ts';
	import { resumeHref } from '#lib/report/route.ts';
	import { saveState } from '#lib/report/save-state.svelte.ts';
	import { config } from '#lib/config.ts';
	import { persistence } from '#lib/storage/persistence.svelte.ts';
	import Button from '#lib/ui/Button.svelte';
	import FeedbackSheet from '#lib/ui/FeedbackSheet.svelte';
	import Header from '#lib/ui/Header.svelte';
	import Icon from '#lib/ui/Icon.svelte';
	import InstallSheet from '#lib/ui/InstallSheet.svelte';
	import LoadReportFile, { loadMessages, loadReportFile } from '#lib/ui/LoadReportFile.svelte';
	import MenuSheet from '#lib/ui/MenuSheet.svelte';
	import NewReportSheet from '#lib/ui/NewReportSheet.svelte';
	import ReportRow from '#lib/ui/ReportRow.svelte';
	import ResumeCard from '#lib/ui/ResumeCard.svelte';
	import Message from '#lib/ui/Message.svelte';
	import { safariOnMac } from '#lib/app/install.ts';
	import { deviceKind, type DeviceKind } from '#lib/share.ts';
	import { copies } from '#lib/video/copy.svelte.ts';
	import { installAvailable } from '#lib/app/install.svelte.ts';

	// The start page (spec 2, 5.1): on the phone from the thumb up, „Neuer Report“, „Weiter bei …“, the other
	// reports; in the wide layout one panel. On iPhone and iPad in the tab the layout shows the install page
	// instead (spec 9.1); here they are the installed web app.

	/** Null until mounted: the device decides between the sentence of spec 9.1 and „Installieren“. */
	let kind = $state<DeviceKind | null>(null);
	let macSafari = $state(false);
	const webApp = $derived(kind === 'iphone' || kind === 'ipad');
	/** „Installieren“ in the menu (spec 2, 5.2): on Android and the PC, where the browser gives a reason for it. */
	const install = $derived(kind !== null && !webApp && (installAvailable.offer !== null || installAvailable.refused || persistence.denied));

	let entries = $state<OverviewEntry[] | null>(null);
	const line = $derived(entries && storageLine(entries));
	const wide = $derived(layout.current === 'breit');
	/** Newest first; the first one is „Weiter bei …“. */
	const reports = $derived((entries ?? []).map((e) => ({ row: rowView(e, katalog), href: resumeHref(e.report) })));

	/** More rows than this do not fit on a phone: then the list has headings by time. */
	const OHNE_GRUPPEN = 8;
	const gruppen = $derived.by(() => {
		const weitere = (entries ?? []).slice(1).map((e, i) => ({ ...reports[i + 1], gruppe: zeitgruppe(e.report.geaendert, new Date()) }));
		if (weitere.length <= OHNE_GRUPPEN) return weitere.length ? [{ name: null, reports: weitere }] : [];
		const liste: { name: string; reports: typeof weitere }[] = [];
		for (const r of weitere) {
			if (liste.at(-1)?.name === r.gruppe) liste.at(-1)!.reports.push(r);
			else liste.push({ name: r.gruppe, reports: [r] });
		}
		return liste;
	});

	/** The last reading failed; what the page shows may be old, or nothing. */
	let unreadable = $state(false);
	let loads = 0;
	async function refresh(): Promise<void> {
		const db = app.db;
		if (!db) return;
		const n = ++loads;
		try {
			const next = await loadOverview(db);
			if (n !== loads) return;
			entries = next;
			unreadable = false;
		} catch {
			// The list stays as it was. A window that yields to another version says so itself (spec 10.4).
			if (n === loads) unreadable = !versions.yielded;
		}
	}

	/** The place of the list and the way back into it (start-place.ts). */
	let rolle: HTMLElement | undefined = $state();
	let arrived = $state(false);
	afterNavigate(({ from }) => {
		// A sheet that opens or closes counts as a navigation too.
		if (from?.route.id !== page.route.id) arrived = true;
	});
	let placed = false;
	$effect(() => {
		if (placed || !arrived || !rolle || entries === null) return;
		placed = true;
		untrack(() => comeBack(rolle!));
	});

	onMount(() => {
		leaveReport();
		// Back on the start page the window closes its report and lets go of its report locks, except with
		// unsaved input (spec 4.8). An error while saving must not keep the locks of the other reports.
		void closeReport()
			.catch(reportError)
			.then(() => releaseSettledLocks(current.id));
		void refresh();
		// Changes of this window and the others (spec 4.8): saves, copies, cleanup, removal.
		return onReportsChanged(refresh);
	});

	/** Takes a dropped video (spec 2, 10); without the sheet the page says that it is being checked. */
	let newReport: NewReportSheet | undefined = $state();

	onMount(() => {
		kind = deviceKind(navigator.userAgent, navigator.maxTouchPoints, navigator.platform);
		macSafari = safariOnMac(navigator.userAgent);
		return registerDropTarget({ page: () => 'start', video: (file) => void newReport?.dropVideo(file), reportFile: (file) => void loadReportFile(file) });
	});
</script>

{#snippet create()}
	<div class="neu">
		<Button variant="marke" gross full aria-haspopup="dialog" onclick={() => openSheet('neu')}><Icon name="plus" />Neuer Report</Button>
	</div>
{/snippet}

{#snippet storage()}
	<button type="button" class="speicher textknopf" aria-label="Speicher: {line}, Einzelheiten zeigen" onclick={() => openSheet('speicher')}>{line}<Icon name="bogen" size={18} /></button>
{/snippet}

{#snippet first()}
	<div class="erster">
		<h1>Aus einer Fahrt wird ein Report</h1>
		<ol>
			<li><Icon name="video" />Video der Fahrt wählen</li>
			<li><span class="ampel" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Merkmale mit der Ampel bewerten</li>
			<li><Icon name="datei" />Als PDF weitergeben</li>
		</ol>
		<p>Videos bleiben auf diesem Gerät, ohne Konto und ohne Server.</p>
	</div>
{/snippet}

<!-- What comes of a dropped file. -->
{#snippet messages()}
	<div class="meldungen">
		{#if newReport?.checksVideo() && !sheets.has('neu')}
			<Message art="info"><p>Video wird geprüft</p></Message>
		{/if}
		{@render loadMessages('seite')}
	</div>
{/snippet}

<Header menu />
<main class={{ wide }}>
	<!-- Below the header, where they do not roll away (spec 2, 11.2). -->
	{#if versions.updateWaiting && !copies.running}
		<div class="hinweis" role="status">
			<Icon name="info" size={20} />
			<p>Neue Version bereit</p>
			<button type="button" class="textknopf" onclick={applyUpdate}>Jetzt aktualisieren</button>
		</div>
	{/if}
	{#if webApp && reports.length}
		<p class="hinweis">Wer {config.name} vom Home-Bildschirm entfernt, löscht alle Reports.</p>
	{/if}

	{#if unreadable}
		<div class="unlesbar">
			<Message art="fehler">
				<p>Die Reports lassen sich gerade nicht lesen.</p>
				<!-- The band above has the same button. -->
				{#if !saveState.failed}<Button variant="leise" onclick={openOrReload}>Neu laden</Button>{/if}
			</Message>
		</div>
	{/if}
	{#if entries === null}
		<!-- Reading the reports; nothing to show for this moment. -->
	{:else if wide}
		<div class="rolle" bind:this={rolle} onscroll={keepPlace}>
			<div class="tafel">
				{@render messages()}
				{#if reports.length}
					<div class="oben"><ResumeCard {...reports[0]} />{@render create()}</div>
					<div class="titelreihe"><h1 tabindex="-1">Reports</h1>{@render storage()}</div>
					<div class="spaltenkopf" aria-hidden="true">
						<span>Fahrer*in, Fahraufgabe</span><span>Disziplin</span><span>Datum</span><span>Speicher</span><span>Stand</span>
					</div>
					<ul class="liste" aria-label="Reports">
						{#each reports as report (report.row.id)}
							<li><ReportRow {...report} wide /></li>
						{/each}
					</ul>
				{:else}
					{@render first()}
					{@render create()}
				{/if}
			</div>
		</div>
	{:else}
		<div class="rolle" bind:this={rolle} onscroll={keepPlace}>
			{@render messages()}
			{#if reports.length}
				<!-- The phone shows no title over the list; screen readers get one. -->
				<h1 class="sr" tabindex="-1">Reports</h1>
				<div class="gruppen">
					{#each gruppen as { name, reports } (name)}
						{#if name}<h2>{name}</h2>{/if}
						<ul class="liste" aria-label={name ? `Weitere Reports, ${name}` : 'Weitere Reports'}>
							{#each reports as { row, href } (row.id)}
								<li><ReportRow {row} {href} /></li>
							{/each}
						</ul>
					{/each}
				</div>
			{:else}
				{@render first()}
			{/if}
		</div>
		<div class="unten">
			{#if reports.length}<ResumeCard {...reports[0]} />{/if}
			{@render create()}
		</div>
	{/if}
</main>
<!-- Outside the layouts: a turned tablet must lose neither an open sheet nor a question or feedback on its way. -->
<NewReportSheet bind:this={newReport} android={kind === 'android'} />
<LoadReportFile />
<MenuSheet storage={line} {install} />
{#if !webApp}<InstallSheet {install} {macSafari} />{/if}
<FeedbackSheet button={false} />

<style>
	main {
		container-type: inline-size;
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	main.wide {
		background: var(--color-surface);
	}
	h1,
	p {
		margin: 0;
	}

	/* A band of one line, as the bands of a report (Band.svelte). */
	.hinweis {
		flex: none;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 4px 16px;
		border-bottom: 1px solid var(--color-border-soft);
		background: var(--color-surface-2);
		font-size: 1rem;
		line-height: 1.3125rem;
		color: var(--color-text);
	}
	.wide .hinweis {
		padding-inline: max(24px, calc((100% - 992px) / 2));
	}
	p.hinweis {
		padding-block: 8px;
	}
	.hinweis > :global(.icon) {
		color: var(--color-text-muted);
	}
	.hinweis > p {
		flex: 1;
		font-weight: 600;
		color: var(--color-text-strong);
	}
	.hinweis > button {
		min-height: 40px;
		margin: -4px;
		padding: 0 4px;
		border: 0;
		background: transparent;
		font-weight: 700;
		color: var(--color-pulse-text);
	}

	/* Phone: the list rolls between the header and the two boxes for the thumb. */
	.rolle {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		gap: 0;
		padding: 0;
	}
	/* Few reports lie next to „Weiter bei …“. */
	.rolle > .gruppen,
	.rolle > .erster {
		margin-top: auto;
	}
	.liste {
		padding: 0;
		list-style: none;
	}
	h2 {
		margin: 0;
		padding: 24px 16px 4px;
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1.25rem;
		color: var(--color-text-muted);
	}
	h2:first-child {
		padding-top: 16px;
	}
	.liste > li + li {
		border-top: 1px solid var(--color-border-soft);
	}
	.unten {
		flex: none;
	}
	.unten > .neu {
		padding: 12px 16px calc(16px + env(safe-area-inset-bottom));
	}
	.neu {
		display: grid;
	}

	/* The first start: what happens here, in three lines. */
	.erster {
		padding: 24px 16px 16px;
	}
	.erster h1 {
		max-width: 12em;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.75rem;
		line-height: 1.08;
		letter-spacing: -0.02em;
		color: var(--color-text-strong);
	}
	.erster ol {
		margin: 20px 0 16px;
		padding: 0;
		border-top: 1px solid var(--color-border-soft);
		list-style: none;
	}
	.erster li {
		display: flex;
		align-items: center;
		gap: 14px;
		min-height: 48px;
		border-bottom: 1px solid var(--color-border-soft);
		font-weight: 600;
		color: var(--color-text-strong);
	}
	.erster li > :global(.icon) {
		margin-inline: 1px;
		color: var(--color-text-muted);
	}
	.erster p {
		font-size: 1rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
	.ampel {
		display: grid;
		grid-template-columns: 11px 11px;
		gap: 2px;
	}
	.ampel > i {
		height: 11px;
		background: var(--color-ampel-gruen);
	}
	.ampel > i:nth-child(2) {
		background: var(--color-ampel-gelb);
	}
	.ampel > i:nth-child(3) {
		background: var(--color-ampel-orange);
	}
	.ampel > i:nth-child(4) {
		background: var(--color-ampel-rot);
	}

	/* Wide layout: one panel. */
	.tafel {
		--spalten: minmax(0, 1.7fr) 96px 96px 92px minmax(0, 1.3fr) 76px;
		width: 100%;
		max-width: 1040px;
		margin-inline: auto;
		padding: 32px 24px 40px;
	}
	.oben {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 240px;
		gap: 16px;
	}
	.titelreihe {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin: 32px 0 8px;
	}
	.titelreihe h1 {
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.5rem;
		line-height: 1.1;
		letter-spacing: -0.02em;
		color: var(--color-text-strong);
	}
	.speicher {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: var(--ziel-klein);
		padding: 0;
		border: 0;
		background: transparent;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	/* One pixel more than the rows, for the edge of the table. */
	.spaltenkopf {
		display: grid;
		grid-template-columns: var(--spalten);
		column-gap: 16px;
		align-items: center;
		height: 32px;
		padding: 0 17px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}
	.wide .liste {
		border: 1px solid var(--color-border-soft);
		background: var(--color-ground);
	}
	.wide .erster {
		max-width: 520px;
		margin: 6vh auto 0;
		padding: 0;
	}
	.wide .erster + .neu {
		max-width: 520px;
		margin: 24px auto 0;
	}

	/* Above the list, which does not roll it away. */
	.unlesbar {
		flex: none;
		padding: 12px 16px 0;
	}
	.wide .unlesbar {
		padding: 16px max(24px, calc((100% - 992px) / 2)) 0;
	}
	.meldungen {
		padding-inline: 16px;
	}
	.meldungen > :global(*) {
		margin-top: 12px;
	}
	.wide .meldungen {
		padding: 0;
	}
	.wide .meldungen > :global(*) {
		margin: 0 0 16px;
	}

	@media (hover: hover) {
		.speicher:hover,
		.hinweis > button:hover {
			text-decoration: underline;
			text-underline-offset: 3px;
		}
	}
</style>
