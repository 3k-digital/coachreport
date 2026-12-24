<script lang="ts">
	import { config } from '#lib/config.ts';
	import { contactHref } from '#lib/legal.ts';

	/** The contact of the operator from the configuration, as a link where it is one. */
	const kontakt = config.betreiber.kontakt;
	const href = contactHref(kontakt);
</script>

{#if href}<a {href}>{kontakt}</a>{:else}{kontakt}{/if}
