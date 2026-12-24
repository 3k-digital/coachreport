<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { LIMITS } from '#lib/format/limits.ts';
	import type { TextField } from '#lib/format/text.ts';
	import CharCounter from './CharCounter.svelte';
	import { limitElement } from './input.ts';

	type Props = Omit<HTMLInputAttributes, 'value'> & {
		/** Which field of the report: decides the limit (spec 4.2). */
		field?: TextField;
		/** Text outside the report (feedback): a plain character limit, kept by `maxlength`. */
		limit?: number;
		label: string;
		value?: string;
		/** Error text below the field; marks the field invalid. */
		error?: string;
		/**
		 * The accepted value after every input, also when an input method (IME) ends a composition: then no
		 * further `input` event comes in every browser. Consumers that save the text use this.
		 */
		onvalue?: (value: string) => void;
	};

	let { field, limit, label, value = $bindable(''), error, oninput, onvalue, ...rest }: Props = $props();

	const id = $props.id();
	const max = $derived(field ? LIMITS[field] : (limit ?? Infinity));
	const take = (element: HTMLInputElement | HTMLTextAreaElement) => (field ? limitElement(field, element, value) : element.value);
	const describedBy = $derived([value.length >= max * 0.8 && `${id}-zaehler`, error && `${id}-fehler`].filter(Boolean).join(' ') || undefined);
</script>

<div class="feld">
	<div class="kopf">
		<label class="feldname" for={id}>{label}</label>
		<CharCounter length={value.length} {max} id="{id}-zaehler" />
	</div>
	<input
		{...rest}
		{id}
		class="textfeld"
		type="text"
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
	/>
	{#if error}<p class="fehler" id="{id}-fehler">{error}</p>{/if}
</div>

<style>
	.feld {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
	}
	.kopf {
		display: flex;
		align-items: baseline;
		gap: 8px;
		line-height: 16px;
	}
	.fehler {
		margin: 0;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.45;
		color: var(--color-state-error);
	}
</style>
