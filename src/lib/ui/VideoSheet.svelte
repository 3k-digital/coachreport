<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { navigating } from '$app/state';
	import { registerDropTarget, takeWaitingVideo, waitVideo } from '#lib/app/drop.ts';
	import { layout } from '#lib/app/layout.svelte.ts';
	import { closeSheet, openSheet, sheets } from '#lib/app/nav.svelte.ts';
	import {
		current,
		noteRead,
		retryVideo,
		retryWithoutOld,
		shownReport,
		takeVideo,
		videoNote,
		videoView,
		type Checked,
		type VideoNote
	} from '#lib/report/current.svelte.ts';
	import { useFrame } from '#lib/report/frame.svelte.ts';
	import { deviceKind } from '#lib/share.ts';
	import { videoAccept } from '#lib/video/accept.ts';
	import { VideoChoice } from '#lib/video/choose.svelte.ts';
	import Button from './Button.svelte';
	import Message from './Message.svelte';
	import Sheet from './Sheet.svelte';
	import VideoMessages from './VideoMessages.svelte';

	/**
	 * The way of a video into the open report, the same from every station (spec 5.1 to 5.3; spec 2, 10 and 11.2): file
	 * chooser and drop, the check, „Video ersetzen?“ and every message about it in one sheet over the station. The frame
	 * holds it, so all this goes on while the user changes the station.
	 */
	const frame = useFrame();
	const { player } = frame;

	/** The checked file while „Video ersetzen?“ is open (spec 5.3). */
	let replacing = $state.raw<Checked | null>(null);
	/** A file for the report as soon as it can take one: chosen before the user left it, or while it took another. */
	let waiting = $state.raw(takeWaitingVideo(frame.id));
	/** The chosen file until it is taken or the user has read why not. */
	let undecided: File | null = null;
	/** It replaces a video and so starts at 0, also if the user removes that one during the check. */
	let replaces = false;
	/** The report takes a video; nothing closes the sheet meanwhile. */
	let busy = $state(false);
	let removalFailed = $state(false);

	const ready = $derived(current.id === frame.id && current.session !== null && !current.removing);
	/** The name of the video that a new one replaces; null if there is none on this device for certain. */
	const alt = $derived.by(() => {
		const v = videoView();
		return v.art !== 'keins' && (player.vorhanden || player.unspielbar || player.unklar) ? v.meta.dateiname : null;
	});

	const choice = new VideoChoice((checked) => {
		replaces ||= alt !== null;
		if (busy || !ready) waiting = checked.file;
		else if (alt !== null) replacing = checked;
		else void take(checked);
	});

	/** A chosen or dropped file; it takes the place of one that is not taken yet. */
	function check(file: File): void {
		replaces = alt !== null || (replaces && file === undecided);
		waiting = null;
		replacing = null;
		undecided = file;
		void choice.check(file);
	}

	async function work<T>(job: () => Promise<T>): Promise<T> {
		busy = true;
		try {
			return await job();
		} finally {
			busy = false;
		}
	}

	async function take(checked: Checked): Promise<void> {
		undecided = null;
		await work(() => takeVideo(checked, replaces));
	}

	/** Once, also at a double tap: each answer would start a copy of its own. */
	function replace(): void {
		const checked = replacing;
		replacing = null;
		if (checked) void take(checked);
	}

	// The video in question can go while the question waits or is open. Then the new one needs no answer.
	$effect(() => {
		if (replacing && alt === null && ready && !busy) untrack(replace);
	});

	/** „Altes Video entfernen und noch einmal versuchen“. */
	async function retry(): Promise<void> {
		if (busy) return;
		removalFailed = false;
		try {
			removalFailed = !(await work(retryWithoutOld));
		} catch {
			removalFailed = true;
		}
	}

	/** „Noch einmal versuchen“, for a video that could not be saved though there is space. */
	async function again(): Promise<void> {
		if (!busy) await work(retryVideo);
	}

	$effect(() => {
		const file = waiting;
		if (file && ready && !busy) untrack(() => check(file));
	});

	/** `alt`: the name of the video on this device, as it is at this moment. */
	type Content = { frage: Checked; alt: string } | { note: VideoNote; alt?: string } | 'pruefung';
	const now = $derived.by<Content | null>(() => {
		if (replacing && alt !== null) return { frage: replacing, alt };
		if (choice.note) return { note: choice.note };
		if (choice.checking) return 'pruefung';
		const note = videoNote();
		return note && { note, alt: shownReport()?.video?.dateiname };
	});
	/** The sheet keeps its last words while it works and while it slides out. */
	let last: Content | null = null;
	const content = $derived((last = now ?? last));
	const asks = $derived(content !== null && content !== 'pruefung' && 'frage' in content);

	/** What answers a choice opens the sheet by itself. A video that is not saved has its band instead (spec 2, 11.1). */
	const calls = $derived((replacing !== null && alt !== null) || choice.note !== null || videoNote()?.art === 'dauer');
	/** What the open sheet says, and over which station. Out of sight held sideways, it says nothing new (spec 2, 6.4). */
	let seen: { said: Content | null; station: typeof frame.station } | null = null;
	$effect(() => {
		// A change of the page drops an opening that is on its way, so every arrival asks again.
		const { station } = frame;
		if (busy) return;
		if (sheets.has('video')) {
			seen = { said: layout.sideways ? (seen?.said ?? null) : now, station };
			// Nothing to say any more, also at the entry of a question that is gone.
			if (!now) closeSheet('video');
			return;
		}
		if (seen) {
			const { said, station: before } = seen;
			seen = null;
			removalFailed = false;
			// Who leaves the station has not answered, e.g. by a tap on the arrow as the sheet opens.
			if (before === station) untrack(() => dismiss(said));
		}
		// Held sideways nobody would see it, and Back would answer it. It opens as soon as the phone is upright.
		if (calls && !sheets.top && !navigating.to && !layout.sideways) void openSheet('video');
	});

	/** The user has closed the sheet: what it said is read, and a question is answered with no. Anything newer stays. */
	function dismiss(said: Content | null): void {
		// A check goes on; the header tells of it.
		if (!said || said === 'pruefung') return;
		if ('frage' in said) {
			if (said.frage !== replacing) return;
			replacing = null;
		} else if (said.note === choice.note) choice.clear();
		else return noteRead(said.note);
		undecided = null;
	}

	let picker: HTMLInputElement | undefined = $state();
	/** The ways out of spec 5.1 for a phone; the main pointer tells. */
	let handy = $state(false);
	/** Android gets the way through „Dateien“ for the video field (`videoAccept`). */
	let android = $state(false);
	frame.videowahl = {
		open: () => picker?.click(),
		get prueft() {
			return choice.checking;
		},
		get wartet() {
			return calls;
		}
	};
	onMount(() => {
		handy = matchMedia('(pointer: coarse)').matches;
		android = deviceKind(navigator.userAgent, navigator.maxTouchPoints, navigator.platform) === 'android';
		return registerDropTarget({
			// A report that shows and is not read-only takes a video. While another one is taken or removed, it waits (`waiting`).
			page: () => (!frame.report || frame.nurLesen ? 'andere' : alt === null ? 'station-ohne-video' : 'station-mit-video'),
			video: check
		});
	});

	function chosen(): void {
		const file = picker?.files?.[0];
		// The same file can be chosen again afterwards.
		if (picker) picker.value = '';
		if (file) check(file);
	}

	// Who leaves the report before the file is taken or refused finds it again on the return.
	onDestroy(() => {
		const file = waiting ?? undecided;
		if (file) waitVideo(frame.id, file);
		choice.clear();
	});
