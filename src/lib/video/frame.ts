// Frame step, jumps and the wait for a shown frame (spec 5.4, 5.5), without a library.
//
// Success signal is a newly presented frame (`requestVideoFrameCallback`), never `seeked` alone: on the
// iPhone in round A the frame after `seeked` was often still the old one. The callback is registered
// before `currentTime` changes, so a frame that arrives quickly is not missed. Every wait is bounded.

/** Frame duration until a measurement exists (spec 5.4). */
const DEFAULT_FRAME = 1 / 30;
/** Default bound for the wait after a jump (spec 5.5). */
const FRAME_TIMEOUT_MS = 1500;
/** Fallback without `requestVideoFrameCallback`: settle time after `seeked`/`timeupdate`. */
const SETTLE_MS = 100;
/**
 * How long nothing may follow a frame that may be the one of an earlier jump, until it counts nevertheless. Longer
 * than the phone took to show the frame of a jump after `seeked`: up to 300 ms.
 */
const QUIET_MS = 500;
/** Timestamp differences below this are rounding noise, not a frame. */
const MIN_DELTA = 0.002;
/** Seconds between a frame and `currentTime` that need no second look, even after several jumps. */
const NEAR = 0.1;
/** `HTMLMediaElement.HAVE_CURRENT_DATA`: below it no frame can be shown. */
const HAVE_CURRENT_DATA = 2;

type Shown = { mediaTime: number; presentedFrames: number };
/** What is known of the video in the element; all but `frame` and `shown` reliable only while `running`. */
type Known = {
	frame: number | null;
	shown: Shown | null;
	/** A jump began and its frame was not presented yet. */
	stale: boolean;
	/** Jumps of `seekTo` whose `seeking` event has not come yet; they told `jumpBegins` themselves. */
	ownSeeks: number;
	/** Where the video stands, or where the last jump goes. */
	at: number;
	/** The video stands still, the frame of `at` is on screen, and no other one is on its way. */
	rests: boolean;
	/** Places left by a jump while their frame may have been on its way; it may still come. */
	left: number[];
	/** A frame came during `stale` that may belong to one of `left`; it counts after `QUIET_MS`. */
	doubtful: boolean;
};
type Tracker = Known & { running: boolean; quiet?: ReturnType<typeof setTimeout>; waiting: Set<() => void> };

const nothingKnown = (): Known => ({ frame: null, shown: null, stale: false, ownSeeks: 0, at: 0, rests: false, left: [], doubtful: false });
const trackers = new WeakMap<HTMLVideoElement, Tracker>();

function tracker(video: HTMLVideoElement): Tracker {
	let t = trackers.get(video);
	if (!t) trackers.set(video, (t = { ...nothingKnown(), running: false, waiting: new Set() }));
	return t;
}

function hasFrameCallback(video: HTMLVideoElement): boolean {
	return typeof video.requestVideoFrameCallback === 'function';
}

/** Notes a presented frame; while playing, consecutive frames also feed the frame-duration measurement. */
function note(video: HTMLVideoElement, meta: VideoFrameCallbackMetadata): void {
	const t = tracker(video);
	const prev = t.shown;
	if (prev && !video.paused && !video.seeking && meta.presentedFrames === prev.presentedFrames + 1) {
		const delta = meta.mediaTime - prev.mediaTime;
		// The shortest gap wins: a frame the display skipped makes a gap of two frames, never a shorter one.
		if (delta > MIN_DELTA && delta < 1 && (t.frame === null || delta < t.frame)) t.frame = delta;
	}
	t.shown = { mediaTime: meta.mediaTime, presentedFrames: meta.presentedFrames };
}

/**
 * A jump to the place whose frame is on screen changes nothing there, and Chromium presents no frame for it. Only at the
 * very end of a video with `loop` a second one leads back to the start; that jump comes with a `seeking` event of its own.
 */
const goesNowhere = (t: Tracker, from: number, to: number) => t.shown !== null && !t.stale && Math.abs(to - from) < 1e-4;

/** From the start of a jump until its frame is presented, the picture on screen is the old one. */
function jumpBegins(t: Tracker, from: number, to: number): void {
	if (goesNowhere(t, from, to)) return;
	clearTimeout(t.quiet);
	if (!t.rests) t.left.push(from);
	Object.assign(t, { stale: true, at: to, rests: false, doubtful: false });
}

