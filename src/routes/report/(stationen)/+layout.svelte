<script lang="ts">
	import { page } from '$app/state';
	import { go } from '#lib/app/nav.svelte.ts';
	import { reportIdFromHash } from '#lib/report/route.ts';
	import Frame from '#lib/ui/Frame.svelte';

	// The four stations of a report share one frame (spec 2, 6.1 and 6.2). It follows the ID in the address: another
	// one, by a link or by hand, gets a frame of its own.
	let { children } = $props();

	const id = $derived(reportIdFromHash(page.url.hash));

	$effect(() => {
		if (!id) void go('/', { replace: true });
	});
</script>

{#if id}
	{#key id}
		<Frame>{@render children()}</Frame>
	{/key}
{/if}
