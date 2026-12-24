<script lang="ts">
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';

	/**
	 * Covers every page but „Bewerten“, the test band and open sheets while a phone is held sideways (spec 6.6; spec 2,
	 * 6.4). It lies over the page instead of replacing it, so page, text and an open sheet stay as they were. `zurueck`,
	 * in the other stations of a report, leads to „Bewerten“.
	 */
	let { show, zurueck }: { show: boolean; zurueck?: () => void } = $props();

	// In the top layer the notice covers whatever else is there. A running video stops.
	function cover(element: HTMLElement) {
		element.showPopover?.();
		// The Tab key goes on from here, not from the place in the covered page that had the focus.
		element.focus({ preventScroll: true });
		element.blur();
		for (const video of document.querySelectorAll('video')) video.pause();
	}
</script>

{#if show}
	<div class="hinweis" popover="manual" tabindex="-1" {@attach cover}>
		<Icon name="drehen" size={40} />
		<p role="alert">Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.</p>
		{#if zurueck}<Button onclick={zurueck}>Zurück zum Bewerten</Button>{/if}
	</div>
{/if}

<style>
	.hinweis {
		position: fixed;
		inset: 0;
		z-index: 100;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		margin: 0;
		border: 0;
		padding: 24px max(24px, env(safe-area-inset-right)) 24px max(24px, env(safe-area-inset-left));
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		background: var(--color-ground);
		color: var(--color-text-strong);
		text-align: center;
	}
	p {
		margin: 0;
	}
</style>
