<script lang="ts">
	import type { ReportFrame } from '#lib/report/frame.svelte.ts';
	import { STUFEN } from './AmpelRail.svelte';
	import { releaseAfterPointer } from './focus.ts';
	import Icon, { type IconName } from './Icon.svelte';

	/**
	 * Features with their level, to jump to one (spec 2, 8.1) or to rank it (spec 2, 6.6). The word carries the level, not
	 * the colour alone.
	 */
	type Props = {
		liste: ReportFrame['liste'];
		label?: string;
		aktuell?: string | null;
		/** What a tap does, at the end of every row that takes one. */
		symbol?: IconName;
		disabled?: boolean;
		onselect: (id: string, event: MouseEvent) => void;
	};

	let { liste, label = 'Merkmale', aktuell, symbol, disabled = false, onselect }: Props = $props();
</script>

<ul aria-label={label}>
	{#each liste as m (m.id)}
		{@const stufe = STUFEN.find((s) => s.wert === m.ampel)?.name}
		<li>
			<button
				type="button"
				aria-current={m.id === aktuell ? 'true' : undefined}
				{disabled}
				onclick={(event) => {
					onselect(m.id, event);
					releaseAfterPointer(event);
				}}
			>
				<span class="farbfeld" data-s={m.ampel}></span>
				<span class="name">{m.kurz}</span>
				<span class={['stufe', { offen: !stufe }]}>{stufe ?? 'offen'}</span>
				{#if symbol && !disabled}<Icon name={symbol} size={18} />{/if}
			</button>
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: 1px solid var(--color-border-soft);
	}
	button {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 44px;
		padding: 6px var(--innen, 12px);
		border: 0;
		background: transparent;
		text-align: left;
		font: inherit;
		font-size: 15px;
		line-height: 19px;
		color: var(--color-text);
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.farbfeld {
		flex: none;
		width: 12px;
		height: 24px;
	}
	.name {
		flex: 1;
		min-width: 0;
	}
	.stufe {
		font-size: 13px;
		font-weight: 700;
		color: var(--color-text-strong);
	}
	.offen {
		font-weight: 500;
		color: var(--color-text-faint);
	}
	button > :global(.icon) {
		color: var(--color-text-muted);
	}
	button:disabled {
		cursor: default;
	}
	button:disabled :is(.name, .stufe) {
		font-weight: 400;
		color: var(--color-text-faint);
	}
	[aria-current] {
		background: var(--color-surface-2);
		font-weight: 600;
		color: var(--color-text-strong);
	}

	/* As `--ziel` in app.css: smaller only for the mouse. */
	@media (min-width: 900px) and (min-height: 500px) and (pointer: fine) {
		button {
			min-height: 34px;
			padding-block: 5px;
			font-size: 14px;
			line-height: 18px;
		}
		.farbfeld {
			height: 18px;
		}
	}
	@media (hover: hover) {
		button:not([aria-current], :disabled):hover {
			background: var(--color-surface);
		}
	}
</style>
