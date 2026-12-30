import { describe, expect, test } from 'bun:test';
import { lage, zwischen, type Lage, type LageInput, type Rect, type Stellung } from './lage.ts';

const PHONES = [[360, 680], [390, 732], [320, 568]] as const;
const RATIOS = { hoch: 9 / 16, quer: 16 / 9, quadrat: 1, breit: 21 / 9 };
const HOCH = { video: 'hoch', ratio: RATIOS.hoch } as const;
const OHNE = { video: 'ohne', ratio: 0 } as const;
const VIDEOS = [HOCH, { video: 'quer', ratio: RATIOS.quer }, { video: 'quer', ratio: RATIOS.quadrat }, { video: 'quer', ratio: RATIOS.breit }, OHNE] as const;
const STATIONS = ['fahrt', 'bewerten', 'fazit', 'teilen'] as const;
const TASTATUR = 300;
const NO_RAND = { rechts: 0, unten: 0, links: 0 };

type Over = Partial<Omit<LageInput, 'anordnung' | 'volleHoehe' | 'tastatur'>>;
/** Bewerten with a video of 16:9 in the size of `base`, without a keyboard. */
const input = (base: Pick<LageInput, 'anordnung' | 'breite' | 'hoehe' | 'kopf'>, over: Over): LageInput => {
	const e = { station: 'bewerten', haelfte: 1, video: 'quer', ratio: RATIOS.quer, tastatur: false, schrift: 1, titelzeile: 40, rand: NO_RAND, ...base, ...over } as const;
	return { ...e, volleHoehe: e.hoehe };
};
const phone = (over: Over = {}) => input({ anordnung: 'handy', breite: 360, hoehe: 680, kopf: 44 }, over);
const sideways = (over: Over = {}) => input({ anordnung: 'quer', breite: 680, hoehe: 360, kopf: 0 }, over);
const pc = (over: Over = {}) => input({ anordnung: 'pc', breite: 1280, hoehe: 720, kopf: 48 }, over);
/** The same window while a keyboard covers its lower part. */
const writing = (e: LageInput): LageInput => ({ ...e, tastatur: true, hoehe: e.hoehe - TASTATUR });

const stage = (e: LageInput, s: Stellung) => s.blatt - e.kopf;
const videoRect = (l: Lage, s: Stellung): Rect | null =>
	s.video && { x: s.video.x, y: s.video.y, b: l.mass.b * s.video.k, h: l.mass.h * s.video.k };

