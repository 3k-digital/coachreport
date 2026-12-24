<script lang="ts">
	import type { Missing } from '#lib/app/startup.svelte.ts';
	import { VERSION_LABEL } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import Header from './Header.svelte';
	import LegalLinks from './LegalLinks.svelte';

	/**
	 * The notice page a start ends on when a hard requirement is missing (spec 4.10), touching no data. The
	 * refusal page and the error page of an upgrade are RefusalPage and UpgradeFailedPage (spec 10.2, 10.3).
	 */
	let { missing }: { missing: Missing | null } = $props();

	const WAS: Record<Missing, string> = {
		indexeddb: 'Speichern in der Datenbank des Browsers (IndexedDB)',
		opfs: 'Speichern von Dateien im Browser (OPFS)',
		locks: 'Absprache zwischen Fenstern (Web Locks)'
	};
</script>

<Header />
<main class="rolle">
	<div class="block">
		<h1 class="title">{config.name} kann hier nicht starten</h1>
		<p>Dieser Browser lässt {config.name} nichts auf dem Gerät speichern. Meist liegt das am privaten Modus. Öffne {config.name} in einem normalen Fenster.</p>
		<p class="leise">Hilft das nicht, fehlt dem Browser eine Funktion, die {config.name} braucht. Versuche es mit einem aktuellen Browser.</p>
		{#if missing}<p class="meta">Es fehlt: {WAS[missing]}</p>{/if}
		<p class="meta">Version {VERSION_LABEL}</p>
		<LegalLinks />
	</div>
</main>

<style>
	.rolle {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 24px 12px 16px;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: 12px;
		max-width: 640px;
	}
	h1,
	p {
		margin: 0;
	}
	.leise {
		color: var(--color-text-muted);
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.rolle {
			padding: 32px max(24px, calc((100% - 640px) / 2)) 24px;
		}
	}
</style>
