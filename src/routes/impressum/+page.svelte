<script lang="ts">
	import { config } from '#lib/config.ts';
	import Contact from '#lib/ui/Contact.svelte';
	import LegalPage from '#lib/ui/LegalPage.svelte';

	// Spec 11.1: the operator's details come from the configuration; the catalog author appears on „Über“ only.
	const { name, anschrift } = config.betreiber;
</script>

<LegalPage title="Impressum">
	<h2>Betreiber</h2>
	<p>{name}<br />{anschrift}</p>
	<h2>Kontakt</h2>
	<p><Contact /></p>
</LegalPage>
