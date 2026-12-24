<script lang="ts">
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import OverallImpression from '#lib/ui/OverallImpression.svelte';
	import RideDetails from '#lib/ui/RideDetails.svelte';

	// „Fahrt“ (spec 2, 6.1): details with the video, and the overall impression, on the phone one at a time.

	const frame = useFrame();
</script>

{#if frame.report}
	<RideDetails report={frame.report} />
	<section class="teil gesamt" data-haelfte="2" hidden={!frame.zeigt(2)}>
		{#if frame.pc}<h2 class="sr">Gesamtbild</h2>{/if}
		<OverallImpression report={frame.report} />
	</section>
{/if}

<style>
	/* The text takes the room that is left. */
	.gesamt {
		flex: 1 0 auto;
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.gesamt {
			flex-basis: 180px;
		}
	}
</style>
