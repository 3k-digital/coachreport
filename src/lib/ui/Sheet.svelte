<script lang="ts" module>
	/** The element that had the focus before the first sheet opened; undefined while no sheet is open. */
	let opener: Element | null | undefined;

	const nameOf = (el: Element) => el.ariaLabel ?? el.textContent.trim();
	/**
	 * Another layout makes a control anew, and so does the title line after a turn. This is the one that `gone` was. Not
	 * `checkVisibility`: iOS 17.0 does not have it yet.
	 */
	const again = (gone: Element) =>
		[...document.getElementsByTagName(gone.tagName)].find((el) => el.className === gone.className && nameOf(el) === nameOf(gone) && el.getClientRects().length > 0);
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { closesSheet } from '#lib/app/gestures.ts';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { closeSheet, holdSheet, openSheet, sheets, type SheetKey } from '#lib/app/nav.svelte.ts';
	import { versions } from '#lib/app/versions.svelte.ts';
	import Button from './Button.svelte';
	import { drag } from './drag.ts';
	import { focusStation } from './focus.ts';
	import Icon from './Icon.svelte';

	/**
	 * A sheet (Bogen; spec 2, 8.3): from below with a handle on the phone, in the middle with at most 520 px
	 * and the corner marks of the brand at the PC. It shows while its name is the top of the history
	 * (nav.svelte.ts); cross, curtain, Esc and handle all go back in the history, as the Back button does. While a
	 * phone is held sideways it waits out of sight: it keeps its entry and leaves the page below it free (spec 2, 6.4).
	 * What a page asks with data of its own (`{#if data}<Sheet …>`) has to keep the data until the sheet has
	 * closed, or it goes without its way out and without giving back the focus.
	 */
	type Props = {
		name: SheetKey;
		title: string;
		/** Work that must not be interrupted: no way closes the sheet. */
		busy?: boolean;
		/** What does not fit rolls from its end up: there lies what is needed most. */
		fromEnd?: boolean;
		/**
		 * It takes the whole window, on the PC most of it, for work on a picture: also on a phone held sideways, and a
		 * finger or a click beside it never closes it. Its content brings its own edges.
		 */
		voll?: boolean;
		children: Snippet;
		/** Buttons side by side below the content; they stay in sight while it scrolls. */
		footer?: Snippet;
	};

	let { name, title, busy = false, fromEnd = false, voll = false, children, footer }: Props = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let heading: HTMLElement | undefined = $state();
	const titleId = $props.id();

	/** What had the focus in this sheet, for the way back from a sheet above it. */
	let last: HTMLElement | null = null;

	// The page of another version covers everything (spec 10.4); a sheet in the top layer would cover it.
	const open = $derived(sheets.top === name && !versions.yielded);
	const shown = $derived(open && (voll || !layout.sideways));
	/** Open, but out of sight until the phone is upright again. */
	let waits = false;

	$effect(() => {
		if (shown) show();
		else if (open) wait();
		else hide();
	});
	$effect(() => {
		if (busy) return holdSheet(name);
	});
	$effect(() => {
		if (!sheets.has(name)) last = null;
	});
	// Gone while open, with its page: the next sheet starts afresh. A sheet that asks anew is back by then.
	$effect(() => () => {
		void tick().then(() => {
			if (!document.querySelector('dialog.bogen[open]')) opener = undefined;
		});
	});

	function show(): void {
		waits = false;
		if (!dialog || dialog.open) return;
		// One sheet replaces the content of another: nothing slides then.
		const instead = opener !== undefined;
		if (!instead) opener = document.activeElement;
		still(instead);
		// Never the first button: Enter must not answer a question like „Report löschen?“ before it was read.
		const target = last?.isConnected ? last : heading;
		dialog.showModal();
		target?.focus({ preventScroll: true });
	}

	/** Without a word to the history. `opener` stays, so the sheet comes back without a slide. */
	function wait(): void {
		waits = true;
		if (!dialog?.open) return;
		dialog.style.transform = '';
		dialog.close();
	}

	function hide(): void {
		if (!dialog) return;
		if (dialog.open || waits) {
			// The Back button went past a sheet that works: it takes its entry again.
			if (busy && !sheets.top && !versions.yielded) return void openSheet(name);
			waits = false;
			still(sheets.top !== null);
			dialog.style.transform = '';
			dialog.close();
		}
		if (opener === undefined || sheets.top) return;
		const back = opener && !opener.isConnected ? again(opener) : opener;
		if (back instanceof HTMLElement) back.focus({ preventScroll: true });
		opener = undefined;
		// It may have gone meanwhile for good, with its station or its feature. Then the focus is still in a sheet that slides out.
		const active = document.activeElement;
		if (active instanceof HTMLElement && active.closest('.bogen')) active.blur();
		focusStation();
	}

	/** Without a slide: for a change of the content, and while the finger leads. */
	function still(on: boolean): void {
		dialog?.style.setProperty('--dauer', on ? '0s' : '');
	}

	function dismiss(): void {
		if (!busy) closeSheet();
	}

	/** Dragging out of a text field may end on the curtain; only a press that began there closes. */
	let pressedCurtain = false;

	/** On the phone the head follows the finger down and closes the sheet (spec 2, 7.4). */
	const pull = drag({
		axis: 'senkrecht',
		except: 'button',
		onstart: () => {
			if (busy || voll || layout.current === 'breit') return false;
			still(true);
		},
		onmove: ({ wegY }) => {
			if (dialog) dialog.style.transform = `translateY(${Math.max(0, wegY)}px)`;
		},
		onend: (m, cancelled) => {
			still(false);
			if (!cancelled && !busy && closesSheet(m)) closeSheet();
			else if (dialog) dialog.style.transform = '';
		}
	});
