<script lang="ts">
	import { onMount } from 'svelte';
	import { VERSION_LABEL } from '#lib/app/versions.svelte.ts';
	import { config } from '#lib/config.ts';
	import type { UnsavedEntry } from '#lib/report/save-state.svelte.ts';
	import Button from './Button.svelte';
	import Header from './Header.svelte';

	/**
	 * The page of a window that yields to another version (spec 10.4): over everything, the page behind takes
	 * no more input. Every field that could not be saved stands on its own with „Kopieren“. `unsaved` is null
	 * while the window still tries to save.
	 */
	let { unsaved }: { unsaved: UnsavedEntry[] | null } = $props();

	let heading: HTMLElement | undefined = $state();
	let copied = $state<number | null>(null);

	onMount(() => heading?.focus());

	async function copy(index: number, text: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(text);
			copied = index;
		} catch {
			copied = null;
		}
	}
</script>

<div class="weichen" role="alertdialog" aria-modal="true" aria-labelledby="weichen-titel" aria-describedby="weichen-satz">
	<Header />
	<main class="rolle" style:--rand="12px">
		<h1 id="weichen-titel" class="title" tabindex="-1" bind:this={heading}>Andere Version</h1>
		<p id="weichen-satz">Hier läuft jetzt eine andere Version von {config.name}. Lade neu, um weiterzuarbeiten.</p>
		<div><Button variant="marke" onclick={() => location.reload()}>Neu laden</Button></div>
		{#each unsaved ?? [] as entry, index (index)}
			<section class="eingabe">
				<p class="klein muted">Diese Eingabe wurde nicht mehr gespeichert:</p>
				<p class="item">{entry.label}</p>
				<p class="text">{entry.text}</p>
				<div class="reihe">
					<Button variant="leise" onclick={() => copy(index, entry.text)}>Kopieren</Button>
					{#if copied === index}<span class="meta" role="status">Kopiert</span>{/if}
				</div>
			</section>
		{/each}
		<p class="meta">Version {VERSION_LABEL}</p>
	</main>
</div>

<style>
	/* Over everything, the frame included (spec 10.4); the phone column as on every page. */
	.weichen {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		flex-direction: column;
		width: min(100%, 640px);
		margin-inline: auto;
		background: var(--color-ground);
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.weichen {
			width: 100%;
		}
	}
	h1,
	p {
		margin: 0;
	}
	h1:focus {
		outline: none;
	}
	.eingabe {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding-top: 16px;
		border-top: 1px solid var(--color-border-soft);
	}
	/* The text as it was typed, line breaks included. */
	.text {
		padding: 12px;
		border: 1px solid var(--color-border);
		background: var(--color-surface);
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.reihe {
		display: flex;
		align-items: center;
		gap: 12px;
	}
</style>
