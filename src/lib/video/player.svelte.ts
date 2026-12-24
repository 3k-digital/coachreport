import { onMount, untrack } from 'svelte';
import type { KeyInput, VideoAction } from '#lib/app/keys.ts';
import { layout } from '#lib/app/layout.svelte.ts';
import type { ReportData, VideoInfo } from '#lib/format/types.ts';
import { current, shownReport, videoView } from '#lib/report/current.svelte.ts';
import { getVideo } from '#lib/storage/opfs.ts';
import { seekSeconds, stepFrame } from './frame.ts';

/** After this long an error of the same video is a new one, and it is tried again. */
const AGAIN_MS = 10_000;

const keyOf = (meta: VideoInfo) => `${meta.dateiname}|${meta.groesse}|${meta.dauer}`;

/** What `keyAction` and `isTextField` need to know about the element of an event. */
export function targetOf(el: EventTarget | null): KeyInput['target'] {
	const e = el instanceof HTMLElement ? el : null;
	return { tagName: e?.tagName ?? '', isContentEditable: e?.isContentEditable ?? false, role: e?.getAttribute('role'), type: e instanceof HTMLInputElement ? e.type : null };
}

/**
 * The one video of a report (spec 2, 6.2): its source, the player behind time bar, tools and keys, and the last
 * position. The frame of the stations creates it while it initialises and keeps it for all of them; the fields are
 * bound to the `<video>` of `Stage`.
 */
export class ReportPlayer {
	video = $state<HTMLVideoElement>();
	paused = $state(true);
	dauer = $state(0);
	breite = $state(0);
	hoehe = $state(0);
	slow = $state(false);
	/** Starts at the last position of the report (spec 4.2); the binding seeks a new player element there. */
	zeit = $state(0);

	readonly #id: string;
	/** Plays by itself as soon as it can, once. */
	#plays: boolean;
	#source = $state.raw<{ key: string; url: string; from: File | string } | null>(null);
	/**
	 * The stored file is not there (`weg`), or reading it failed otherwise and it may well be (`unklar`). The report shows
	 * „Video fehlt“, in the first case until the cleanup catches up.
	 */
	#unreadable = $state<'weg' | 'unklar' | null>(null);
	/** What the browser could not play, the chosen file or the name of the stored one. It is not tried again. */
	#broken = $state.raw<File | string | null>(null);
	/** Counts the tries to play a video again that had an error, and when the last one was. */
	#tries = $state(0);
	#triedAt = 0;
	#loads = 0;
	#started = false;
	#stepping = false;
	/** Where the video stood when a drag took it, and whether it played. */
	#held: { time: number; played: boolean } | null = null;
	/** The element that knows its video. When the frame goes, the binding of `video` is empty before the position is saved. */
	#ready: HTMLVideoElement | undefined;

