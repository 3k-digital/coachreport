<script lang="ts">
	import { LIMITS } from '#lib/format/limits.ts';
	import { useFrame, type Nachbar } from '#lib/report/frame.svelte.ts';
	import { WERKZEUG_PC } from '#lib/report/lage.ts';
	import { STATIONS } from '#lib/report/route.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * The tools at the lower edge (spec 2, 3.3): five equal fields on the phone, the arrows at the ends, „Abspielen“ in
	 * the middle. An arrow that leads to a station has its name below it. In „Teilen“ the main button of the station
	 * takes the place of the tools. On the PC they stand right of the time bar and know no arrows (spec 2, 6.5). On a
	 * phone held sideways they are a column on the dark stage (spec 2, 6.4).
	 */
	const frame = useFrame();
	const { player } = frame;

	const box = $derived.by(() => {
		const { zeit, werkzeug } = frame.lage;
		// Held sideways the button of the time bar below needs 4 px more than its bar has (spec 2, 3.2); without a time
		// bar only the line on top of the lower bar lies here.
		if (frame.quer && werkzeug) return { ...werkzeug, h: werkzeug.h - (zeit ? 4 : 1) };
		if (!frame.pc || !zeit) return werkzeug;
		return zeit.h > 48 ? { ...zeit, y: zeit.y + zeit.h - 48, h: 48 } : { x: zeit.b - WERKZEUG_PC, y: zeit.y, b: WERKZEUG_PC, h: 48 };
	});
	/**
	 * Held sideways in a low window five times 44 px do not fit, or not with the words: „Standbild 1/2“ takes two lines,
	 * 51 px with its symbol. Then the symbols alone share the height equally (spec 2, 3.2).
	 */
	const niedrig = $derived(frame.quer && box !== null && box.h < 4 * 44 + 51);
	const teilen = $derived(frame.station === 'teilen');
	const still = $derived(frame.nurLesen ? null : frame.standbild);

	const nameOf = (n: Nachbar | null) => (n && 'station' in n ? STATIONS.find((s) => s.key === n.station)!.name : '');

	function press(action: () => void) {
		return (event: MouseEvent) => {
			action();
			releaseAfterPointer(event);
		};
	}
</script>

