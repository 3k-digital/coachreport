<script lang="ts">
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Share from '#lib/ui/Share.svelte';

	// „Teilen“ (spec 2, 9): the PDF with its preview, and the report file.

	const frame = useFrame();
</script>

{#if frame.report}
	<Share report={frame.report} />
{/if}
