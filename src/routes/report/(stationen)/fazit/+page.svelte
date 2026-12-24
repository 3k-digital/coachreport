<script lang="ts">
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Measures from '#lib/ui/Measures.svelte';
	import Ranking from '#lib/ui/Ranking.svelte';

	// „Fazit“ (spec 2, 6.1): faults and measures, on the phone one at a time.

	const frame = useFrame();
</script>

{#if frame.report}
	<section class="teil fehler" hidden={!frame.zeigt(1)}>
		{#if frame.pc}<h2>Fehler</h2>{/if}
		<Ranking report={frame.report} />
	</section>
	<section class="teil" data-haelfte="2" hidden={!frame.zeigt(2)}>
		{#if frame.pc}<h2>Korrekturmaßnahmen</h2>{/if}
		<Measures report={frame.report} />
	</section>
{/if}

<style>
	/* Its lists reach the edges of the sheet, and the features take the room that is left. */
	.fehler {
		flex: 1 0 auto;
		gap: 0;
		padding: 0;
	}
	.fehler h2 {
		padding: 16px 20px 10px;
	}
</style>