describe('the phone held upright', () => {
	test('360 × 680, upright video: at least 285 px wide, bars at most 164 px (spec 1)', () => {
		const l = lage(phone(HOCH));
		expect(l.mass.b * l.klein.video!.k).toBeGreaterThanOrEqual(285);
		expect(44 + l.zeit!.h + l.titel.h + l.werkzeug!.h).toBeLessThanOrEqual(164);
		expect(l.klein.ampel!.b).toBeGreaterThanOrEqual(64);
		expect(l.klein.ampel!.b).toBeLessThanOrEqual(78);
	});

	test('the upright video stands at the left between header and time bar, 290 × 516 at 360 × 680 (spec 6.3)', () => {
		const l = lage(phone(HOCH));
		expect(videoRect(l, l.klein)).toEqual({ x: 0, y: 44, b: 290.25, h: 516 });
		expect(l.klein.blatt).toBe(560);
		// A small phone leaves more than 78 px beside the video; it stays at the left all the same.
		const small = lage(phone({ breite: 320, hoehe: 568, ...HOCH }));
		expect(small.klein.ampel!.x - videoRect(small, small.klein)!.b).toBeGreaterThan(20);
		expect(small.klein.video!.x).toBe(0);
	});

	test('on a tall phone the upright video keeps 64 px free beside it and stands on the time bar', () => {
		const l = lage(phone({ hoehe: 800, ...HOCH }));
		const { y, b, h } = videoRect(l, l.klein)!;
		expect(l.klein.video!.k).toBe(1);
		expect(b).toBeCloseTo(296);
		expect(y).toBeGreaterThan(100);
		expect(y + h).toBeCloseTo(l.klein.blatt);
		expect(l.klein.ampel!.b).toBeCloseTo(64);
	});

	test('the traffic light beside an upright video: fields of 44 to 50 px, 4 px above the time bar', () => {
		for (const [breite, hoehe] of PHONES) {
			const l = lage(phone({ breite, hoehe, ...HOCH }));
			expect(l.ampelForm).toBe('spalte');
			for (const s of [l.klein, l.gross]) {
				const { x, y, b, h } = s.ampel!;
				expect(x + b).toBe(breite);
				expect(y + h).toBe(s.blatt - 4);
				expect(Number.isInteger(h / 4)).toBe(true);
				expect(h / 4).toBeGreaterThanOrEqual(44);
				expect(h / 4).toBeLessThanOrEqual(50);
			}
		}
		const l = lage(phone(HOCH));
		expect(l.klein.ampel).toEqual({ x: 290.25, y: 356, b: 69.75, h: 200 });
		expect(l.gross.ampel!.y).toBe(85);
		// Between the limits the column fills the lower half of the screen above the bars: 187 and 188 px of room.
		expect([622, 624].map((hoehe) => lage(phone({ hoehe, ...HOCH })).klein.ampel!.h)).toEqual([4 * 46, 4 * 47]);
	});

	test('any other video: a rail of 60 px right above the tool bar, and one size of the sheet', () => {
		for (const v of VIDEOS.filter((v) => v.video !== 'hoch')) {
			const l = lage(phone(v));
			expect(l.ampelForm).toBe('reihe');
			expect(l.gross.ampel).toEqual({ x: 0, y: l.werkzeug!.y - 60, b: 360, h: 60 });
			expect(l.koerper.y + l.koerper.h).toBeCloseTo(l.gross.ampel!.y);
			expect(l.zweiGroessen).toBe(false);
			expect(l.klein).toEqual(l.gross);
		}
	});

	test('a video filmed sideways fills the width, a square one takes 42 % of the height and stands centred', () => {
		expect(lage(phone()).mass).toEqual({ b: 360, h: 202.5 });
		const l = lage(phone({ ratio: 1 }));
		expect(l.mass.h).toBeCloseTo(0.42 * 680);
		expect(l.gross.video!.x).toBeCloseTo((360 - 0.42 * 680) / 2);
	});

	test('the large sheet leaves 36 % of the height, at least 188 px', () => {
		const left = (hoehe: number) => {
			const e = phone({ hoehe, ...HOCH });
			expect(lage(e).zweiGroessen).toBe(true);
			return stage(e, lage(e).gross);
		};
		expect([680, 732, 500].map(left)).toEqual([245, 264, 188]);
	});

	test('above the large sheet the video stands in the middle of the width beside the traffic light', () => {
		const l = lage(phone(HOCH));
		const { x, b } = videoRect(l, l.gross)!;
		expect(x).toBeGreaterThan(0);
		expect(x).toBeCloseTo(l.gross.ampel!.x - (x + b));
	});

	test('between the two sizes video, sheet and traffic light move together', () => {
		const l = lage(phone(HOCH));
		expect(zwischen(l, 0)).toEqual(l.klein);
		expect(zwischen(l, 1)).toEqual(l.gross);
		const s = zwischen(l, 0.5);
		expect(s.blatt).toBeCloseTo((l.klein.blatt + l.gross.blatt) / 2);
		expect(s.video!.k).toBeCloseTo((l.klein.video!.k + l.gross.video!.k) / 2);
		expect(s.video!.y + l.mass.h * s.video!.k).toBeCloseTo(s.blatt);
		expect(s.ampel!.y + s.ampel!.h).toBeCloseTo(s.blatt - 4);
		expect(s.ampel!.h).toBe(l.klein.ampel!.h);
	});

	test('Fahrt and Fazit: at most 27 % of the height, 36 % at the overall impression (spec 6.2)', () => {
		for (const v of [HOCH, { video: 'quer', ratio: 1 }] as const) {
			for (const [station, haelfte, height] of [['fahrt', 1, 184], ['fahrt', 2, 245], ['fazit', 1, 184], ['fazit', 2, 184]] as const) {
				const l = lage(phone({ ...v, station, haelfte }));
				const { x, b, h } = videoRect(l, l.gross)!;
				expect(h).toBeCloseTo(height);
				expect(x).toBeCloseTo((360 - b) / 2);
				expect(l.gross.ampel).toBeNull();
			}
		}
		// A flat video does not grow beyond its size while rating.
		const flat = lage(phone({ station: 'fahrt', haelfte: 2 }));
		expect(videoRect(flat, flat.gross)!.h).toBe(202.5);
	});

	test('Teilen: 36 % for the preview, no video, no time bar, a tool bar of 64 px', () => {
		for (const v of VIDEOS) {
			const e = phone({ ...v, station: 'teilen' });
			const l = lage(e);
			expect(stage(e, l.gross)).toBe(245);
			expect([l.gross.video, l.zeit, l.gross.ampel]).toEqual([null, null, null]);
			expect(l.werkzeug).toEqual({ x: 0, y: 616, b: 360, h: 64 });
		}
		const safe = lage(phone({ station: 'teilen', rand: { rechts: 0, unten: 34, links: 0 } }));
		expect(safe.werkzeug).toEqual({ x: 0, y: 582, b: 360, h: 98 });
	});

	test('without a video: 60 px in Bewerten, no time bar; nothing elsewhere', () => {
		const height = (e: LageInput) => {
			const l = lage(e);
			expect([l.zeit, l.gross.video]).toEqual([null, null]);
			return stage(e, l.gross);
		};
		expect(height(phone(OHNE))).toBe(60);
		expect(height(writing(phone(OHNE)))).toBe(0);
		for (const station of ['fahrt', 'fazit'] as const) {
			for (const haelfte of [1, 2] as const) expect(height(phone({ ...OHNE, station, haelfte }))).toBe(0);
		}
	});

	test('with larger type the title line, the main button of Teilen and the sentence without a video take what they need', () => {
		const gross = { schrift: 2, titelzeile: 97 };
		expect(lage(phone(gross)).titel.h).toBe(97);
		expect(lage(phone({ ...gross, station: 'teilen' })).werkzeug!.h).toBe(98);
		const ohne = lage(phone({ ...gross, video: 'ohne' }));
		expect(ohne.gross.blatt - 44).toBe(100);
		// The bars with symbols stay as they are, and the video gives way.
		const l = lage(phone({ ...gross, video: 'hoch', ratio: RATIOS.hoch }));
		expect([l.zeit!.h, l.werkzeug!.h]).toEqual([36, 44]);
		expect(l.mass.h).toBe(516 - 57);
		// Up to 1.08 nothing changes.
		expect(lage(phone({ schrift: 1.08, station: 'teilen' }))).toEqual(lage(phone({ station: 'teilen' })));
	});

	test('below 340 px of width the title line takes 56 px (spec 3.3), the upright video is smaller by it', () => {
		expect([320, 339, 340, 360].map((breite) => lage(phone({ breite })).titel.h)).toEqual([56, 56, 40, 40]);
		expect(lage(phone({ breite: 320, hoehe: 568, ...HOCH })).mass.h).toBe(388);
	});

	test('the tool bar reaches into the safe area below, the upright video is smaller by it', () => {
		const l = lage(phone({ ...HOCH, rand: { rechts: 0, unten: 34, links: 0 } }));
		expect(l.werkzeug).toEqual({ x: 0, y: 602, b: 360, h: 78 });
		expect(l.mass.h).toBe(482);
		expect(l.klein.ampel!.b).toBe(78);
	});
});

