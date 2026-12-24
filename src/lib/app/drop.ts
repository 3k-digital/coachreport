// Dropping a file anywhere in the window (spec 6.7; spec 2, 10): what the veil says while it hangs over the window, and
// what happens on the drop. The page that shows registers itself as the target; without one the app shows
// nothing but still takes the file, so the browser does not open it.

export type DropPage = 'start' | 'station-ohne-video' | 'station-mit-video' | 'andere';

/** One dragged entry: `unbekannt` if the browser tells neither kind nor count while dragging (spec 19.2). */
export type DropItem = { kind: 'file' | 'dir' | 'unbekannt'; type: string };

export type DropAction = 'report-datei' | 'video-neuer-report' | 'video' | 'video-ersetzen' | 'nichts';

export type DropDecision = {
	/** Steel blue corners, grey corners when the file does not fit, blue with a neutral text when unknown. */
	veil: 'blau' | 'grau' | 'neutral' | 'keiner';
	/** The title of the panel in the middle. */
	text: string;
	/** The sentence under the title; empty if the title says it all. */
	satz: string;
	action: DropAction;
};

const KEINER: DropDecision = { veil: 'keiner', text: '', satz: '', action: 'nichts' };
const EINE: DropDecision = { veil: 'grau', text: 'Bitte nur eine Datei ablegen.', satz: '', action: 'nichts' };
const NEUTRAL: DropDecision = { veil: 'neutral', text: 'Datei hier ablegen', satz: 'Die App prüft die Datei, sobald du sie ablegst.', action: 'nichts' };
const KEIN_VIDEO: DropDecision = { veil: 'grau', text: 'Das ist kein Video', satz: 'Eine Report-Datei lädst du auf der Startseite.', action: 'nichts' };
const VIDEO = 'Video hier ablegen';

/**
 * What a sound file is typed as goes the video way too: only a shown frame decides (spec 5.1). Everything
 * else on the start page is a report file candidate; the app checks the content, not the name (spec 8.3).
 */
const isVideo = (type: string) => /^(video|audio)\//.test(type);

export function dropDecision(page: DropPage, items: DropItem[]): DropDecision {
	if (items.length === 0 || page === 'andere') return KEINER;
	if (items.length > 1 || items[0].kind === 'dir') return EINE;
	const [item] = items;
	if (item.kind === 'unbekannt' || item.type === '') return NEUTRAL;
	const video = isVideo(item.type);
	switch (page) {
		case 'start':
			return video
				? { veil: 'blau', text: VIDEO, satz: 'Ein neuer Report entsteht mit diesem Video.', action: 'video-neuer-report' }
				: {
						veil: 'blau',
						text: 'Report-Datei hier ablegen',
						satz: 'Die Datei wird geprüft, dann öffnet sich der Report. Ein Video bringt sie nicht mit.',
						action: 'report-datei'
					};
		case 'station-ohne-video':
			return video ? { veil: 'blau', text: VIDEO, satz: 'Es wird geprüft und in diesen Report übernommen.', action: 'video' } : KEIN_VIDEO;
		case 'station-mit-video':
			return video ? { veil: 'blau', text: VIDEO, satz: 'Bevor es das jetzige Video ersetzt, fragt die App nach.', action: 'video-ersetzen' } : KEIN_VIDEO;
	}
}

/** The entries while dragging: kind and type as the browser tells them, nothing about names. */
export function dragItems(dt: DataTransfer): DropItem[] {
	if (!Array.from(dt.types).includes('Files')) return [];
	const items = Array.from(dt.items).filter((i) => i.kind === 'file');
	return items.length ? items.map((i) => ({ kind: 'file', type: i.type })) : [{ kind: 'unbekannt', type: '' }];
}

/** The file chooser for the video offers these; a dropped file without a type is judged by them. */
const VIDEO_EXTENSION = /\.(mp4|mov|m4v|webm|mts|m2ts)$/i;

/** The entries after the drop: folders recognised, a file without a type typed by its extension. */
export function dropItems(dt: DataTransfer): { items: DropItem[]; file: File | null } {
	const items = Array.from(dt.items).filter((i) => i.kind === 'file');
	const entries: DropItem[] = items.map((i) => {
		if (i.webkitGetAsEntry?.()?.isDirectory) return { kind: 'dir', type: '' };
		const file = i.getAsFile();
		const type = file?.type || (file && VIDEO_EXTENSION.test(file.name) ? 'video/*' : 'application/octet-stream');
		return { kind: 'file', type };
	});
	return { items: entries, file: items.length === 1 ? items[0].getAsFile() : null };
}

/** The page that takes dropped files. `page` is asked anew at each drag, so it follows the page's state. */
export type DropTarget = {
	page: () => DropPage;
	/** A video for this page (actions `video-neuer-report`, `video`, `video-ersetzen`). */
	video?: (file: File) => void;
	/** A report file dropped on the start page (spec 8.3). */
	reportFile?: (file: File) => void;
};

/** The last one counts: the page that comes registers before the one that goes gives up. */
const targets: DropTarget[] = [];

/** Registers the page as the drop target; the returned call gives it up again, and the one before counts. */
export function registerDropTarget(t: DropTarget): () => void {
	targets.push(t);
	return () => {
		const at = targets.indexOf(t);
		if (at >= 0) targets.splice(at, 1);
	};
}

export function dropTarget(): DropTarget | null {
	return targets.at(-1) ?? null;
}

/**
 * Videos chosen or dropped for a report the user left before they were taken. They wait in the window until he is
 * back in it, where they are checked again. By report, so another one that opens first takes nothing away.
 */
const waiting = new Map<string, File>();

export function waitVideo(report: string, file: File): void {
	waiting.set(report, file);
}

export function takeWaitingVideo(report: string): File | null {
	const file = waiting.get(report) ?? null;
	waiting.delete(report);
	return file;
}
