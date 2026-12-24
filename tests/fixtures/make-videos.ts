// Generates the synthetic test videos for tests/e2e/video.spec.ts with ffmpeg (test patterns, no people).
// Run: bun tests/fixtures/make-videos.ts   (needs ffmpeg on PATH; the output is committed)
import { spawnSync } from 'node:child_process';
import { rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'tests/fixtures';

/** Small H.264 in MP4 without sound; every frame differs (testsrc2 has a moving pattern and a counter). */
const H264 = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-preset', 'veryslow', '-crf', '34', '-an'];
const CLEAN = ['-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart'];

function ffmpeg(args: string[]): void {
	const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
	if (run.status !== 0) throw new Error(`ffmpeg failed: ${args.join(' ')}`);
}

const pattern = (size: string, seconds: number, rate = 25) => ['-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=${rate}:duration=${seconds}`];

// Landscape, 960 x 540, 25 fps, 2 s.
ffmpeg([...pattern('960x540', 2), ...H264, ...CLEAN, join(DIR, 'quer-2s.mp4')]);

// Stored landscape 960 x 540 with a 90° display rotation: shown portrait, 540 x 960.
const tmp = join(DIR, 'hoch-2s.tmp.mp4');
ffmpeg([...pattern('960x540', 2), ...H264, ...CLEAN, tmp]);
ffmpeg(['-display_rotation', '90', '-i', tmp, '-c', 'copy', ...CLEAN, join(DIR, 'hoch-2s.mp4')]);
rmSync(tmp);

// Short video, 640 x 360, 1 s: for a report whose stills lie behind the end of the current video.
ffmpeg([...pattern('640x360', 1), ...H264, ...CLEAN, join(DIR, 'kurz-1s.mp4')]);

// 640 x 360 with 50 fps, 1 s: replaced by one of the others, a step has to get longer.
ffmpeg([...pattern('640x360', 1, 50), ...H264, ...CLEAN, join(DIR, 'schnell-1s.mp4')]);

// Sound only, 2 s sine: the browser plays it, but there is no picture.
ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:a', 'aac', '-b:a', '48k', ...CLEAN, join(DIR, 'ton.m4a')]);

for (const name of ['quer-2s.mp4', 'hoch-2s.mp4', 'kurz-1s.mp4', 'schnell-1s.mp4', 'ton.m4a']) {
	console.log(name, statSync(join(DIR, name)).size, 'bytes');
}
