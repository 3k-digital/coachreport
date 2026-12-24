<script lang="ts">
	import { installAvailable } from '#lib/app/install.svelte.ts';
	import { closeSheet, sheets } from '#lib/app/nav.svelte.ts';
	import { config } from '#lib/config.ts';
	import { persistence } from '#lib/storage/persistence.svelte.ts';
	import InstallButton from './InstallButton.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * The sheet „Installieren“ of the menu (spec 2, 5.2) on Android and the PC: the storage sentence where the
	 * browser refuses lasting storage (spec 4.7), and the button, or what the browser says instead (spec 9.3).
	 */
	type Props = {
		/** The browser offers or refuses installing, or it refuses lasting storage. */
		install: boolean;
		/** Safari on the Mac deletes on its own terms and installs by its own menu. */
		macSafari: boolean;
	};

	let { install, macSafari }: Props = $props();

	// Installed, or the one prompt of the browser is used up: the sheet would be empty.
	$effect(() => {
		if (!install && sheets.top === 'installieren') closeSheet('installieren');
	});
</script>

<Sheet name="installieren" title="Installieren">
	{#if persistence.denied}
		<p>
			Der Browser kann Reports bei Platzmangel löschen. Die Installation kann sie davor schützen.
			{#if macSafari}
				<!-- Invented wording after spec 9.3; check it against WebKit's description before publishing. -->
				Safari kann die Daten dieser Seite löschen, wenn du sie sieben Tage lang nicht nutzt, in denen Safari in
				Gebrauch war; „Zum Dock hinzufügen“ schützt davor.
			{/if}
		</p>
	{:else if !installAvailable.refused}
		<p>Installiert startet {config.name} ohne Browserleiste und auch ohne Netz.</p>
	{/if}
	<InstallButton />
</Sheet>

<style>
	p {
		margin: 0;
		font-size: 15px;
		line-height: 1.45;
	}
</style>
