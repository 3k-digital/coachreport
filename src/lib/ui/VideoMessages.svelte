<script lang="ts">
	import { formatBytes } from '#lib/app/overview.ts';
	import type { VideoNote } from '#lib/report/current.svelte.ts';
	import { formatDauer } from '#lib/report/route.ts';
	import Button from './Button.svelte';
	import Message from './Message.svelte';

	/**
	 * The messages about the video of a report: refused (spec 5.1), large (5.1), does not fit
	 * (4.5, 5.2), not saved for another reason (5.2), replacement failed (5.3), other duration (5.3).
	 */
	type Props = {
		note: VideoNote;
		/** The video the report keeps after a replacement that failed. */
		alt?: string;
		/** The ways out of spec 5.1 differ between phone and PC. */
		handy: boolean;
		/** In the sheet „Neuer Report“: there is no report yet that another device could open. */
		neu?: boolean;
		/** „Anderes Video wählen“, „Anderes wählen“; missing where the button for a video stands right below. */
		onchoose?: () => void;
		/** „Speicher freigeben“: the sheet „Speicher“. */
		onfree: () => void;
		/** „Trotzdem nehmen“. */
		onaccept: () => void;
		/** „Altes Video entfernen und noch einmal versuchen“; without it the button is missing. */
		onretry?: () => void;
		/** „Noch einmal versuchen“, where the storage is not full; without it the button is missing. */
		onagain?: () => void;
	};

	let { note, alt, handy, neu = false, onchoose, onfree, onaccept, onretry, onagain }: Props = $props();
</script>

{#snippet again()}
	{#if onagain}<Button variant="leise" onclick={onagain}>Noch einmal versuchen</Button>{/if}
{/snippet}

{#if note.art === 'spielt-nicht'}
	<Message art="fehler">
		<p><strong>Dieses Video spielt hier nicht ab.</strong> Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.</p>
		<ul>
			{#if note.camcorder}
				<li>Eine Camcorder-Datei wandelst du am PC in MP4 um, etwa mit HandBrake.</li>
			{:else if handy}
				{#if !neu}<li>Öffne den Report auf dem Handy, mit dem gefilmt wurde.</li>{/if}
				<li>Eine Kamera-Datei wandelst du am PC in MP4 um, etwa mit HandBrake.</li>
			{:else}
				<li>Versuche es im anderen Browser (Chrome oder Edge).</li>
				{#if !neu}<li>Öffne den Report am Handy.</li>{/if}
				<li>Für künftige Videos: am iPhone „Maximale Kompatibilität“ einstellen.</li>
			{/if}
		</ul>
		{#if onchoose}<Button variant="leise" onclick={onchoose}>Anderes Video wählen</Button>{/if}
	</Message>
{:else if note.art === 'gross'}
	<Message art="warnung">
		<p><strong>Das Video ist {formatBytes(note.groesse)} groß.</strong> Eine Fahrt reicht, kürzere Videos laden schneller.</p>
		<div class="knoepfe">
			<Button variant="leise" onclick={onaccept}>Trotzdem nehmen</Button>
			{#if onchoose}<Button variant="flach" onclick={onchoose}>Anderes wählen</Button>{/if}
		</div>
	</Message>
{:else if note.art === 'voll'}
	<Message art="fehler">
		<p><strong>Das Video ({formatBytes(note.groesse)}) passt nicht mehr auf dieses Gerät.</strong> Der Report bleibt vorerst ohne Video.</p>
		<p class="klein">Bis du die App schließt, spielt es trotzdem.</p>
		<Button variant="leise" onclick={onfree}>Speicher freigeben</Button>
	</Message>
{:else if note.art === 'ungespeichert'}
	<Message art="fehler">
		<p><strong>Das Video ist nicht gespeichert.</strong> Der Report bleibt vorerst ohne Video.</p>
		<p class="klein">Bis du die App schließt, spielt es trotzdem.</p>
		{@render again()}
	</Message>
{:else if note.art === 'zurueck'}
	<Message art="fehler">
		<p><strong>Das neue Video konnte nicht gespeichert werden.</strong> {alt} ist weiter das Video dieses Reports.</p>
		{#if note.voll}
			<div class="knoepfe">
				<Button variant="leise" onclick={onfree}>Speicher freigeben</Button>
				{#if onretry}<Button variant="leise" onclick={onretry}>Altes Video entfernen und noch einmal versuchen</Button>{/if}
			</div>
		{:else}
			{@render again()}
		{/if}
	</Message>
{:else}
	<Message art="warnung">
		<p>
			<strong>Dieses Video ist {formatDauer(note.neu)} lang, das frühere war {formatDauer(note.alt)} lang.</strong> Die Standbilder dieses
			Reports stammen vielleicht aus einem anderen Video.
		</p>
	</Message>
{/if}

<style>
	.knoepfe {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.klein {
		font-size: 15px;
		line-height: 1.45;
	}
</style>
