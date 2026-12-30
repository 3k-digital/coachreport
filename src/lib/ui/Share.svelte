<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { config } from '#lib/config.ts';
	import type { ReportData, StillRecord } from '#lib/format/types.ts';
	import { pdfInput } from '#lib/pdf/input.ts';
	import { pdfContent, type PdfInput } from '#lib/pdf/layout.ts';
	import { createPdf } from '#lib/pdf/render.ts';
	import { createReportFile } from '#lib/report-file/write.ts';
	import { current } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { counts } from '#lib/rules.ts';
	import { canShareFile, deliver, deviceKind, saveAllowed, saveAsDownload, type DeviceKind, type Outcome } from '#lib/share.ts';
	import { listStills } from '#lib/storage/stills.ts';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';
	import Message from './Message.svelte';
	import Preview from './Preview.svelte';
	import Sheet from './Sheet.svelte';
	import TextField from './TextField.svelte';

	/**
	 * „Teilen“ (spec 2, 9): what is still missing, what the PDF holds, the PDF in copper, on the phone in the tool bar,
	 * and the report file for another device. `Preview` shows the PDF beside it. Both files go the same way out of the app
	 * (spec 7.3). Neither is made in advance: each one is created on the tap, from the report as it is now, and is over
	 * with the next change.
	 */
	let { report }: { report: ReportData } = $props();

	const frame = useFrame();
	$effect(() => {
		frame.aktion = pdfKnopf;
		return () => (frame.aktion = null);
	});
	const offen = $derived(counts(report).offen);
	const fahrerin = $derived(report.fahrerin.trim());
	/** The field for the missing name was in use: it stays until a file goes out, or it would leave under the first letter. */
	let nameOffen = $state(false);

	type Target = 'pdf' | 'datei';
	type Stand = {
		busy: boolean;
		/** Created, but past the deadline of the tap: shared with a second tap („PDF ist fertig“). */
		ready: File | null;
		/** The file created last, for „Stattdessen speichern“ and „Speichern“. */
		file: File | null;
		outcome: Outcome | null;
	};

	const fresh = (): Stand => ({ busy: false, ready: null, file: null, outcome: null });
	const stand = $state<Record<Target, Stand>>({ pdf: fresh(), datei: fresh() });

	let kind = $state<DeviceKind>('pc');
	onMount(() => {
		kind = deviceKind(navigator.userAgent, navigator.maxTouchPoints, navigator.platform);
	});
	const handy = $derived(kind !== 'pc');
	const mayStore = $derived(saveAllowed(kind));
	const weg = $derived(handy ? 'weitergeben' : 'herunterladen');

	// The stills of the report, read again with every stored change; null until they are known.
	let stills = $state.raw<StillRecord[] | null>(null);
	$effect(() => {
		const db = app.db;
		const kennung = current.stored?.kennung;
		void current.stored?.zaehler;
		if (!db || !kennung) return;
		listStills(db, kennung).then(
			(list) => (stills = list),
			// The preview reads them itself and says that it could not.
			() => (stills ??= [])
		);
	});

	/** What the PDF holds, by the PDF's own rules (spec 7.1): only rated features, at most two stills each. */
	const inhalt = $derived(
		pdfContent({
			report,
			stills: (stills ?? []).map((s) => ({ merkmal: s.merkmal, jpeg: new Uint8Array(0), breite: s.breite, hoehe: s.hoehe })),
			instanz: { name: config.name, adresse: config.adresse, testinstanz: config.testinstanz }
		})
	);
	/** Changes with everything the PDF shows. */
	const gezeigt = $derived(stills && JSON.stringify([inhalt, stills.map((s) => s.kennung)]));
	/** Changes with everything the report file holds. The time of the last save only follows a change. */
	const ganz = $derived(JSON.stringify([{ ...report, geaendert: '' }, stills?.map((s) => s.kennung)]));
	/** The stills of a report that could not be stored yet are never known. */
	const madeFrom = (target: Target) => (target === 'datei' ? ganz : (gezeigt ?? JSON.stringify(inhalt)));
	// A file that was made before the last change is not handed out any more, and what became of it is over, too.
	for (const target of ['pdf', 'datei'] as const) {
		$effect(() => {
			void madeFrom(target);
			untrack(() => Object.assign(stand[target], { ready: null, file: null, outcome: null }));
		});
	}
	let gone = false;
	onDestroy(() => (gone = true));

	/** Hands the file out; it can be felt when it is on its way. */
	async function handOut(file: File): Promise<Outcome> {
		const result = await deliver(file, kind);
		if (result === 'geteilt' || result === 'download-gestartet') feelDone();
		return result;
	}

	const mengen = $derived(
		(
			[
				[inhalt.features.length, 'Merkmal', 'Merkmale'],
				[inhalt.features.reduce((n, f) => n + f.stills.length, 0), 'Standbild', 'Standbilder'],
				[inhalt.fehler.length, 'Fehler', 'Fehler'],
				[inhalt.korrektur.length, 'Korrekturmaßnahme', 'Korrekturmaßnahmen']
			] as const
		)
			.filter(([n], i) => n > 0 || i === 0)
			.map(([n, eins, mehr]) => `${n}\u00a0${n === 1 ? eins : mehr}`)
			.join(', ')
	);

	/** What the PDF and its preview are made from. */
	async function inputOf(report: ReportData): Promise<PdfInput> {
		const db = app.db;
		return pdfInput(report, db ? await listStills(db, report.kennung) : []);
	}

	const makePdf = async (report: ReportData): Promise<File> => createPdf(await inputOf(report));

	async function makeReportFile(report: ReportData): Promise<File> {
		const db = app.db;
		const list = db ? await listStills(db, report.kennung) : [];
		// The two fields that stay on the device are left out by the writer.
		return createReportFile({ ...report, format: 1, videoVerweis: null, zaehler: 0 }, list, new Date());
	}

	/**
	 * Creates the file on the tap and hands it over (spec 7.3). On a phone the share menu needs the tap; when
	 * creating took longer than the browser lets a tap count, the file waits for a second tap.
	 */
	async function give(target: Target): Promise<void> {
		const s = stand[target];
		if (s.busy) return;
		// The field for the name goes. With the focus still in it, the keyboard would count as open.
		if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
		nameOffen = false;
		if (s.ready) {
			const file = s.ready;
			s.ready = null;
			// Refused again on a fresh tap: no third round, the failure message.
			const result = await handOut(file);
			if (s.file === file) s.outcome = result === 'geste-abgelaufen' ? 'teilen-fehler' : result;
			return;
		}
		s.outcome = null;
		s.busy = true;
		let file: File;
		let from: string;
		try {
			do {
				from = madeFrom(target);
				const now = $state.snapshot(report) as ReportData;
				file = target === 'pdf' ? await makePdf(now) : await makeReportFile(now);
				// Changed meanwhile: once more.
			} while (!gone && madeFrom(target) !== from);
		} catch (error) {
			reportError(error);
			s.outcome = 'erzeugen-fehler';
			return;
		} finally {
			s.busy = false;
		}
		s.file = file;
		// Only sharing needs the tap; a phone without file sharing saves at once (spec 7.3).
		const share = handy && canShareFile(file);
		if (share && navigator.userActivation?.isActive === false) {
			s.ready = file;
			return;
		}
		const result = await handOut(file);
		// The report has changed while the share menu was open: what became of the old file is over (see `madeFrom`).
		if (s.file !== file) return;
		// The browser refused the share menu for want of a tap: the created file waits for a second one.
		if (result === 'geste-abgelaufen' && share) s.ready = file;
		else s.outcome = result === 'geste-abgelaufen' ? 'teilen-fehler' : result;
	}

	function saveInstead(target: Target): void {
		const s = stand[target];
		if (!s.file) return;
		saveAsDownload(s.file);
		feelDone();
		s.outcome = 'download-gestartet';
	}

	const WHAT: Record<Target, string> = { pdf: 'Das PDF', datei: 'Die Report-Datei' };
	const ERKLAERUNG: Record<Target, string> = {
		pdf: 'Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.',
		datei: 'Zum Weiterarbeiten an einem anderen Gerät. Die Datei enthält Namen, Texte und Standbilder, aber kein Video.'
	};
	/** What the sheet `hinweis` explains. */
	let erklaert = $state<Target>('pdf');
