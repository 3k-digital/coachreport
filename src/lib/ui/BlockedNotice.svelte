<script lang="ts">
	import { config } from '#lib/config.ts';
	import Message from './Message.svelte';

	/**
	 * The upgrade waits for an old window that does not react (spec 10.4). Shown after three seconds; the
	 * start goes on by itself once the way is free, there is no abort after a time.
	 */
</script>

<div class="rand">
	<Message art="warnung"><p>{config.name} ist noch in einem anderen Fenster geöffnet. Schließe es oder lade es dort neu.</p></Message>
</div>

<style>
	.rand {
		padding: 16px 12px;
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.rand {
			padding: 24px max(24px, calc((100% - 640px) / 2)) 0;
		}
	}
</style>
