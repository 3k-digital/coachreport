import { describe, expect, test } from 'bun:test';
import { finiteDuration, videoAccept } from './accept.ts';
import { canJumpTo } from './frame.ts';
import { canCapture } from './still.ts';

describe('still limits (spec 4.2, 5.5)', () => {
	test('the 51st still is blocked at input', () => {
		expect(canCapture({ amMerkmal: 0, imReport: 50, verborgen: 3 })).toEqual({ ok: false, grund: 'report-voll', verborgene: true });
	});
	test('a full report without hidden stills says so', () => {
		expect(canCapture({ amMerkmal: 1, imReport: 50, verborgen: 0 })).toEqual({ ok: false, grund: 'report-voll', verborgene: false });
	});
	test('a third still on one feature is blocked', () => {
		expect(canCapture({ amMerkmal: 2, imReport: 2, verborgen: 0 }).ok).toBe(false);
		expect(canCapture({ amMerkmal: 2, imReport: 2, verborgen: 0 })).toMatchObject({ grund: 'merkmal-voll' });
	});
	test('below both limits a still is allowed', () => {
		expect(canCapture({ amMerkmal: 1, imReport: 49, verborgen: 5 })).toEqual({ ok: true });
	});
});

describe('jump targets (spec 5.5)', () => {
	test('jump target behind the end of the current video', () => {
		expect(canJumpTo(1.6, 1.0)).toBe(false);
		expect(canJumpTo(1.4, 1.0)).toBe(true);
		expect(canJumpTo(1.5, 1.0)).toBe(true);
	});
});

type Listener = () => void;

/** A stand-in for a video element: only what finiteDuration touches. */
function fakeVideo(o: { duration: number; neverChanges?: boolean; afterSeek?: number; event?: 'durationchange' | 'seeked' }) {
	const listeners = new Map<string, Set<Listener>>();
	const seeks: number[] = [];
	const emit = (type: string) => listeners.get(type)?.forEach((l) => l());
	const video = {
		duration: o.duration,
		get currentTime() {
			return seeks.at(-1) ?? 0;
		},
		set currentTime(t: number) {
			seeks.push(t);
			if (o.neverChanges || seeks.length > 1) return;
			queueMicrotask(() => {
				if (o.afterSeek !== undefined) video.duration = o.afterSeek;
				emit(o.event ?? 'durationchange');
				if (o.event !== 'seeked') emit('seeked');
			});
		},
		addEventListener: (type: string, l: Listener) => {
			if (!listeners.has(type)) listeners.set(type, new Set());
			listeners.get(type)!.add(l);
		},
		removeEventListener: (type: string, l: Listener) => listeners.get(type)?.delete(l),
		listenerCount: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
		seeks
	};
	return video;
}

describe('finiteDuration (ticket 83)', () => {
	test('duration that stays undetermined gives null', async () => {
		expect(await finiteDuration(fakeVideo({ duration: Infinity, neverChanges: true }), 50)).toBeNull();
	});
	test('a finite duration is returned without seeking', async () => {
		const video = fakeVideo({ duration: 2.04 });
		expect(await finiteDuration(video, 50)).toBe(2.04);
		expect(video.seeks).toEqual([]);
	});
	test('an infinite duration is read again after a seek to the end', async () => {
		const video = fakeVideo({ duration: Infinity, afterSeek: 2 });
		expect(await finiteDuration(video, 50)).toBe(2);
		expect(video.seeks[0]).toBe(Number.MAX_SAFE_INTEGER);
		expect(video.seeks.at(-1)).toBe(0); // back where it was
		expect(video.listenerCount()).toBe(0);
	});
	test('a duration that is still infinite after the seek gives null', async () => {
		expect(await finiteDuration(fakeVideo({ duration: Infinity, event: 'seeked' }), 50)).toBeNull();
	});
	test('a duration above 24 hours is unusable, like an undetermined one (spec 8.6, 5.1)', async () => {
		expect(await finiteDuration(fakeVideo({ duration: 86_400 }), 50)).toBe(86_400);
		const long = fakeVideo({ duration: 86_401 });
		expect(await finiteDuration(long, 50)).toBeNull();
		expect(long.seeks).toEqual([]);
		expect(await finiteDuration(fakeVideo({ duration: Infinity, afterSeek: 90_000 }), 50)).toBeNull();
	});
	test('NaN and zero count as undetermined', async () => {
		expect(await finiteDuration(fakeVideo({ duration: NaN, neverChanges: true }), 20)).toBeNull();
		expect(await finiteDuration(fakeVideo({ duration: 0, afterSeek: 0, event: 'seeked' }), 20)).toBeNull();
	});
});

describe('video field accept (round B, Android photo picker)', () => {
	test('Android gets a non-media type so it offers Dateien instead of the photo picker', () => {
		expect(videoAccept(true)).toBe('video/*,.mp4,.mov,.m4v,.webm,.mts,.m2ts,application/octet-stream');
	});
	test('elsewhere the list stays video only, keeping the photo library on the iPhone', () => {
		expect(videoAccept(false)).toBe('video/*,.mp4,.mov,.m4v,.webm,.mts,.m2ts');
	});
});
