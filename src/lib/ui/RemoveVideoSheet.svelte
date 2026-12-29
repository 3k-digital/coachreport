<script lang="ts">
	import { feelDone } from '#lib/app/haptics.svelte.ts';
	import { closeSheet, sheets } from '#lib/app/nav.svelte.ts';
	import { removeOpenVideo, videoView } from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import Button from './Button.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';

	/**
	 * „Video entfernen?“ (spec 4.4), asked in „Fahrt“. The frame holds it: Forward brings the question back over the other
	 * half or another station, and a removal that fails has to say so there.
	 */
	const frame = useFrame();

	const name = $derived.by(() => {
		const v = videoView();
		return frame.nurLesen || v.art === 'keins' || v.art === 'fehlt' ? null : v.meta.dateiname;
	});
	/** The video in question is gone. A new one may have its place at once, and nobody asked about that. */
	let done = $state(false);
	/** The sentence keeps the name while the sheet slides out. */
	let last = '';
	const shown = $derived((last = done ? last : (name ?? last)));

	let busy = $state(false);
	let failed = $state(false);

	// Without a video, or read-only by now, there is nothing to ask.
	$effect(() => {
		if (!sheets.has('video-entfernen')) failed = done = false;
		else if ((done || name === null) && !busy) closeSheet('video-entfernen');
	});

	async function remove(): Promise<void> {
		if (busy) return;
		busy = true;
		failed = false;
		try {
			// Another window cannot hold the lock while this one has the report open; a copy elsewhere makes it read-only.
			done = (await removeOpenVideo()) === 'entfernt';
			failed = !done;
			if (done) feelDone();
		} catch {
			failed = true;
		} finally {
			busy = false;
		}
	}
</script>

<Sheet name="video-entfernen" title="Video entfernen?" {busy}>
	{#if failed}
		<Message art="fehler"><p>Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.</p></Message>
	{/if}
	<p class="muted">{shown} wird von diesem Gerät gelöscht. Eingaben und Standbilder bleiben.</p>
	{#snippet footer()}
		<Button variant="leise" disabled={busy} onclick={() => closeSheet('video-entfernen')}>Behalten</Button>
		<Button variant="weg" {busy} busyLabel="Wird entfernt" onclick={remove}>Video entfernen</Button>
	{/snippet}
</Sheet>

<style>
	p {
		margin: 0;
		overflow-wrap: anywhere;
	}
</style>
