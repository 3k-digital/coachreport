import { expect, test } from 'bun:test';
import { frameReady, measureFrameDuration, seekSeconds } from './frame.ts';

/**
 * A video as Chromium behaves (logged with task 12b): during a jump `readyState` is 1, the frame of the jump
 * may be presented before or after its end, and a second jump to the same place may bring none.
 */
class FakeVideo extends EventTarget {
	readyState = 4;
	seeking = false;
	paused = true;
	duration = 2;
	jumps = 0;
	#time = 0;
	#onScreen: number | null = null;
	#frames = 0;
	#waiting = new Map<number, VideoFrameRequestCallback>();
	#handle = 0;

	get currentTime() {
		return this.#time;
	}
	set currentTime(to: number) {
		this.#time = to;
		this.jumps++;
		this.seeking = true;
		this.readyState = 1;
		queueMicrotask(() => this.dispatchEvent(new Event('seeking')));
	}
	requestVideoFrameCallback(callback: VideoFrameRequestCallback) {
		this.#waiting.set(++this.#handle, callback);
		return this.#handle;
	}
	cancelVideoFrameCallback(handle: number) {
		this.#waiting.delete(handle);
	}
	/** Presents the frame of the last jump, unless it is on screen already; `again`: also then. */
	present(at = this.#time, again = false) {
		if (at === this.#onScreen && !again) return;
		this.#onScreen = at;
		const waiting = [...this.#waiting.values()];
		this.#waiting.clear();
		const meta = { mediaTime: at, presentedFrames: ++this.#frames } as VideoFrameCallbackMetadata;
		for (const callback of waiting) callback(performance.now(), meta);
	}
	endJump() {
		this.seeking = false;
		this.readyState = 4;
		this.dispatchEvent(new Event('seeked'));
	}
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function tracked(): { fake: FakeVideo; video: HTMLVideoElement } {
	const fake = new FakeVideo();
	const video = fake as unknown as HTMLVideoElement;
	measureFrameDuration(video);
	fake.present();
	return { fake, video };
}

/** Whether `ready` has resolved by now, and with what. */
function follow(ready: Promise<boolean>): { value: boolean | null } {
	const state: { value: boolean | null } = { value: null };
	void ready.then((value) => (state.value = value));
	return state;
}

test('during a jump whose frame is on screen already, the picture is ready with the end of the jump', async () => {
	const { fake, video } = tracked();
	void seekSeconds(video, 1);
	await wait(1);
	fake.present();

	const ready = frameReady(video);
	await wait(20);
	fake.present();
	fake.endJump();
	expect(await ready).toBe(true);
	expect(fake.jumps).toBe(1);
});

test('during a jump whose frame is still to come, only that frame makes the picture ready, not the end of the jump', async () => {
	const { fake, video } = tracked();
	void seekSeconds(video, 1);
	await wait(1);

	const ready = follow(frameReady(video));
	fake.endJump();
	await wait(150);
	expect(ready.value).toBeNull();
	fake.present();
	await wait(1);
	expect(ready.value).toBe(true);
	expect(fake.jumps).toBe(1);
});

test('a jump set directly is waited for, although its start is not known yet', async () => {
	const { fake, video } = tracked();
	video.currentTime = 1;

	const ready = follow(frameReady(video));
	await wait(1);
	fake.endJump();
	await wait(150);
	expect(ready.value).toBeNull();
	fake.present();
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a jump that starts while the end of the one before settles is waited for, too', async () => {
	const { fake, video } = tracked();
	void seekSeconds(video, 1);
	await wait(1);
	fake.present();

	const ready = follow(frameReady(video));
	fake.endJump();
	void seekSeconds(video, 1.5);
	await wait(150);
	expect(ready.value).toBeNull();
	fake.present();
	await wait(1);
	expect(ready.value).toBe(true);
});

/** Quick jumps, as a drag over the time bar makes them; the frame of none of them has come yet. */
function drag(video: HTMLVideoElement, ...places: number[]): void {
	for (const place of places) void seekSeconds(video, place);
}

// 300 ms after `seeked` is the latest frame the phone showed (ticket 26).
test.each([5, 120, 300])('after quick jumps only the frame of the last one makes the picture ready, %i ms after its end', async (late) => {
	const { fake, video } = tracked();
	drag(video, 1.5, 1);
	await wait(1);

	const ready = follow(frameReady(video));
	fake.present(1.5);
	await wait(5);
	fake.endJump();
	await wait(late);
	expect(ready.value).toBeNull();
	fake.present(1);
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a still asked for once the frame of an earlier jump has come waits for the right one, too', async () => {
	const { fake, video } = tracked();
	drag(video, 1, 1.5);
	await wait(1);
	fake.present(1);

	const ready = follow(frameReady(video));
	fake.endJump();
	await wait(120);
	expect(ready.value).toBeNull();
	fake.present(1.5);
	await wait(1);
	expect(ready.value).toBe(true);
});

test.each([
	['forward', 1.02, 1.06, 1, 1.04],
	['back', 1.06, 1.02, 1.04, 1]
])('a slow drag %s: the frame beside the right one does not count', async (_way, first, last, beside, right) => {
	const { fake, video } = tracked();
	drag(video, first, last);
	await wait(1);

	const ready = follow(frameReady(video));
	fake.present(beside);
	fake.endJump();
	await wait(120);
	expect(ready.value).toBeNull();
	fake.present(right);
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a frame the video still played when the jump began does not count', async () => {
	const { fake, video } = tracked();
	fake.paused = false;
	fake.present(0.04);
	fake.paused = true;
	drag(video, 1);
	await wait(1);

	const ready = follow(frameReady(video));
	fake.present(0.08);
	fake.endJump();
	await wait(120);
	expect(ready.value).toBeNull();
	fake.present(1);
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a frame that stands for half a second is ready at once after one jump', async () => {
	const { fake, video } = tracked();
	drag(video, 1.4);
	await wait(1);

	const ready = follow(frameReady(video));
	fake.present(1);
	fake.endJump();
	await wait(1);
	expect(ready.value).toBe(true);
});

test.each([
	['a frame that stands for half a second', 1],
	['a browser that gives its frames another time', 1.9]
])('after quick jumps, %s: the last frame counts once no other one follows', async (_what, mediaTime) => {
	const { fake, video } = tracked();
	drag(video, 0.3, 1.4);
	await wait(1);

	const ready = frameReady(video);
	fake.present(mediaTime);
	fake.endJump();
	expect(await ready).toBe(true);
	// It stays so: the next still does not wait.
	const next = follow(frameReady(video));
	await wait(1);
	expect(next.value).toBe(true);
});

test('the last frame counts without a still waiting for it, too', async () => {
	const { fake, video } = tracked();
	drag(video, 0.3, 1.4);
	await wait(1);
	fake.present(1);
	fake.endJump();
	await wait(700);

	const ready = follow(frameReady(video));
	await wait(1);
	expect(ready.value).toBe(true);
});

test('at the end of the video a second jump there brings no frame, and the picture is ready', async () => {
	const { fake, video } = tracked();
	drag(video, 2);
	await wait(1);
	fake.present(1.96);
	fake.endJump();
	drag(video, 2.5);
	await wait(1);
	fake.endJump();

	const ready = follow(frameReady(video));
	await wait(1);
	expect(ready.value).toBe(true);
});

test('two quick jumps to the same place and one more there: the picture stays ready', async () => {
	const { fake, video } = tracked();
	drag(video, 1, 1);
	await wait(1);
	fake.present();
	fake.endJump();
	drag(video, 1);
	await wait(1);
	fake.endJump();

	const ready = follow(frameReady(video));
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a frame two jumps share comes twice: the second time it does not count for the jump after them', async () => {
	const { fake, video } = tracked();
	drag(video, 1.03, 1.01);
	await wait(1);
	fake.present(1);
	drag(video, 1.5);

	const ready = follow(frameReady(video));
	fake.present(1, true);
	fake.endJump();
	await wait(120);
	expect(ready.value).toBeNull();
	fake.present(1.5);
	await wait(1);
	expect(ready.value).toBe(true);
});

test('a jump whose frame never comes gives no picture', async () => {
	const { fake, video } = tracked();
	drag(video, 1);
	await wait(1);
	fake.present();
	fake.endJump();
	drag(video, 1.5);
	await wait(1);
	fake.endJump();
	expect(await frameReady(video)).toBe(false);
});