{#snippet pfeil(dir: 1 | -1)}
	{@const to = frame.nachbar(dir)}
	{@const name = nameOf(to)}
	{#if to}
		<button
			type="button"
			class={dir < 0 ? 'zurueck' : 'vor'}
			aria-label={name ? `Zur Station ${name}` : dir < 0 ? 'Voriges Merkmal' : 'Nächstes Merkmal'}
			onclick={press(() => {
				if (dir < 0 || !frame.schluckt()) frame.step(dir);
			})}
		>
			<Icon name={dir < 0 ? 'links' : 'rechts'} />
			{#if name}<small>{name}</small>{/if}
		</button>
	{/if}
{/snippet}

{#snippet taste(name: string)}
	{#if frame.pc}<kbd class="taste" aria-hidden="true">{name}</kbd>{/if}
{/snippet}

{#snippet zeitlupe()}
	<button
		type="button"
		class="zeitlupe"
		aria-label="Zeitlupe"
		aria-pressed={player.slow}
		aria-keyshortcuts="Z"
		onclick={press(player.toggleSlow)}
	>
		<b aria-hidden="true">½×</b><small>Zeitlupe</small>{@render taste('Z')}
	</button>
{/snippet}

{#snippet abspielen()}
	<button
		type="button"
		class="abspielen"
		aria-label={player.paused ? 'Abspielen' : 'Anhalten'}
		aria-keyshortcuts="Space"
		onclick={press(player.togglePlay)}
	>
		<Icon name={player.paused ? 'abspielen' : 'pause'} size={frame.pc ? 24 : 28} />{@render taste('Leer')}
	</button>
{/snippet}

{#if box}
	<nav
		class={{ pc: frame.pc, zwei: frame.pc && box.x === 0, quer: frame.quer, niedrig, teilen }}
		aria-label="Werkzeuge"
		style:width="{box.b}px"
		style:height="{box.h}px"
		style:transform="translate({box.x}px, {box.y}px)"
		data-footage={frame.quer || undefined}
	>
		{#if !frame.pc}{@render pfeil(-1)}{/if}
		{#if teilen}
			<div class="aktion">{@render frame.aktion?.()}</div>
		{:else if player.vorhanden}
			<!-- In the order they stand in, for the Tab key. -->
			{#if frame.pc}{@render abspielen()}{@render zeitlupe()}{:else}{@render zeitlupe()}{@render abspielen()}{/if}
			{#if still}
				<button
					type="button"
					class="standbild"
					aria-label="Standbild"
					aria-keyshortcuts="S"
					disabled={still.gesperrt}
					aria-describedby={still.grund}
					onclick={press(() => void frame.takeStill())}
				>
					<Icon name="kamera" /><small>{still.anzahl ? `Standbild ${still.anzahl}/${LIMITS.standbilderJeMerkmal}` : 'Standbild'}</small>{@render taste('S')}
				</button>
			{/if}
		{/if}
		{#if !frame.pc}{@render pfeil(1)}{/if}
	</nav>
{/if}

<style>
	/* Above the sheet, which slides behind it. */
	nav {
		position: absolute;
		left: 0;
		top: 0;
		z-index: 1;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		grid-auto-rows: 100%;
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--color-ground);
	}
	/* The line on top lies over the buttons, so they keep the whole height of the bar for the finger. */
	nav::before {
		content: '';
		position: absolute;
		z-index: 1;
		inset: 0 0 auto;
		height: 1px;
		background: var(--color-border-soft);
		pointer-events: none;
	}
	button {
		--druck: transparent;
		position: relative;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 1px;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--color-text);
	}
	.zurueck {
		grid-column: 1;
	}
	.zeitlupe {
		grid-column: 2;
	}
	.abspielen {
		grid-column: 3;
	}
	.standbild {
		grid-column: 4;
	}
	.vor {
		grid-column: 5;
	}
	button > :global(.icon),
	b {
		transition: transform var(--dur-druck) ease-out;
	}
	button:active:not(:disabled) > :global(.icon),
	button:active b {
		transform: scale(0.88);
	}
	b {
		font-family: var(--font-mono);
		font-weight: 700;
		font-size: 18px;
		line-height: 22px;
		letter-spacing: -0.06em;
	}
	small {
		font-size: 11px;
		font-weight: 500;
		line-height: 13px;
		white-space: nowrap;
		color: var(--color-text-muted);
	}
	[aria-pressed='true'],
	[aria-pressed='true'] small {
		color: var(--color-pulse-text);
	}
	[aria-pressed='true'] {
		background: var(--color-pulse-weak);
	}
	button:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.aktion {
		grid-row: 1;
		grid-column: 2 / -1;
		align-self: center;
		margin: 0 16px 0 4px;
	}

	/* Large type: the words need the room of the sign. */
	@container (max-width: 17rem) {
		.aktion :global(.icon) {
			display: none;
		}
		.aktion :global(.knopf) {
			padding-inline: 8px;
		}
	}

	/* One below the other, each in its place, also when some are missing. */
	.quer {
		grid-template: repeat(5, 1fr) / 100%;
		padding: 0 0 0 env(safe-area-inset-left);
		background: var(--color-footage);
	}
	.quer::before {
		display: none;
	}
	.quer button {
		grid-column: 1;
		color: var(--color-footage-control);
	}
	.quer .zeitlupe {
		grid-row: 2;
	}
	.quer .abspielen {
		grid-row: 3;
	}
	.quer .standbild {
		grid-row: 4;
	}
	.quer .vor {
		grid-row: 5;
	}
	.quer small {
		max-width: 52px;
		text-align: center;
		white-space: normal;
		color: var(--color-footage-muted);
	}
	.niedrig {
		grid-template-rows: repeat(5, minmax(0, 1fr));
	}
	.niedrig small {
		display: none;
	}
	.quer [aria-pressed='true'],
	.quer [aria-pressed='true'] small {
		color: var(--color-footage-focus);
	}
	.quer [aria-pressed='true'] {
		background: color-mix(in srgb, var(--color-footage-focus) 20%, transparent);
	}

	.pc {
		grid-template-columns: 84px 120px 1fr;
		padding-bottom: 0;
	}
	.pc.zwei {
		grid-template-columns: repeat(3, 1fr);
	}
	/* In one row the line of the time bar goes on, two rows have a quiet one between them. */
	.pc::before {
		top: -1px;
		background: var(--color-divider);
	}
	.pc.zwei::before {
		background: var(--color-border-soft);
	}
	.pc button {
		flex-direction: row;
		gap: 6px;
	}
	.pc .abspielen {
		grid-column: 1;
	}
	.pc .standbild {
		grid-column: 3;
	}
	.pc small {
		font-size: 0.875rem;
	}
	@media (hover: hover) {
		button:hover:not(:disabled, [aria-pressed='true']) {
			background: var(--color-surface);
		}
		.quer button:hover:not(:disabled, [aria-pressed='true']) {
			background: var(--color-footage-press);
		}
	}
</style>
