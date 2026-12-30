<script lang="ts">
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { config } from '#lib/config.ts';
	import Band from './Band.svelte';
	import Button from './Button.svelte';
	import Icon from './Icon.svelte';

	type Props = {
		/** Without a title the header carries only the word mark: the name of the instance. */
		title?: string;
		/** The arrow back; `label` names it for screen readers. */
		back?: { label: string; onclick: () => void };
		/** The sign on the right that opens the menu (spec 2, 5.1); only on the start page. */
		menu?: boolean;
	};

	let { title, back, menu = false }: Props = $props();
</script>

<header class={['kopf', { marke: !title }]}>
	{#if back}
		<Button variant="flach" symbol onclick={back.onclick} aria-label={back.label}><Icon name="links" /></Button>
	{/if}
	{#if title}
		<h1 class="item titel">{title}</h1>
	{:else}
		<span class="wortmarke">{config.name}</span>
	{/if}
	{#if menu}
		<Button variant="flach" symbol aria-label="Menü" aria-haspopup="dialog" onclick={() => openSheet('menue')}><Icon name="menue" /></Button>
	{/if}
</header>
<Band />

<style>
	.kopf {
		flex: none;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 52px;
		padding: 0 12px 0 4px;
		border-bottom: 1px solid var(--color-border-soft);
		background: var(--color-ground);
	}
	/* The line below counts into the height. */
	.kopf.marke > :global(.symbol) {
		margin-bottom: -1px;
	}
	/* The sign stands at the edge of the text, its field reaches into the corner. */
	.kopf.marke > :global(.symbol > .icon) {
		margin-right: 10px;
	}
	/* As high as the sign for the menu, which reaches into the corner for the thumb. */
	.kopf.marke {
		min-height: 44px;
		padding: 0 0 0 16px;
	}
	.titel {
		flex: 1;
		min-width: 0;
		margin: 0;
		overflow-wrap: anywhere;
	}
	.wortmarke {
		flex: 1;
		min-width: 0;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.125rem;
		line-height: 1.5rem;
		letter-spacing: -0.01em;
		color: var(--color-text-strong);
		overflow-wrap: anywhere;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.kopf {
			min-height: 56px;
			padding: 0 24px 0 12px;
		}
		.kopf.marke {
			min-height: 48px;
			padding: 0 0 0 24px;
		}
		.kopf.marke > :global(.symbol) {
			width: 48px;
			min-height: 48px;
		}
		.kopf.marke > :global(.symbol > .icon) {
			margin-right: 0;
		}
	}
</style>
