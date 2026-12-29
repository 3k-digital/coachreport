<script lang="ts" module>
	import { tick } from 'svelte';
	import { navigating } from '$app/state';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { closeSheet, go, openSheet, sheets, stackSheet } from '#lib/app/nav.svelte.ts';
	import { formatBytes } from '#lib/app/overview.ts';
	import { app } from '#lib/app/startup.svelte.ts';
	import { config } from '#lib/config.ts';
	import type { ReportData, ReportFile, ReportRecord } from '#lib/format/types.ts';
	import { importReport, resolveConflict } from '#lib/report-file/import.ts';
	import { decodeJpeg, readReportFile } from '#lib/report-file/read.ts';
	import { formatDauer, resumeHref } from '#lib/report/route.ts';
	import { copyLock, holdsReportLock, isHeld, reportLock } from '#lib/storage/locks.ts';
	import Button from './Button.svelte';
	import ConflictSheet from './ConflictSheet.svelte';
	import Message from './Message.svelte';

	// Loading a report file (spec 8.3 to 8.5), chosen in the sheet „Neuer Report“ or dropped on the start page: the
	// same path and the same messages. They stand where the file came from (spec 2, 11.2); so the state lives here,
	// the sheet renders `loadButton` with the file choosers and both render `loadMessages`. The component itself shows
	// only the question. It has to stay as long as the page, outside anything that comes and goes, or an open
	// question or a message is lost.

	type LoadNote = { art: 'pruefen' } | { art: 'keine' } | { art: 'neuer' } | { art: 'voll'; groesse: number } | { art: 'fehler' };
	type Sperre = 'anderes-fenster' | 'kopie' | 'eigen' | null;
	/** `vorhanden` carries the counter the question shows; „Ersetzen“ hands it back (spec 8.4). */
	type Conflict = { file: ReportFile; size: number; vorhanden: ReportRecord; datei: ReportData; aelter: boolean; sperre: Sperre };

	/** Where a file came from: the sheet „Neuer Report“ or the page below. */
	type Where = 'bogen' | 'seite';

	/**
	 * `storing`: the checked file is on its way into the database, or its answer is; the sheet must not close then.
	 * `showAll`: the file chooser was closed without a choice, the link for all files shows.
	 */
	const loading = $state<{ note: LoadNote | null; where: Where; busy: boolean; storing: boolean; showAll: boolean }>({
		note: null, where: 'seite', busy: false, storing: false, showAll: false
	});
	/** The user has given up the file, by closing its sheet or beginning a report: nothing may come of it (spec 2, 5.3). */
	let dropped = false;
	/** The user has gone on since the file came or its question was answered: nothing takes them to its report. */
	let goneOn = false;
	let filtered: HTMLInputElement | undefined = $state();
	let all: HTMLInputElement | undefined = $state();
	/**
	 * The question „Diesen Report gibt es schon“, asked in the sheet `konflikt`. It stays until the next file,
	 * because the sheet needs it until it has closed. Raw, because the file carries every still as Base64.
	 */
	let conflict = $state.raw<Conflict | null>(null);
	/** The question has not shown yet: the start page asks it, at once or on the return. */
	let toAsk = $state(false);

	async function ask(): Promise<void> {
		await openSheet('konflikt');
		// No sheet if the user was on the way to another page or another sheet works.
		toAsk = !sheets.has('konflikt');
	}

	/**
	 * After „Ersetzen“ the device's video stays, and its duration differs from the file's by more than half a
	 * second: the report shows the warning once (spec 8.4).
	 */
	const durationWarning = $state<{ id: string | null; geraet: number; datei: number }>({ id: null, geraet: 0, datei: 0 });

	/** Gives up a file from the sheet, with what the sheet says of it. One dropped on the page goes on. */
	function forget(): void {
		loading.showAll = false;
		if (loading.where !== 'bogen') return;
		loading.note = null;
		dropped = true;
	}

	/**
	 * The user goes on without the file, to another page or with a new report. One from the sheet comes to nothing;
	 * one dropped on the page still gets into the list, but takes nobody to its report.
	 */
	export function leaveReportFile(): void {
		goneOn = true;
		forget();
	}

	/** Takes down what the sheet says about a report file that came to nothing. */
	export function clearReportNote(): void {
		if (loading.where === 'bogen' && !loading.busy) loading.note = null;
	}

	/** Why replacing is not possible right now (spec 4.8, 8.4); the answer is checked again on „Ersetzen“. */
	async function lockState(id: string): Promise<Sperre> {
		if (holdsReportLock(id)) return 'eigen';
		if (await isHeld(copyLock(id))) return 'kopie';
		if (await isHeld(reportLock(id))) return 'anderes-fenster';
		return null;
	}

	/**
	 * Checks the file completely, then stores it (spec 8.3): an unknown ID opens as a new report, a known one
	 * asks first (8.4). The app judges the content, not the name. In every error case nothing is created (8.5).
	 */
	export async function loadReportFile(file: File): Promise<void> {
		const db = app.db;
		if (!db || loading.busy || loading.storing) return;
		loading.busy = true;
		loading.where = sheets.has('neu') ? 'bogen' : 'seite';
		loading.note = { art: 'pruefen' };
		dropped = false;
		goneOn = false;
		toAsk = false;
		closeSheet('konflikt');
		try {
			const read = await readReportFile(file, decodeJpeg);
			if (dropped) return;
			if (!read.ok) {
				loading.note = { art: read.reason === 'neuer' ? 'neuer' : 'keine' };
				return;
			}
			loading.storing = true;
			const result = await importReport(db, read.file);
			if (result.status === 'voll') {
				loading.note = { art: 'voll', groesse: file.size };
				return;
			}
			loading.note = null;
			if (result.status === 'angelegt') {
				await go(resumeHref(read.file.report), { still: () => !goneOn });
				return;
			}
			const sperre = await lockState(result.vorhanden.kennung);
			conflict = { file: read.file, size: file.size, vorhanden: result.vorhanden, datei: result.datei, aelter: result.aelter, sperre };
			toAsk = true;
		} catch (error) {
			reportError(error);
			if (!dropped) loading.note = { art: 'fehler' };
		} finally {
			loading.busy = false;
			loading.storing = false;
		}
	}

	/**
	 * The answer came to nothing: back to where the file was chosen, with the reason. While the phone lies on its side
	 * no sheet opens (spec 2, 6.4), so the reason goes to the page.
	 */
	async function giveUp(note: LoadNote): Promise<void> {
		// First, because the sheet of the question holds its place while it works.
		loading.storing = false;
		await tick();
		if (loading.where === 'bogen' && !layout.sideways) await openSheet('neu');
		else closeSheet('konflikt');
		// The user may have gone on meanwhile; the reason must not wait in a sheet that is not open.
		if (!sheets.has('neu')) loading.where = 'seite';
		loading.note = note;
	}

	async function answer(choice: 'kopie' | 'ersetzen'): Promise<void> {
		const c = conflict;
		const db = app.db;
		if (!c || !db || loading.storing) return;
		loading.storing = true;
		goneOn = false;
		try {
			const result = await resolveConflict(db, c.file, choice, c.vorhanden.zaehler);
			if (result.status === 'gesperrt') {
				// Another window took the report since the question showed: only a copy is left.
				conflict = { ...c, sperre: (await lockState(c.vorhanden.kennung)) ?? 'anderes-fenster' };
				return;
			}
			if (result.status === 'erneut-fragen') {
				// The report changed since the question showed: ask again with its new data.
				const vorhanden = result.vorhanden;
				const aelter = Date.parse(c.datei.geaendert) < Date.parse(vorhanden.geaendert);
				conflict = { ...c, vorhanden, aelter, sperre: await lockState(vorhanden.kennung) };
				return;
			}
			if (result.status === 'voll') return await giveUp({ art: 'voll', groesse: c.size });
			if (result.warnDuration) {
				durationWarning.id = result.id;
				durationWarning.geraet = c.vorhanden.video?.dauer ?? 0;
				durationWarning.datei = c.datei.video?.dauer ?? 0;
			}
			await go(resumeHref({ ...c.datei, kennung: result.id }), { still: () => !goneOn });
		} catch (error) {
			reportError(error);
			await giveUp({ art: 'fehler' });
		} finally {
			loading.storing = false;
		}
	}

	function chosen(event: Event): void {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (file) {
			loading.showAll = false;
			void loadReportFile(file);
		}
	}

	/** The page the report opened with takes the warning down once the user leaves it. */
	export function clearDurationWarning(): void {
		durationWarning.id = null;
	}

	/** Whether `durationNotice` has something to say. */
	export const warnsOfDuration = (id: string): boolean => durationWarning.id === id;

	/** Whether a file from the sheet is being checked. */
	export const checksReportFile = (): boolean => loading.busy && loading.where === 'bogen';

	/** Whether a file is being stored; the sheet it came from stays open until then. */
	export const storesReportFile = (): boolean => loading.storing;

	export { loadButton, loadMessages, durationNotice };