</script>

{#snippet answers()}
	<Button variant="leise" disabled={busy} onclick={() => closeSheet('video')}>Behalten</Button>
	<Button variant="weg" {busy} busyLabel="Wird ersetzt" onclick={replace}>Ersetzen</Button>
{/snippet}

<Sheet name="video" title={asks ? 'Video ersetzen?' : 'Video der Fahrt'} {busy} footer={asks ? answers : undefined}>
	{#if removalFailed}
		<Message art="fehler"><p>Das Video ließ sich gerade nicht entfernen. Versuche es noch einmal.</p></Message>
	{/if}
	{#if content === 'pruefung'}
		<p role="status">Video wird geprüft</p>
	{:else if content && 'frage' in content}
		<p class="muted">{content.alt} verschwindet von diesem Gerät, sobald das neue Video gespeichert ist. Die Standbilder bleiben.</p>
	{:else if content}
		<VideoMessages
			note={content.note}
			alt={content.alt}
			{handy}
			onchoose={() => picker?.click()}
			onfree={() => openSheet('speicher')}
			onaccept={() => choice.acceptLarge()}
			onretry={frame.nurLesen ? undefined : () => void retry()}
			onagain={frame.nurLesen ? undefined : () => void again()}
		/>
	{/if}
	<!-- In the sheet, because everything outside is inert while it is open. -->
	<input bind:this={picker} type="file" accept={videoAccept(android)} hidden onchange={chosen} />
</Sheet>

<style>
	p {
		margin: 0;
		overflow-wrap: anywhere;
	}
</style>
