<script lang="ts">
	import { closeSheet } from '#lib/app/nav.svelte.ts';
	import type { ReportData, ReportRecord } from '#lib/format/types.ts';
	import Button from './Button.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * „Diesen Report gibt es schon“ (spec 8.4): the report file carries the ID of a report on this device. Both
	 * change dates, said plainly when the file is older. „Ersetzen“ stays away while the report is open in
	 * another window or a video is being stored for it (spec 4.8); then only a copy is possible. Asked again
	 * because the report changed in between, the sheet closes and opens anew with the new data (spec 8.4), so
	 * the focus starts on it again.
	 */
	type Props = {
		/** The report on the device; its counter marks a new question. */
		vorhanden: ReportRecord;
		datei: ReportData;
		aelter: boolean;
		/** Why replacing is not possible now; null when it is. `eigen`: this window keeps it for unsaved input. */
		sperre: 'anderes-fenster' | 'kopie' | 'eigen' | null;
		busy: boolean;
		onchoice: (choice: 'kopie' | 'ersetzen') => void;
	};

	let { vorhanden, datei, aelter, sperre, busy, onchoice }: Props = $props();

	/** „14.12.2026, 18:20“ in the device's time. */
	function changed(iso: string): string {
		return new Date(iso).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
	}

	const wer = $derived([vorhanden.fahrerin.trim() || 'Ohne Namen', vorhanden.fahraufgabe.trim()].filter(Boolean).join(', '));
	/** The last answer, for the word on its button while it works. */
	let gewaehlt = $state<'kopie' | 'ersetzen' | null>(null);
	function choose(choice: 'kopie' | 'ersetzen'): void {
		gewaehlt = choice;
		onchoice(choice);
	}

	const GRUND = { 'anderes-fenster': 'In einem anderen Fenster geöffnet.', kopie: 'Für diesen Report wird gerade ein Video gespeichert.', eigen: '' };
</script>

{#key vorhanden.zaehler}
<Sheet name="konflikt" title="Diesen Report gibt es schon" {busy}>
	<p>{wer}</p>
	<dl class="daten">
		<div><dt>Auf diesem Gerät, geändert</dt><dd class="meta">{changed(vorhanden.geaendert)}</dd></div>
		<div><dt>In der Datei, geändert</dt><dd class="meta">{changed(datei.geaendert)}</dd></div>
	</dl>
	{#if sperre}
		<Message art="info">
			<p>{#if GRUND[sperre]}<strong>{GRUND[sperre]}</strong> {/if}Ersetzen geht gerade nicht, nur als Kopie anlegen.</p>
		</Message>
	{:else if aelter}
		<Message art="warnung">
			<p><strong>Die Datei ist älter als der Report auf diesem Gerät.</strong> Ersetzen verwirft die neueren Eingaben. Das Video bleibt.</p>
		</Message>
	{/if}
	<Button variant="leise" full busy={busy && gewaehlt === 'kopie'} busyLabel="Wird angelegt" disabled={busy && gewaehlt !== 'kopie'} onclick={() => choose('kopie')}
		>Als Kopie anlegen</Button
	>
	{#if !sperre}
		<Button variant="weg" full busy={busy && gewaehlt === 'ersetzen'} busyLabel="Wird ersetzt" disabled={busy && gewaehlt !== 'ersetzen'} onclick={() => choose('ersetzen')}
			>Ersetzen</Button
		>
	{/if}
	<Button variant="flach" full disabled={busy} onclick={() => closeSheet()}>Nicht laden</Button>
</Sheet>
{/key}

<style>
	p {
		margin: 0;
	}
	.daten {
		margin: 0;
	}
	.daten div {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 12px;
		align-items: baseline;
		padding: 10px 0;
		border-top: 1px solid var(--color-border-soft);
	}
	.daten div:last-child {
		border-bottom: 1px solid var(--color-border-soft);
	}
	.daten dt {
		color: var(--color-text-strong);
	}
	.daten dd {
		margin: 0;
	}
</style>
