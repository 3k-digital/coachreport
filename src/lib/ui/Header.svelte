<script lang="ts">
	import { openSheet } from '#lib/app/nav.svelte.ts';
	import { config } from '#lib/config.ts';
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
	/* As high as the sign for the menu, which reaches into the corner for the thumb. */
	.kopf.marke {
		height: 44px;
		min-height: 0;
		padding: 0 0 0 12px;
	}
	.titel {
		flex: 1;
		min-width: 0;
		margin: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.wortmarke {
		flex: 1;
		min-width: 0;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 18px;
		line-height: 24px;
		letter-spacing: -0.01em;
		color: var(--color-text-strong);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.kopf {
			min-height: 56px;
			padding: 0 24px 0 12px;
		}
		.kopf.marke {
			height: 48px;
			min-height: 0;
			padding: 0 0 0 24px;
		}
		.kopf.marke > :global(.symbol) {
			width: 48px;
			min-height: 48px;
		}
	}
</style>
