import { expect, test } from 'bun:test';
import {
	dropDecision,
	dragItems,
	dropItems,
	dropTarget,
	registerDropTarget,
	takeWaitingVideo,
	waitVideo,
	type DropItem,
	type DropPage
} from './drop.ts';

// Spec 6.7 and spec 2, 10: what the veil says while a file hangs over the window, and what happens on the drop.

const video: DropItem = { kind: 'file', type: 'video/mp4' };
const mov: DropItem = { kind: 'file', type: 'video/quicktime' };
const ton: DropItem = { kind: 'file', type: 'audio/mp4' };
const reportFile: DropItem = { kind: 'file', type: 'text/plain' };
const ordner: DropItem = { kind: 'dir', type: '' };
const unbekannt: DropItem = { kind: 'unbekannt', type: '' };
const ohneTyp: DropItem = { kind: 'file', type: '' };

const EINE = 'Bitte nur eine Datei ablegen.';

type Row = [DropPage, DropItem[], { veil: string; action: string; text?: string }];

// One line per row of the table in spec 2, 10, plus the veil when the browser does not tell (spec 19.2).
const table: Row[] = [
	// Startseite, Report-Datei: wird geladen (Abschnitt 8)
	['start', [reportFile], { veil: 'blau', action: 'report-datei', text: 'Report-Datei hier ablegen' }],
	// Startseite, Video: ein neuer Report entsteht
	['start', [video], { veil: 'blau', action: 'video-neuer-report', text: 'Video hier ablegen' }],
	['start', [mov], { veil: 'blau', action: 'video-neuer-report', text: 'Video hier ablegen' }],
	// What the browser types as sound goes the video way too: only the shown frame decides (spec 5.1).
	['start', [ton], { veil: 'blau', action: 'video-neuer-report', text: 'Video hier ablegen' }],
	// alle vier Stationen, ohne Video: wird übernommen
	['station-ohne-video', [video], { veil: 'blau', action: 'video', text: 'Video hier ablegen' }],
	// alle vier Stationen, mit Video: „Video ersetzen?“
	['station-mit-video', [video], { veil: 'blau', action: 'video-ersetzen', text: 'Video hier ablegen' }],
	// passt nicht zur Seite: grauer Schleier mit Hinweis, wo die Datei hingehört
	['station-ohne-video', [reportFile], { veil: 'grau', action: 'nichts', text: 'Das ist kein Video' }],
	['station-mit-video', [reportFile], { veil: 'grau', action: 'nichts', text: 'Das ist kein Video' }],
	// mehrere Dateien oder ein Ordner: „Bitte nur eine Datei ablegen.“ Übernommen wird nichts.
	['start', [video, video], { veil: 'grau', action: 'nichts', text: EINE }],
	['start', [reportFile, video], { veil: 'grau', action: 'nichts', text: EINE }],
	['station-ohne-video', [video, reportFile], { veil: 'grau', action: 'nichts', text: EINE }],
	['station-mit-video', [video, video], { veil: 'grau', action: 'nichts', text: EINE }],
	['start', [ordner], { veil: 'grau', action: 'nichts', text: EINE }],
	['station-ohne-video', [ordner], { veil: 'grau', action: 'nichts', text: EINE }],
	['station-mit-video', [ordner], { veil: 'grau', action: 'nichts', text: EINE }],
	// alle anderen Seiten und ein Report, der nur gezeigt wird: die App zeigt nichts, nimmt die Datei aber an sich
	['andere', [video], { veil: 'keiner', action: 'nichts', text: '' }],
	['andere', [reportFile], { veil: 'keiner', action: 'nichts', text: '' }],
	['andere', [video, video], { veil: 'keiner', action: 'nichts', text: '' }],
	['andere', [unbekannt], { veil: 'keiner', action: 'nichts', text: '' }],
	// Verrät der Browser Art oder Anzahl nicht: neutraler Text, die Prüfung folgt nach dem Ablegen
	['start', [unbekannt], { veil: 'neutral', action: 'nichts' }],
	['start', [ohneTyp], { veil: 'neutral', action: 'nichts' }],
	['station-ohne-video', [ohneTyp], { veil: 'neutral', action: 'nichts' }],
	['station-mit-video', [unbekannt], { veil: 'neutral', action: 'nichts' }]
];

test.each(table)('drop on %s with %o', (page, items, expected) => expect(dropDecision(page, items)).toMatchObject(expected));

