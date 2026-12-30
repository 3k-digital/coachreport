/**
 * The names of the sheets, as they stand in the history. A file of its own, because app.d.ts needs the type and
 * is read for the service worker too, which knows no window.
 */
export type SheetKey =
	| 'menue'
	| 'speicher'
	| 'speicher-video'
	| 'installieren'
	| 'feedback'
	| 'neu'
	| 'auswahl'
	| 'inhalt'
	| 'loeschen'
	| 'video'
	| 'video-entfernen'
	| 'disziplin'
	| 'konflikt'
	| 'vorschau'
	| 'standbild'
	| 'hinweis';
