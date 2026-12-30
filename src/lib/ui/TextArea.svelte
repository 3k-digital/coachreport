<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { TextField } from '#lib/format/text.ts';
	import CharCounter from './CharCounter.svelte';
	import { limitElement } from './input.ts';

	type Props = Omit<HTMLTextareaAttributes, 'value'> & {
		/** Which field of the report: decides the limits for characters and line breaks (spec 4.2). */
		field?: TextField;
		/** Text outside the report (feedback): a plain character limit, kept by `maxlength`. */
		limit?: number;
		label: string;
		value?: string;
		/** Error text below the field; marks the field invalid. */
		error?: string;
		/** Takes the room its column has left instead of growing with the text; a long one rolls inside. */
		fuellt?: boolean;
		/** With `fuellt`: there is so little room that two lines have to do. */
		knapp?: boolean;
		/** With `fuellt`: only screen readers get the label. */
		ohneName?: boolean;
		/**
		 * A field of one line that wraps instead of rolling sideways: only screen readers get its label, Enter ends the
		 * input and closes the keyboard of a phone.
		 */
		zeile?: boolean;
		/**
		 * The accepted value after every input, also when an input method (IME) ends a composition: then no
		 * further `input` event comes in every browser. Consumers that save the text use this.
		 */
		onvalue?: (value: string) => void;
	};

	let { field, limit, label, value = $bindable(''), error, oninput, onvalue, rows = 3, fuellt = false, knapp = false, ohneName = false, zeile = false, ...rest }: Props = $props();

	const id = $props.id();
	const max = $derived(field ? LIMITS[field] : (limit ?? Infinity));
	function take(element: HTMLTextAreaElement): string {
		// A pasted line break becomes a space, as the browser does it in an `input`; the limit would join the words.
		if (zeile && element.value.includes('\n')) {
			const caret = element.selectionEnd;
			element.value = element.value.replaceAll('\n', ' ');
			element.setSelectionRange(caret, caret);
		}
		return field ? limitElement(field, element, value) : element.value;
	}
	/** Enter that ends a composition (IME) is none. */
	function finish(event: InputEvent & { currentTarget: HTMLTextAreaElement }): void {
		if (!zeile || event.inputType !== 'insertLineBreak') return;
		event.preventDefault();
		event.currentTarget.blur();
	}
	const describedBy = $derived([value.length >= max * 0.8 && `${id}-zaehler`, error && `${id}-fehler`].filter(Boolean).join(' ') || undefined);
</script>

<div class={['feld', { fuellt, knapp, ohneName, zeile }]}>
	<div class="kopf">
		<label class={zeile || ohneName ? 'sr' : 'feldname'} for={id}>{label}</label>
		<CharCounter length={value.length} {max} id="{id}-zaehler" />
	</div>
	<textarea
		enterkeyhint={zeile ? 'done' : undefined}
		onbeforeinput={finish}
		{...rest}
		{id}
		class="textfeld"
		rows={zeile ? 1 : rows}
		{value}
		maxlength={field ? undefined : limit}
		aria-invalid={error ? true : undefined}
		aria-describedby={describedBy}
		oninput={(event) => {
			// During composition (IME) the text is not final yet; it is checked when composition ends.
			if (event instanceof InputEvent && event.isComposing) return;
			value = take(event.currentTarget);
			onvalue?.(value);
			oninput?.(event);
		}}
		oncompositionend={(event) => {
			value = take(event.currentTarget);
			onvalue?.(value);
		}}
	></textarea>
	{#if error}<p class="fehler" id="{id}-fehler">{error}</p>{/if}
</div>

<style>
	.feld {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		gap: 8px;
		line-height: 1rem;
	}
	textarea {
		display: block;
		height: auto;
		min-height: 88px;
		padding: 8px 10px;
		resize: none;
		/* It just fits into the 80 px that stay above a keyboard (lage.ts), with no room for a margin. */
		scroll-margin-block: 1px;
		/* Grows with the text where the browser can; otherwise `rows` and scrolling. */
		field-sizing: content;
	}
	.fuellt {
		flex: 1 0 auto;
	}
	.fuellt textarea {
		flex: 1 0 88px;
		field-sizing: fixed;
	}
	.knapp textarea {
		flex-basis: 72px;
		min-height: 72px;
	}
	/* The counter goes below, so the field does not move while it is written in. */
	.zeile,
	.ohneName {
		gap: 0;
	}
	:is(.zeile, .ohneName) .kopf {
		order: 1;
	}
	.zeile {
		flex: 1;
		min-width: 0;
	}
	.zeile textarea {
		min-height: 44px;
		padding-block: 10px;
		line-height: 1.375rem;
	}
	/* As `--ziel` in app.css: smaller only for the mouse. */
	@media (min-width: 900px) and (min-height: 500px) and (pointer: fine) {
		.zeile textarea {
			min-height: 36px;
			padding-block: 7px;
			line-height: 1.25rem;
		}
	}
	.fehler {
		margin: 0;
		font-size: 1rem;
		font-weight: 600;
		line-height: 1.45;
		color: var(--color-state-error);
	}
</style>
