<script lang="ts">
	import { datumDe, formatBytes } from '#lib/app/overview.ts';
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import type { ReportData } from '#lib/format/types.ts';
	import { isFormatDate } from '#lib/format/validate.ts';
	import type { FreeTextField } from '#lib/report/session.svelte.ts';
	import { current, videoView } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { formatDauer } from '#lib/report/route.ts';
	import { missingOnSwitch } from '#lib/rules.ts';
	import Button from './Button.svelte';
	import DisciplineChoice from './DisciplineChoice.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';
	import TextField from './TextField.svelte';

	/**
	 * The first half of „Fahrt“ (spec 2, 6.6): the details of the run and its video. `VideoSheet` chooses, checks
	 * and takes a video and holds every message about it. The question about the discipline goes to the frame: in here
	 * a hidden half, or the fields disabled while read-only, would take it along.
	 */
	let { report }: { report: ReportData } = $props();

	const frame = useFrame();
	const session = $derived(current.session);
	const readOnly = $derived(current.readOnly);
	const checking = $derived(frame.videowahl?.prueft ?? false);
	const disciplineName = (key?: string) => report.katalog.disziplinen.find((d) => d.schluessel === key)?.name ?? '';

	/** On the phone coach, date and discipline are one row, which unfolds (`frame.angaben`). */
	const zeile = $derived([report.coach.trim(), datumDe(report.datum), disciplineName(report.disziplin)].filter(Boolean).join(', '));

	const video = $derived(videoView());
	/** What the card says: the name of the video, or why there is no picture. */
	const karte = $derived.by(() => {
		if (video.art === 'keins') return { titel: 'Kein Video', text: 'Bewerten geht auch ohne.' };
		const { dateiname, dauer, groesse } = video.meta;
		const grund = frame.player.ohne?.grund;
		// The report still names a stored file that cannot be read: for the user it is missing.
		const fehlt = video.art === 'fehlt' || (video.art === 'da' && grund && !frame.player.unspielbar);
		if (fehlt) return { titel: grund, text: `${dateiname}, ${formatDauer(dauer)}` };
		const stand =
			video.art === 'kopie' ? `wird gespeichert, ${Math.round(video.progress * 100)} %` : video.art === 'da' ? 'auf diesem Gerät gespeichert' : 'nicht gespeichert';
		const text = `${formatDauer(dauer)}, ${formatBytes(groesse)}, `;
		return { titel: grund ?? dateiname, text: grund ? `${dateiname}, ${text}` : text, stand };
	});

	function edit(field: FreeTextField, value: string): void {
		session?.edit(field, value);
	}

	function saveNow(): void {
		session?.flush().catch(reportError);
	}

	function toggled(event: Event & { currentTarget: HTMLDetailsElement }): void {
		// It says so, too, when it comes back open.
		if (frame.pc || frame.angaben === event.currentTarget.open) return;
		frame.angaben = event.currentTarget.open;
		if (frame.angaben) event.currentTarget.scrollIntoView({ block: 'nearest' });
	}

	function setDate(event: Event): void {
		const value = (event.currentTarget as HTMLInputElement).value;
		// Only a date the report file takes (spec 8.6): a year before 1000 would make a file no instance loads.
		if (isFormatDate(value)) session?.set((r) => ({ ...r, datum: value }));
	}

	/** A date that was not taken makes room for the stored one; not while typing, when the year is still incomplete. */
	function showDate(event: Event): void {
		(event.currentTarget as HTMLInputElement).value = report.datum;
	}

	// A switch of the discipline asks if a chosen or rated feature is missing in the new one (spec 4.11). What a
	// question is about stays here until the next one, because its sheet needs it until it has closed.
	let switching = $state<{ key: string; missing: number } | null>(null);
	/** The sentence of a fault that dropped out of the ranking through the switch (spec 4.11). */
	let dropped = $state<string | null>(null);

	function choose(key: string): void {
		if (!session || session.report.disziplin === key) return;
		const missing = missingOnSwitch(session.report, key).length;
		if (missing > 0) {
			switching = { key, missing };
			void openSheet('disziplin');
			return;
		}
		switchTo(key);
	}

	function confirmSwitch(): void {
		if (switching) switchTo(switching.key);
		closeSheet();
	}

	/** Once, also at a double tap: a second switch to the same one would take the sentence back. */
	function switchTo(key: string): void {
		if (!session || readOnly || session.report.disziplin === key) return;
		session.chooseDiscipline(key);
		feelChoice();
		dropped = session.droppedNotice;
	}

	/** Brings the sentence into sight, also when another one takes its place. */
	function showDropped(el: HTMLElement): void {
		if (dropped) el.scrollIntoView({ block: 'nearest' });
	}

	// Back from the next station can lead to the entry of a question that went with this one. Read-only by now, there
	// is nothing to ask.
	$effect(() => {
		if (sheets.top === 'disziplin' && (!switching || readOnly)) closeSheet();
	});
	$effect(() => {
		frame.bogen = frage;
		return () => (frame.bogen = null);
	});
