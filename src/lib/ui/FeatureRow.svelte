<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useFrame } from '#lib/report/frame.svelte.ts';

	/**
	 * The features side by side in a window as wide as one (spec 2, 12). Title line and input each hold such a row, so
	 * both slide together and follow a finger that swipes. At rest it holds the current feature only; `jetzt` is false
	 * for its neighbours during a swipe and for one that is sliding out.
	 */
	let { children }: { children: Snippet<[id: string | null, jetzt: boolean]> } = $props();

	const frame = useFrame();
	const platz = $derived(frame.seiten.at(-1)!.platz);
</script>

<div class={['reihe', { gleitet: frame.gleitet }]} style:transform="translateX({100 * (frame.zug - platz)}%)">
	{#each frame.seiten as s (s.platz)}
		<div class="seite" style:left="{100 * s.platz}%" aria-hidden={s.platz !== platz || undefined}>{@render children(s.id, s.platz === platz)}</div>
	{/each}
</div>

<style>
	.reihe {
		position: relative;
		height: 100%;
	}
	.gleitet {
		transition: transform var(--dur-auftritt) var(--ease-cine);
	}
	.seite {
		position: absolute;
		top: 0;
		width: 100%;
		height: 100%;
	}
</style>