</script>

<script lang="ts">
	import { onDestroy, untrack } from 'svelte';

	$effect(() => {
		const top = sheets.top;
		if (toAsk) {
			// Again once the way to another page is given up or the sheet that works has closed. Held sideways nobody would
			// see the question, so it waits for the upright phone (spec 2, 6.4).
			if (!navigating.to && !layout.sideways) void ask();
		} else if (top === 'konflikt' && !conflict) {
			// Back to the entry of a question that went with the start page.
			closeSheet('konflikt');
		}
	});

	// Whoever closes the sheet leaves nothing behind (spec 2, 5.3), not even a message. The question and the way to
	// the report close it too, but both come after the check and without a message.
	$effect(() => {
		if (!sheets.has('neu')) untrack(forget);
	});

	// Leaving the start page takes its messages and the question with it, but not one that has not shown yet.
	onDestroy(() => {
		leaveReportFile();
		loading.note = null;
		if (!toAsk) conflict = null;
	});
</script>

<!--
	„Report-Datei laden“ as a quiet button for the sheet „Neuer Report“ (spec 2, 5.3). The chooser asks for text files
	(`accept=".txt,text/plain"`, spec 8.3); closed without a choice, the link „Datei nicht dabei? Alle Dateien zeigen“
	opens it without a filter, so a renamed report file can be chosen too. The choosers stand in the sheet too, because
	everything outside is inert while it is open.
