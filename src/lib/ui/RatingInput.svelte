<script lang="ts">
	import type { Snippet } from 'svelte';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { Fassung } from '#lib/format/types.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { releaseAfterPointer } from './focus.ts';
	import Icon from './Icon.svelte';
	import { limitElement } from './input.ts';

	/**
	 * What a feature takes besides its level (spec 2, 6.3): the hint, the wording behind „Merkmal im Wortlaut“ and the
	 * stills (`children`). It rolls by itself, on the phone in its window of the sheet, on the PC in the column.
	 */
	type Props = {
		fassung: Fassung;
		hinweis: string;
		/** The accepted text after every input. */
		onhinweis: (value: string) => void;
		onfocusin: () => void;
		onblur: () => void;
		children: Snippet;
	};

	let { fassung, hinweis, onhinweis, onfocusin, onblur, children }: Props = $props();

	/** From this many characters on the label counts the rest. */
	const ZAEHLT_AB = LIMITS.hinweis - 100;

	const id = $props.id();
	const frame = useFrame();

	function take(event: Event & { currentTarget: HTMLTextAreaElement }): void {
		// During composition (IME) the text is not final yet; it is checked when composition ends.
		if (event instanceof InputEvent && event.isComposing) return;
		onhinweis(limitElement('hinweis', event.currentTarget, hinweis));
	}

	/** On the phone Enter is „Fertig“ and closes the keyboard (spec 2, 6.3). Enter that ends a composition is none. */
	function finish(event: InputEvent & { currentTarget: HTMLTextAreaElement }): void {
		if (frame.pc || event.inputType !== 'insertLineBreak') return;
		event.preventDefault();
		event.currentTarget.blur();
	}

	let feld: HTMLTextAreaElement | undefined = $state();
	// Above the hint the wording takes or leaves room. In Safari the field keeps the focus then, and the keyboard is open.
	$effect(() => {
		void frame.wortlaut;
		if (feld && document.activeElement === feld) feld.scrollIntoView({ block: 'nearest' });
	});

	/** Lower edge of the line in the field whose press brings the focus. */
	let zeile: number | null = null;
	function pressed(event: PointerEvent & { currentTarget: HTMLTextAreaElement }): void {
		const field = event.currentTarget;
		if (document.activeElement !== field) zeile = event.clientY - field.getBoundingClientRect().top + 22;
	}
	// On the PC a sentence below the field takes some of its room while writing. The line to write in stays in sight.
	$effect(() => {
		if (!frame.pc || !frame.feld || !feld || document.activeElement !== feld) return;
		if (zeile !== null) feld.scrollTop += Math.max(0, zeile - feld.clientHeight);
		else if (feld.selectionEnd === feld.value.length) feld.scrollTop = feld.scrollHeight;
		zeile = null;
	});
</script>

<div
	class={['eingabe', { handy: !frame.pc, pc: frame.pc, fest: frame.lage.ampelForm === 'reihe', tastatur: frame.tastatur }]}
	style:--hoehe="{frame.lage.koerper.h}px"
>
	<div class="kopf">
		<label class="feldname" for={id}>Hinweis{#if hinweis.length >= ZAEHLT_AB}, noch {LIMITS.hinweis - hinweis.length} Zeichen{/if}</label>{#if frame.pc && !frame.nurLesen}<kbd class="taste" aria-hidden="true">H</kbd>{/if}
		<button
			type="button"
			class="textknopf"
			aria-expanded={frame.wortlaut}
			onclick={(event) => {
				frame.wortlaut = !frame.wortlaut;
				releaseAfterPointer(event);
			}}>Merkmal im Wortlaut<Icon name="hoch" size={18} /></button
		>
	</div>
	{#if frame.wortlaut}
		<div class="wortlaut">
			<p>{fassung.fassung}</p>
			<p><b>Als Fehler</b>{fassung.fehler}</p>
		</div>
	{/if}
	<textarea
		bind:this={feld}
		{id}
		class="textfeld"
		value={hinweis}
		disabled={frame.nurLesen}
		placeholder={frame.nurLesen ? 'Kein Hinweis' : 'Was genau ist zu sehen?'}
		aria-keyshortcuts="H"
		enterkeyhint={frame.pc ? undefined : 'done'}
		onpointerdown={pressed}
		onbeforeinput={finish}
		oninput={take}
		oncompositionend={take}
		{onfocusin}
		{onblur}
	></textarea>
	{@render children()}
</div>

<style>
	.eingabe {
		height: 100%;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 16px 12px;
	}
	/* Up and down it rolls, sideways it swipes to another feature (Panel.svelte). */
	.handy {
		touch-action: pan-y pinch-zoom;
		user-select: none;
	}
	.handy :is(.wortlaut, textarea) {
		user-select: text;
	}
	.kopf {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-height: 40px;
	}
	button {
		display: flex;
		align-items: center;
		gap: 6px;
		min-height: 40px;
		margin-left: auto;
		text-align: left;
		padding: 0 0 0 12px;
		border: 0;
		background: transparent;
		font: inherit;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-pulse-text);
	}
	button > :global(.icon) {
		transition: transform var(--dur-zustand) var(--ease-cine);
	}
	[aria-expanded='false'] > :global(.icon) {
		transform: rotate(180deg);
	}
	button:focus-visible {
		outline-offset: -2px;
	}
	.wortlaut {
		padding-bottom: 12px;
		font-size: 1rem;
		line-height: 1.4;
	}
	p {
		margin: 0;
	}
	p + p {
		margin-top: 8px;
	}
	b {
		display: block;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}
	textarea {
		display: block;
		height: 88px;
		padding: 8px 10px;
		line-height: 1.5;
		resize: none;
	}
	/* The place has one size here, so the hint takes the room that is left. */
	.fest {
		display: flex;
		flex-direction: column;
	}
	.fest > :global(*) {
		flex: none;
	}
	.fest:not(.tastatur) textarea {
		flex: 1 0 88px;
	}
	.tastatur textarea {
		height: clamp(58px, var(--hoehe) - 53px, 136px);
	}

	.pc {
		padding: 8px 20px 16px;
	}
	.pc .kopf {
		min-height: max(36px, var(--ziel-klein));
	}
	.pc button {
		min-height: var(--ziel-klein);
	}
	kbd {
		margin-left: 8px;
	}
</style>