</script>

<section class="teil" hidden={!frame.zeigt(1)}>
	{#if frame.pc}<h2>Angaben</h2>{/if}
	<TextField field="fahrerin" label="Fahrer*in" value={report.fahrerin} autocomplete="off" onvalue={(value) => edit('fahrerin', value)} onblur={saveNow} />
	<TextField
		field="fahraufgabe"
		label="Fahraufgabe"
		value={report.fahraufgabe}
		autocomplete="off"
		placeholder="z. B. Kurzschwung im Steilhang"
		onvalue={(value) => edit('fahraufgabe', value)}
		onblur={saveNow}
	/>
	<details class={{ pc: frame.pc }} open={frame.pc || frame.angaben} ontoggle={toggled}>
		<summary onclick={releaseAfterPointer}>{zeile}<Icon name="hoch" size={18} /></summary>
		<div class="mehr">
			<div class="paar">
				<TextField field="coach" label="Coach" value={report.coach} autocomplete="off" onvalue={(value) => edit('coach', value)} onblur={saveNow} />
				<div class="feld">
					<label class="feldname" for="datum">Datum der Fahrt</label>
					<input id="datum" class="textfeld" type="date" value={report.datum} required onchange={setDate} onblur={showDate} />
				</div>
			</div>
			<div class="feld">
				<span class="feldname" id="disziplin">Disziplin</span>
				<DisciplineChoice disziplinen={report.katalog.disziplinen} value={report.disziplin} labelledby="disziplin" onchoose={choose} />
			</div>
		</div>
	</details>
	{#if dropped}
		<div {@attach showDropped}><Message art="info"><p>{dropped}</p></Message></div>
	{/if}

	<section class="video" aria-label="Video der Fahrt">
		<div class="karte">
			<Icon name="video" />
			<!-- The state is said aloud when the copy is over, not at every percent. -->
			<p>
				<b>{karte.titel}</b><span>{karte.text}{#if karte.stand}<span role="status" aria-busy={video.art === 'kopie'}>{karte.stand}</span>{/if}</span>
			</p>
		</div>
		{#if !readOnly && karte.stand}
			<div class="knoepfe">
				<Button variant="leise" busy={checking} busyLabel="Wird geprüft" onclick={() => frame.chooseVideo()}>Anderes Video</Button>
				<Button variant="weg" onclick={() => openSheet('video-entfernen')}>Video entfernen</Button>
			</div>
		{:else if !readOnly}
			<Button variant="marke" gross full busy={checking} busyLabel="Video wird geprüft" onclick={() => frame.chooseVideo()}><Icon name="video" />Video wählen</Button>
		{/if}
	</section>
	<p class="satz">Filme nur Personen, die einverstanden sind.</p>
</section>

{#snippet frage()}
	{#if switching}
		{@const { key, missing } = switching}
		<Sheet name="disziplin" title="Disziplin wechseln?">
			<p>
				{missing === 1
					? `1 Merkmal gibt es in ${disciplineName(key)} nicht. Seine Bewertung wird ausgeblendet.`
					: `${missing} Merkmale gibt es in ${disciplineName(key)} nicht. Ihre Bewertungen werden ausgeblendet.`}
			</p>
			{#snippet footer()}
				<Button variant="leise" onclick={() => closeSheet()}>Behalten</Button>
				<Button variant="tinte" onclick={confirmSwitch}>Wechseln</Button>
			{/snippet}
		</Sheet>
	{/if}
{/snippet}

<style>
	p {
		margin: 0;
	}
	.feld {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	/* Closed, the row says what is in it. On the PC there is room for the fields themselves. */
	details {
		border-block: 1px solid var(--color-border-soft);
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 48px;
		padding: 10px 0;
		list-style: none;
		cursor: pointer;
		font-size: 1rem;
		overflow-wrap: anywhere;
		color: var(--color-text-strong);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary > :global(.icon) {
		color: var(--color-text-muted);
		transform: rotate(180deg);
	}
	[open] > summary > :global(.icon) {
		transform: none;
	}
	.mehr {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding-bottom: 12px;
	}
	.pc {
		border: 0;
	}
	.pc > summary {
		display: none;
	}
	.pc > .mehr {
		padding: 0;
	}
	.paar {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
		gap: 12px;
	}
	.video {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.karte {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 0.875rem;
		line-height: 1.3125rem;
		color: var(--color-text-muted);
	}
	.karte > p {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.karte b {
		display: block;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.3125rem;
		color: var(--color-text-strong);
	}
	.knoepfe {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
		gap: 8px;
	}
	.knoepfe > :global(.knopf) {
		min-height: max(36px, var(--ziel-klein));
		padding: 0 8px;
		font-size: 1rem;
		font-weight: 700;
		letter-spacing: normal;
	}
	.satz {
		font-size: 0.875rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}
</style>
