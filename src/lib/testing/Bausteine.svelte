<script lang="ts">
	// Test build only (`/?bausteine`, loaded by +layout.svelte behind `import.meta.env.MODE === 'test'`):
	// the base components on one page, for the E2E test of the text field and for screenshots.
	import { closeSheet, openSheet, stackSheet } from '#lib/app/nav.svelte.ts';
	import type { Ampel } from '#lib/format/types.ts';
	import AmpelRail from '#lib/ui/AmpelRail.svelte';
	import Button from '#lib/ui/Button.svelte';
	import Header from '#lib/ui/Header.svelte';
	import LightStrip from '#lib/ui/LightStrip.svelte';
	import Sheet from '#lib/ui/Sheet.svelte';
	import TextArea from '#lib/ui/TextArea.svelte';
	import TextField from '#lib/ui/TextField.svelte';

	let ampel = $state<Ampel | null>('gelb');
	let fahrerin = $state('');
	let hinweis = $state('');
	let arbeitet = $state(false);
	const levels: (Ampel | null)[] = ['gruen', 'gelb', 'rot', null, 'orange', 'gruen', null, null, 'gelb'];
</script>

<Header />
<div class="rolle">
	<section class="block">
		<h2 class="feldname">Kopfzeile einer Seite</h2>
		<div class="probe"><Header title="Datenschutz" back={{ label: 'Zurück', onclick: () => {} }} /></div>
	</section>

	<section class="block">
		<h2 class="feldname">Knöpfe</h2>
		<Button variant="marke">Neuer Report</Button>
		<Button variant="tinte">Weiter bewerten</Button>
		<Button variant="leise">Report-Datei laden</Button>
		<Button variant="weg">Report löschen</Button>
		<div class="reihe">
			<Button variant="tinte" disabled>Gesperrt</Button>
			<Button variant="marke" busy busyLabel="PDF wird erstellt">PDF weitergeben</Button>
		</div>
		<div class="tonung">
			<Button variant="leise">Leise auf Tönung</Button>
		</div>
	</section>

	<section class="block">
		<h2 class="feldname">Ampel</h2>
		<AmpelRail merkmal="Hoch-tief" wert={ampel} form="reihe" namen disabled={false} onwert={(v) => (ampel = v)} />
		<div class="hoch">
			<AmpelRail merkmal="Vor-zurück" wert={ampel} form="spalte" namen={false} disabled={false} onwert={(v) => (ampel = v)} />
		</div>
	</section>

	<section class="block">
		<h2 class="feldname">Ampelstreifen</h2>
		<LightStrip {levels} current={3} />
		<LightStrip {levels} />
	</section>

	<section class="block">
		<h2 class="feldname">Felder</h2>
		<TextField field="fahrerin" label="Fahrer*in" bind:value={fahrerin} placeholder="Name" />
		<TextField field="coach" label="Coach" value="" error="Bitte einen Namen eintragen." />
		<TextArea field="hinweis" label="Hinweis" bind:value={hinweis} placeholder="Was soll die Fahrerin anders machen?" />
	</section>

	<section class="block">
		<h2 class="feldname">Bogen</h2>
		<Button variant="leise" onclick={() => openSheet('loeschen')}>Bogen öffnen</Button>
	</section>
</div>

<!-- A sheet above another, one in place of another, and one that works (sheets.spec.ts). -->
<Sheet name="loeschen" title="Report löschen?" busy={arbeitet}>
	<p>Video, Standbilder und Eingaben dieses Reports verschwinden von diesem Gerät. PDFs, die du weitergegeben hast, bleiben.</p>
	<Button variant="leise" onclick={() => stackSheet('auswahl')}>Merkmale wählen</Button>
	<Button variant="leise" onclick={() => openSheet('hinweis')}>Anderer Bogen</Button>
	<Button variant="leise" onclick={() => (arbeitet = !arbeitet)}>{arbeitet ? 'Fertig' : 'Arbeiten'}</Button>
	{#snippet footer()}
		<Button variant="leise" onclick={() => closeSheet()}>Behalten</Button>
		<Button variant="weg" onclick={() => closeSheet()}>Report löschen</Button>
	{/snippet}
</Sheet>
<Sheet name="auswahl" title="Merkmale wählen">
	{#each levels as _, i (i)}<p>Merkmal {i + 1}</p>{/each}
	{#snippet footer()}<Button variant="tinte" onclick={() => closeSheet()}>Fertig</Button>{/snippet}
</Sheet>
<Sheet name="hinweis" title="Hinweis"><p>Dieser Bogen hat den anderen ersetzt.</p></Sheet>

<style>
	.rolle {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 24px;
		padding: 24px 16px;
		background: var(--color-ground);
	}
	.block {
		display: flex;
		flex-direction: column;
		align-items: stretch;
		gap: 12px;
	}
	.block h2 {
		margin: 0;
	}
	.reihe {
		display: flex;
		gap: 8px;
	}
	.probe {
		border: 1px solid var(--color-border-soft);
	}
	.tonung {
		display: flex;
		padding: 12px;
		background: var(--color-surface-2);
	}
	.hoch {
		width: 78px;
		height: 200px;
		background: var(--color-footage);
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.rolle {
			padding: 32px max(24px, calc((100% - 640px) / 2)) 24px;
		}
	}
</style>
