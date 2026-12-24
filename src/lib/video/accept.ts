// Accepting a video (spec 5.1): only a frame the browser really shows counts, not readable metadata and
// not `canPlayType`. The check runs before the copy into storage.
import { LIMITS } from '#lib/format/limits.ts';
import { waitForFrame } from './frame.ts';

export type ProbeResult = { ok: true; dauer: number; breite: number; hoehe: number } | { ok: false; grund: 'kein-bild' | 'camcorder' };

const VIDEO_TYPES = 'video/*,.mp4,.mov,.m4v,.webm,.mts,.m2ts';

/**
 * The `accept` of the video field. With video types only, Chrome on Android opens the system photo picker,
 * whose files it often cannot read (NotReadableError, round B on Android 16 with Chrome 159). A non-media type
 * makes Android offer „Dateien“ instead, which hands over the real file. Elsewhere the list stays as it is: on
 * the iPhone it keeps the photo library in the menu.
 */
export function videoAccept(android: boolean): string {
	return android ? `${VIDEO_TYPES},application/octet-stream` : VIDEO_TYPES;
}

/** Camcorder files get their own way out in the rejection message (spec 5.1). */
const CAMCORDER = /\.(mts|m2ts)$/i;

/** What `finiteDuration` touches of a media element. */
export type DurationSource = {
	duration: number;
	currentTime: number;
	addEventListener(type: 'durationchange' | 'seeked', listener: () => void): void;
	removeEventListener(type: 'durationchange' | 'seeked', listener: () => void): void;
};

const known = (d: number) => Number.isFinite(d) && d > 0;
/** A report file takes at most 24 hours of video (spec 8.6); a longer duration counts as unusable. */
const usable = (d: number) => (d <= LIMITS.maxSekunden ? d : null);

/**
 * The duration if it is finite and above 0. Otherwise (ticket 83, e.g. a MediaRecorder WebM) it jumps
 * once to the end, reads again at `durationchange` or `seeked` and returns to where it was; `null` if
 * the duration stays undetermined or nothing happens within `timeoutMs`. A duration above 24 hours is
 * `null` as well: the video is then rejected like one without a usable duration (spec 5.1 message).
 */
export function finiteDuration(video: DurationSource, timeoutMs = 1500): Promise<number | null> {
	if (known(video.duration)) return Promise.resolve(usable(video.duration));
	const back = video.currentTime;
	return new Promise((resolve) => {
		const finish = (dauer: number | null) => {
			clearTimeout(timer);
			video.removeEventListener('durationchange', onChange);
			video.removeEventListener('seeked', onSeeked);
			video.currentTime = back;
			resolve(dauer);
		};
		const onChange = () => {
			if (known(video.duration)) finish(usable(video.duration));
		};
		const onSeeked = () => finish(known(video.duration) ? usable(video.duration) : null);
		const timer = setTimeout(() => finish(null), timeoutMs);
		video.addEventListener('durationchange', onChange);
		video.addEventListener('seeked', onSeeked);
		video.currentTime = Number.MAX_SAFE_INTEGER;
	});
}

/** Plays the hidden video and resolves `true` at its first shown frame; `false` on error, without a picture track, or after `timeoutMs`. */
function showsFrame(video: HTMLVideoElement, src: string, timeoutMs: number): Promise<boolean> {
	return new Promise((resolve) => {
		waitForFrame(video, timeoutMs).then(resolve); // registered before playback starts (round A)
		video.addEventListener('error', () => resolve(false), { once: true });
		// Sound only: no picture size, so no frame will come.
		video.addEventListener('loadedmetadata', () => video.videoWidth === 0 && resolve(false), { once: true });
		video.src = src;
		// Should even muted autoplay be refused, a jump to the start brings the first frame. Only then:
		// the pause after the first frame can reject `play()` with AbortError, and a jump at that moment
		// would cut across the jump to the end in `finiteDuration`.
		video.play().catch((error: unknown) => {
			if (error instanceof DOMException && error.name === 'NotAllowedError') video.currentTime = 0;
		});
	});
}

/**
 * Plays the file muted in a hidden `<video>` and accepts it once a frame is shown (spec 5.1). The
 * duration comes from `finiteDuration`. `.mts`/`.m2ts` without a picture give `'camcorder'`. The limit is long
 * enough for a slow phone (ruling R50); a file the browser cannot play answers at once. `signal` ends the check:
 * the hidden `<video>` goes at once and leaves the decoder to the next one, and the answer means nothing any more.
 */
export async function probeVideo(file: File, signal?: AbortSignal, timeoutMs = 8000): Promise<ProbeResult> {
	const video = document.createElement('video');
	video.muted = true;
	video.playsInline = true;
	video.preload = 'auto';
	video.setAttribute('aria-hidden', 'true');
	// In the layout but invisible: some browsers decode no frames for a video outside the page.
	video.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
	document.body.append(video);
	const url = URL.createObjectURL(file);
	const remove = () => {
		video.pause();
		video.removeAttribute('src');
		video.load();
		video.remove();
		URL.revokeObjectURL(url);
	};
	signal?.addEventListener('abort', remove, { once: true });
	try {
		if (!(await showsFrame(video, url, timeoutMs))) return { ok: false, grund: CAMCORDER.test(file.name) ? 'camcorder' : 'kein-bild' };
		video.pause();
		const breite = video.videoWidth;
		const hoehe = video.videoHeight;
		const dauer = await finiteDuration(video);
		if (dauer === null) return { ok: false, grund: 'kein-bild' };
		return { ok: true, dauer, breite, hoehe };
	} finally {
		signal?.removeEventListener('abort', remove);
		remove();
	}
}
