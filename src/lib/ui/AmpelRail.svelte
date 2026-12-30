<script lang="ts" module>
	import type { Ampel } from '#lib/format/types.ts';

	/** The levels in their fixed order. The word stands for a level wherever its colour alone must not (spec 2, 7.1). */
	export const STUFEN: { wert: Ampel; name: string }[] = [
		{ wert: 'gruen', name: 'Grün' },
		{ wert: 'gelb', name: 'Gelb' },
		{ wert: 'orange', name: 'Orange' },
		{ wert: 'rot', name: 'Rot' }
	];
	export const stufenwort = (wert: Ampel | null): string => STUFEN.find((s) => s.wert === wert)?.name ?? 'offen';
</script>

<script lang="ts">
	import { levelAt } from '#lib/app/gestures.ts';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { drag, type DragMove } from './drag.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * The traffic light (spec 2, 6.3 and 7.1), as high and wide as its place: a column beside an upright video, on the
	 * dark stage, or a row on the sheet. Four single buttons with a pressed state, no radio group: Tab moves, the arrows
	 * stay with the video. A finger may also slide over it: the level below it shows and is taken on release. On a phone
	 * held sideways the column is as high as the stage and narrower, so its fields come closer to their edges.
	 */
	type Props = {
		/** The short title of its feature, for a screen reader: on the phone the traffic light comes before the title. */
		merkmal: string;
		wert: Ampel | null;
		form: 'spalte' | 'reihe';
		/** Without the names in sight the title line carries the chosen level as a word. */
		namen: boolean;
		/** Beside the name the cap of the key that rates (spec 2, 7.5). */
		tasten?: boolean;
		/** Reading only: frames, the chosen level stays filled. */
		disabled: boolean;
		/** The chosen level tapped again clears it (null). `gezogen`: chosen by sliding. */
		onwert: (wert: Ampel | null, gezogen?: boolean) => void;
		/** The level below a finger that slides over the fields; null without one and more than 56 px beside them. */
		unter?: Ampel | null;
	};

	let { merkmal, wert, form, namen, tasten = false, disabled, onwert, unter = $bindable(null) }: Props = $props();

	let felder: HTMLElement | undefined = $state();

	function stufeBei(m: DragMove): Ampel | null {
		const i = levelAt(m, felder!.getBoundingClientRect(), form);
		return i === null ? null : STUFEN[i].wert;
	}

	const gleiten = drag({
		// The column of the PC rolls.
		get rolls() {
			return layout.current === 'breit';
		},
		on: () => [merkmal, form, disabled],
		onstart: () => !disabled,
		onmove: (m) => (unter = stufeBei(m)),
		onend: (m, cancelled) => {
			const gewaehlt = cancelled ? null : stufeBei(m);
			unter = null;
			// Only a tap takes the chosen level away.
			if (gewaehlt && gewaehlt !== wert) onwert(gewaehlt, true);
		},
		// A press that slides or slips off makes no click on its button, and a click is what lets the focus go (focus.ts).
		onnotap: () => {
			const an = document.activeElement;
			if (an instanceof HTMLElement && felder?.contains(an)) an.blur();
		}
	});
</script>

<div bind:this={felder} class={['ampel', form, { quer: layout.sideways }]} role="group" aria-label="Ampel: {merkmal}" data-footage={form === 'spalte' || undefined} {@attach gleiten}>
	{#each STUFEN as stufe, i (stufe.wert)}
		<button
			type="button"
			class={{ an: (unter ?? wert) === stufe.wert }}
			data-s={stufe.wert}
			aria-label={stufe.name}
			aria-pressed={wert === stufe.wert}
			aria-keyshortcuts={tasten ? `${i + 1}` : undefined}
			{disabled}
			onclick={(event) => {
				onwert(wert === stufe.wert ? null : stufe.wert);
				releaseAfterPointer(event);
			}}
		>
			<span class={{ namen }}><Icon name="haken" size={namen ? 18 : 22} />{#if namen}{stufe.name}{/if}{#if tasten && !disabled}<kbd class="taste" aria-hidden="true">{i + 1}</kbd>{/if}</span>
		</button>
	{/each}
</div>

<style>
	.ampel {
		display: grid;
		height: 100%;
		touch-action: pinch-zoom;
		user-select: none;
	}
	.spalte {
		grid-auto-rows: 1fr;
	}
	.reihe {
		grid-template-columns: repeat(4, 1fr);
		grid-auto-rows: 48px;
		align-content: center;
	}
	/* The whole place takes the finger, the field inside is drawn smaller. */
	button {
		--druck: transparent;
		position: relative;
		min-width: 0;
		padding: 0;
		border: 0;
		background: transparent;
	}
	span {
		position: absolute;
		inset: 2px 8px;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 5px;
		border-radius: var(--radius-micro);
		background: var(--f);
		color: var(--auf);
		font-size: 0.875rem;
		font-weight: 700;
		line-height: 1;
		transition:
			transform var(--dur-druck) ease-out,
			box-shadow var(--dur-zustand) var(--ease-cine);
	}
	.reihe span {
		inset: 0 2px;
	}
	.reihe :not(.an):first-child span {
		left: 0;
	}
	.reihe :not(.an):last-child span {
		right: 0;
	}
	button:active:not(:disabled) span {
		transform: scale(0.96);
	}

	/* Chosen, or below the finger: a thick frame with a gap, and the check. Beside the video the frame is white in both schemes (spec 2, 4.1). */
	.an {
		z-index: 1;
	}
	.spalte .an span {
		inset: 5px 11px;
		box-shadow:
			0 0 0 2px var(--color-footage),
			0 0 0 5px var(--color-weiss);
	}
	.quer {
		padding-right: env(safe-area-inset-right);
	}
	.quer span {
		inset: 3px 6px;
	}
	.quer .an span {
		inset: 7px 10px;
	}
	.reihe .an span {
		inset: 4px 6px;
		box-shadow:
			0 0 0 2px var(--color-ground),
			0 0 0 4px var(--color-text-strong);
	}
	span > :global(.icon) {
		opacity: 0;
		transform: scale(0.6);
		transition:
			opacity var(--dur-zustand) linear,
			transform var(--dur-zustand) var(--ease-cine);
	}
	.an span > :global(.icon) {
		opacity: 1;
		transform: none;
	}
	/* Beside a name the check takes no room until it shows. */
	button:not(.an) .namen > :global(.icon) {
		display: none;
	}
	/* On the colour of its field; on the chosen one the check stands instead. */
	kbd {
		min-width: 18px;
		height: 18px;
		border-color: currentColor;
		color: inherit;
	}
	.an kbd {
		display: none;
	}
	:disabled {
		cursor: default;
	}
	:disabled:not(.an) span {
		background: none;
		box-shadow: inset 0 0 0 2px var(--f);
		color: var(--color-text);
	}
	.reihe button:focus-visible {
		outline-offset: 1px;
	}
	/*
	 * The word grows with the type of the phone until its field is full; the level stands in full size in every list. Where
	 * „Orange“ has no room beside its check, the check stands above the word.
	 */
	.namen {
		font-size: min(0.875rem, calc((min(100vw, 640px) - 32px) / 4 / 4.4));
	}
	@container (max-width: 22.49rem) {
		.reihe .an .namen {
			flex-direction: column;
			gap: 0;
		}
		.namen > :global(.icon) {
			height: 14px;
		}
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.reihe {
			grid-auto-rows: 44px;
			touch-action: pan-y pinch-zoom;
		}
	}
</style>
