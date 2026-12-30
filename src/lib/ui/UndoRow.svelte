<script lang="ts">
	import { feelChoice } from '#lib/app/haptics.svelte.ts';
	import { noteInstead } from '#lib/app/nav.svelte.ts';

	/**
	 * What stands in the place of something that was removed (spec 2, 6.3 and 6.6): the sentence and the way back, until
	 * the next action. Whoever shows it also has a region that is always there, so a screen reader hears the sentence.
	 */
	type Props = { text: string; onundo: (event: MouseEvent) => void };

	let { text, onundo }: Props = $props();

	// It comes up near the button that removed the thing, so a double tap there must not bring it back, nor take the next one.
	const id = $props.id();
	$effect(() => noteInstead(id));
</script>

<p {@attach (el) => el.scrollIntoView({ block: 'nearest' })}>
	{text}
	<button
		type="button"
		class="textknopf"
		onkeydown={(event) => {
			// The key that removed the thing is still held.
			if (event.repeat) event.preventDefault();
		}}
		onclick={(event) => {
			feelChoice();
			onundo(event);
		}}>Rückgängig</button
	>
</p>

<style>
	/* In a narrow place the button goes below the sentence. */
	p {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 12px;
		margin: 0;
		scroll-margin-block: 4px;
		font-size: 1rem;
		line-height: 1.25rem;
		color: var(--color-text-muted);
	}
	button {
		min-height: var(--ziel-klein);
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	@media (hover: hover) {
		button:hover {
			color: var(--color-text-strong);
		}
	}
</style>