	readonly #report = $derived.by<ReportData | null>(() => (current.id === this.#id ? shownReport() : null));
	readonly #view = $derived(videoView());
	/** The chosen file while its copy runs or after it failed (spec 5.2), else the name of the stored one. */
	readonly #from = $derived.by<File | string | null>(() => {
		const v = this.#view;
		return v.art === 'kopie' || v.art === 'sitzung' ? v.file : v.art === 'da' ? (current.stored?.videoVerweis ?? null) : null;
	});
	/** The video is here, but the browser does not play it. */
	readonly unspielbar = $derived(this.#from !== null && this.#from === this.#broken);
	/** The stored file could not be read, but nobody knows that it is gone: nothing replaces it unasked (ruling R40). */
	readonly unklar = $derived(this.#unreadable === 'unklar');
	/** Why the report shows no video, with the one it knows; null if it shows one, and while no report is open. */
	readonly ohne = $derived.by<{ grund: string; meta: VideoInfo | null } | null>(() => {
		const v = this.#view;
		if (!this.#report) return null;
		if (v.art === 'keins') return { grund: 'Kein Video', meta: null };
		if (v.art === 'fehlt') return { grund: v.entfernt ? 'Video entfernt' : 'Video fehlt', meta: v.meta };
		if (this.#unreadable) return { grund: 'Video fehlt', meta: v.meta };
		return this.unspielbar ? { grund: 'Video lässt sich nicht abspielen', meta: v.meta } : null;
	});
	/** The report has a video on this device, though it may still be on its way here. */
	readonly vorhanden = $derived(this.#report !== null && this.ohne === null);
	readonly src = $derived(this.#source?.url ?? null);
	readonly duration = $derived.by(() => (this.dauer > 0 && Number.isFinite(this.dauer) ? this.dauer : (this.#report?.video?.dauer ?? 0)));

	/** `plays`: the report has just come into being with this video (spec 2, 5.3). */
	constructor(id: string, plays: boolean) {
		this.#id = id;
		this.#plays = plays;

		$effect(() => {
			const v = this.#view;
			const from = this.#from;
			const broken = this.#broken;
			void this.#tries;
			const kennung = this.#report?.kennung;
			untrack(() => {
				if (v.art === 'keins' || v.art === 'fehlt' || !from || from === broken || !kennung) {
					this.#loads++;
					this.#unreadable = null;
					this.#setSource(null);
					return;
				}
				const key = keyOf(v.meta);
				// The same video keeps its player, also when its copy ends and it is read from disk from then on.
				if (this.#source?.key === key) return;
				const n = ++this.#loads;
				this.#unreadable = null;
				if (from instanceof File) {
					if ('vonVorn' in v && v.vonVorn) this.zeit = 0;
					this.#setSource({ key, url: URL.createObjectURL(from), from });
					return;
				}
				getVideo(kennung, from).then(
					(file) => {
						if (n !== this.#loads) return;
						if (file) this.#setSource({ key, url: URL.createObjectURL(file), from });
						else this.#unreadable = 'weg';
					},
					() => n === this.#loads && (this.#unreadable = 'unklar')
				);
			});
		});

		$effect(() => {
			const r = this.#report;
			if (r && !this.#started) {
				this.#started = true;
				this.zeit = r.videoposition;
			}
		});

		// Turning the phone, to either side, pauses the video where it stands (spec 2, 6.4), also one that a drag holds.
		let sideways = untrack(() => layout.sideways);
		$effect.pre(() => {
			if (layout.sideways === sideways) return;
			sideways = layout.sideways;
			this.#plays = false;
			if (this.#held) this.#held.played = false;
			untrack(() => this.video?.pause());
		});

		onMount(() => {
			const hidden = () => document.visibilityState === 'hidden' && this.#savePosition();
			document.addEventListener('visibilitychange', hidden);
			return () => {
				document.removeEventListener('visibilitychange', hidden);
				this.#savePosition();
				// A file still being read must not leave an object URL behind.
				this.#loads++;
				this.#setSource(null);
			};
		});
	}

	#setSource(next: { key: string; url: string; from: File | string } | null): void {
		if (this.#source && this.#source.url !== next?.url) URL.revokeObjectURL(this.#source.url);
		this.#source = next;
		// Another video starts paused, and its size is not known yet.
		this.#ready = undefined;
		this.#held = null;
		this.paused = true;
		this.breite = this.hoehe = 0;
	}

	/** The last position goes into the report when the video rests or the page hides (spec 4.2); never raises „geändert“. */
	#savePosition(): void {
		const session = current.session;
		if (!session || !this.#source || !this.#ready || session.report.kennung !== this.#id) return;
		const t = Math.round(this.#ready.currentTime * 10) / 10;
		if (Number.isFinite(t) && Math.abs(session.report.videoposition - t) >= 0.1) session.set((r) => ({ ...r, videoposition: t }));
	}

	/** The station without a video: it stops at its place (spec 2, 6.2). */
	rest(): void {
		this.#plays = false;
		this.letGo(true);
		this.video?.pause();
		this.#savePosition();
	}

	/** The element knows its video: it gets the chosen speed. */
	ready = (): void => {
		if (!this.video) return;
		this.#ready = this.video;
		this.#setSpeed(this.video);
		// A refusal leaves it paused.
		if (this.#plays) void this.video.play().catch(() => {});
		this.#plays = false;
	};

	/** The element cannot play its video. */
	failed = (event: Event): void => {
		const source = this.#source;
		// It may still tell so of a video that has gone.
		if (!source || (event.currentTarget as HTMLVideoElement).currentSrc !== source.url) return;
		// One error is not the end: a phone may take the player its video in the background. The file gets a new address and
		// goes on at the same place. The clock runs on while the phone sleeps, unlike `performance.now`.
		if (source.from === this.#from && Date.now() - this.#triedAt > AGAIN_MS) {
			this.#triedAt = Date.now();
			this.#setSource(null);
			this.#tries++;
			return;
		}
		// Once the copy is done, a chosen file that can no longer be read gives way to the stored one, at the same place.
		// Otherwise another video comes next, and that starts at 0.
		if (source.from === this.#from) this.zeit = 0;
		this.#broken = source.from;
		this.#setSource(null);
	};

	#setSpeed(element: HTMLVideoElement): void {
		element.defaultPlaybackRate = this.slow ? 0.5 : 1;
		element.playbackRate = this.slow ? 0.5 : 1;
	}

	togglePlay = (): void => {
		if (!this.video) return;
		if (this.video.paused) void this.video.play().catch(() => {});
		else this.video.pause();
	};

	step = async (dir: 1 | -1): Promise<void> => {
		if (!this.video || this.#stepping) return;
		this.#stepping = true;
		try {
			await stepFrame(this.video, dir);
		} finally {
			this.#stepping = false;
		}
	};

	seekBy(seconds: number): void {
		if (this.video) this.seekTo(this.video.currentTime + seconds, true);
	}

	seekTo = (seconds: number, start: boolean): void => {
		const { video } = this;
		if (!video) return;
		if (start) video.pause();
		// A finger beyond the end asks for the same place again and again, so does a key there. Chrome takes the second
		// time for the end of the loop and goes back to 0. Without a picture yet a jump to the same place brings it.
		const there = Math.abs(Math.min(Math.max(seconds, 0), video.duration) - video.currentTime) < 0.001;
		if (there && (video.seeking || video.readyState > HTMLMediaElement.HAVE_METADATA)) return;
		void seekSeconds(video, seconds);
	};

	/** A drag takes the video, which stands from now on (spec 2, 7.4). Gives back its place. */
	hold(): number {
		if (!this.video) return 0;
		const { currentTime: time, paused } = this.video;
		this.#held = { time, played: !paused };
		this.video.pause();
		return time;
	}

	/** The drag is over. Cancelled, the video goes back to its place and plays again if it did. */
	letGo(cancelled: boolean): void {
		const held = this.#held;
		this.#held = null;
		if (!cancelled || !held || !this.video) return;
		this.seekTo(held.time, false);
		if (held.played) void this.video.play().catch(() => {});
	}

	toggleSlow = (): void => {
		this.slow = !this.slow;
		if (this.video) this.#setSpeed(this.video);
	};

	/** A key of the video (spec 2, 7.5). The frame has the listener and decides whether the keys may act. */
	key(action: VideoAction): void {
		if (action === 'play') this.togglePlay();
		else if (action === 'frame-back') void this.step(-1);
		else if (action === 'frame-fwd') void this.step(1);
		else if (action === 'sec-back') this.seekBy(-1);
		else if (action === 'sec-fwd') this.seekBy(1);
		else this.toggleSlow();
	}
}