</script>

{#snippet outcome(target: Target)}
	{@const s = stand[target]}
	<!-- It stands on top and comes into view: on the phone the PDF's button is in the tool bar, far from it. -->
	{#if s.outcome === 'download-gestartet' || s.outcome === 'teilen-fehler' || s.outcome === 'erzeugen-fehler'}
		{#key s.outcome}
			<div {@attach (el) => el.scrollIntoView({ block: 'nearest' })}>
				{@render message(target)}
			</div>
		{/key}
	{/if}
{/snippet}

{#snippet message(target: Target)}
	{@const s = stand[target]}
	{#if s.outcome === 'download-gestartet' && s.file}
		<Message art="erfolg">
			<p class="umbruch"><strong>Download gestartet:</strong> {s.file.name}. Du findest die Datei bei den Downloads des Browsers.</p>
		</Message>
	{:else if s.outcome === 'teilen-fehler'}
		<Message art="fehler">
			{#if mayStore}
				<p>Teilen ging nicht. Du kannst die Datei stattdessen speichern.</p>
				<Button variant="leise" onclick={() => saveInstead(target)}><Icon name="holen" />Speichern</Button>
			{:else}
				<p>Teilen ging nicht. Versuche es noch einmal.</p>
			{/if}
		</Message>
	{:else if s.outcome === 'erzeugen-fehler'}
		<Message art="fehler">
			<p>{WHAT[target]} ließ sich nicht erstellen. Der Report bleibt unverändert.</p>
		</Message>
	{/if}
{/snippet}

{#snippet instead(target: Target)}
	<!-- After a share that ended without success, whatever the reason (spec 7.3): aborted or failed. -->
	{#if (stand[target].outcome === 'teilen-ohne-erfolg' || stand[target].outcome === 'teilen-fehler') && mayStore}
		<!-- After a failure the message above comes into view instead. -->
		<div {@attach stand[target].outcome === 'teilen-ohne-erfolg' && ((el: HTMLElement) => el.scrollIntoView({ block: 'nearest' }))}>
			<Button variant="flach" full onclick={() => saveInstead(target)}>Stattdessen speichern</Button>
		</div>
	{/if}
{/snippet}

{#snippet pdfKnopf()}
	<Button variant="marke" gross full busy={stand.pdf.busy} busyLabel="PDF wird erstellt" onclick={() => give('pdf')}>
		{#if stand.pdf.ready}
			<Icon name="teilen" />PDF ist fertig, jetzt teilen
		{:else}
			<Icon name={handy ? 'teilen' : 'holen'} />PDF {weg}
		{/if}
	</Button>
{/snippet}

{#snippet erklaerung(target: Target)}
	<button
		type="button"
		class="info"
		aria-label={target === 'pdf' ? 'Erklärung zum PDF' : 'Erklärung zur Report-Datei'}
		aria-haspopup="dialog"
		onclick={() => {
			erklaert = target;
			void openSheet('hinweis');
		}}><Icon name="info" size={18} /></button
	>
{/snippet}

<Preview stand={gezeigt} wartet={stand.pdf.busy} input={() => inputOf($state.snapshot(report) as ReportData)} />

<div class="teil">
	{#if frame.pc}<h2 class="sr">PDF und Report-Datei</h2>{/if}
	{@render outcome('pdf')}
	{@render outcome('datei')}
	{#if !fahrerin || nameOffen}
		<!-- One message for both, so the field stays under the hand when the warning goes. -->
		<Message art={fahrerin ? null : 'warnung'} still>
			{#if !fahrerin}<p><strong>Der Name fehlt.</strong> Auf dem PDF steht sonst nur „Report“.</p>{/if}
			<div class="feld">
				<TextField
					field="fahrerin"
					label="Fahrer*in"
					value={report.fahrerin}
					disabled={frame.nurLesen}
					autocomplete="off"
					enterkeyhint="done"
					onvalue={(value) => current.session?.edit('fahrerin', value)}
					onfocus={() => (nameOffen = true)}
					onkeydown={(event) => {
						if (event.key === 'Enter' && !event.isComposing) event.currentTarget.blur();
					}}
					onblur={() => current.session?.flush().catch(reportError)}
				/>
			</div>
		</Message>
	{/if}
	{#if offen > 0}
		<Message art="warnung">
			<p>
				{#if offen === 1}
					<strong>1 Merkmal ist noch offen.</strong> Das PDF lässt es weg.
				{:else}
					<strong>{offen} Merkmale sind noch offen.</strong> Das PDF lässt sie weg.
				{/if}
			</p>
			<button type="button" class="weiter textknopf" onclick={() => frame.select(frame.liste.find((m) => m.ampel === null)!.id)}>
				{offen === 1 ? 'Zum offenen Merkmal' : 'Zum ersten offenen Merkmal'}<Icon name="winkel" size={18} />
			</button>
		</Message>
	{/if}
	<div class="zeile">
		<p data-testid="pdf-inhalt"><strong>Im PDF:</strong> {mengen}.{inhalt.gesamtbild ? '' : ' Das Gesamtbild fehlt.'}</p>
		{@render erklaerung('pdf')}
	</div>
	{#if frame.pc}{@render pdfKnopf()}{/if}
	{@render instead('pdf')}
	<div class="zeile">
		<Button variant="leise" full busy={stand.datei.busy} busyLabel="Report-Datei wird erstellt" onclick={() => give('datei')}>
			{#if stand.datei.ready}
				<Icon name="teilen" size={18} />Report-Datei ist fertig, jetzt teilen
			{:else}
				<Icon name="datei" size={18} />Report-Datei {weg}
			{/if}
		</Button>
		{@render erklaerung('datei')}
	</div>
	{@render instead('datei')}
</div>

<Sheet name="hinweis" title={WHAT[erklaert]}>
	<p>{ERKLAERUNG[erklaert]}</p>
</Sheet>

<style>
	p {
		margin: 0;
	}
	.teil {
		font-size: 1rem;
		line-height: 1.4;
	}
	strong {
		font-weight: 650;
		color: var(--color-text-strong);
	}
	.feld {
		align-self: stretch;
	}
	/* What the PDF holds and the button of the report file, each with the „i“ that explains it. */
	.zeile {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 40px;
		align-items: center;
		gap: 4px;
	}
	.info {
		display: grid;
		place-items: center;
		height: var(--ziel-klein);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-pulse-text);
	}
	.weiter {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: var(--ziel-klein);
		/* Its field reaches up to the sentence. */
		margin-top: -8px;
		padding: 0;
		border: 0;
		background: transparent;
		font-weight: 600;
		text-align: left;
		color: var(--color-pulse-text);
	}
	@media (hover: hover) {
		.info:hover,
		.weiter:hover {
			color: var(--color-text-strong);
		}
	}
	/* A long file name breaks inside the name rather than widening the message. */
	.umbruch {
		overflow-wrap: anywhere;
	}
</style>
