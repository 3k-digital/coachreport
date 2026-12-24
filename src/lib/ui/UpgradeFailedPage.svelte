<script lang="ts">
	import { VERSION_LABEL } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import Button from './Button.svelte';
	import FeedbackSheet from './FeedbackSheet.svelte';
	import Header from './Header.svelte';
	import LegalLinks from './LegalLinks.svelte';

	/**
	 * The error page of a failed upgrade (spec 10.2): all or nothing, the reports stay in their old form. A
	 * full storage gets a second sentence (ticket 87). The feedback button shows where it is set up.
	 */
	let { error }: { error: unknown } = $props();

	const full = $derived((error as { name?: string } | null)?.name === 'QuotaExceededError');
</script>

<Header />
<main class="rolle" style:--rand="12px">
	<h1 class="title">Umstellung gescheitert</h1>
	<p>{config.name} konnte deine Reports nicht auf die neue Version umstellen. Sie sind unverändert gespeichert.</p>
	{#if full}<p>Auf dem Gerät ist zu wenig Platz frei. Gib Speicher frei und versuche es dann erneut.</p>{/if}
	<div><Button variant="leise" onclick={() => location.reload()}>Erneut versuchen</Button></div>
	<p class="meta">Version {VERSION_LABEL}</p>
	<LegalLinks />
	<FeedbackSheet />
</main>

<style>
	h1,
	p {
		margin: 0;
	}
</style>
