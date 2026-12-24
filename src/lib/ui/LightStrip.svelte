<script lang="ts">
	import type { Ampel } from '#lib/format/types.ts';

	type Props = {
		/** One field per chosen feature, null while unrated. */
		levels: (Ampel | null)[];
		/** Index of the current feature; its field is higher. */
		current?: number;
	};

	let { levels, current }: Props = $props();
</script>

<span class="felder" aria-hidden="true">
	{#each levels as level, i (i)}
		<span class={['farbfeld', { jetzt: i === current }]} data-s={level}></span>
	{/each}
</span>

<style>
	/* The place sets the strip lower and closer (spec 2, 5.1). */
	.felder {
		display: flex;
		align-items: flex-end;
		gap: var(--streifen-luecke, 3px);
		width: 100%;
	}
	.farbfeld {
		flex: 1;
		height: var(--streifen, 8px);
	}
	.jetzt {
		height: calc(var(--streifen, 8px) + 4px);
	}
	.jetzt:not([data-s]) {
		background: var(--color-text-muted);
	}
</style>
