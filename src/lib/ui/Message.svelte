<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from './Icon.svelte';

	/**
	 * A message, everywhere as in the draft of „Teilen“: a full 1-px edge in the colour of its kind, the symbol on the
	 * left, no tint, no side bar. Errors are announced at once (`role="alert"`), the rest politely.
	 */
	type Art = 'info' | 'erfolg' | 'warnung' | 'fehler';
	type Props = {
		/** null: only what it holds, so a field in it stays the same element when the message goes. */
		art: Art | null;
		/** Announced by nobody, for a message with a field in it. */
		still?: boolean;
		children: Snippet;
	};

	let { art, still = false, children }: Props = $props();

	const SYMBOL: Record<Art, IconName> = { info: 'info', erfolg: 'haken', warnung: 'warn', fehler: 'fehler' };
</script>

<div class={{ meldung: art }} data-art={art} role={still ? undefined : art === 'fehler' ? 'alert' : 'status'}>
	{#if art}<Icon name={SYMBOL[art]} />{/if}
	<div class="inhalt">{@render children()}</div>
</div>

<style>
	.meldung {
		--m: var(--color-pulse-text);
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 10px;
		align-items: start;
		padding: 10px 12px;
		border: 1px solid var(--m);
		border-radius: var(--radius-micro);
		font-size: 14px;
		line-height: 1.4;
		color: var(--color-text);
	}
	.meldung[data-art='erfolg'] {
		--m: var(--color-state-success);
	}
	.meldung[data-art='warnung'] {
		--m: var(--color-state-warning);
	}
	.meldung[data-art='fehler'] {
		--m: var(--color-state-error);
	}
	.meldung > :global(.icon) {
		color: var(--m);
	}
	.inhalt {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		min-width: 0;
	}
	.inhalt :global(p) {
		margin: 0;
	}
	.inhalt :global(strong) {
		font-weight: 650;
		color: var(--color-text-strong);
	}
	.inhalt :global(ul) {
		margin: 0;
		padding-left: 18px;
		list-style: square;
	}
</style>
