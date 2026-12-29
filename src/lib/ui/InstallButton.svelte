<script lang="ts">
	import { installAvailable } from '#lib/app/install.svelte.ts';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';

	/**
	 * The quiet button in the sheet „Installieren“ (spec 9.3): only where the browser offers installing, not to
	 * be dismissed, gone once the app runs installed. No banner.
	 */
	let busy = $state(false);

	async function install(): Promise<void> {
		const offer = installAvailable.offer;
		if (!offer) return;
		busy = true;
		try {
			await offer.install();
		} finally {
			busy = false;
		}
	}
</script>

{#if installAvailable.offer}
	<Button variant="leise" onclick={install} {busy} busyLabel="Wird installiert"><Icon name="holen" />Installieren</Button>
{:else if installAvailable.refused}
	<!-- Invented wording after ticket 97; the operator checks it before the go-live. -->
	<p class="klein muted" role="status">
		Der Browser lässt die App von hier aus nicht installieren. Über das Menü des Browsers geht es meist trotzdem.
	</p>
{/if}
