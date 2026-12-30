<script lang="ts" module>
	/** How far each page was rolled when it was left. */
	const gerollt = new Map<string, number>();
</script>

<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { leftBy } from '#lib/app/start-place.ts';
	import Header from './Header.svelte';

	/**
	 * A page of the legal information (spec 11.1): running text in one column with the arrow back. Back
	 * returns to the page it came from in the app (a report keeps its fragment); opened directly, it goes
	 * to `fallback`.
	 */
	type Props = { title: string; fallback?: string; children: Snippet };

	let { title, fallback = '/', children }: Props = $props();

	let rolle: HTMLElement | undefined = $state();
	const pfad = page.url.pathname;
	onMount(() => leftBy(null));

	let fromApp = false;
	afterNavigate(({ from, to, type }) => {
		// Back leads to where it was read; by a link it begins at its top.
		if (rolle && type === 'popstate') rolle.scrollTop = gerollt.get(pfad) ?? 0;
		// A sheet that opens or closes on this page counts as a navigation too, but leads nowhere.
		if (from?.url.href !== to?.url.href) fromApp = from !== null;
	});

	function back(): void {
		// After a reload only the entry knows that the start page lies before it (nav.svelte.ts).
		if (fromApp || page.state.tiefe) history.back();
		else void goto(fallback);
	}
</script>

<Header {title} back={{ label: 'Zurück', onclick: back }} />
<main class="rolle" bind:this={rolle} onscroll={({ currentTarget }) => gerollt.set(pfad, currentTarget.scrollTop)}>
	<article class="text">
		{@render children()}
	</article>
</main>

<style>
	.text {
		display: flex;
		flex-direction: column;
		gap: 12px;
		/* An address has no place to break. */
		overflow-wrap: anywhere;
	}
	.text :global(h2),
	.text :global(p),
	.text :global(ul) {
		margin: 0;
	}
	.text :global(h2:not(:first-child)) {
		margin-top: 12px;
	}
	.text :global(h2) {
		font-weight: 600;
		font-size: 1rem;
		line-height: 1.35;
		color: var(--color-text-strong);
	}
	.text :global(ul) {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding-left: 20px;
		list-style: square;
	}
	/* Leads out of the app: an arrow in the stroke of the icons. */
	.text :global(a[rel='noreferrer'])::after {
		content: '';
		display: inline-block;
		width: 0.7em;
		height: 0.7em;
		margin-left: 0.2em;
		background: currentColor;
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3.5'%3E%3Cpath d='M4 20L19 5M7 5h12v12'/%3E%3C/svg%3E") center / contain no-repeat;
	}
	.text :global(pre) {
		margin: 0;
		font-family: var(--font-body);
		font-size: 0.875rem;
		line-height: 1.45;
		white-space: pre-wrap;
	}
</style>
