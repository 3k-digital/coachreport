<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { releaseAfterPointer } from './focus.ts';

	/**
	 * marke: the one copper main action outside the rating (with the chamfer); tinte: main action in
	 * sheets; leise: secondary action with an edge; weg: destructive, red text and edge,
	 * never filled; flach: no edge, e.g. the back arrow in the header.
	 */
	export type Variant = 'marke' | 'tinte' | 'leise' | 'weg' | 'flach';

	type Props = HTMLButtonAttributes & {
		variant?: Variant;
		/** Link instead of a button. */
		href?: string;
		/** Full width of the row. */
		full?: boolean;
		/** The one main action of its screen: 48 px in every layout, with stronger type. */
		gross?: boolean;
		/** Square as high as the other buttons, for an icon; needs `aria-label`. */
		symbol?: boolean;
		/** Working: spinner and `busyLabel` instead of the label, clicks are ignored. */
		busy?: boolean;
		busyLabel?: string;
		children?: Snippet;
	};

	let {
		variant = 'leise',
		href,
		full = false,
		gross = false,
		symbol = false,
		busy = false,
		busyLabel,
		children,
		class: extra,
		type = 'button',
		onclick,
		...rest
	}: Props = $props();

	const classes = $derived(['knopf', variant, { full, gross, symbol }, extra]);
</script>

{#if href}
	<a {href} class={classes} aria-label={rest['aria-label']} onclick={releaseAfterPointer}>{@render children?.()}</a>
{:else}
	<button
		{...rest}
		{type}
		class={classes}
		aria-busy={busy || undefined}
		aria-disabled={busy || undefined}
		onclick={(event) => {
			if (busy) return;
			onclick?.(event);
			releaseAfterPointer(event);
		}}
	>
		{#if busy}
			<span class="kreisel" aria-hidden="true"></span>{busyLabel}
		{:else}
			{@render children?.()}
		{/if}
	</button>
{/if}

<style>
	.knopf {
		--druck: transparent;
		position: relative;
		isolation: isolate;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: var(--ziel);
		padding: 4px 18px;
		border: 1px solid transparent;
		border-radius: var(--radius-micro);
		background: transparent;
		font-family: var(--font-display);
		font-weight: 500;
		font-size: 1rem;
		letter-spacing: 0.01em;
		line-height: 1.15;
		text-decoration: none;
		transition:
			border-color var(--dur-druck) var(--ease-cine),
			color var(--dur-druck) var(--ease-cine),
			background-color var(--dur-druck),
			transform var(--dur-druck) ease-out;
	}
	.knopf:active:not(:disabled, [aria-busy='true']) {
		transform: scale(0.97);
	}
	.knopf:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	.knopf[aria-busy='true'] {
		cursor: progress;
	}
	.full {
		width: 100%;
	}
	.gross {
		min-height: 48px;
		font-weight: 700;
		font-size: 1rem;
		letter-spacing: normal;
	}
	/* Drawn 48 px high, taken 56 px high (DESIGN.md › Zielgrößen). */
	.gross::after {
		content: '';
		position: absolute;
		inset: -5px 0;
	}
	.symbol {
		width: var(--ziel);
		padding: 0;
		flex: none;
	}

	/* Copper with the chamfer bottom right, as the app icon (DESIGN.md › Shapes). */
	.marke {
		color: var(--color-on-signal);
	}
	.marke::before {
		content: '';
		position: absolute;
		inset: -1px;
		z-index: -1;
		background: var(--color-signal);
		border-radius: var(--radius-micro);
		clip-path: polygon(0 0, 100% 0, 100% calc(100% - var(--fase)), calc(100% - var(--fase)) 100%, 0 100%);
		transition: filter var(--dur-druck);
	}
	.tinte {
		background: var(--color-text-strong);
		color: var(--color-ground);
	}
	.leise {
		background: var(--color-ground);
		border-color: var(--color-border);
		color: var(--color-text-strong);
	}
	.weg {
		background: var(--color-ground);
		border-color: var(--color-state-error);
		color: var(--color-state-error);
	}
	.flach {
		color: var(--color-text-strong);
	}

	@media (hover: hover) {
		.marke:hover:not(:disabled)::before {
			filter: brightness(1.08);
		}
		.tinte:hover:not(:disabled) {
			background: var(--color-text);
		}
		.leise:hover:not(:disabled) {
			border-color: var(--color-pulse);
		}
		.weg:hover:not(:disabled) {
			background: color-mix(in srgb, var(--color-state-error) 5%, var(--color-ground));
		}
		.flach:hover:not(:disabled) {
			background: var(--color-surface);
		}
	}

	/* The one circle besides the video dummy: the 16 px spinner. */
	.kreisel {
		width: 16px;
		height: 16px;
		border: 2px solid currentColor;
		border-right-color: transparent;
		border-radius: 50%;
		animation: dreh 0.8s linear infinite;
	}
	@keyframes dreh {
		to {
			transform: rotate(360deg);
		}
	}
</style>
