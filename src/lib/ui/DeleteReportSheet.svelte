<script lang="ts">
	import { closeSheet } from '#lib/app/nav.svelte.ts';
	import Button from './Button.svelte';
	import Sheet from './Sheet.svelte';

	/** „Report löschen?“ (spec 4.4): names what is lost and what stays; there is no recycle bin. */
	type Props = { fahrerin: string; busy: boolean; onconfirm: () => void };

	let { fahrerin, busy, onconfirm }: Props = $props();

	const name = $derived(fahrerin.trim());
</script>

<Sheet name="loeschen" title="Report löschen?" {busy}>
	<p class="muted">
		Der Report {name ? `von ${name}` : 'ohne Namen'} wird mit Video, Standbildern und allen Eingaben von diesem Gerät gelöscht. Das lässt
		sich nicht rückgängig machen.
	</p>
	<p class="klein muted">PDFs und Report-Dateien, die du schon weitergegeben hast, bleiben, wo sie sind.</p>
	{#snippet footer()}
		<Button variant="leise" disabled={busy} onclick={() => closeSheet()}>Behalten</Button>
		<Button variant="weg" {busy} busyLabel="Wird gelöscht" onclick={onconfirm}>Report löschen</Button>
	{/snippet}
</Sheet>

<style>
	p {
		margin: 0;
	}
</style>