/**
 * Whether the frame may be the one of a place the video has left: a browser presents the frame of an earlier jump, or
 * one it was still playing, even after the next jump began. Without such a place every frame belongs to `currentTime`,
 * however long it stands.
 */
function mayBeOlder(video: HTMLVideoElement, t: Tracker, mediaTime: number): boolean {
	if (!t.left.length || (!video.paused && !video.seeking)) return false;
	const now = video.currentTime;
	return mediaTime > now + MIN_DELTA || now - mediaTime > NEAR || t.left.some((place) => mediaTime <= place && place < now);
}

/** The frame on screen is the one of `currentTime`. */
function arrived(video: HTMLVideoElement, t: Tracker): void {
	clearTimeout(t.quiet);
	// It may have come for an earlier jump into the same frame; then the last jump can bring it once more.
	const again = video.seeking && t.left.length > 0;
	Object.assign(t, { stale: false, at: video.currentTime, rests: video.paused && !again, left: [], doubtful: false });
	const waiting = [...t.waiting];
	t.waiting.clear();
	for (const done of waiting) done();
}

/**
 * A doubtful frame counts once the jump has ended and nothing followed for `QUIET_MS`. Otherwise a frame that stands
 * long, or a browser that gives its frames another time, would leave the video without a still for good.
 */
function waitForQuiet(video: HTMLVideoElement, t: Tracker): void {
	clearTimeout(t.quiet);
	if (t.doubtful && !video.seeking) t.quiet = setTimeout(() => arrived(video, t), QUIET_MS);
}

/**
 * Duration of one frame in seconds, measured from the `mediaTime` of consecutive frames while the video
 * plays (spec 5.4); 1/30 s until then. The first call starts the measurement and the stale-frame
 * tracking for `frameReady`, so the player calls it once when the video is mounted.
 */
export function measureFrameDuration(video: HTMLVideoElement): number {
	const t = tracker(video);
	if (!t.running && hasFrameCallback(video)) {
		t.running = true;
		t.at = video.currentTime;
		// Under load the frame of a jump can be presented before its `seeking` event; for the jumps of `seekTo` the
		// event then must not mark the picture stale again, or `frameReady` waits for a frame that never comes.
		video.addEventListener('seeking', () => {
			if (t.ownSeeks > 0) t.ownSeeks--;
			else jumpBegins(t, t.at, video.currentTime);
		});
		video.addEventListener('seeked', () => waitForQuiet(video, t));
		video.addEventListener('play', () => (t.rests = false));
		// Another file in the same element: nothing known of the old one counts, and its open jumps end without an event.
		video.addEventListener('emptied', () => {
			clearTimeout(t.quiet);
			Object.assign(t, nothingKnown());
		});
		const onFrame = (_now: number, meta: VideoFrameCallbackMetadata) => {
			note(video, meta);
			if (mayBeOlder(video, t, meta.mediaTime)) {
				t.doubtful = true;
				waitForQuiet(video, t);
			} else arrived(video, t);
			video.requestVideoFrameCallback(onFrame);
		};
		video.requestVideoFrameCallback(onFrame);
	}
	return t.frame ?? DEFAULT_FRAME;
}

/** Calls `done` after two animation frames, at most 100 ms (a hidden page has none). */
function settle(done: () => void): void {
	const settled = setTimeout(done, SETTLE_MS);
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			clearTimeout(settled);
			done();
		})
	);
}

/**
 * Resolves `true` when the next frame is presented, `false` after `timeoutMs`. Call it before changing
 * `currentTime` or starting playback. With frame tracking running, a frame that may belong to an earlier jump does
 * not count (`mayBeOlder`). Without `requestVideoFrameCallback` it falls back to `seeked` or `timeupdate` plus a
 * short settle time (two animation frames, at most 100 ms).
 */
