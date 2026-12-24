<script lang="ts">
	import { installPath } from '#lib/app/install.ts';
	import { config } from '#lib/config.ts';
	import Button from './Button.svelte';
	import FeedbackSheet from './FeedbackSheet.svelte';
	import Header from './Header.svelte';
	import Icon from './Icon.svelte';

	/**
	 * The install page (spec 9.2): on iPhone and iPad in the tab it stands in for overview and report. Steps
	 * as text with the share symbol, one text for iOS 17 to 27 with conditional sentences; no loading of
	 * report files. Rendered in the browser only (the layout decides after the start).
	 */
	let { kind }: { kind: 'iphone' | 'ipad' } = $props();

	const geraet = $derived(kind === 'ipad' ? 'iPad' : 'iPhone');
	const path = installPath(navigator.userAgent);

	/** What „Adresse kopieren“ did: only the address of the instance goes to the clipboard, nothing else. */
	let copied = $state<'ja' | 'nein' | null>(null);

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(config.adresse);
			copied = 'ja';
		} catch {
			copied = 'nein';
		}
	}
</script>

<Header />
<main class="rolle">
	<div class="block">
		<h1 class="title">Erst installieren, dann bewerten</h1>
		<p>Mit {config.name} bewertest du die Fahrt einer Person auf Video und gibst das Ergebnis als PDF weiter.</p>
		<p>
			Auf dem {geraet} bleiben Reports nur in der installierten Web-App erhalten, und nur sie läuft offline. Ihr erster Start
			braucht Netz.
		</p>
	</div>

	<!-- The labels come from the help pages of Apple and Google; round B checks them on the device (spec 9.2). -->
	<ol class="schritte" aria-label="Schritte">
		{#if path === 'chrome'}
			<li>Tippe auf Teilen<Icon name="teilen" size={18} /> rechts in der Adressleiste.</li>
			<li>Wähle „Zum Startbildschirm hinzufügen“.</li>
			<li>Tippe auf „Hinzufügen“.</li>
		{:else}
			<li>Tippe auf Teilen<Icon name="teilen" size={18} />, bei kompakter Leiste vorher ‚…‘ (Seitenmenü).</li>
			<li>Wähle „Zu Home-Bildschirm hinzufügen“.</li>
			<li>Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an. Tippe auf „Hinzufügen“.</li>
		{/if}
		<li>Öffne {config.name} vom Home-Bildschirm.</li>
	</ol>

	<div class="block eng">
		<p class="klein muted">Kein ‚Zum Home-Bildschirm‘ im Menü? Dann läuft die Seite in einer anderen App. Öffne sie in Safari.</p>
		<div><Button variant="leise" onclick={copy}>Adresse kopieren</Button></div>
		<p class="klein muted" role="status">
			{#if copied === 'ja'}
				Adresse kopiert.
			{:else if copied === 'nein'}
				Kopieren ging nicht. Die Adresse lautet {config.adresse}
			{/if}
		</p>
	</div>

	<footer class="seitenfuss">
		<nav class="links" aria-label="Rechtliches">
			<a href="/impressum">Impressum</a>
			<a href="/datenschutz">Datenschutz</a>
			<a href="/ueber">Über</a>
			<a href="/drittlizenzen">Drittlizenzen</a>
			<a href="/zusatzerlaubnis">Zusatzerlaubnis</a>
		</nav>
		<FeedbackSheet />
	</footer>
</main>

<style>
	/* The page brings its own scroller, as the overview (Task 17). */
	.rolle {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		display: flex;
		flex-direction: column;
		gap: 24px;
		padding: 24px 12px 16px;
	}
	.block {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.block.eng {
		gap: 8px;
	}
	h1,
	p {
		margin: 0;
	}
	.schritte {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding-left: 24px;
		/* Numbered steps (spec 9.2); the base styles take list markers away. */
		list-style: decimal;
	}
	.schritte > li {
		padding-left: 4px;
	}
	.schritte > li::marker {
		font-weight: 600;
		color: var(--color-text-strong);
	}
	/* The share symbol as a small drawing in the sentence (spec 9.2). */
	.schritte :global(.icon) {
		display: inline-block;
		margin: 0 0 0 4px;
		vertical-align: -3px;
	}
	.seitenfuss {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: auto;
		padding-top: 16px;
		border-top: 1px solid var(--color-border-soft);
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 16px;
	}
	/* Links in the footer keep the 44 px target of the draft (DESIGN.md › Knöpfe). */
	.links a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
	}
</style>