test('the veil over the start page says that a new report is created', () => {
	expect(dropDecision('start', [video]).satz).toBe('Ein neuer Report entsteht mit diesem Video.');
});

test('a video fits in every station; with a video the veil says that the app asks first', () => {
	const ohne = dropDecision('station-ohne-video', [video]);
	const mit = dropDecision('station-mit-video', [video]);
	expect([ohne.veil, mit.veil]).toEqual(['blau', 'blau']);
	expect(ohne.satz).toBe('Es wird geprüft und in diesen Report übernommen.');
	expect(mit.satz).toBe('Bevor es das jetzige Video ersetzt, fragt die App nach.');
});

test('the neutral veil has a text of its own', () => {
	const d = dropDecision('station-ohne-video', [unbekannt]);
	expect(d.text).toBe('Datei hier ablegen');
	expect(d.satz).not.toBe('');
});

test('without files nothing shows and nothing happens', () => {
	expect(dropDecision('start', [])).toMatchObject({ veil: 'keiner', action: 'nichts' });
});

/** A DataTransfer as the browser hands it over, reduced to what drop.ts reads. */
function transfer(entries: { kind: string; type: string; file?: File; dir?: boolean }[], types = entries.length ? ['Files'] : []) {
	return {
		types,
		files: entries.filter((e) => e.file).map((e) => e.file!),
		items: entries.map((e) => ({
			kind: e.kind,
			type: e.type,
			getAsFile: () => e.file ?? null,
			webkitGetAsEntry: () => (e.dir === undefined ? null : { isDirectory: e.dir })
		}))
	} as unknown as DataTransfer;
}

test('while dragging, kind and type come from the items; without items the drag is unknown', () => {
	expect(dragItems(transfer([{ kind: 'file', type: 'video/mp4' }]))).toEqual([{ kind: 'file', type: 'video/mp4' }]);
	expect(dragItems(transfer([], ['Files']))).toEqual([unbekannt]);
	expect(dragItems(transfer([], ['text/plain']))).toEqual([]);
});

test('after the drop a folder counts as a folder and a file without type is typed by its extension', () => {
	const mts = new File([new Uint8Array(4)], 'CLIP.MTS', { type: '' });
	const report = new File(['{}'], 'mara.coachreport.txt', { type: 'text/plain' });
	const raw = new File([new Uint8Array(4)], 'ohne-endung', { type: '' });
	const one = dropItems(transfer([{ kind: 'file', type: '', file: mts, dir: false }]));
	expect(one.file).toBe(mts);
	expect(dropDecision('station-mit-video', one.items)).toMatchObject({ action: 'video-ersetzen' });
	expect(dropDecision('start', dropItems(transfer([{ kind: 'file', type: 'text/plain', file: report, dir: false }])).items)).toMatchObject({
		action: 'report-datei'
	});
	expect(dropDecision('start', dropItems(transfer([{ kind: 'file', type: '', file: raw, dir: false }])).items)).toMatchObject({
		action: 'report-datei'
	});
	const folder = dropItems(transfer([{ kind: 'file', type: '', file: new File([], 'Videos'), dir: true }]));
	expect(dropDecision('start', folder.items)).toMatchObject({ veil: 'grau', text: EINE, action: 'nichts' });
});

test('a waiting video goes only to the report it is meant for, and once', () => {
	const [mara, jona] = [new File([], 'a.mp4'), new File([], 'b.mp4')];
	waitVideo('mara', mara);
	waitVideo('jona', jona);
	expect(takeWaitingVideo('third')).toBeNull();
	expect(takeWaitingVideo('jona')).toBe(jona);
	expect(takeWaitingVideo('mara')).toBe(mara);
	expect(takeWaitingVideo('mara')).toBeNull();
});

test('the last drop target counts, and giving one up brings back the one before, in either order', () => {
	const [frame, fahrt] = [{ page: () => 'andere' as const }, { page: () => 'station-ohne-video' as const }];
	const endFrame = registerDropTarget(frame);
	const endFahrt = registerDropTarget(fahrt);
	expect(dropTarget()).toBe(fahrt);
	endFahrt();
	expect(dropTarget()).toBe(frame);
	const again = registerDropTarget(fahrt);
	endFrame();
	expect(dropTarget()).toBe(fahrt);
	again();
	expect(dropTarget()).toBeNull();
});
