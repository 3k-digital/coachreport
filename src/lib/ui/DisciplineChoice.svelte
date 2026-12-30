<script lang="ts">
	import type { Catalog } from '#lib/format/types.ts';

	/** The disciplines of a catalog side by side, the chosen one in ink. */
	type Props = {
		disziplinen: Catalog['disziplinen'];
		/** The key of the chosen one; empty while there is none. */
		value: string;
		/** The ID of the label. */
		labelledby: string;
		onchoose: (key: string) => void;
	};

	let { disziplinen, value, labelledby, onchoose }: Props = $props();

	let group: HTMLElement | undefined = $state();

	/** To the first one, for the sentence that asks for a choice. */
	export function focus(): void {
		group?.querySelector('button')?.focus();
	}
</script>

<div bind:this={group} class="wahl" role="group" aria-labelledby={labelledby}>
	{#each disziplinen as d (d.schluessel)}
		<button type="button" aria-pressed={value === d.schluessel} onclick={() => onchoose(d.schluessel)}>{d.name}</button>
	{/each}
</div>

<style>
	.wahl {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
	}
	button {
		min-height: max(36px, var(--ziel));
		border: 1px solid var(--color-border);
		border-radius: 0;
		background: var(--color-ground);
		color: var(--color-text);
		font: inherit;
		font-weight: 600;
		font-size: 1rem;
	}
	button:first-child {
		border-radius: var(--radius-micro) 0 0 var(--radius-micro);
	}
	button:last-child {
		border-radius: 0 var(--radius-micro) var(--radius-micro) 0;
	}
	button + button {
		border-left: 0;
	}
	button[aria-pressed='true'] {
		--druck: color-mix(in srgb, var(--color-ground) 20%, transparent);
		background: var(--color-text-strong);
		border-color: var(--color-text-strong);
		color: var(--color-ground);
	}
	button:disabled {
		cursor: not-allowed;
	}
	/* Large type: below each other. */
	@container (max-width: 17rem) {
		.wahl {
			grid-auto-flow: row;
		}
		button + button {
			margin-top: -1px;
			border-left: 1px solid var(--color-border);
		}
	}
	@media (hover: hover) {
		button:hover:not(:disabled, [aria-pressed='true']) {
			background: var(--color-surface);
		}
	}
</style>
