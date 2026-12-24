<script lang="ts">
	import { onMount } from 'svelte';
	import LegalPage from '#lib/ui/LegalPage.svelte';

	// Spec 11.1 › Drittlizenzen: the list the build writes from what really lands in the bundle, the PDF and web
	// fonts included (build/licenses.ts, vite.config.ts). Read from the app's own origin, nothing else.
	type Entry = { name: string; version: string; license: string; author: string; text: string };

	let entries = $state<Entry[] | null>(null);
	let failed = $state(false);

	onMount(async () => {
		try {
			const response = await fetch('/drittlizenzen.json');
			if (!response.ok) throw new Error(String(response.status));
			entries = (await response.json()) as Entry[];
		} catch {
			failed = true;
		}
	});

	const isMpl = (license: string) => /\bMPL-2\.0\b/.test(license);
</script>

<LegalPage title="Drittlizenzen" fallback="/ueber">
	<p>Diese Bibliotheken und Schriften stecken in der App, jeweils mit Urheberhinweis und Lizenztext.</p>
	{#if failed}
		<p class="muted">Die Liste ließ sich nicht laden.</p>
	{:else if entries}
		{#each entries as entry (`${entry.name}@${entry.version}`)}
			<section class="eintrag">
				<h2>{entry.name} {entry.version}</h2>
				<p class="meta">{entry.license}</p>
				{#if entry.author}<p class="klein">{entry.author}</p>{/if}
				{#if isMpl(entry.license)}
					<p class="klein">
						Quelltext: <a href="https://www.npmjs.com/package/{entry.name}/v/{entry.version}" rel="noreferrer">npmjs.com/package/{entry.name}</a>
					</p>
				{/if}
				{#if entry.text}
					<details>
						<summary>Lizenztext</summary>
						<pre>{entry.text}</pre>
					</details>
				{/if}
			</section>
		{/each}
	{/if}
</LegalPage>

<style>
	.eintrag {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding-top: 12px;
		border-top: 1px solid var(--color-border-soft);
	}
	.eintrag h2 {
		margin-top: 0;
	}
	summary {
		display: flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
		color: var(--color-pulse-text);
		cursor: pointer;
	}
</style>