-->
{#snippet loadButton(disabled: boolean)}
	<Button variant="leise" disabled={disabled || loading.busy} onclick={() => filtered?.click()}>Report-Datei laden</Button>
	<input bind:this={filtered} type="file" accept=".txt,text/plain" hidden onchange={chosen} oncancel={() => (loading.showAll = true)} />
	<input bind:this={all} type="file" hidden onchange={chosen} />
{/snippet}

{#snippet loadMessages(where: Where)}
	{#if loading.where !== where}
		<!-- The file came from the other place. -->
	{:else if loading.note?.art === 'pruefen'}
		<Message art="info"><p>Report-Datei wird geprüft</p></Message>
	{:else if loading.note?.art === 'keine'}
		<Message art="fehler"><p><strong>Das ist keine Report-Datei von Coachreport.</strong> Es wurde nichts angelegt.</p></Message>
	{:else if loading.note?.art === 'neuer'}
		<Message art="fehler"><p><strong>Diese Datei stammt aus einer neueren Version.</strong> Aktualisiere {config.name}.</p></Message>
	{:else if loading.note?.art === 'voll'}
		<Message art="fehler">
			<p><strong>Die Report-Datei ({formatBytes(loading.note.groesse)}) passt nicht mehr auf dieses Gerät.</strong> Es wurde nichts angelegt.</p>
			<Button variant="leise" onclick={() => stackSheet('speicher')}>Speicher freigeben</Button>
		</Message>
	{:else if loading.note?.art === 'fehler'}
		<Message art="fehler"><p>Die Report-Datei ließ sich nicht laden. Versuche es noch einmal.</p></Message>
	{/if}
	{#if where === 'bogen' && loading.showAll}
		<button type="button" class="link textknopf" onclick={() => all?.click()}>Datei nicht dabei? Alle Dateien zeigen</button>
	{/if}
{/snippet}

{#snippet durationNotice(id: string)}
	{#if durationWarning.id === id}
		<Message art="warnung">
			<p>
				<strong>Das Video auf diesem Gerät ist {formatDauer(durationWarning.geraet)} lang, das in der Datei war {formatDauer(durationWarning.datei)} lang.</strong>
				Die Standbilder stammen vielleicht aus einem anderen Video.
			</p>
		</Message>
	{/if}
{/snippet}

{#if conflict}
	<ConflictSheet
		vorhanden={conflict.vorhanden}
		datei={conflict.datei}
		aelter={conflict.aelter}
		sperre={conflict.sperre}
		busy={loading.storing}
		onchoice={answer}
	/>
{/if}

<style>
	p {
		margin: 0;
	}
	/* A link in the look of the steel blue link. */
	.link {
		display: inline-flex;
		align-items: center;
		min-height: var(--ziel-klein);
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-pulse-text);
		font-size: 15px;
		text-align: left;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