describe('the keyboard', () => {
	test('with the keyboard: bars give way, the video takes at most 27 % of the full height, or nothing', () => {
		for (const [breite, hoehe] of PHONES) {
			for (const v of VIDEOS.filter((v) => v.video !== 'ohne')) {
				for (const station of ['fahrt', 'bewerten', 'fazit'] as const) {
					for (const haelfte of [1, 2] as const) {
						const l = lage(writing(phone({ breite, hoehe, ...v, station, haelfte })));
						expect([l.zeit, l.werkzeug, l.zweiGroessen]).toEqual([null, null, false]);
						expect(l.klein).toEqual(l.gross);
						if (station !== 'bewerten' && haelfte === 1) {
							expect(l.gross.video).toBeNull();
							expect(l.gross.blatt).toBe(44);
						} else {
							const { h } = videoRect(l, l.gross)!;
							expect(h).toBeGreaterThan(0);
							expect(h).toBeLessThanOrEqual(Math.round(0.27 * hoehe));
						}
					}
				}
			}
		}
		// 27 % of 680 px, wherever the video stays.
		for (const v of [HOCH, { video: 'quer', ratio: RATIOS.quer }, { video: 'quer', ratio: 1 }] as const) {
			for (const [station, haelfte] of [['fahrt', 2], ['bewerten', 1], ['fazit', 2]] as const) {
				const e = writing(phone({ ...v, station, haelfte }));
				const l = lage(e);
				expect(stage(e, l.gross)).toBe(184);
				expect(videoRect(l, l.gross)!.h).toBeCloseTo(184);
			}
		}
	});

	test('Teilen: the preview gives way to the field for the name, as the video does in „Fahrt“', () => {
		for (const [breite, hoehe] of PHONES) {
			const e = writing(phone({ breite, hoehe, station: 'teilen' }));
			const l = lage(e);
			expect([stage(e, l.gross), l.werkzeug]).toEqual([0, null]);
			expect(l.koerper.h).toBe(e.hoehe - 44 - l.titel.h);
		}
	});

	test('the <video> keeps its size when the keyboard opens, only its scale changes', () => {
		for (const v of VIDEOS) expect(lage(writing(phone(v))).mass).toEqual(lage(phone(v)).mass);
		expect(lage(writing(phone({ ratio: 1 }))).mass.h).toBeCloseTo(285.6);
	});

	test('the traffic light beside an upright video stays, unless the stage is below 184 px high', () => {
		expect(lage(writing(phone(HOCH))).gross.ampel).toEqual({ x: 290.25, y: 48, b: 69.75, h: 176 });
		const small = lage(writing(phone({ breite: 320, hoehe: 568, ...HOCH })));
		expect([small.ampelForm, small.gross.ampel]).toEqual(['spalte', null]);
		// Nothing stands beside the video then, so it takes the middle of the whole width.
		const { x, b } = videoRect(small, small.gross)!;
		expect(x).toBeCloseTo((320 - b) / 2);
	});

	test('the rail below the input gives way', () => {
		for (const v of VIDEOS.filter((v) => v.video !== 'hoch')) expect(lage(writing(phone(v))).gross.ampel).toBeNull();
	});

	test('square and 21:9 videos and 320 × 568 leave at least 80 px to write in, also with a keyboard of 300 px', () => {
		const tight: string[] = [];
		for (const [breite, hoehe] of PHONES) {
			for (const v of VIDEOS) {
				for (const [station, haelfte] of [['fahrt', 1], ['fahrt', 2], ['bewerten', 1], ['fazit', 1], ['fazit', 2], ['teilen', 1]] as const) {
					const e = phone({ breite, hoehe, ...v, station, haelfte });
					for (const case_ of [e, writing(e)]) {
						const { h } = lage(case_).koerper;
						if (h < 80) tight.push(`${name(case_)}: ${h} px`);
					}
				}
			}
		}
		expect(tight).toEqual([]);
		// 268 px above the keyboard: header 44, title 56 and 80 to write in leave 88 instead of 27 %.
		const small = writing(phone({ breite: 320, hoehe: 568, ...HOCH }));
		expect(stage(small, lage(small).gross)).toBe(88);
		expect(lage(small).koerper.h).toBe(80);
	});
});

