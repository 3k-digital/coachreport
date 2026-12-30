<script lang="ts">
	/** Shown from 80 percent of the limit (spec 4.2), as „65 / 80“ in tabular mono. */
	let { length, max, id }: { length: number; max: number; id?: string } = $props();
</script>

{#if length >= max * 0.8}
	<span class={['zaehler', { voll: length >= max }]} {id}>
		<span aria-hidden="true">{length} / {max}</span><span class="sr-only">{length} von {max} Zeichen</span>
	</span>
{/if}

<style>
	.zaehler {
		margin-left: auto;
		font-family: var(--font-mono);
		font-size: 0.875rem;
		letter-spacing: 0.04em;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-faint);
		white-space: nowrap;
	}
	.voll {
		color: var(--color-text-strong);
		font-weight: 500;
	}
</style>