</script>

<dialog
	bind:this={dialog}
	class={['bogen', { quer: layout.sideways, voll }]}
	aria-labelledby={titleId}
	oncancel={(event) => {
		// A file chooser in the sheet, closed without a choice, sends a `cancel` that bubbles.
		if (event.target !== dialog) return;
		event.preventDefault();
		dismiss();
	}}
	onclose={() => {
		// Closed by this component, or open again by now. Else the browser closed it without asking, as Chrome
		// on Android does at the second Back.
		if (!shown || dialog?.open) return;
		if (busy) show();
		else closeSheet();
	}}
	onpointerdown={(event) => (pressedCurtain = event.target === dialog)}
	onclick={(event) => {
		if (event.target === dialog && pressedCurtain && !voll) dismiss();
	}}
	onfocusin={(event) => (last = event.target as HTMLElement)}
>
	<span class="ecke links" aria-hidden="true"></span>
	<span class="ecke rechts" aria-hidden="true"></span>
	<div class="kopf" {@attach pull}>
		<span class="griff" aria-hidden="true"></span>
		<h2 bind:this={heading} id={titleId} tabindex="-1">{title}</h2>
		<Button variant="flach" symbol aria-label="Schließen" onclick={dismiss}><Icon name="zu" size={20} /></Button>
	</div>
	<div class={['innen', { ende: fromEnd }]}>{@render children()}</div>
	{#if footer}<div class="fuss">{@render footer()}</div>{/if}
</dialog>

<style>
	.bogen {
		container-type: inline-size;
		/* As it goes; as it comes see below. */
		--dauer: var(--dur-abgang);
		/* It stands on an open keyboard, as `.app` does (+layout.svelte), and takes all the room above it if need be. */
		--unten: calc(env(keyboard-inset-height, 0px) + var(--tastatur-unten, 0px));
		--oben: var(--tastatur-oben, 0px);
		--frei: calc(100% - var(--unten) - var(--oben));
		position: fixed;
		inset: auto 0 var(--unten) 0;
		width: min(100%, 640px);
		max-width: 100%;
		max-height: min(88%, var(--frei));
		margin: auto auto 0;
		padding: 0;
		border: 0;
		border-top: 1px solid var(--color-border-soft);
		background: var(--color-ground);
		color: var(--color-text);
		overflow: hidden;
		transform: translateY(100%);
		/* `display` and `overlay` keep it on the screen until it has slid out. */
		transition:
			transform var(--dauer) var(--ease-cine),
			opacity var(--dauer) linear,
			display var(--dauer) allow-discrete,
			overlay var(--dauer) allow-discrete;
	}
	.bogen[open] {
		--dauer: var(--dur-auftritt);
		display: flex;
		flex-direction: column;
		transform: none;
	}
	@starting-style {
		.bogen[open] {
			transform: translateY(100%);
		}
	}
	.bogen::backdrop {
		background: var(--color-scrim);
		opacity: 0;
		transition:
			opacity var(--dauer) linear,
			display var(--dauer) allow-discrete,
			overlay var(--dauer) allow-discrete;
	}
	.bogen[open]::backdrop {
		opacity: 1;
	}
	@starting-style {
		.bogen[open]::backdrop {
			opacity: 0;
		}
	}
	/* A slide would keep it on the screen of a phone that has been turned. */
	.quer,
	.quer::backdrop {
		transition: none;
	}
	.kopf {
		position: relative;
		flex: none;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 4px 4px 0 16px;
		touch-action: none;
		user-select: none;
	}
	.griff {
		position: absolute;
		top: 6px;
		left: 50%;
		width: 36px;
		height: 3px;
		margin-left: -18px;
		background: var(--color-border);
		pointer-events: none;
	}
	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		padding: 8px 0 4px;
		overflow-wrap: anywhere;
		font-family: var(--font-display);
		font-weight: 700;
		font-size: 1.125rem;
		line-height: 1.1;
		color: var(--color-text-strong);
		outline: none;
	}
	.kopf > :global(.knopf) {
		color: var(--color-text-muted);
	}
	.innen {
		display: flex;
		flex-direction: column;
		gap: 12px;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 4px 16px 16px;
	}
	/* A box that runs upwards begins at its end; the content is one element, so its order stays. */
	.ende {
		flex-direction: column-reverse;
	}
	.fuss {
		flex: none;
		display: flex;
		gap: 8px;
		padding: 4px 16px 16px;
	}
	.fuss > :global(*) {
		flex: 1;
	}
	/* Two side by side keep their words in one line at 320 px. */
	.fuss > :global(.knopf) {
		padding-inline: 4px;
		letter-spacing: normal;
	}
	.bogen > :last-child {
		padding-bottom: calc(16px + env(safe-area-inset-bottom));
	}
	/* Corner marks: 2 px ink, 14 px long, 8 px from the edge (the viewfinder of the brand). */
	.ecke {
		display: none;
		position: absolute;
		top: 8px;
		width: 14px;
		height: 14px;
		border: 0 solid var(--color-text-strong);
		border-top-width: 2px;
		pointer-events: none;
	}
	.ecke.links {
		left: 8px;
		border-left-width: 2px;
	}
	.ecke.rechts {
		right: 8px;
		border-right-width: 2px;
	}

	@media (min-width: 900px) and (min-height: 500px) {
		.bogen {
			inset: var(--oben) 0 var(--unten);
			width: min(520px, 100% - 48px);
			height: fit-content;
			max-height: min(88%, 720px, var(--frei));
			margin: auto;
			border: 1px solid var(--color-border);
			transform: none;
			opacity: 0;
		}
		.bogen[open] {
			opacity: 1;
		}
		@starting-style {
			.bogen[open] {
				transform: none;
				opacity: 0;
			}
		}
		.ecke {
			display: block;
		}
		.kopf {
			min-height: 64px;
			padding: 12px 16px 0 24px;
			touch-action: auto;
			user-select: auto;
		}
		.griff {
			display: none;
		}
		.innen,
		.fuss {
			padding-inline: 24px;
		}
		.bogen > :last-child {
			padding-bottom: 24px;
		}
	}
	.voll {
		width: 100%;
		height: var(--frei);
		max-height: var(--frei);
		padding: 0 env(safe-area-inset-right) 0 env(safe-area-inset-left);
		border-top: 0;
	}
	.voll .innen {
		flex: 1;
		gap: 0;
		overflow: hidden;
		padding: 0;
	}
	.voll .griff {
		display: none;
	}
	@media (min-width: 900px) and (min-height: 500px) {
		.bogen.voll {
			width: min(1160px, 100% - 48px);
			height: min(820px, var(--frei) - 48px);
			max-height: none;
			border-top: 1px solid var(--color-border);
		}
		.voll .kopf {
			min-height: 56px;
		}
	}
	/* The curtain is no element, so the rule in app.css does not reach it. */
	@media (prefers-reduced-motion: reduce) {
		.bogen,
		.bogen[open] {
			--dauer: 0s;
		}
	}
</style>