describe('the phone held sideways (spec 6.4)', () => {
	test('680 × 360 held sideways: the video is at least 570 px wide', () => {
		const l = lage(sideways());
		expect(l.mass.b * l.klein.video!.k).toBeGreaterThanOrEqual(570);
	});

	test('tools left, traffic light right, one bar of 36 px below', () => {
		const l = lage(sideways());
		expect(l.werkzeug).toEqual({ x: 0, y: 0, b: 52, h: 324 });
		expect(l.ampelForm).toBe('spalte');
		expect(l.gross.ampel).toEqual({ x: 626, y: 0, b: 54, h: 324 });
		expect(l.gross.blatt).toBe(324);
		expect([l.zeit!.y, l.zeit!.h, l.titel.y, l.titel.h]).toEqual([324, 36, 324, 36]);
		expect(l.zeit!.b + l.titel.b).toBe(680);
		expect(l.koerper.h).toBe(0);
	});

	test('the title takes 44 % of the bar at the right, the time bar the rest', () => {
		const shares = (over: Over) => {
			const { zeit, titel } = lage(sideways(over));
			return [zeit!.x, zeit!.b, titel.x, titel.b];
		};
		expect(shares({})).toEqual([0, 381, 381, 299]);
		expect(shares({ breite: 640 })).toEqual([0, 358, 358, 282]);
		expect(shares({ breite: 500 })).toEqual([0, 280, 280, 220]);
		// 44 % of what the safe areas leave.
		expect(shares({ breite: 800, rand: { rechts: 30, unten: 21, links: 40 } })).toEqual([40, 409, 449, 321]);
	});

	test('in half a split screen the title keeps the 186 px it needs', () => {
		for (const breite of [330, 395]) {
			const { zeit, titel } = lage(sideways({ breite }));
			expect([zeit!.x, zeit!.b, titel.x, titel.b]).toEqual([0, breite - 186, breite - 186, 186]);
		}
	});

	test('the safe areas widen the outer columns and the bar, the video stands in the middle of the rest', () => {
		const l = lage(sideways({ breite: 800, ...HOCH, rand: { rechts: 30, unten: 21, links: 40 } }));
		expect(l.werkzeug!.b).toBe(92);
		// Four fields of whole pixels: 303 px leave 75 for each.
		expect(l.gross.ampel).toEqual({ x: 716, y: 0, b: 84, h: 300 });
		expect(l.gross.blatt).toBe(303);
		expect(l.zeit!.x).toBe(40);
		expect(l.titel.x + l.titel.b).toBe(770);
		const { x, b, h } = videoRect(l, l.gross)!;
		expect(h).toBe(303);
		expect(x - 92).toBeCloseTo(716 - (x + b));
	});

	test('without a video the title takes the whole bar', () => {
		const l = lage(sideways(OHNE));
		expect(l.zeit).toBeNull();
		expect(l.titel).toEqual({ x: 0, y: 324, b: 680, h: 36 });
	});
});

