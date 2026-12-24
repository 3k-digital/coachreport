<script lang="ts">
	import { VERSION_LABEL } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import Button from './Button.svelte';
	import Header from './Header.svelte';
	import LegalLinks from './LegalLinks.svelte';

	/**
	 * The refusal page (spec 10.3): the data is newer than this code, which reads and writes nothing. The
	 * wording promises no update on purpose: the page appears practically only after a rollback.
	 */
</script>

<Header />
<main class="rolle" style:--rand="12px">
	<h1 class="title">Neuere Version</h1>
	<p>
		Deine Reports stammen aus einer neueren Version von {config.name} und sind unverändert gespeichert. Diese Version kann sie nicht
		öffnen. Lade neu. Bleibt diese Meldung, versuche es später noch einmal.
	</p>
	<div><Button variant="leise" onclick={() => location.reload()}>Neu laden</Button></div>
	<p class="meta">Version {VERSION_LABEL}</p>
	<LegalLinks />
</main>

<style>
	h1,
	p {
		margin: 0;
	}
</style>