export function waitForFrame(video: HTMLVideoElement, timeoutMs = FRAME_TIMEOUT_MS): Promise<boolean> {
	return new Promise((resolve) => {
		let stop = () => {};
		const timer = setTimeout(() => {
			stop();
			resolve(false);
		}, timeoutMs);
		const done = () => {
			clearTimeout(timer);
			resolve(true);
		};
		const t = tracker(video);
		if (t.running) {
			t.waiting.add(done);
			stop = () => t.waiting.delete(done);
			return;
		}
		if (hasFrameCallback(video)) {
			const handle = video.requestVideoFrameCallback((_now, meta) => {
				note(video, meta);
				done();
			});
			stop = () => video.cancelVideoFrameCallback(handle);
			return;
		}
		const onEvent = () => {
			stop();
			settle(done);
		};
		stop = () => {
			video.removeEventListener('seeked', onEvent);
			video.removeEventListener('timeupdate', onEvent);
		};
		video.addEventListener('seeked', onEvent);
		video.addEventListener('timeupdate', onEvent);
	});
}

/**
 * During a jump whose frame is on screen already: `true` with the end of the jump and a short settle time, for
 * nothing presents that frame again. If another jump begins meanwhile, its frame decides.
 */
function jumpEnd(video: HTMLVideoElement, t: Tracker): Promise<boolean> {
	return new Promise((resolve) => {
		const onSeeked = () => settle(() => !t.stale && !video.seeking && finish(true));
		const finish = (ready: boolean) => {
			video.removeEventListener('seeked', onSeeked);
			resolve(ready);
		};
		video.addEventListener('seeked', onSeeked);
		void waitForFrame(video).then(finish);
	});
}

/** Sets `currentTime` and waits for the frame from there; the wait is registered first. */
function seekTo(video: HTMLVideoElement, target: number): Promise<boolean> {
	const t = tracker(video);
	const from = video.currentTime;
	const frame = t.running && goesNowhere(t, from, target) ? jumpEnd(video, t) : waitForFrame(video);
	if (t.running) {
		// Told here, before the jump, so a frame presented ahead of the `seeking` event counts.
		jumpBegins(t, from, target);
		t.ownSeeks++;
	}
	video.currentTime = target;
	return frame;
}

function end(video: HTMLVideoElement): number {
	return Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Infinity;
}

/** Jumps to `s` seconds (clamped to the video) and resolves `true` once the frame there is shown. */
export function seekSeconds(video: HTMLVideoElement, s: number): Promise<boolean> {
	return seekTo(video, Math.min(Math.max(s, 0), end(video)));
}

/**
 * Pauses and moves one frame forward or back by the measured frame duration. When the shown frame's
 * timestamp is known, the target is the middle of the neighbouring frame, so rounding cannot land on the
 * frame border. `false` at the first or last frame or when no new frame came in time.
 */
export function stepFrame(video: HTMLVideoElement, dir: 1 | -1): Promise<boolean> {
	if (!video.paused) video.pause();
	const frame = measureFrameDuration(video);
	const shown = tracker(video).shown;
	const known = shown !== null && Math.abs(shown.mediaTime - video.currentTime) <= frame ? shown.mediaTime : null;
	const next = (known ?? video.currentTime) + dir * frame;
	if (next < -1e-6 || next >= end(video)) return Promise.resolve(false);
	return seekTo(video, known === null ? next : Math.min(next + frame / 2, end(video)));
}

/**
 * Resolves `true` once the frame at `currentTime` is on screen (spec 5.5). Before the first play
 * (`readyState` 1) a jump to the same spot brings it. During a jump it waits for the newly presented
 * frame, not for `seeked`. With frame tracking running (`measureFrameDuration`), a paused video whose
 * jump has ended (`seeked`) but whose frame was not presented yet also waits for it, the iPhone case
 * from round A. `false` when no frame came in time.
 */
export async function frameReady(video: HTMLVideoElement): Promise<boolean> {
	const t = trackers.get(video);
	// Before `readyState`: Chromium reports 1 during a jump, too, and a second jump to the frame on screen may bring none.
	if (video.seeking && t?.running) return t.stale ? waitForFrame(video) : jumpEnd(video, t);
	if (video.readyState < HAVE_CURRENT_DATA) return seekSeconds(video, video.currentTime);
	if (video.seeking) return waitForFrame(video);
	if (video.paused && t?.running && t.stale) return waitForFrame(video);
	return true;
}

/** A tap on a still jumps only if its time lies within the current video, with half a second leeway (spec 5.5). */
export function canJumpTo(zeit: number, dauer: number): boolean {
	return zeit <= dauer + 0.5;
}