describe('the PC (spec 6.5)', () => {
	test('PC: column b/3 between 400 and 480, 440 with the list; the list of 320 from 1200 px with an upright video', () => {
		const at = (over: Over) => {
			const l = lage(pc(over));
			return [l.spalte!.b, l.liste?.b ?? null, l.zeit!.h];
		};
		expect(at(HOCH)).toEqual([427, 320, 88]);
		expect(at({ breite: 1440, hoehe: 810 })).toEqual([480, null, 48]);
		expect(at({ breite: 1920, hoehe: 1080 })).toEqual([480, null, 48]);
		expect(at({ ...HOCH, breite: 1199 })).toEqual([400, null, 48]);
		expect(at({ ...HOCH, breite: 1200 })).toEqual([400, 320, 88]);
		expect(at({ ...HOCH, breite: 1920, hoehe: 1080 })).toEqual([440, 320, 48]);
		expect(at({ breite: 900, hoehe: 500 })).toEqual([400, null, 88]);
	});

	test('the row below the stage takes 88 px while the stage is below 760 px wide', () => {
		expect([1159, 1160].map((breite) => lage(pc({ breite })).zeit!.h)).toEqual([88, 48]);
	});

	test('the list belongs to Bewerten, the column to every station', () => {
		for (const station of ['fahrt', 'fazit', 'teilen'] as const) {
			const l = lage(pc({ breite: 1440, ...HOCH, station }));
			expect([l.spalte!.b, l.liste]).toEqual([480, null]);
		}
	});

	test('the video stands whole in the middle of the stage', () => {
		const flat = lage(pc({ breite: 1440, hoehe: 810 }));
		expect(videoRect(flat, flat.gross)).toEqual({ x: 0, y: 135, b: 960, h: 540 });
		const upright = lage(pc(HOCH));
		const { x, y, b, h } = videoRect(upright, upright.gross)!;
		expect([y, h]).toEqual([48, 584]);
		expect(x).toBeCloseTo((533 - b) / 2);
	});

	test('without a video and in Teilen there is no row below the stage', () => {
		expect(lage(pc(OHNE)).zeit).toBeNull();
		const l = lage(pc({ station: 'teilen' }));
		expect([l.zeit, l.gross.video]).toEqual([null, null]);
	});
});

