<script lang="ts" module>
	import { DRAFT_KEY, readDraft } from '#lib/feedback.ts';

	/** The draft lives with the app, not with the footer, and on the device until it is sent (spec 11.2). All windows share it. */
	const stored = () => readDraft(() => localStorage.getItem(DRAFT_KEY));
	const draft = $state(stored());
	function keepDraft(): void {
		if (!draft.text.trim()) draft.unklar = false;
		try {
			if (draft.text || draft.name) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
			else localStorage.removeItem(DRAFT_KEY);
		} catch {
			// Not stored: it stays while the app is open.
		}
	}
</script>

<script lang="ts">
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { go, openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import { activeFeedback, MAX_NAME, MAX_TEXT, sendFeedback, type FeedbackResult } from '#lib/feedback.ts';
	import Button from './Button.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';
	import TextArea from './TextArea.svelte';
	import TextField from './TextField.svelte';

	/**
	 * The sheet „Feedback geben“ (spec 11.2) with the text, the voluntary name and „Senden“. In the foot of a page
	 * it brings a link-like button that opens it; on the start page the menu opens it (`button={false}`). Absent
	 * without a feedback service.
	 */
	let { button = true }: { button?: boolean } = $props();

	const enabled = activeFeedback() !== null;

	let sending = $state(false);
	let result = $state<FeedbackResult | null>(null);

	async function send(): Promise<void> {
		sending = true;
		result = null;
		const { text, name, unklar } = draft;
		// Before it goes out: a window that closes meanwhile never learns what became of it.
		draft.unklar = true;
		keepDraft();
		try {
			result = await sendFeedback(text, name);
		} finally {
			sending = false;
		}
		// Another window may have gone on writing: its text counts, not the one that was sent from here.
		const other = stored();
		const fremd = other.text !== '' && other.text !== text && draft.text === text;
		if (fremd) Object.assign(draft, other);
		if (result === 'fehler') draft.unklar = unklar;
		else if (result === 'gesendet') {
			feelDone();
			// What was written meanwhile is not sent yet, so it stays.
			if (draft.text === text) draft.text = '';
			if (draft.name === name && !fremd) draft.name = '';
			draft.unklar = false;
		}
		keepDraft();
	}

	/** Another window has written: what stands here is an older state of the same draft. */
	function follow(event: StorageEvent): void {
		if (event.key === DRAFT_KEY && !sending) Object.assign(draft, stored());
	}

	/** Nobody knows whether the text arrived. It stays so when the sheet or the app opens again. */
	const unklar = $derived(draft.unklar && !sending && result !== 'fehler');

	// The answer to the last text is gone when the sheet opens again.
	$effect(() => {
		if (sheets.has('feedback')) result = null;
	});

	const missing = $derived(draft.text.trim() === '');
	/** The thanks belong to the last text; the next one begins anew. */
	function begin(): void {
		if (result === 'gesendet') result = null;
		keepDraft();
	}

	/** The page takes the entry of the sheet, so „Zurück“ there leads to the page below it. */
	function toPrivacy(event: MouseEvent): void {
		if (event.ctrlKey || event.metaKey || event.shiftKey) return;
		event.preventDefault();
		if (!sending) void go('/datenschutz');
	}
</script>

<svelte:window onstorage={follow} />

{#if enabled}
	{#if button}<button type="button" class="ausloeser textknopf" onclick={() => openSheet('feedback')}>Feedback geben</button>{/if}
	<Sheet name="feedback" title="Feedback geben" busy={sending}>
		{#if result === 'gesendet'}
			<Message art="erfolg"><p>Danke, dein Feedback ist angekommen.</p></Message>
		{:else if result === 'fehler'}
			<Message art="fehler"><p>Senden ging nicht, dein Text bleibt hier stehen. Bist du offline?</p></Message>
		{:else if unklar}
			<!-- The service does not know a text again, so nobody can look whether it has it. -->
			<Message art="warnung">
				<p>Unklar, ob dein Feedback angekommen ist: Es kam keine Antwort. Dein Text bleibt hier stehen. Schickst du ihn noch einmal, kommt er vielleicht doppelt an.</p>
			</Message>
		{/if}
		<TextArea label="Dein Feedback" limit={MAX_TEXT} rows={5} bind:value={draft.text} onvalue={begin} />
		<TextField label="Name (freiwillig)" limit={MAX_NAME} autocomplete="name" bind:value={draft.name} onvalue={keepDraft} />
		<p class="klein muted">
			Gesendet werden dein Text, dein Name (falls du ihn einträgst), die Seite und die Version der App. Nichts aus deinen
			Reports, kein Video. Mehr in der <a href="/datenschutz" onclick={toPrivacy}>Datenschutzerklärung</a>.
		</p>
		{#snippet footer()}
			<Button variant="tinte" full busy={sending} busyLabel="Wird gesendet" disabled={missing} onclick={send}
				>{!missing ? (unklar ? 'Noch einmal senden' : 'Senden') : result === 'gesendet' ? 'Gesendet' : 'Dein Feedback fehlt noch'}</Button
			>
		{/snippet}
	</Sheet>
{/if}

<style>
	p {
		min-width: 0;
		margin: 0;
	}
	/* A link in the footer by look, a button by role: it opens the sheet (DESIGN.md › Knöpfe, 44 px). */
	.ausloeser {
		display: inline-flex;
		align-items: center;
		align-self: flex-start;
		min-height: 44px;
		padding: 0;
		border: 0;
		background: transparent;
		font: inherit;
		font-size: 1rem;
		color: var(--color-pulse-text);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