/** For the message of a failing property. */
function name(e: LageInput): string {
	const { links, unten, rechts } = e.rand;
	return `${e.anordnung} ${e.breite} × ${e.hoehe} of ${e.volleHoehe}, ${e.station}/${e.haelfte}, video ${e.video} ${e.ratio.toFixed(2)}, ${e.tastatur ? 'keyboard' : 'no keyboard'}, rand ${links}/${unten}/${rechts}`;
}

/** What lies below the header: nothing may reach above it or out of the window. */
const area = (e: LageInput): Rect => ({ x: 0, y: e.kopf, b: e.breite, h: e.hoehe - e.kopf });

/** Everything that stands on the screen in `s`; the bars of the sheet move along with it. */
function rects(e: LageInput, l: Lage, s: Stellung): Record<string, Rect | null> {
	const moved = (r: Rect | null) => r && { ...r, y: r.y + s.blatt - l.gross.blatt };
	return {
		video: videoRect(l, s),
		ampel: s.ampel,
		zeit: moved(l.zeit),
		titel: moved(l.titel),
		werkzeug: l.werkzeug,
		spalte: l.spalte,
		liste: l.liste,
		// On the PC the rolling part is the column; below a smaller sheet the tool bar covers it.
		koerper: e.anordnung !== 'pc' && s.blatt === l.gross.blatt ? l.koerper : null
	};
}

/** Room for the rounding of fractions, far below a device pixel. */
const EPS = 0.001;
const inside = (r: Rect, a: Rect) => r.x >= a.x - EPS && r.y >= a.y - EPS && r.x + r.b <= a.x + a.b + EPS && r.y + r.h <= a.y + a.h + EPS;
const meet = (p: Rect, q: Rect) =>
	Math.min(p.x + p.b, q.x + q.b) - Math.max(p.x, q.x) > EPS && Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) > EPS;

/** Every break of „nothing overlaps and the video stays whole“, each with the input it happens for. */
function breaks(e: LageInput): string[] {
	const l = lage(e);
	const found: string[] = [];
	if (e.anordnung === 'handy' && !e.tastatur) {
		if (e.station === 'bewerten' && !(l.klein.ampel && l.gross.ampel)) found.push(`${name(e)}: no traffic light`);
		// The video goes before the input gets less than 80 px.
		if (l.koerper.h < 80 - EPS && l.gross.video) found.push(`${name(e)}: a video, but only ${l.koerper.h} px to write in`);
	}
	for (const p of [0, 0.5, 1]) {
		const add = (what: string) => found.push(`${name(e)}, p ${p}: ${what}`);
		const all = Object.entries(rects(e, l, zwischen(l, p))).filter((r): r is [string, Rect] => r[1] !== null);
		for (const [i, [key, r]] of all.entries()) {
			// Without this a NaN would slip through every comparison below.
			if (!Object.values(r).every(Number.isFinite) || r.b < 0 || r.h < 0) add(`${key} is ${JSON.stringify(r)}`);
			if (!inside(r, area(e))) add(`${key} leaves the window`);
			for (const [other, q] of all.slice(i + 1)) if (meet(r, q)) add(`${key} and ${other} overlap`);
		}
	}
	return found;
}

/** `size` in every station and half, with every video. */
function* everywhere(size: LageInput): Generator<LageInput> {
	for (const v of VIDEOS) for (const station of STATIONS) for (const haelfte of [1, 2] as const) yield { ...size, ...v, station, haelfte };
}

function* everyInput(): Generator<LageInput> {
	const phones = PHONES.map(([breite, hoehe]) => phone({ breite, hoehe }));
	for (const size of [...phones, sideways(), pc(), pc({ breite: 1440, hoehe: 810 })]) {
		for (const rand of [NO_RAND, { rechts: 30, unten: 34, links: 40 }]) {
			// The last one: a band above the header or the bar of the browser takes room, no keyboard.
			for (const e of everywhere({ ...size, rand })) yield* [e, writing(e), { ...e, hoehe: e.hoehe - 56 }];
		}
	}
}

describe('every size, station and video', () => {
	test('nothing overlaps and the video stays whole, in every size, station and video', () => {
		expect([...everyInput()].flatMap(breaks)).toEqual([]);
	});

	test('in a low window the same holds at every height the bars and the traffic light fit into', () => {
		// Title lines of 56 and 40 px, and the widest column.
		for (const breite of [320, 360, 640]) {
			for (let hoehe = 240; hoehe <= 520; hoehe++) {
				expect([...everywhere(phone({ breite, hoehe }))].flatMap(breaks)).toEqual([]);
			}
		}
	});
});

describe('a phone layout in a low window: split screen, flat window on the PC', () => {
	const height = (e: LageInput) => stage(e, lage(e).gross);

	test('the stage leaves 80 px to write in', () => {
		const square = phone({ breite: 320, hoehe: 568, ratio: 1, rand: { rechts: 0, unten: 34, links: 0 } });
		expect(lage(square).koerper.h).toBeCloseTo(80);
		expect(height(square)).toBeCloseTo(214);
		const flat = phone({ breite: 640, hoehe: 450 });
		expect(lage(flat).koerper.h).toBeCloseTo(80);
		expect(height(flat)).toBeCloseTo(146);
	});

	test('360 × 340, upright video: the traffic light stands as the rail, the sheet has one size', () => {
		const e = phone({ hoehe: 340, ...HOCH });
		const l = lage(e);
		expect(l.ampelForm).toBe('reihe');
		expect(l.gross.ampel).toEqual({ x: 0, y: 236, b: 360, h: 60 });
		expect(l.zweiGroessen).toBe(false);
		expect(l.klein).toEqual(l.gross);
		// What bars, rail and 80 px leave of 340.
		expect(height(e)).toBe(36);
		expect(l.koerper).toEqual({ x: 0, y: 156, b: 360, h: 80 });
		const { x, b, h } = videoRect(l, l.gross)!;
		expect(h).toBeCloseTo(36);
		expect(x).toBeCloseTo((360 - b) / 2);
	});

	test('the column needs 184 px of stage above 80 px to write in; one pixel less and it is the rail', () => {
		// 164 px of bars + 184 + 80; a title line of 56 px moves the edge by 16.
		for (const [breite, edge] of [[360, 428], [640, 428], [320, 444]] as const) {
			const at = (hoehe: number) => phone({ breite, hoehe, ...HOCH });
			for (const hoehe of [edge, edge + 1]) {
				const l = lage(at(hoehe));
				expect([l.ampelForm, l.zweiGroessen, l.gross.ampel!.h]).toEqual(['spalte', true, 176]);
				expect(height(at(hoehe))).toBe(184 + hoehe - edge);
				expect(l.koerper.h).toBe(80);
			}
			const below = lage(at(edge - 1));
			expect([below.ampelForm, below.zweiGroessen, below.gross.ampel!.h]).toEqual(['reihe', false, 60]);
			expect(height(at(edge - 1))).toBe(123);
			expect(below.koerper.h).toBe(80);
		}
	});

	test('the video goes first, then the input shrinks; bars and traffic light stay', () => {
		for (const v of VIDEOS.filter((v) => v.video !== 'ohne')) {
			const at = (hoehe: number) => lage(phone({ ...v, hoehe }));
			// 164 px of bars + 60 + 80.
			expect(at(305).gross.video).not.toBeNull();
			for (const [hoehe, koerper] of [[304, 80], [303, 79], [260, 36]] as const) {
				const l = at(hoehe);
				expect([l.gross.video, l.gross.blatt, l.koerper.h]).toEqual([null, 44, koerper]);
				expect([l.zeit!.h, l.titel.h, l.werkzeug!.h, l.gross.ampel!.h]).toEqual([36, 40, 44, 60]);
			}
		}
	});
});
