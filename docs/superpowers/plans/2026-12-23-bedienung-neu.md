# Coachreport, Bedienung neu: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Oberfläche von Coachreport 1.0.1 so umbauen, wie der freigegebene Spec es beschreibt: helles und dunkles Schema, vier Stationen statt sieben Schritten, Bewerten mit dem Daumen oder ganz mit der Tastatur, und das Ergebnis als 1.1.0 ausliefern.

**Architecture:** Regeln, die ohne Bildschirm prüfbar sind (Lage von Video, Blatt und Ampel, automatisches Weiter, Gesten, Tasten, Rangfolge, Vorrang der Bänder), liegen in kleinen Modulen ohne Oberfläche und werden mit `bun test` geprüft. Ein gemeinsamer Rahmen für die vier Stationen hält genau ein `<video>` und setzt um, was diese Module liefern. Speicherschicht, Report-Format und `src/lib/rules.ts` bleiben, wie sie sind.

**Tech Stack:** SvelteKit 3.5.3 mit `@sveltejs/adapter-static`, Svelte 5 (Runes), Tailwind 4, TypeScript, jsPDF, Bun; zum Testen `bun test`, `fake-indexeddb` und `@playwright/test`. Neue Pakete kommen nicht dazu.

**Spec:** `docs/superpowers/specs/2026-12-23-bedienung-neu.md` (freigegeben am 2026-12-23). „Spec 7.2“ meint diesen Spec, „Spec 1, 4.11“ den der ersten Fassung (`2026-12-16-erste-fassung.md`). Wo der Plan knapper ist, gilt der Spec; wer einen Task ausführt, liest die genannten Abschnitte mit.

## Global Constraints

- Gearbeitet wird auf dem Branch `bedienung-neu`, `master` bleibt für Korrekturen an 1.0.1 frei. Kein Push, kein Deploy, kein Schreiben auf dem Server ohne ausdrückliches Go des Betreibers; solche Schritte tragen **(Go)**.
- Unberührt bleiben `src/lib/storage/`, `src/lib/format/`, `src/lib/report-file/`, `src/lib/rules.ts`, `src/lib/pdf/layout.ts`, `katalog/`, `deploy/`. Report-Format 1 und `SCHEMA_VERSION` ändern sich nicht.
- Für Aussehen, Abstände und Wortlaut gilt der Entwurf `docs/design/entwuerfe/bedienung-neu/index.html`, solange der Spec nichts anderes sagt. Sein Code wird nicht übernommen.
- Sätze, die Spec oder Plan in Anführungszeichen nennen, stehen wörtlich so im Code. Begriffe kommen aus `GLOSSARY.md`. Bezeichner, Kommentare und Commit-Messages sind englisch, wie bisher mit deutschen Fachwörtern (`ampel`, `merkmal`, `lage`).
- Farben kommen nur aus Variablen in `src/app.css`, Ausnahme ist der Code des PDF. Text hält 4,5:1, Kanten von Bedienelementen 3:1, in beiden Schemata. Ecken 0 und 2 px, keine Schatten. Kupfer trägt höchstens ein Knopf je Seite, beim Bewerten keiner.
- Trefferflächen (Spec 3.2): Handy und quer 44 px für Ampel, Werkzeugleiste und Hauptknopf, sonst 40 px; PC mit Maus 32 px; PC-Layout mit `pointer: coarse` wie am Handy. Felder haben bei `pointer: coarse` 16 px Schrift, mit Maus 15 px.
- Zeiten (Spec 12): Druck 100 ms, Ampel 160 ms, Merkmalwechsel 220 ms, Blatt und Bögen 260 ms. Bewegt wird nur mit `transform`. Bei `prefers-reduced-motion` ohne Bewegung; die 500 ms bis zum Weiterrücken bleiben.
- Das Video wird nie beschnitten und nie verdeckt. Es gibt genau ein `<video>` je Fenster.
- Die Kennung eines Reports steht nur im Fragment der Adresse. `goto('')` verliert das Fragment; flache Navigation nimmt immer `page.url`.
- Je Bildschirm steht im Ruhezustand höchstens ein erklärender Satz, weitere Erklärungen liegen hinter einem „i“ (Spec 12).
- Steht ein Test hier nur mit Namen und `…`, sagt der Name die Zusicherung; die Werte stehen im Namen, im Kommentar oder im genannten Abschnitt des Specs.
- Ein Test entfällt nur, wenn seine Regel in Spec 14 ersetzt ist. Jeder Task nennt unter „Tests wandern“, was mit den alten geschieht. Tests lesen aus der Datenbank und vom Bildschirm, nicht aus dem Inneren der Komponenten.
- Keine Videos mit Personen im Repo, keine Zugangsdaten, keine Servernamen.
- **Ende einer Lieferung:** `bun run check`, `bun run test` und `bunx playwright test` laufen einmal ganz und sind grün. Innerhalb der Lieferung laufen nur die Dateien, die der Task nennt.

## Review Focus

Fünf Lagen, die der Spec nicht ausspricht und die beim Benutzen am ehesten stören. Jede hat ihren Test im genannten Task.

1. **Doppeltipp auf „Ohne Video beginnen“, „Video wählen“ oder das Schließkreuz eines Bogens:** Es entsteht genau ein Report, und der Bogen schließt genau eine Ebene, statt die Seite dahinter mitzunehmen. Tasks 4 und 8.
2. **Bewerten und innerhalb der 500 ms die Station verlassen, den Report schließen oder löschen:** Es rückt nichts nach, weder in der anderen Station noch im nächsten Report. Task 15.
3. **Eine Geste, die das Gerät unterbricht (`pointercancel`, zweiter Finger, Anruf):** Merkmal, Blatt und Ampel stehen wie vor der Geste. Task 17.
4. **Quadratische und sehr breite Videos (1:1, 21:9) und sehr niedrige Handys (320 × 568):** Das Video ist ganz zu sehen, für die Eingabe bleibt Platz. Task 9.
5. **Lange Namen ohne Leerzeichen (80 Zeichen) und leere Namen:** Kopf, „Weiter bei …“ und Liste bleiben einzeilig ohne waagerechtes Rollen, ohne Namen steht „Ohne Namen“. Tasks 6 und 10.

## Festlegungen dieses Plans

Beim Abgleich des Specs mit dem Code entschieden, jeweils leicht umkehrbar:

- **Routen-Gruppe:** Der gemeinsame Rahmen liegt in `src/routes/report/(stationen)/+layout.svelte` statt in `src/routes/report/+layout.svelte`. Die Adressen bleiben gleich, und die alten Adressen laden den Rahmen mit dem Video nicht mit.
- **Tiefe im Verlauf:** Jeder Eintrag trägt in `page.state` seine Tiefe (`tiefe`) und die offenen Bögen (`bogen`), geschrieben mit `goto(…, { state, persistState: true })` (vorhanden in SvelteKit 3.5.3). Die Tiefe überlebt so das Neuladen, und das Schließkreuz weiß, wie weit es zurück muss. Offene Bögen nimmt die App beim Start selbst zurück.
- **Bögen bleiben `<dialog>`.** Chrome auf Android schließt einen Dialog mit der Zurück-Taste auch selbst (`cancel`, dann `close`). Beide Ereignisse gehen deshalb auf denselben Weg wie das Kreuz.
- **„Video entfernt“ oder „Video fehlt“:** Gespeichert ist in beiden Fällen dasselbe. „Video entfernt“ steht, solange dieses Fenster das Video selbst entfernt hat, sonst „Video fehlt“.
- **Zwischenstand ab Lieferung 3:** Die alten Inhalte ziehen in Bausteine mit ihrem endgültigen Namen um und werden dort später umgebaut. Es gibt dadurch nie zwei Fassungen nebeneinander.
- **Text der Vorschau:** Die Zeichenfläche setzt jedes Zeichen einzeln mit dem Vorschub aus den Maßen von jsPDF. So stehen Zeilen und Zeichen wie im PDF, auch ohne `letterSpacing` in älteren Browsern.
- **Lücke in Spec 14:** „`localStorage` nutzt die App nicht“ (Spec 1, 4.1) ist durch Spec 4.2 ersetzt, steht in der Tabelle aber nicht. Task 25 trägt den Verweis mit nach.

## Reihenfolge

| Lieferung | Tasks | Fertig, wenn (Spec 15) |
|---|---|---|
| 1 Farben, Maße, Bögen | 1 bis 4 | jede heutige Seite in beiden Schemata, Kontraste gerechnet |
| 2 Start, Menü, „Neuer Report“ | 5 bis 8 | vier Tipps bis zur ersten Bewertung |
| 3 Rahmen des Reports | 9 bis 12 | alte Adressen führen richtig, das Video läuft über den Stationswechsel weiter |
| 4 Bewerten am Handy | 13 bis 16 | 17 Tipps für 17 Bewertungen, Leisten höchstens 164 px |
| 5 Gesten und quer | 17, 18 | am S21 FE löst keine Geste eine andere aus |
| 6 Bewerten am PC | 19 | voller Durchgang allein mit der Tastatur |
| 7 Fahrt und Fazit | 20, 21 | Aufgabe 4 der Abnahme gelingt |
| 8 Teilen | 22, 23 | Vorschau und PDF stimmen Seite für Seite überein |
| 9 Abschluss | 24 bis 26 | Spec 17 ist erfüllt |

Die Tasks laufen nacheinander, jeder baut auf den vorigen auf. Nur 9, 13 und 14 bauen reine Module und brauchen ihren Vorgänger nicht.

## Datei- und Modulübersicht

```
src/app.css                               beide Farbsätze, Maße, Textrollen
src/app.html                              Skript im Kopf: Schema vor dem ersten Bild
src/app.d.ts                              App.PageState { tiefe, bogen }
src/lib/app/scheme.ts, scheme.svelte.ts   Wahl des Schemas: Regel, Zustand
src/lib/app/nav.svelte.ts                 Verlauf: Stationen, Bögen, Weg zur Startseite
src/lib/app/gestures.ts                   Schwellen und Entscheidungen der Gesten
src/lib/app/{keys,layout.svelte,keyboard,drop}.ts   umgebaut
src/lib/report/lage.ts                    Lage von Video, Blatt, Ampel, Spalten
src/lib/report/weiter.ts                  automatisches Weiter
src/lib/report/band.ts                    Vorrang der Bänder
src/lib/report/choice.ts                  Auswahl der Merkmale über Disziplinen hinweg
src/lib/report/frame.svelte.ts            ReportFrame: Station, Hälfte, Merkmal, Blatt, Lage, Player
src/lib/report/{route,current.svelte,session.svelte}.ts   umgebaut
src/lib/video/choose.svelte.ts            VideoChoice: prüfen, groß, ersetzen
src/lib/pdf/{target,preview,input}.ts     Schnittstelle zum Zeichnen, Zeichenfläche, Eingabe
src/lib/ui/drag.ts                        Attachment: Zeigerereignisse zu Gesten
src/lib/ui/Sheet.svelte                   Bogen mit Griff und Verlauf
src/lib/ui/{MenuSheet,InstallSheet,NewReportSheet,FeatureChoice,ContentSheet,VideoSheet}.svelte
src/lib/ui/{ResumeCard,ReportHeader,Stage,TimeBar,ToolBar,Panel,Band}.svelte
src/lib/ui/{AmpelRail,TitleLine,RatingInput,RatingColumn,FeatureList}.svelte     Bewerten
src/lib/ui/{RideDetails,OverallImpression,Ranking,Measures,Share,Preview}.svelte Fahrt, Fazit, Teilen
src/lib/ui/OldAddress.svelte              ersetzt eine alte Adresse durch die neue
src/routes/report/(stationen)/{+layout,fahrt/+page,bewerten/+page,fazit/+page,teilen/+page}.svelte
src/routes/report/{+page,angaben,merkmale,fehler,gesamtbild,korrekturmassnahmen,weitergeben}   Umleitungen
tests/e2e/{scheme,sheets,start,new-report,stations,rate-phone,rate-pc,gestures,sideways,ride,verdict,sizes}.spec.ts
```

---

## Lieferung 1: Farben, Maße, Bögen

### Task 1: Zwei Farbsätze

**Files:**
- Modify: `src/app.css:7-60` (Tokens), `:135-200` (Basis)
- Modify: `src/lib/ui/{Button,Chip,VideoBar,VideoPane}.svelte` (feste Farbwerte, `--color-border-tint`)
- Test: `src/lib/app/farben.test.ts`

**Interfaces:**
- Produces: `:root[data-schema='dunkel']` in `src/app.css`; neue Variablen `--color-page` (Seitengrund) und `--color-divider` (Trennung von Video und Blatt). `--color-border-tint` und das unbenutzte `--color-signal-text` entfallen, überall gilt `--color-border`.

- [ ] **Step 1: Branch anlegen**

Run: `git switch -c bedienung-neu`
Expected: `Switched to a new branch 'bedienung-neu'`

- [ ] **Step 2: Den Kontrast-Test schreiben**

`farben.test.ts` liest `src/app.css`, sammelt die `--color-*` aus `@theme static` als helles Schema und die aus `:root[data-schema='dunkel']` als Überschreibung, und rechnet das Verhältnis nach WCAG.

```ts
const GROUNDS = ['page', 'ground', 'surface', 'surface-2'];
const TEXTS = ['text', 'text-strong', 'text-muted', 'text-faint', 'pulse-text', 'state-error', 'state-warning', 'state-success'];

for (const scheme of ['hell', 'dunkel'] as const) {
	test(`${scheme}: text at least 4.5:1, control edges and focus at least 3:1 on every ground`, () => {
		const c = colors(scheme);
		for (const g of GROUNDS) {
			for (const t of TEXTS) expect(`${t}/${g} ${contrast(c[t], c[g]) >= 4.5}`).toBe(`${t}/${g} true`);
			for (const e of ['border', 'pulse']) expect(`${e}/${g} ${contrast(c[e], c[g]) >= 3}`).toBe(`${e}/${g} true`);
		}
		expect(contrast(c['on-signal'], c.signal)).toBeGreaterThanOrEqual(4.5);
	});
}
test('the dark set overrides exactly the roles of spec 4.1', () => {
	expect(colors('hell').page).toBe('#f3ebe4');
	expect(colors('dunkel').page).toBe('#090b0c');
	expect(colors('dunkel')['ampel-rot']).toBe(colors('hell')['ampel-rot']);
	expect(colors('dunkel').footage).toBe('#0d1013');
});
test('components carry no fixed colours', () => {
	for (const file of new Glob('src/**/*.svelte').scanSync('.')) {
		const css = readFileSync(file, 'utf8').split('<style>')[1]?.replace(/\/\*[\s\S]*?\*\//g, '') ?? '';
		expect(`${file}: ${css.match(/#[0-9a-f]{3,8}\b/gi) ?? ''}`).toBe(`${file}: `);
	}
});
```

- [ ] **Step 3: Test laufen lassen**

Run: `bun test src/lib/app/farben.test.ts`
Expected: FAIL, weil `page` und das dunkle Schema fehlen und vier Komponenten feste Werte tragen.

- [ ] **Step 4: Farbsätze eintragen**

Werte wörtlich aus Spec 4.1. Zuordnung der Rollen: Seitengrund `page`, Blatt `ground`, Fläche `surface`, Fläche tief `surface-2`, Kante `border`, Haarlinie `border-soft`, Trennung `divider`, Text `text`, stark `text-strong`, gedämpft `text-muted`, leise `text-faint`, Unbewertet `offen`, Stahlblau `pulse` und `pulse-text`, Kupfer `signal` und `on-signal`, Zustände `state-error`, `state-warning`, `state-success`. Zusätzlich dunkel: `pulse-weak` `#80a5c726`, `scrim` `#000000a6`, `drop-veil` `#14181ce6`. `html` bekommt `--color-page` als Grund, `color-scheme` steht je Satz (`light`, `dark`). Weiße Schrift auf der Videofläche wird `--color-footage-control`; der gedrückte Zustand in der Videoleiste bekommt die Variable `--color-footage-press: #1f262d`.

- [ ] **Step 5: Test laufen lassen**

Run: `bun test src/lib/app/farben.test.ts`
Expected: PASS, 4 Tests.

- [ ] **Step 6: Commit**

```bash
git add src/app.css src/lib/ui src/lib/app/farben.test.ts
git commit -m "feat: add the dark colour set and check every contrast"
```

### Task 2: Schema wählen, erstes Bild, `theme-color`, Startbild

**Files:**
- Create: `src/lib/app/scheme.ts`, `src/lib/app/scheme.svelte.ts`
- Modify: `src/app.html` (Skript nach `%sveltekit.head%`), `src/lib/instance-head.ts`, `src/routes/+layout.svelte:74-80`, `build/manifest.ts` (`background_color`), `src/routes/datenschutz/+page.svelte:24-28`
- Test: `src/lib/app/scheme.test.ts`, `src/lib/instance-head.test.ts`, `build/manifest.test.ts`, `tests/e2e/scheme.spec.ts`, `tests/e2e/test-instance.spec.ts`

**Interfaces:**
- Produces:
```ts
// scheme.ts
export type Scheme = 'hell' | 'dunkel';
export type SchemeChoice = 'geraet' | Scheme;
export const SCHEME_KEY = 'coachreport-farbschema';
export function resolveScheme(stored: string | null, prefersDark: boolean): Scheme;
// scheme.svelte.ts
export const scheme: { choice: SchemeChoice; current: Scheme };   // $state
export function setScheme(choice: SchemeChoice): void;            // 'geraet' removes the entry
export function watchScheme(): () => void;                        // device, storage event
// instance-head.ts: InstanceHead.themeColor: Record<Scheme, string>
```

- [ ] **Step 1: Unit-Tests schreiben**

```ts
test('the stored choice wins, anything else follows the device', () => {
	expect(resolveScheme('hell', true)).toBe('hell');
	expect(resolveScheme('dunkel', false)).toBe('dunkel');
	for (const other of [null, '', 'blau', 'Dunkel']) {
		expect(resolveScheme(other, true)).toBe('dunkel');
		expect(resolveScheme(other, false)).toBe('hell');
	}
});
// instance-head.test.ts
expect(headFor({ name: 'Coachreport', testinstanz: false }).themeColor).toEqual({ hell: '#ffffff', dunkel: '#14181c' });
expect(headFor({ name: 'Coachreport', testinstanz: true }).themeColor).toEqual({ hell: '#14181c', dunkel: '#14181c' });
// manifest.test.ts, both instances
expect(manifest.background_color).toBe('#14181c');
```

- [ ] **Step 2: Browser-Tests schreiben (`scheme.spec.ts`)**

```ts
test.describe('dark device', () => {
	test.use({ colorScheme: 'dark' });
	test('the first picture is dark before the app runs', async ({ page }) => {
		await page.route('**/_app/**/*.js', (r) => r.abort());
		await page.goto('/');
		expect(await background(page)).toBe('rgb(9, 11, 12)');
	});
	test('a stored choice wins over the device, also when it is unreadable rubbish', async ({ page }) => {
		await page.addInitScript(() => localStorage.setItem('coachreport-farbschema', 'hell'));
		await openApp(page);
		expect(await background(page)).toBe('rgb(243, 235, 228)');
		await page.addInitScript(() => localStorage.setItem('coachreport-farbschema', 'blau'));
		await page.reload();
		expect(await background(page)).toBe('rgb(9, 11, 12)');
	});
});
test('a change on the device works at once, without a reload', …);       // page.emulateMedia({ colorScheme: 'dark' })
test('a choice in one window reaches the other', …);                      // localStorage.setItem in page 1, poll background in page 2
test('theme-color follows the scheme on a real instance and stays ink on the test instance', …);
	// ECHT build as in test-instance.spec.ts: '#ffffff' then '#14181c'; test build: '#14181c' in both; exactly one meta
```

`background(page)` liest `getComputedStyle(document.documentElement).backgroundColor`.

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/app/scheme.test.ts src/lib/instance-head.test.ts build/manifest.test.ts` und `bunx playwright test tests/e2e/scheme.spec.ts`
Expected: FAIL, Module und Verhalten fehlen.

- [ ] **Step 4: Umsetzen**

- Das Skript in `app.html` steht hinter `%sveltekit.head%`, damit es das Meta schon findet. Es liest den Schlüssel in `try/catch`, setzt `data-schema` an `<html>` und den Inhalt von `meta[name=theme-color]` aus dessen `data-hell` oder `data-dunkel`. Es kennt die Instanz nicht.
- `+layout.svelte` schreibt ein einziges Meta mit `content`, `data-hell` und `data-dunkel` und ruft `watchScheme()` in `onMount`. `scheme.current` beginnt im Browser mit dem Wert aus `data-schema`.
- `setScheme` fängt Fehler beim Schreiben ab; die Wahl gilt dann bis zum Neuladen.
- Datenschutz, unter „Was auf deinem Gerät bleibt“ als letzter Punkt: „Deine Wahl für helles oder dunkles Schema.“
- `test-instance.spec.ts:45`: `background_color` ist jetzt `#14181c`.

- [ ] **Step 5: Tests laufen lassen**

Run: die Befehle aus Step 3 und `bunx playwright test tests/e2e/test-instance.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/app.html src/lib src/routes build tests/e2e
git commit -m "feat: follow the device or the chosen colour scheme from the first picture"
```

### Task 3: PC ab 900 px und neue Trefferflächen

**Files:**
- Modify: `src/lib/app/layout.svelte.ts:10`, `src/app.css` (`--ziel`, `@custom-variant breit`, Felder), alle Dateien mit `min-width: 1024px` (`grep -rln "1024px" src`: 15 Dateien)
- Modify: `src/lib/ui/{TextField,TextArea}.svelte` (Schriftgröße)
- Test: `src/lib/app/layout.test.ts`, `tests/e2e/frame.spec.ts:29`

**Interfaces:**
- Produces: `BREIT_QUERY = '(min-width: 900px) and (min-height: 500px)'`; Variablen `--ziel` (44 px, mit Maus am PC 32 px), `--ziel-klein` (40 px, mit Maus am PC 32 px), `--feld` (16 px bei `pointer: coarse`, sonst 15 px); Zeiten `--dur-druck` 100 ms, `--dur-ampel` 160 ms, `--dur-merkmal` 220 ms, `--dur-blatt` 260 ms. `--dur-1` wird `--dur-ampel`, an Knöpfen `--dur-druck`; `--dur-2` wird `--dur-blatt`.

- [ ] **Step 1: Tests schreiben**

```ts
// layout.test.ts
test('every wide media query in src is BREIT_QUERY', () => {
	for (const file of new Glob('src/**/*.{svelte,css}').scanSync('.')) {
		for (const [query] of readFileSync(file, 'utf8').matchAll(/\(min-width: \d+px\) and \(min-height: \d+px\)/g)) {
			expect(`${file} ${query}`).toBe(`${file} (min-width: 900px) and (min-height: 500px)`);
		}
	}
	expect(BREIT_QUERY).toBe('(min-width: 900px) and (min-height: 500px)');
});
// frame.spec.ts replaces 'wide layout from 1024 × 500'
test('wide layout from 900 × 500', …);   // 900×499 handy, 900×500 breit, 899×500 handy
test('text fields have 16 px on a touch device and 15 px with a mouse', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/app/layout.test.ts` und `bunx playwright test tests/e2e/frame.spec.ts`
Expected: FAIL mit `1024px`.

- [ ] **Step 3: Umsetzen**

Grenze überall ersetzen. Die Maße mit Maus gelten unter `@media (min-width: 900px) and (min-height: 500px) and (pointer: fine)`. Kommentare zur Grenze in `layout.svelte.ts` und `app.css` nachziehen.

- [ ] **Step 4: Tests laufen lassen**

Run: die Befehle aus Step 2 und `bunx playwright test tests/e2e/rate.spec.ts tests/e2e/steps.spec.ts`
Expected: PASS. Bricht ein alter Test an der Grenze von 1024 px, zieht seine Fensterbreite mit.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: use the wide layout from 900 px and smaller tap targets"
```

### Task 4: Bogen mit Griff und Verlauf

**Files:**
- Create: `src/lib/app/nav.svelte.ts`, `src/lib/app/gestures.ts`, `src/lib/ui/drag.ts`
- Modify: `src/lib/ui/Sheet.svelte`, `src/app.d.ts`, `src/routes/+layout.svelte`; Nutzer des Bogens: `src/lib/ui/{StorageSheet,ConflictSheet,DeleteReportSheet,FeedbackSheet,LoadReportFile}.svelte`, `src/lib/testing/Bausteine.svelte`, `src/routes/+page.svelte:161`, `src/routes/report/+page.svelte`, `src/routes/report/angaben/+page.svelte:291,358-376`, `src/routes/report/bewerten/+page.svelte:295`
- Test: `src/lib/app/gestures.test.ts`, `tests/e2e/sheets.spec.ts`, `tests/e2e/frame.spec.ts:54`

**Interfaces:**
- Produces:
```ts
// app.d.ts, namespace App
interface PageState { tiefe?: number; bogen?: SheetKey[] }
// nav.svelte.ts
export type SheetKey = 'menue' | 'speicher' | 'installieren' | 'feedback' | 'neu' | 'auswahl' | 'inhalt'
	| 'loeschen' | 'video' | 'video-entfernen' | 'disziplin' | 'konflikt' | 'vorschau' | 'hinweis';
export const sheets: { readonly top: SheetKey | null; has(key: SheetKey): boolean };
export function openSheet(key: SheetKey): Promise<void>;    // new entry; replaces the content if a sheet is open
export function stackSheet(key: SheetKey): Promise<void>;   // one level above, only 'auswahl'
export function closeSheet(): void;                          // one level back
export function go(href: string, o?: { replace?: boolean }): Promise<void>;  // a page; takes the entry of an open sheet
export function goStart(): void;                             // back to the start page, or replaces the entry
export function dropRestoredSheets(): void;                  // after a reload
// Sheet.svelte props
{ name: SheetKey; title: string; busy?: boolean; children: Snippet; footer?: Snippet }
// gestures.ts
export const WEG = 12, ACHSE = 1.5;
export type Axis = 'waagerecht' | 'senkrecht';
export function axisOf(dx: number, dy: number): Axis | null;   // null below WEG
// drag.ts
export type DragMove = { dx: number; dy: number; vx: number; vy: number; x: number; y: number };  // px, px per ms
export function drag(o: { axis?: Axis; margin?: number; except?: string; onstart?: (axis: Axis) => boolean | void;
	onmove: (m: DragMove) => void; onend: (m: DragMove, cancelled: boolean) => void }): Attachment<HTMLElement>;
```

- [ ] **Step 1: Unit-Test für die Achse**

```ts
test('a gesture starts at 12 px; it is horizontal above 1.5 times the vertical way', () => {
	expect(axisOf(11, 0)).toBeNull();
	expect(axisOf(12, 0)).toBe('waagerecht');
	expect(axisOf(-30, 19)).toBe('waagerecht');
	expect(axisOf(30, 20)).toBe('senkrecht');
	expect(axisOf(0, 12)).toBe('senkrecht');
});
```

- [ ] **Step 2: Browser-Tests schreiben (`sheets.spec.ts`, am Bogen „Speicher“ der Übersicht)**

```ts
test('cross, curtain, Esc, handle and Back all close a sheet the same way', async ({ page }) => {
	for (const close of [byCross, byCurtain, byEscape, byHandle, byBack]) {
		await open(page);
		const depth = await page.evaluate(() => history.length);
		await close(page);
		await expect(sheet(page)).toBeHidden();
		await expect(page).toHaveURL('/');
		await expect(storageButton(page)).toBeFocused();
		expect(await page.evaluate(() => history.length)).toBe(depth);
	}
});
test('dragging the handle less than 80 px springs back', …);                // 79 px: visible, 80 px: hidden
test('the focus starts on the title, not on the first button', …);         // heading focused; replaces frame.spec.ts:54
test('two quick taps on the cross close one level only', …);              // dispatch 2 clicks in one task; URL stays, page behind stays
test('after a reload no sheet is open, and one Back leaves the page', …); // /impressum → / → sheet → reload → goBack → /impressum
test('a report keeps its fragment while a sheet opens and closes', …);    // /report/bewerten#ID, „Freigeben“ in the strip
```

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/app/gestures.test.ts` und `bunx playwright test tests/e2e/sheets.spec.ts`
Expected: FAIL, Module fehlen.

- [ ] **Step 4: Umsetzen**

- `openSheet`: `goto(page.url, { shallow: true, persistState: true, state: { tiefe: t + 1, bogen: [key] } })`; ist schon ein Bogen offen, `replace: true` und nur der letzte Schlüssel der Liste ändert sich. `go` schreibt `{ tiefe }`, aus einem offenen Bogen mit `replace: true`. `goStart`: `history.go(-tiefe)`, bei Tiefe 0 `goto('/', { replace: true })`.
- Zu sehen ist immer nur `sheets.top`. `stackSheet` legt nur im Verlauf eine Ebene darüber, der Bogen darunter kommt beim Schließen zurück.
- `closeSheet` ist gesperrt, bis `page.state.bogen` sich geändert hat, sonst schließt ein Doppeltipp zwei Ebenen.
- `dropRestoredSheets` läuft einmal in `onMount` von `src/routes/+layout.svelte`: Trägt der geladene Eintrag Bögen, geht es um deren Anzahl zurück; bis dahin meldet `sheets.top` `null`.
- `Sheet.svelte` bleibt ein `<dialog>` mit `showModal()`. `oncancel` verhindert das Schließen und ruft `closeSheet()`; schließt der Browser trotzdem selbst (`onclose`, während `sheets.top` noch der eigene Name ist), ruft auch das `closeSheet()`. `busy` sperrt alle Wege. Am Handy unten mit Griff, höchstens 640 px, am PC mittig mit höchstens 520 px.
- Der Fokus geht auf den Titel (`tabindex="-1"`). Beim Schließen geht er auf das Element zurück, das ihn beim Öffnen hatte, auch von „auswahl“ zurück in den Bogen darunter.
- `drag`: Zeigerereignisse, dazu ein nicht passiver `touchmove`-Zuhörer, der nach Beginn der Geste `preventDefault()` ruft (Spec 7.4). Die Geschwindigkeit kommt aus den letzten sechs Bewegungen.
- `storageSheet.open = true` wird überall `openSheet('speicher')`. Rückfragen mit Daten (Disziplin, Ersetzen) behalten ihre Daten im Zustand der Seite und zeigen nur, wenn Name und Daten da sind.

- [ ] **Step 5: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün.

- [ ] **Step 6: Beide Schemata ansehen**

Mit einem Playwright-Skript im Scratchpad Bilder aller heutigen Seiten machen, je hell und dunkel, 360 × 680 und 1280 × 720 px, dazu Installationsseite, Weigerungsseite und Schleier beim Ziehen. Erwartet: keine weißen Flächen im Dunkeln, keine unlesbare Schrift. Abweichungen hier beheben.

- [ ] **Step 7: Commit**

```bash
git add src tests/e2e
git commit -m "feat: give every sheet a handle and an entry in the history"
```

- [ ] **Step 8 (Go): Startbild und Statusleiste am S21 FE**

Das Startbild zeigt nur eine installierte Web-App unter einer echten Adresse. Nach Go: `bash scripts/deploy.sh --test`, installieren, in beiden Schemata starten. Festhalten: Startbild, Navigationsleiste, Statusleiste nach Umstellen des Geräts, Samsung Internet (Spec 18, Zeilen 1 bis 3). Stört das dunkle Startbild im hellen Schema, `background_color` auf `#ffffff` zurücksetzen und den Test aus Task 2 mitziehen. Ohne Go wandert der Punkt in Task 26, als `skipped: kein Go für die Testinstanz`.

---

## Lieferung 2: Start, Menü, „Neuer Report“

### Task 5: Report anlegen, ohne Entwurf im Fenster

**Files:**
- Create: `src/lib/report/choice.ts`
- Modify: `src/lib/report/session.svelte.ts:102` (neben `draft`), `src/lib/report/current.svelte.ts:157` (neben `startDraft`), `src/lib/report/route.ts`, `tests/e2e/helpers.ts`
- Test: `src/lib/report/choice.test.ts`, `src/lib/report/session.test.ts`, `src/lib/report/current.test.ts`, `src/lib/report/route.test.ts`

**Interfaces:**
- Produces:
```ts
// choice.ts
export function featuresOf(c: Catalog, disziplin: string): CatalogMerkmal[];
export function startSelection(c: Catalog, disziplin: string, auswahl: string[]): string[];   // only features of the discipline; all if none is left
export function mergeSelection(alt: string[], hier: string[], neu: string[]): string[];       // keeps choices of features that are not in `hier`
// session.svelte.ts
static create(catalog: Catalog, prefs: Prefs, db: IDBDatabase, start: { disziplin: string; auswahl: string[] }): ReportSession;
// current.svelte.ts
export type Checked = { file: File; dauer: number };
export function createReport(catalog: Catalog, start: { disziplin: string; auswahl: string[]; video?: Checked }): Promise<string | null>;
// route.ts
export function resumeHref(r: ReportData): string;    // spec 5.1; until task 10 to the old steps
// tests/e2e/helpers.ts
export const REPORT_ID: string;
export function seedReport(page: Page, s?: Seed): Promise<void>;                 // `seed` and `Seed` from rate.spec.ts:16-62, plus `id?: string`
export function allReports(page: Page): Promise<ReportRecord[]>;
```

- [ ] **Step 1: Tests schreiben**

```ts
// choice.test.ts, with the delivered catalog
test('counts only features of the discipline: 17 for Ski, 16 for Snowboard', …);
test('a switch of the discipline keeps the choice; if nothing of it is left, all features count', () => {
	expect(startSelection(catalog, 'Ski', ['gb1', 'gb2'])).toEqual(['gb1', 'gb2']);
	expect(startSelection(catalog, 'Snowboard', [onlySki])).toHaveLength(16);
});
test('mergeSelection keeps hidden choices of the other discipline', () => {
	expect(mergeSelection(['a', 'x'], ['a', 'b'], ['b'])).toEqual(['x', 'b']);
});
// session.test.ts
test('create makes a report with discipline, choice and the last task, stored with the first save', …);
// current.test.ts, replaces 'a superseded attach leaves the state of a draft …'
test('createReport stores one record, holds its lock and opens it', …);
test('two calls at once create one report', async () => {
	const [a, b] = await Promise.all([createReport(catalog, start), createReport(catalog, start)]);
	expect(a).toBe(b!);
	expect(await listReports(db)).toHaveLength(1);
});
test('with a full storage the report stays open in the window, unsaved', …);  // current.id set, saveState.full true
// route.test.ts
test('resumeHref: open features, then faults, then share (spec 5.1)', () => {
	expect(resumeHref(r({ rated: 3 }))).toContain('/bewerten#');
	expect(resumeHref(r({ rated: 17 }))).toContain('/fehler#');
	expect(resumeHref(r({ rated: 17, ranked: 1 }))).toContain('/weitergeben#');
	expect(resumeHref(r({ selected: 0 }))).toContain('/bewerten#');
});
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/report`
Expected: FAIL, Funktionen fehlen.

- [ ] **Step 3: Umsetzen**

`create` baut auf `newReport` auf, setzt die Auswahl aus `startSelection` und ist sofort speicherbar. `createReport` verlässt den offenen Report wie `startDraft`, nimmt die Sperre, ruft `store()` und bei einem Video `takeVideo`. Läuft schon ein Aufruf, liefert der zweite dessen Versprechen. `draft` und `startDraft` bleiben bis Task 8.

- [ ] **Step 4: Tests laufen lassen**

Run: `bun test src/lib/report` und `bunx playwright test tests/e2e/rate.spec.ts` (nutzt jetzt `seedReport`)
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/report tests/e2e
git commit -m "feat: create a report in one step from discipline, choice and video"
```

### Task 6: Startseite

**Files:**
- Create: `src/lib/ui/ResumeCard.svelte`
- Modify: `src/routes/+page.svelte` (neu gefasst), `src/lib/ui/{ReportRow,Header,Icon}.svelte`, `src/lib/ui/InstallPage.svelte`
- Test: `tests/e2e/start.spec.ts`, `tests/e2e/overview.spec.ts`, `tests/e2e/install.spec.ts`

**Interfaces:**
- Consumes: `resumeHref`, `seedReport`, `go`, `openSheet`.
- Produces: `ResumeCard` mit `{ row: RowView; href: string }`; `Header` mit `menu?: boolean` (Zeichen rechts, öffnet `menue`).

- [ ] **Step 1: Browser-Tests schreiben (`start.spec.ts`)**

```ts
test('phone: "Neuer Report" lies at the bottom, "Weiter bei" above it, the rest rolls', …);
	// 360 × 680, 12 reports: both boxes inside the window before and after scrolling the list to its end; at least 44 px high
test('"Weiter bei Mara K." shows the report changed last, the list the others, newest first', …);
test('a row shows rider, task, discipline, date, storage, the strip and "11 von 17"', …);
test('a tap leads to the first open feature, to the faults, or to sharing (spec 5.1)', …);
test('PC: one panel of at most 1040 px with "Weiter bei", "Neuer Report" and the table', …);
	// 1440 × 810: width <= 1040; column headers; storage button in the title row
test('without a report: three lines and the sentence about the videos', …);
	// „Aus einer Fahrt wird ein Report“, „Videos bleiben auf diesem Gerät, ohne Konto und ohne Server.“
test('a name of 80 characters without a space stays on one line, without one it says "Ohne Namen"', …);
	// 320 and 360 px: document.documentElement.scrollWidth === innerWidth, height of the name = one line
test('a waiting version shows below the header, with "Jetzt aktualisieren"', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/start.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

Aufbau und Reihenfolge nach Spec 5.1, Aussehen nach dem Entwurf (Station „Start“). `rowView`, `loadOverview` und das Nachführen über `onBroadcast` bleiben. Am iPhone steht der Satz „Wer … vom Home-Bildschirm entfernt, löscht alle Reports.“ unter dem Kopf. „Neuer Report“ führt bis Task 8 noch auf `/report/angaben`. Der Fuß bleibt bis Task 7.

**Tests wandern:** `overview.spec.ts` behält Speicher, Fenster und Kopien; „first start“ und „sorted by geaendert“ ziehen nach `start.spec.ts`. `install.spec.ts:159` sucht den Satz unter dem Kopf.

- [ ] **Step 4: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/start.spec.ts tests/e2e/overview.spec.ts tests/e2e/install.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: build the start page from the thumb up"
```

### Task 7: Menü, Installieren, Speicher

**Files:**
- Create: `src/lib/ui/MenuSheet.svelte`, `src/lib/ui/InstallSheet.svelte`
- Modify: `src/lib/ui/{StorageSheet,FeedbackSheet,LegalPage}.svelte`, `src/routes/+page.svelte` (Fuß entfällt)
- Test: `tests/e2e/start.spec.ts`, `tests/e2e/{install,feedback,versions,test-instance,scheme}.spec.ts`

**Interfaces:**
- Consumes: `setScheme`, `scheme`, `openSheet`, `versions`, `VERSION_LABEL`, `installAvailable`, `persistence`, `storageLine`.
- Produces: Bögen `menue` und `installieren`. Beide hängen in `src/routes/+page.svelte`, `speicher` weiter im Wurzel-Layout.

- [ ] **Step 1: Browser-Tests schreiben**

```ts
test('the menu from below: scheme, storage, install, feedback, about, privacy, imprint', …);
	// order by the bounding boxes, bottom first; „Installieren“ and „Feedback geben“ absent without offer and service
test('the scheme chosen in the menu survives a reload and reaches a second window', …);   // radio „Dunkel“
test('at the top of the menu: name with addition, offline state and version', …);
test('"Installieren" explains storage and offers the button; after a refusal only the sentence', …);
test('a legal page opened from the menu leads back to the start page without a sheet', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/start.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

Reihenfolge und Bedingungen nach Spec 5.2. „Installieren“ steht im Menü, wenn `installAvailable.offer`, `installAvailable.refused` oder `persistence.denied` gilt; der Bogen dahinter trägt die Sätze aus Spec 1, 4.7 und 9.3 mit dem vorhandenen `InstallButton`. Links auf Pflichtseiten gehen über `go`, damit der Bogen keinen Eintrag hinterlässt. „Speicher“ zeigt die belegte Menge.

**Tests wandern:** Alle Sätze aus dem alten Fuß werden in `install.spec.ts`, `overview.spec.ts:230`, `versions.spec.ts:189`, `test-instance.spec.ts` und `feedback.spec.ts:115` über das Menü gesucht. Die Installationsseite behält ihren eigenen Fuß.

- [ ] **Step 4: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/start.spec.ts tests/e2e/install.spec.ts tests/e2e/feedback.spec.ts tests/e2e/versions.spec.ts tests/e2e/test-instance.spec.ts tests/e2e/scheme.spec.ts tests/e2e/legal-routes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: gather settings, storage and legal pages in one menu"
```

### Task 8: Bogen „Neuer Report“ mit Merkmalsauswahl

**Files:**
- Create: `src/lib/video/choose.svelte.ts`, `src/lib/ui/NewReportSheet.svelte`, `src/lib/ui/FeatureChoice.svelte`
- Modify: `src/lib/ui/LoadReportFile.svelte`, `src/lib/app/drop.ts`, `src/routes/+page.svelte`, `src/routes/report/angaben/+page.svelte` (ohne Kennung zur Startseite), `src/lib/report/{current.svelte,session.svelte,route}.ts` (Entwurf entfernen: `startDraft`, `draft`, `withoutDiscipline`, `NEW_REPORT_HREF`)
- Test: `src/lib/app/drop.test.ts`, `tests/e2e/new-report.spec.ts`, `tests/e2e/{drop,share,report-page}.spec.ts`, `src/lib/report/session.test.ts`

**Interfaces:**
- Consumes: `createReport`, `Checked`, `startSelection`, `featuresOf`, `stackSheet`, `resumeHref`.
- Produces:
```ts
// choose.svelte.ts: spec 1, 5.1, for the new report and for every station
export class VideoChoice {
	checking: boolean; note: VideoNote | null; large: Checked | null;   // $state
	constructor(ready: (c: Checked) => void);
	check(file: File): Promise<void>;
	acceptLarge(): void;
	clear(): void;
}
// FeatureChoice.svelte props
{ merkmale: CatalogMerkmal[]; disziplin: string; auswahl: string[]; stufen?: Record<string, Ampel | null>;
  onchange: (auswahl: string[]) => void }          // called only with at least one feature
// drop.ts
export type DropPage = 'start' | 'angaben' | 'bewerten-ohne-video' | 'bewerten-mit-video' | 'andere';
```

- [ ] **Step 1: Browser-Tests schreiben (`new-report.spec.ts`, 360 × 680 px)**

```ts
test('four taps from the start to the first rating with a known discipline, five on the very first report', async ({ page }) => {
	await countTaps(page);                                   // counts trusted clicks; choosing the file counts as one more
	await page.getByRole('button', { name: 'Neuer Report' }).click();
	await chooseVideo(page, 'tests/fixtures/quer-2s.mp4');  // click on „Video wählen“ and the file chooser
	await page.getByRole('button', { name: 'gelb' }).click();
	expect(await taps(page)).toBe(4);
	expect((await allReports(page))[0].auswahl).toHaveLength(17);
});
test('closing the sheet leaves no record', …);
test('without a discipline each way says "Wähle zuerst die Disziplin." and creates nothing', …);  // three buttons; row says „Alle Merkmale“
test('three of 17 features: the row says "3 von 17 Merkmalen", the report counts three', …);
test('none chosen: "Fertig" says "Wähle mindestens ein Merkmal."; closing keeps the last choice', …);
test('Snowboard counts 16; a switch of the discipline keeps the choice', …);
test('an unreadable, a large and a camcorder video show their message in the sheet, without a record', …); // ton.m4a, hooks.largeVideoBytes
test('two quick taps on "Ohne Video beginnen" create one report', …);     // two clicks in one task; allReports has length 1
test('Back closes "Merkmale wählen" first, then the sheet', …);           // focus returns to „Ändern“
test('a report file loads from the sheet; its messages and the question stand in it', …);
```

`drop.test.ts`: Auf `start` ergibt ein Video `video-neuer-report`, eine andere Datei `report-datei`.

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/app/drop.test.ts` und `bunx playwright test tests/e2e/new-report.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

- Reihenfolge und Wortlaut nach Spec 5.3, Liste nach Spec 8.2. `VideoChoice` übernimmt den Ablauf aus `src/routes/report/angaben/+page.svelte:149-182`; die Seite benutzt ihn dann selbst.
- Die Auswahl im Bogen geht über alle Kennungen des Katalogs und beginnt mit allen; gezählt und angelegt wird mit `startSelection`.
- Nach dem Anlegen: `go('/report/bewerten#…')`. Der Eintrag des Bogens wird dabei zum Eintrag der Station.
- Ablegen am PC (Spec 10): mit bekannter Disziplin sofort anlegen, sonst öffnet sich der Bogen, und das geprüfte Video wartet darin. Fehler beim Laden einer abgelegten Report-Datei stehen auf der Startseite.
- Nach dem Laden führt `resumeHref` zur Station. „Diesen Report gibt es schon“ ist der Bogen `konflikt` und ersetzt den Inhalt.
- `chooseDiscipline` behält nur den Wechsel der Disziplin.

**Tests wandern:** Es entfallen (Spec 14, „neuer Report als Entwurf“): `report-page.spec.ts:63` und `:72`, `session.test.ts:107`, `:116`, `:123`, `:141`, `:641`. `session.test.ts:341` und `:628` arbeiten mit `create`. `report-page.spec.ts:248`, `drop.spec.ts:81-141` und `share.spec.ts:341-480` (Laden) gehen über den Bogen.

- [ ] **Step 4: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: start a report from one sheet with discipline, features and video"
```

---

## Lieferung 3: Rahmen des Reports

### Task 9: Lage von Video, Blatt und Ampel

**Files:**
- Create: `src/lib/report/lage.ts`
- Modify: `src/lib/report/route.ts` (Typ `StationKey`)
- Test: `src/lib/report/lage.test.ts`

**Interfaces:**
- Produces:
```ts
export type Anordnung = 'handy' | 'quer' | 'pc';
export type VideoArt = 'hoch' | 'quer' | 'ohne';                       // hoch: taller than wide
export type LageInput = {
	anordnung: Anordnung; station: StationKey; haelfte: 1 | 2;
	breite: number; hoehe: number;       // area below the test band and the strip, CSS px
	volleHoehe: number;                  // the same without a keyboard
	kopf: number; video: VideoArt; ratio: number;                         // ratio: width / height
	tastatur: boolean; rand: { rechts: number; unten: number; links: number };
};
export type Rect = { x: number; y: number; b: number; h: number };
export type Stellung = { video: { x: number; y: number; k: number } | null; blatt: number; ampel: Rect | null };
export type Lage = {
	mass: { b: number; h: number };      // the <video> before scaling
	klein: Stellung; gross: Stellung;    // equal unless `zweiGroessen`
	zweiGroessen: boolean; ampelForm: 'spalte' | 'reihe';
	zeit: Rect | null; titel: Rect; werkzeug: Rect | null; koerper: Rect;  // koerper: rolling part of the sheet in `gross`
	spalte: Rect | null; liste: Rect | null;                              // PC
};
export function lage(e: LageInput): Lage;
export function zwischen(l: Lage, p: number): Stellung;                 // 0 klein … 1 gross
```
`StationKey` kommt aus `route.ts` (Task 10); bis dahin steht der Typ `'fahrt' | 'bewerten' | 'fazit' | 'teilen'` schon dort.

- [ ] **Step 1: Tests schreiben**

```ts
const PHONES = [[360, 680], [390, 732], [320, 568]] as const;
const RATIOS = { hoch: 9 / 16, quer: 16 / 9, quadrat: 1, breit: 21 / 9 };

test('360 × 680, upright video: at least 285 px wide, bars at most 164 px (spec 1)', () => {
	const l = lage(phone({ breite: 360, hoehe: 680, video: 'hoch', ratio: 9 / 16 }));
	expect(l.mass.b * l.klein.video!.k).toBeGreaterThanOrEqual(285);
	expect(44 + l.zeit!.h + l.titel.h + l.werkzeug!.h).toBeLessThanOrEqual(164);
	expect(l.klein.ampel!.b).toBeGreaterThanOrEqual(64);
	expect(l.klein.ampel!.b).toBeLessThanOrEqual(78);
});
test('680 × 360 held sideways: the video is at least 570 px wide', …);
test('the large sheet leaves 36 % of the height, at least 188 px', …);
test('with the keyboard: bars give way, the video takes at most 27 % of the full height, or nothing', …);
	// fahrt/1 and fazit/1: video null; fahrt/2 and fazit/2: 27 %
test('without a video: 52 px in Bewerten, no time bar; nothing elsewhere', …);
test('PC: column b/3 between 400 and 480, 440 with the list; the list of 320 from 1200 px with an upright video', …);
	// 1280 × 720 hoch: spalte.b 427, liste.b 320, time bar 88 (stage below 760); 1440 × 810 quer: 480, null, 48
test('nothing overlaps and the video stays whole, in every size, station and video', () => {
	for (const e of everyInput()) for (const p of [0, 0.5, 1]) {
		const s = zwischen(lage(e), p);
		expect(inside(videoRect(lage(e), s), area(e))).toBe(true);
		expect(overlap(rects(lage(e), s))).toEqual([]);      // video, ampel, zeit, titel, werkzeug, spalte, liste
	}
});
test('square and 21:9 videos and 320 × 568 leave at least 80 px to write in, also with a keyboard of 300 px', …);   // koerper.h
```

`everyInput()` geht über die Handys, 680 × 360, 1280 × 720, 1440 × 810, alle vier Verhältnisse und „ohne“, alle Stationen, beide Hälften, mit und ohne Tastatur.

- [ ] **Step 2: Test laufen lassen**

Run: `bun test src/lib/report/lage.test.ts`
Expected: FAIL, Modul fehlt.

- [ ] **Step 3: `lage` umsetzen**

Diese Maße legen das Ergebnis fest; `s` ist die Höhe der Bühne, `k = min(1, s / mass.h)`, das Video steht unten bündig auf der Bühne.

| Handy | Wert |
|---|---|
| Titelzeile | 40, unter 340 px Breite 56 |
| Zeitleiste | 36; 0 ohne Video, bei Tastatur, in „Teilen“ |
| Werkzeugleiste | 44 (in „Teilen“ 64) + `rand.unten`; 0 bei Tastatur |
| `mass`, hoch gefilmt | Höhe `min(volleHoehe − kopf − 36 − Titel − 44 − rand.unten, (breite − 64) / ratio)` |
| `mass`, sonst | Breite `min(breite, 0,42 · volleHoehe · ratio)` |
| `s` klein, Bewerten hoch | `hoehe − kopf − Zeit − Titel − Werkzeug` |
| `s` groß, Bewerten hoch | `max(188, round(0,36 · hoehe))`; bei Tastatur ist klein gleich groß, 27 % |
| `s`, Bewerten quer / ohne | `mass.h`, bei Tastatur höchstens 27 % / 52, bei Tastatur 0 |
| `s`, Fahrt 1 und Fazit | höchstens 27 % von `volleHoehe`; bei Tastatur 0, in Fazit 2 bleiben 27 % |
| `s`, Fahrt 2 | höchstens 36 %, bei Tastatur 27 % |
| `s`, Teilen | `round(0,36 · hoehe)` für die Vorschau, `video` ist `null` |
| 27 % bei Tastatur | `min(round(0,27 · volleHoehe), hoehe − kopf − Titel − 80)`, damit auf kleinen Handys Platz zum Schreiben bleibt |
| Ampel als Spalte (Bewerten hoch) | Breite `clamp(breite − mass.b, 64, 78)`, Feld `floor(clamp(min(gross − 8, kopf + klein − 4 − hoehe / 2) / 4, 44, 50))`, unterer Rand 4 px über der Zeitleiste; entfällt, wenn die Bühne unter 184 px hoch ist (nur mit Tastatur auf kleinen Handys) |
| Ampel als Reihe | 60 hoch über der Werkzeugleiste, Felder 48; entfällt bei Tastatur |
| waagerecht | hoch gefilmt klein links bündig, sonst mittig in der Breite ohne Ampelspalte |

Quer gehalten: unten 36 + `rand.unten`, rechts 54 + `rand.rechts` Ampel, links 52 + `rand.links` Werkzeuge, das Video ganz und mittig im Rest. PC: Spalte `round(clamp(breite / 3, 400, liste ? 440 : 480))`, Liste 320 bei hoch gefilmtem Video ab 1200 px in „Bewerten“, Zeile unter der Bühne 48, unter 760 px Bühnenbreite 88, das Video ganz und mittig.

- [ ] **Step 4: Test laufen lassen**

Run: `bun test src/lib/report/lage.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/report/lage.ts src/lib/report/lage.test.ts src/lib/report/route.ts
git commit -m "feat: compute where video, sheet and traffic light stand"
```

### Task 10: Vier Stationen in einem Rahmen, alte Adressen

**Files:**
- Create: `src/lib/report/frame.svelte.ts`, `src/routes/report/(stationen)/+layout.svelte`, `src/routes/report/(stationen)/{fahrt,bewerten,fazit,teilen}/+page.svelte`, `src/lib/ui/{ReportHeader,Stage,TimeBar,ToolBar,Panel,OldAddress}.svelte`, `src/lib/ui/{RideDetails,OverallImpression,Ranking,Measures,Share}.svelte`
- Modify: `src/lib/report/route.ts`, `src/lib/video/player.svelte.ts`, `src/routes/report/{+page,angaben/+page,gesamtbild/+page,merkmale/+page,fehler/+page,korrekturmassnahmen/+page,weitergeben/+page}.svelte` (nur noch `OldAddress`)
- Modify: `scripts/pruef-live.sh:82` (dazu `/report/fahrt`; `deploy/site.conf` passt schon, `try_files {path} {path}.html`)
- Delete: `src/routes/report/bewerten/+page.svelte` (zieht in die Gruppe)
- Test: `src/lib/report/route.test.ts`, `tests/e2e/stations.spec.ts`, `tests/e2e/{rate,steps,report-page,share,drop}.spec.ts`

**Interfaces:**
- Consumes: `lage`, `zwischen`, `go`, `goStart`, `ReportPlayer`.
- Produces:
```ts
// route.ts (STEPS, stepHref, stepPosition, stepName, stepStatus and reportHref go)
export type StationKey = 'fahrt' | 'bewerten' | 'fazit' | 'teilen';
export const STATIONS: readonly { key: StationKey; name: string }[];   // Fahrt, Bewerten, Fazit, Teilen
export function stationHref(s: StationKey, id: string): string;
export function resumeStation(r: ReportData): StationKey;              // resumeHref uses it
export type OldStep = 'report' | 'angaben' | 'gesamtbild' | 'merkmale' | 'fehler' | 'korrekturmassnahmen' | 'weitergeben';
export function forward(old: OldStep, r: ReportData | null): { station: StationKey; haelfte: 1 | 2 };
export function stationStatus(r: ReportData, video: string): Record<StationKey, string>;
export function formatZeit(seconds: number): string;                    // hundredths: „6,82“, from 60 s „1:06,82“
// frame.svelte.ts
export class ReportFrame {
	readonly player: ReportPlayer; readonly station: StationKey; readonly report: ReportData | null; readonly nurLesen: boolean;
	haelfte: 1 | 2; gross: boolean; readonly anordnung: Anordnung; readonly lage: Lage; readonly tastatur: boolean;
	merkmal: string | null; readonly liste: { id: string; kurz: string; ampel: Ampel | null }[];
	select(id: string): void;            // from the content sheet and the list
	step(dir: 1 | -1): void;             // tool bar arrows: feature, at the ends the neighbour station
	measure(area: HTMLElement, head: HTMLElement): () => void;
}
export function provideFrame(): ReportFrame;
export function useFrame(): ReportFrame;
export function openHalf(h: 1 | 2): void;   // the next station opened starts with this half
```

- [ ] **Step 1: Unit-Tests schreiben (`route.test.ts`)**

```ts
test('old addresses lead to their station and half (spec 6.1)', () => {
	expect(forward('angaben', null)).toEqual({ station: 'fahrt', haelfte: 1 });
	expect(forward('gesamtbild', null)).toEqual({ station: 'fahrt', haelfte: 2 });
	expect(forward('merkmale', null)).toEqual({ station: 'bewerten', haelfte: 1 });
	expect(forward('fehler', null)).toEqual({ station: 'fazit', haelfte: 1 });
	expect(forward('korrekturmassnahmen', null)).toEqual({ station: 'fazit', haelfte: 2 });
	expect(forward('weitergeben', null)).toEqual({ station: 'teilen', haelfte: 1 });
	expect(forward('report', allRated)).toEqual({ station: 'fazit', haelfte: 1 });
});
test('formatZeit shows hundredths', () => {
	expect([0, 6.824, 59.999, 66.82].map(formatZeit)).toEqual(['0,00', '6,82', '1:00,00', '1:06,82']);
});
```
Die Tests zur Kennung im Fragment laufen mit `stationHref` weiter.

- [ ] **Step 2: Browser-Tests schreiben (`stations.spec.ts`)**

```ts
test('every old address leads to its station, without an entry of its own', …);   // 7 addresses; goBack leaves the app page before
test('without an ID or with an unknown one every address leads to the start page', …);
test('the video is one element that plays on through a change of station', async ({ page }) => {
	await openStation(page, 'bewerten', { video: 'quer' });
	await page.evaluate(() => { const v = document.querySelector('video')!; (v as any).probe = 1; return v.play(); });
	await page.getByRole('tab', { name: 'Fazit' }).click();
	expect(await page.evaluate(() => { const v = document.querySelector('video')!; return [(v as any).probe, v.paused, document.querySelectorAll('video').length]; })).toEqual([1, false, 1]);
});
test('slow motion and position stay from Fahrt to Fazit; in Teilen the video rests', …);
test('phone: the arrows lead from the first feature to Fahrt and from the last to Fazit', …);
test('the cross leads to the start page; Back does not return into the report', …);
	// start → Bewerten → Fazit → Teilen → cross: URL '/', goBack leaves the app; the same after a reload in Teilen
test('a report opened by a link: the cross replaces the station by the start page', …);
test('Back walks through the stations; a change of feature is no entry', …);
test('the header keeps a name of 80 characters on one line at 320 px', …);
test('with an open report no outgoing request carries the ID', …);                // moves from feedback.spec.ts:48
```
`openStation(page, station, seed)` kommt nach `helpers.ts`.

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/report/route.test.ts` und `bunx playwright test tests/e2e/stations.spec.ts`
Expected: FAIL.

- [ ] **Step 4: Rahmen umsetzen**

- Das Layout der Gruppe öffnet den Report aus dem Fragment (`openReport`, bei `current.missing` zur Startseite), erzeugt `ReportFrame` und hält Kopf, `Stage` mit dem `<video>`, `TimeBar`, `ToolBar` und den Inhalt der Station. Es sperrt keinen Zustand je Seite: Merkmal, Blatt und Player leben im Rahmen.
- `ReportPlayer` wird einmal im Rahmen erzeugt. Die Stelle sichert er beim Verbergen des Fensters, beim Wechsel zu „Teilen“ und beim Verlassen des Rahmens. Bei `teilen` bleibt das Element im Dokument, angehalten und verborgen.
- `measure` beobachtet Fläche und Kopf mit `ResizeObserver`. `volleHoehe` ist die größte Höhe bei dieser Breite. `tastatur` gilt, wenn am Handy ein Textfeld den Fokus hat und die Höhe unter 80 % von `volleHoehe` liegt.
- Aus `Lage` werden CSS-Variablen am Rahmen; Video, Blatt und Ampel bewegen sich mit `transform`.
- Kopf und Leisten nach Spec 3.3 und 6.2, am PC vier Reiter (`role="tab"`, „Bewerten“ mit „11/17“, „Fazit“ mit „2/3“).
- Die Inhalte der alten Schritte ziehen in die fünf Bausteine um, ohne Kopf, Fuß und eigenes Video. „Bewerten“ zeigt vorläufig `FeaturePanel` und `StillThumbs` im Blatt; der Rahmen rechnet dort bis Task 15 mit `gross`. „Merkmale wählen“ bleibt bis Task 11 über einen Knopf in „Bewerten“ erreichbar, der `FeatureChoice` als Bogen `auswahl` öffnet.
- `OldAddress` ruft `go(…, { replace: true })`; für `report` wartet es auf den gelesenen Datensatz.

**Tests wandern:** `rate.spec.ts` und `share.spec.ts` öffnen die Stationen; `steps.spec.ts` und `report-page.spec.ts` ziehen je Regel zu Fahrt oder Fazit um. Es entfallen (Spec 14, „Report-Seite als Drehscheibe“): die Zustände der Schrittliste, `steps.spec.ts:218`, `rate.spec.ts:275` in der alten Form. Die Sperre über alle Stationen (`report-page.spec.ts:279`) bleibt.

- [ ] **Step 5: Tests laufen lassen**

Run: `bun test src/lib/report` und `bunx playwright test tests/e2e/stations.spec.ts tests/e2e/rate.spec.ts tests/e2e/steps.spec.ts tests/e2e/report-page.spec.ts tests/e2e/share.spec.ts tests/e2e/drop.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A src tests/e2e
git commit -m "feat: hold one video in a frame around four stations"
```

### Task 11: Inhaltsbogen

**Files:**
- Create: `src/lib/ui/ContentSheet.svelte`, `src/lib/ui/FeatureList.svelte`
- Modify: `src/lib/ui/{ReportHeader,Panel,DeleteReportSheet}.svelte`, `src/routes/report/(stationen)/+layout.svelte`
- Test: `tests/e2e/stations.spec.ts`, `tests/e2e/steps.spec.ts:56-100`, `tests/e2e/report-page.spec.ts:125-202`

**Interfaces:**
- Consumes: `ReportFrame.select`, `stationStatus`, `FeatureChoice`, `mergeSelection`, `stackSheet`, `deleteOpenReport`.
- Produces: `FeatureList` mit `{ liste: ReportFrame['liste']; aktuell: string | null; onselect: (id: string) => void }`; Bögen `inhalt`, `auswahl` (im Report), `loeschen`.

- [ ] **Step 1: Browser-Tests schreiben**

```ts
test('the content sheet lists four stations with their state and the features, open at the current one', …);
test('a jump to a feature from another station lands in Bewerten at that feature; Back leads to the station before', …);
test('PC: the name in the header opens the sheet in every station', …);
test('deselecting the current feature goes on at the first open one', …);
test('deselecting a ranked feature shows "… steht nicht mehr in der Rangfolge."', …);
test('a report file with no chosen feature loads; Bewerten says "Noch keine Merkmale gewählt." with "Merkmale wählen"', …);
test('deleting asks, names what is lost and leads to the start page; Back does not return', …);
test('imprint and privacy are two taps from every station', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/stations.spec.ts`
Expected: FAIL in den neuen Tests.

- [ ] **Step 3: Umsetzen**

Aufbau nach Spec 8.1, Auswahl nach 8.2. Änderungen gehen sofort über `session.set`, die Auswahl anderer Disziplinen erhält `mergeSelection`. Am Handy öffnen Kopf und Knopf in der Titelzeile den Bogen, am PC der Name. Bei „nur lesen“ fehlen „Merkmale wählen“ und „Report löschen“.

**Tests wandern:** `steps.spec.ts:56`, `:80`, `:88` und die drei Tests zum Löschen gehen über den Bogen. `rate.spec.ts:283` (Streifen öffnet die Liste) gilt jetzt für den Inhaltsbogen.

- [ ] **Step 4: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/stations.spec.ts tests/e2e/steps.spec.ts tests/e2e/report-page.spec.ts tests/e2e/rate.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: jump between stations and features from one sheet"
```

### Task 12: Bänder, Meldungen zum Video, Ablegen in jeder Station

**Files:**
- Create: `src/lib/report/band.ts`, `src/lib/ui/Band.svelte`, `src/lib/ui/VideoSheet.svelte`
- Modify: `src/lib/app/drop.ts`, `src/lib/ui/{DropVeil,VideoMessages,Stage,ReportHeader}.svelte`, `src/lib/video/player.svelte.ts` (Ablegen heraus), `src/routes/report/(stationen)/+layout.svelte`, `src/routes/+layout.svelte:92`, `src/lib/report/current.svelte.ts` (`entfernt` je Report)
- Test: `src/lib/report/band.test.ts`, `src/lib/app/drop.test.ts`, `tests/e2e/stations.spec.ts`, `tests/e2e/drop.spec.ts`

**Interfaces:**
- Consumes: `VideoChoice`, `takeVideo`, `openSheet`, `videoNote`, `videoView`.
- Produces:
```ts
export type BandArt = 'voll' | 'video' | 'anderes-fenster' | 'kopie';
export function bandOf(s: { voll: boolean; note: VideoNote | null; readOnly: ReadOnly | null }): BandArt | null;
// drop.ts, final
export type DropPage = 'start' | 'station-ohne-video' | 'station-mit-video' | 'andere';
// VideoSheet: sheet 'video' for large, unplayable, other duration, full, failed replacement and „Video ersetzen?“
// ReportFrame gains: chooseVideo(): void   (opens the file chooser that lives in the layout)
```

- [ ] **Step 1: Unit-Tests schreiben**

```ts
test('one band at most, in the order of spec 11.1', () => {
	const alles = { voll: true, note: { art: 'voll', groesse: 1 } as const, readOnly: 'kopie' as const };
	expect(bandOf(alles)).toBe('voll');
	expect(bandOf({ ...alles, voll: false })).toBe('video');
	expect(bandOf({ ...alles, voll: false, note: null })).toBe('kopie');
	expect(bandOf({ voll: false, note: { art: 'dauer', neu: 1, alt: 2 }, readOnly: null })).toBeNull();
	expect(bandOf({ voll: false, note: { art: 'zurueck', alt: 'a.mp4' }, readOnly: null })).toBe('video');
});
// drop.test.ts
test('a video fits in every station; with a video the veil says that the app asks first', …);
	// satz: „Bevor es das jetzige Video ersetzt, fragt die App nach.“
```

- [ ] **Step 2: Browser-Tests schreiben**

```ts
test('each band shows its sentence and at most one button; two at once show the first', …);   // hooks blockSaves, quota, second window
test('"Ansehen" opens the message about the video that was not saved', …);
test('the copy shows "Video: 40 % gespeichert" in the header of every station', …);       // hooks.pauseCopyAt
test('"Video wählen" on the stage works in Fahrt, Bewerten and Fazit', …);
test('the stage names "Kein Video", "Video fehlt", "Video entfernt" and "Video lässt sich nicht abspielen"', …);
test('a video dropped on a station with a video asks "Video ersetzen?", without one it is taken', …);
```

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/report/band.test.ts src/lib/app/drop.test.ts` und `bunx playwright test tests/e2e/stations.spec.ts tests/e2e/drop.spec.ts`
Expected: FAIL.

- [ ] **Step 4: Umsetzen**

Wortlaut der Bänder aus Spec 11.1, Orte der Meldungen aus 11.2. Das Band steht im Wurzel-Layout über dem Kopf; außerhalb eines Reports kennt es nur `voll`. `VideoMessages` steht unverändert im Bogen `video`. Ein `error` am `<video>` eines gespeicherten Videos setzt `player.unspielbar`. `ReadOnlyNotice` und `StorageFullStrip` benutzt danach niemand mehr.

**Tests wandern:** `drop.spec.ts:151-192` nach der neuen Tabelle; der graue Schleier bei vorhandenem Video entfällt (Spec 14, „Video ablegen nur auf bestimmten Schritten“). `frame.spec.ts:40` prüft das Band.

- [ ] **Step 5: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün.

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: report states in one band and take a video in every station"
```

---

## Lieferung 4: Bewerten am Handy

### Task 13: Rangfolge verzeiht Fehltipps

**Files:**
- Modify: `src/lib/report/session.svelte.ts:187-204` (`set`), `#revive`
- Test: `src/lib/report/session.test.ts`

**Interfaces:**
- Produces: Verhalten von `ReportSession.set`; Signaturen und `droppedNotice` bleiben.

- [ ] **Step 1: Tests schreiben**

Ausgangslage `a`, `b`, `c` bewertet mit Rot, `rangfolge: ['a', 'b', 'c']`. `rate(id, stufe)` und `choose(ids)` rufen `session.set`; nach jedem Schritt prüft `valid(session.report)`, dass `applyRankingRules(report).dropped` leer ist.

```ts
test('a slip to green and back returns the fault to its rank', () => {
	rate('b', 'gruen'); expect(session.report.rangfolge).toEqual(['a', 'c']);
	rate('b', 'rot');   expect(session.report.rangfolge).toEqual(['a', 'b', 'c']);
});
test('clearing the level and rating again, deselecting and selecting again do the same', …);
test('a change by hand replaces what was remembered', () => {
	rate('b', 'gruen'); rank(['c', 'a']); rate('b', 'rot');
	expect(session.report.rangfolge).toEqual(['c', 'a']);
});
test('only the valid ranking is stored, and after reopening only that counts', …);  // dispose, open, rate b rot: ['a', 'c']
test('the notice names the fault that dropped out just now, once', …);              // rate b gruen: names b; rate a orange: null
```

- [ ] **Step 2: Test laufen lassen**

Run: `bun test src/lib/report/session.test.ts`
Expected: FAIL, `b` kommt nicht zurück.

- [ ] **Step 3: Umsetzen**

Die Sitzung merkt sich `#gemerkt: string[]`, anfangs `report.rangfolge`. Ändert `change` die Rangfolge selbst, wird sie das Gemerkte; sonst bekommt das Ergebnis vor `applyRankingRules` das Gemerkte als `rangfolge`. `dropped` für den Hinweis ist, was vorher in der Rangfolge stand und jetzt fehlt. `#revive` setzt das Gemerkte auf das Gespeicherte zurück.

- [ ] **Step 4: Test laufen lassen**

Run: `bun test src/lib/report`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/report
git commit -m "feat: return a fault to its rank after a slip"
```

### Task 14: Automatisches Weiter

**Files:**
- Create: `src/lib/report/weiter.ts`
- Test: `src/lib/report/weiter.test.ts`

**Interfaces:**
- Produces:
```ts
export type Eintrag = { id: string; ampel: Ampel | null };
export function naechstesOffene(liste: Eintrag[], von: string): string | null;   // after `von`, then from the start
export type Uhr = { jetzt(): number; spaeter(f: () => void, ms: number): unknown; verwerfen(t: unknown): void };
export class Weiter {
	constructor(uhr: Uhr, melde: { laeuft(an: boolean): void; weiter(nach: string, von: string): void; angebot(an: boolean): void });
	bewertet(e: { merkmal: string; vorher: Ampel | null; wert: Ampel | null; liste: Eintrag[]; gross: boolean }): void;  // `liste` after the rating
	beruehrt(): void;            // any touch or key, before its own effect
	schluckt(): boolean;         // a tap on „nächstes Merkmal“ up to 700 ms after an advance
	zurueck(): string | null;    // the feature just rated, up to 1000 ms after an advance, once
	verkleinert(): void;         // the sheet became small
	ende(): void;                // station left, report closed
}
```

- [ ] **Step 1: Tests schreiben, mit gestellter Uhr**

```ts
test('the first level runs 500 ms, then the next open feature follows', () => {
	w.bewertet({ merkmal: 'a', vorher: null, wert: 'gelb', liste: L('a+ b c'), gross: false });
	uhr.vor(499); expect(ev).toEqual(['laeuft an']);
	uhr.vor(1);   expect(ev).toEqual(['laeuft an', 'laeuft aus', 'weiter b von a']);
});
test('after the last feature the first open one before it follows', …);          // L('a b+ c+'), from c: a
test('a touch stops; a correction right after it starts the 500 ms anew', …);
test('a touch that is no correction ends it for good', …);                       // beruehrt, beruehrt, bewertet(vorher gelb): nothing
test('changing an older rating, clearing one and a large sheet do not advance', …);
test('the last open feature offers "Zum Fazit"; with a large sheet once it becomes small', …);
test('one feature only: the offer comes, nothing advances', …);
test('a tap on next is swallowed up to 700 ms after the advance, not later', …);  // 700: true, 701: false
test('zurueck names the feature just rated up to 1000 ms, once', …);
test('ende drops a running advance, the offer and the memory', …);
```

- [ ] **Step 2: Test laufen lassen**

Run: `bun test src/lib/report/weiter.test.ts`
Expected: FAIL, Modul fehlt.

- [ ] **Step 3: `Weiter` nach Spec 7.2 umsetzen**

Ob eine Wahl als Korrektur zählt, entscheidet allein, ob die unmittelbar vorhergehende Berührung einen laufenden Weg angehalten hat.

- [ ] **Step 4: Test laufen lassen**

Run: `bun test src/lib/report/weiter.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/report/weiter.ts src/lib/report/weiter.test.ts
git commit -m "feat: decide when the next feature follows by itself"
```

### Task 15: Bewerten am Handy, hochkant gehalten

**Files:**
- Create: `src/lib/ui/{AmpelRail,TitleLine,RatingInput}.svelte`
- Modify: `src/routes/report/(stationen)/bewerten/+page.svelte`, `src/lib/ui/{Panel,StillThumbs,ToolBar,Stage}.svelte`, `src/lib/report/frame.svelte.ts` (`weiter`, Blattgröße)
- Test: `tests/e2e/rate-phone.spec.ts`, `tests/e2e/rate.spec.ts`

**Interfaces:**
- Consumes: `Weiter`, `Lage`, `ReportFrame`, `canCapture`, `captureStill`, `canJumpTo`.
- Produces: `AmpelRail` mit `{ wert: Ampel | null; form: 'spalte' | 'reihe'; namen: boolean; disabled: boolean; onwert: (w: Ampel | null) => void }`; `TitleLine` mit `{ titel: string; wort: string; laeuft: boolean; angebot: boolean }`; `RatingInput` für Hinweis, Standbilder und Wortlaut, am PC wiederverwendet; `ReportFrame.takeStill(): Promise<void>`, `ReportFrame.rate(w: Ampel | null): void`.

- [ ] **Step 1: Browser-Tests schreiben (`rate-phone.spec.ts`, `hasTouch`, `isMobile`)**

`phone(page, b, h)` setzt das Fenster so, dass ohne das Band der Testinstanz `b × h` px bleiben.

```ts
test('360 × 680: upright video at least 285 px wide, all bars together at most 164 px', async ({ page }) => {
	await phone(page, 360, 680);
	await openStation(page, 'bewerten', { video: 'hoch' });
	expect((await box(page, 'video')).width).toBeGreaterThanOrEqual(285);
	expect(await barHeights(page)).toBeLessThanOrEqual(164);       // header, time bar, title line, tool bar
});
test('17 ratings take 17 taps, then "Alle Merkmale bewertet" offers "Zum Fazit"', async ({ page }) => {
	await openStation(page, 'bewerten', { video: 'quer' });
	for (let n = 0; n < 17; n++) {
		await level(page, 'gelb').tap();
		if (n < 16) await expect(counter(page)).toHaveText(`${n + 2}/17`);
	}
	await expect(page.getByText('Alle Merkmale bewertet')).toBeVisible();
	expect((await stored(page)).bewertungen.filter((b) => b.ampel === 'gelb')).toHaveLength(17);
});
test('three chosen features: the third offers the verdict', …);
test('leaving within the 500 ms moves nothing', …);
	// rate, then at once: next station / cross and open another report; after 700 ms the other place is unchanged
test('a tap into the hint right after the advance brings the rated feature back', …);
test('the level stands as a word in the title line, the field has frame and check; every field has its name', …);
test('every short title of both disciplines shows whole at 360 and 320 px', …);   // scrollHeight <= clientHeight, no ellipsis
test('the wording opens behind "Merkmal im Wortlaut" and stays open at the next feature', …);
test('the counter at the hint shows from 500 of 600 characters', …);
test('the third still opens the sheet and says "Höchstens zwei Standbilder. Entferne zuerst eines."', …);
test('the same picture is not taken twice', …);
test('read-only: the traffic light is a frame, the chosen level stays filled, nothing can be changed', …);
test('without a video: 52 px surface, no time bar, rating and hint go on', …);
test('reduced motion: no transition runs, the 500 ms stay', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/rate-phone.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

- Drei Anordnungen nach Spec 6.3 aus `lage`; der Rahmen rechnet ab jetzt mit der echten Blattgröße. Ein Tipp auf den Kurztitel wechselt bei hoch gefilmtem Video die Blattgröße, sonst öffnet er den Wortlaut. Bei kleinem Blatt ist sein Inhalt `inert`.
- `pointerdown` und `keydown` am Rahmen rufen `weiter.beruehrt()` in der Einfangphase. `weiter.ende()` läuft beim Verlassen der Station und beim Schließen des Reports.
- Der Rahmen der gewählten Stufe ist in der Spalte neben dem Video in beiden Schemata weiß, auf dem Blatt „Text stark“ (Spec 4.1).
- „Dasselbe Bild“ heißt: gleiche `zeit` beim selben Merkmal, auf eine Hundertstelsekunde.
- Der Satz zur Rangfolge entfällt hier (Spec 7.3). Meldungen zum Standbild stehen im Blatt, 50 je Report mit dem Wortlaut aus Spec 1, 5.5.
- Merkmale wechseln waagerecht in 220 ms, zwei Kurztitel und zwei Eingaben nebeneinander.

**Tests wandern:** Die Regeln zu Standbildern, Hinweis und Sperre aus `rate.spec.ts` bleiben mit neuen Orten. Es entfallen (Spec 14): `rate.spec.ts:302` (Hinweis beim Bewerten), `:332` in der alten Form (vier flache Leisten statt zweizeiliger Videoleiste).

- [ ] **Step 4: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/rate-phone.spec.ts tests/e2e/rate.spec.ts tests/e2e/new-report.spec.ts`
Expected: PASS.

- [ ] **Step 5: Mit dem Entwurf vergleichen**

Bilder von App und Entwurf nebeneinander, 360 × 680 px, hell und dunkel: hoch gefilmt mit kleinem und großem Blatt, quer gefilmt, ohne Video. Abweichungen, die der Spec nicht begründet, sind Fehler.

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: rate with one thumb, one tap per feature"
```

### Task 16: Offene Tastatur, auch ohne `virtualKeyboard`

**Files:**
- Modify: `src/lib/app/keyboard.ts`, `src/routes/+layout.svelte:117-123`, `src/lib/ui/{RatingInput,Panel}.svelte`
- Test: `src/lib/app/keyboard.test.ts`, `tests/e2e/keyboard.spec.ts`, `tests/e2e/ime.spec.ts`

**Interfaces:**
- Produces: `export function covered(v: { innerHeight: number; height: number; offsetTop: number; scale: number }): { unten: number; oben: number }`; die Variablen `--tastatur-unten` und `--tastatur-oben` an `<html>` für Browser ohne `virtualKeyboard`.

- [ ] **Step 1: Tests schreiben**

```ts
test('the visual viewport tells what the keyboard covers', () => {
	expect(covered({ innerHeight: 700, height: 400, offsetTop: 0, scale: 1 })).toEqual({ unten: 300, oben: 0 });
	expect(covered({ innerHeight: 700, height: 400, offsetTop: 120, scale: 1 })).toEqual({ unten: 180, oben: 120 });
	expect(covered({ innerHeight: 700, height: 350, offsetTop: 0, scale: 2 })).toEqual({ unten: 0, oben: 0 });   // zoomed, no keyboard
	expect(covered({ innerHeight: 700, height: 640, offsetTop: 0, scale: 1 })).toEqual({ unten: 0, oben: 0 });   // browser bars, below 120 px
});
// keyboard.spec.ts, `virtualKeyboard` removed by an init script, visualViewport replaced by a stub
test('without the VirtualKeyboard API the app takes the height the keyboard leaves', …);
test('writing a hint: bars give way, the video takes at most 27 %, the field is in view', …);
test('"Fertig" on the keyboard closes it, on the PC Enter stays a new line', …);
test('a tap on the video while writing closes the keyboard and does not play', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/app/keyboard.test.ts` und `bunx playwright test tests/e2e/keyboard.spec.ts`
Expected: FAIL in den neuen Tests, die zwei zu Ticket 91 bleiben grün.

- [ ] **Step 3: Umsetzen**

`.app` wird `calc(100dvh - env(keyboard-inset-height, 0px) - var(--tastatur-unten, 0px))` hoch und um `--tastatur-oben` verschoben. Verdeckt gilt nur, solange ein Textfeld den Fokus hat. Das Hinweisfeld trägt am Handy `enterkeyhint="done"`, Enter schließt dort die Tastatur.

- [ ] **Step 4: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün.

- [ ] **Step 5: Am S21 FE ansehen**

`bun run build:test`, `bun run preview --port 4173`, `adb reverse tcp:4173 tcp:4173`, am Handy `http://localhost:4173`. Bewerten mit hoch und quer gefilmtem Video, Hinweis schreiben. Befunde hier beheben. Ist das Handy nicht angeschlossen: `skipped: Gerät nicht verbunden`, dann in Task 18.

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: keep field and video in view while the keyboard is open"
```

---

## Lieferung 5: Gesten und quer gehaltenes Handy

### Task 17: Gesten

**Files:**
- Modify: `src/lib/app/gestures.ts`, `src/lib/ui/drag.ts`, `src/lib/ui/{Stage,TimeBar,Panel,TitleLine,RatingInput,AmpelRail}.svelte`, `src/app.css` (`overscroll-behavior`)
- Test: `src/lib/app/gestures.test.ts`, `tests/e2e/gestures.spec.ts`

**Interfaces:**
- Consumes: `drag`, `axisOf`, `ReportFrame`.
- Produces:
```ts
export const RAND = 24, SPULEN = 4 / 300;                                   // px; seconds per px
export function atEdge(x: number, breite: number): boolean;                  // inside the outer 24 px
export function swipe(m: { dx: number; vx: number; breite: number }): -1 | 0 | 1;    // 1: next feature
export function sheetAfter(m: { p: number; vy: number }): boolean;           // large?
export function damped(w: number): number;                                   // at the first and last feature
export function levelAt(p: { x: number; y: number }, r: DOMRectReadOnly, form: 'spalte' | 'reihe'): number | null;  // 0..3, null beyond 56 px
```

- [ ] **Step 1: Unit-Tests schreiben**

```ts
test('a swipe counts from a quarter of the width, or from 24 px with more than 0.3 px per ms', () => {
	expect(swipe({ dx: -90, vx: 0, breite: 360 })).toBe(1);
	expect(swipe({ dx: -89, vx: 0, breite: 360 })).toBe(0);
	expect(swipe({ dx: 25, vx: 0.31, breite: 360 })).toBe(-1);
	expect(swipe({ dx: 24, vx: 0.31, breite: 360 })).toBe(0);
	expect(swipe({ dx: -60, vx: 0.5, breite: 360 })).toBe(0);    // swung back
});
test('the outer 24 px belong to the system', …);                   // 23 true, 24 false, 360-23 true
test('the sheet follows the swing, otherwise the nearer size', …);
test('levelAt: the field under the finger, null more than 56 px beside the rail', …);   // both forms; 56 px still counts
test('damped never exceeds 12 % of the width', …);
```

- [ ] **Step 2: Browser-Tests schreiben (`gestures.spec.ts`, Touch über CDP `Input.dispatchTouchEvent`)**

```ts
test('dragging the picture 150 px seeks two seconds and changes nothing else', …);
test('a tap on the picture plays and pauses', …);
test('a swipe on title line or input changes the feature; from the outer 24 px it does nothing', …);
test('a vertical drag on the title line makes the sheet large and small; the feature stays', …);
test('rolling the sheet neither changes the feature nor its size', …);
test('sliding over the rail shows the level below the finger and takes it on release; 57 px beside changes nothing', …);
test('a cancelled gesture and a second finger leave feature, sheet and level as they were', …);
	// touchCancel in the middle of each of the three drags; second touchStart during a swipe
test('swiping inside a text field with focus moves the cursor, not the feature', …);
test('the first tap after a swipe works', …);
```

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/app/gestures.test.ts` und `bunx playwright test tests/e2e/gestures.spec.ts`
Expected: FAIL.

- [ ] **Step 4: Umsetzen**

Zonen und Vorrang nach der Tabelle in Spec 7.4. Eine Geste wechselt ihre Art nicht mehr, auch nicht zurück zum Tippen; der `click` danach wird geschluckt. Ein zweiter Finger bricht ab wie `pointercancel`. Beim Ziehen über die Ampel zeigt die Titelzeile die Stufe unter dem Finger. `html` bekommt `overscroll-behavior: none`.

- [ ] **Step 5: Tests laufen lassen**

Run: die Befehle aus Step 3, dazu `bunx playwright test tests/e2e/rate-phone.spec.ts tests/e2e/sheets.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: seek, swipe and slide with thresholds that keep gestures apart"
```

### Task 18: Quer gehaltenes Handy

**Files:**
- Modify: `src/lib/ui/{PortraitNotice,Sheet,Stage,ToolBar,TimeBar,AmpelRail}.svelte`, `src/routes/+layout.svelte:84-86`, `src/routes/report/(stationen)/+layout.svelte`, `src/lib/report/frame.svelte.ts`
- Test: `tests/e2e/sideways.spec.ts`, `tests/e2e/frame.spec.ts:84`

**Interfaces:**
- Consumes: `layout.sideways`, `Lage` für `quer`.
- Produces: `PortraitNotice` mit `{ show: boolean; zurueck?: () => void }`.

- [ ] **Step 1: Browser-Tests schreiben (680 × 360 px, `hasTouch`, `isMobile`)**

```ts
test('held sideways in Bewerten: the video is at least 570 px wide, tools left, traffic light right', …);
test('turning keeps feature, position and a hint not yet saved, and pauses the video', …);   // same <video> element
test('a rating advances after 500 ms here too; the title shows in the lower bar', …);
test('an open sheet waits out of sight and does not block the page; upright it is back', …);
test('a message about a still shows for a moment in the lower bar', …);
test('every other station and the start page say "Bitte halte das Handy hochkant. Quer geht nur beim Bewerten."', …);
	// in stations with „Zurück zum Bewerten“, on the start page without
test('a band stays, without its button', …);
test('a flat window on the PC keeps the phone layout', …);   // mouse: 1000 × 450
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/sideways.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

Aufbau nach Spec 6.4. `Sheet` schließt den `<dialog>` bei `layout.sideways`, ohne den Verlauf anzufassen, und zeigt ihn hochkant wieder. `inert` am Wurzel-Layout gilt quer nur noch außerhalb von „Bewerten“.

**Tests wandern:** `frame.spec.ts:84` prüft den Hinweis auf der Startseite und in „Fahrt“ (Spec 14, „quer gehaltenes Handy ist überall gesperrt“).

- [ ] **Step 4: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün.

- [ ] **Step 5: Am S21 FE prüfen, gemeinsam mit dem Betreiber**

Aufbau wie in Task 16, Step 5. Je zehnmal: spulen, Merkmal wischen, rollen, Blatt ziehen, über die Ampel ziehen, Zurück-Geste vom Rand, drehen bei laufendem Video. Erwartet: Keine Geste löst eine andere aus. Stört die Zurück-Geste, wächst `RAND` (Spec 18).

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: rate on a phone held sideways"
```

---

## Lieferung 6: Bewerten am PC

### Task 19: Bewerten am PC, ganz mit der Tastatur

**Files:**
- Create: `src/lib/ui/RatingColumn.svelte`
- Modify: `src/lib/app/keys.ts`, `src/lib/video/player.svelte.ts` (`key`), `src/lib/report/frame.svelte.ts`, `src/lib/ui/{TimeBar,ToolBar,FeatureList,ReportHeader}.svelte`, `src/routes/report/(stationen)/{+layout,bewerten/+page}.svelte`
- Test: `src/lib/app/keys.test.ts`, `tests/e2e/rate-pc.spec.ts`, `tests/e2e/rate.spec.ts`

**Interfaces:**
- Consumes: `RatingInput`, `AmpelRail`, `FeatureList`, `ReportFrame.{rate, step, takeStill}`.
- Produces:
```ts
export type KeyAction = 'play' | 'frame-back' | 'frame-fwd' | 'sec-back' | 'sec-fwd' | 'still' | 'slow' | 'leave-field'
	| 'gruen' | 'gelb' | 'orange' | 'rot' | 'merkmal-zurueck' | 'merkmal-vor' | 'hinweis';
export function keyAction(e: KeyInput, station: StationKey): KeyAction | null;
```

- [ ] **Step 1: Unit-Tests schreiben**

```ts
test('1 to 4 rate, the arrows up and down walk, H writes, only in Bewerten', () => {
	expect(['1', '2', '3', '4', 'ArrowUp', 'ArrowDown', 'h', 'H', 's'].map((k) => keyAction(key(k), 'bewerten')))
		.toEqual(['gruen', 'gelb', 'orange', 'rot', 'merkmal-zurueck', 'merkmal-vor', 'hinweis', 'hinweis', 'still']);
	for (const k of ['1', 'ArrowDown', 'h', 's']) expect(keyAction(key(k), 'fazit')).toBeNull();
});
test('space, Z and the arrows act in every station but Teilen', …);
test('nothing acts in a text field except Esc, nothing with Ctrl, Alt or Meta', …);   // new keys included
```

- [ ] **Step 2: Browser-Tests schreiben (`rate-pc.spec.ts`)**

```ts
test('a full round with the keyboard alone', async ({ page }) => {
	await openStation(page, 'bewerten', { video: 'quer' });
	for (let n = 0; n < 17; n++) { await page.keyboard.press(String((n % 4) + 1)); await page.keyboard.press('ArrowDown'); }
	await expect(page).toHaveURL(/\/report\/fazit#/);
	expect((await stored(page)).bewertungen.filter((b) => b.ampel)).toHaveLength(17);
});
test('H writes a hint, Esc gives the keys back, S takes a still, the same digit clears the level', …);
test('no automatic advance on the PC', …);                                  // 700 ms after a rating the feature is the same
test('1280 × 720 and 1440 × 810: column, list and time bar as computed', …); // list with an upright video from 1200 px
test('the keys rest while a sheet is open', …);
test('key caps show only in the wide layout', …);
test('"Voriges" and "Nächstes" stay in view with a long hint', …);
```

- [ ] **Step 3: Tests laufen lassen**

Run: `bun test src/lib/app/keys.test.ts` und `bunx playwright test tests/e2e/rate-pc.spec.ts`
Expected: FAIL.

- [ ] **Step 4: Umsetzen**

Aufbau nach Spec 6.5, Ampel mit Namen in einer Reihe von 44 px. Der eine Tastenzuhörer sitzt im Rahmen; `ReportPlayer.key` bekommt nur noch die Aktionen des Videos. Ruht ein Bogen oder ist der Hinweis zum Drehen zu sehen, wirkt keine Taste.

**Tests wandern:** `rate.spec.ts:203`, `:223`, `:357`, `:371` nach `rate-pc.spec.ts`; `keys.test.ts` bekommt überall die Station.

- [ ] **Step 5: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün. Danach Bilder wie in Task 15, Step 5, für 1280 × 720 und 1440 × 810 px.

- [ ] **Step 6: Commit**

```bash
git add src tests/e2e
git commit -m "feat: rate on the PC with the keyboard alone"
```

---

## Lieferung 7: Fahrt und Fazit

### Task 20: Fahrt

**Files:**
- Modify: `src/lib/ui/{RideDetails,OverallImpression}.svelte`, `src/routes/report/(stationen)/fahrt/+page.svelte`, `src/lib/ui/TitleLine.svelte` (Reiter)
- Test: `tests/e2e/ride.spec.ts`, `tests/e2e/{report-page,steps,ime}.spec.ts`

**Interfaces:**
- Consumes: `ReportFrame.{haelfte, chooseVideo}`, `missingOnSwitch`, `removeOpenVideo`.
- Produces: `TitleLine` mit `reiter?: [string, string]` für zwei Hälften, auch für Task 21.

- [ ] **Step 1: Browser-Tests schreiben (`ride.spec.ts`)**

```ts
test('phone: rider and task first; coach, date and discipline in one row that opens', …);
test('phone: "Gesamtbild" fills the space; the video stays at 27 % while writing', …);
test('PC: both halves stand below each other beside the video', …);
test('the video card shows name, duration, size and "auf diesem Gerät gespeichert" or the progress', …);
test('"Video entfernen" asks, then the card offers "Video wählen" in copper', …);
test('a switch of the discipline asks when a feature is missing there', …);
test('a date before the year 1000 or an empty one is not taken', …);
test('read-only: every field shows its text and takes none', …);
test('"Filme nur Personen, die einverstanden sind." stands below the video', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/ride.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

Aufbau nach Spec 6.6, Wortlaut nach dem Entwurf. Speichern, Grenzen und Rückfrage bleiben die aus `RideDetails` (früher `angaben/+page.svelte`). Fehlt der Name, blendet das Feld nichts ein; das sagt „Teilen“.

**Tests wandern:** `report-page.spec.ts:229`, `:370`, `:385`, `:411-430` und `steps.spec.ts:172`, `:235`, `:269` nach `ride.spec.ts`.

- [ ] **Step 4: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/ride.spec.ts tests/e2e/report-page.spec.ts tests/e2e/steps.spec.ts tests/e2e/ime.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: enter ride and overall impression beside the video"
```

### Task 21: Fazit

**Files:**
- Modify: `src/lib/ui/{Ranking,Measures}.svelte`, `src/routes/report/(stationen)/fazit/+page.svelte`
- Test: `src/lib/ui/ranking.test.ts`, `tests/e2e/verdict.spec.ts`, `tests/e2e/steps.spec.ts`

**Interfaces:**
- Consumes: `drag`, `applyRankingRules`, `rankingEmptyState`, `rated`, `LIMITS.fehler`.
- Produces: `src/lib/ui/ranking.ts` mit `export function moved(liste: string[], von: number, nach: number): string[]` und `export function placeAt(y: number, rows: { top: number; bottom: number }[]): number`.

- [ ] **Step 1: Tests schreiben**

```ts
test('moved puts one entry at another place and keeps the rest in order', () => {
	expect(moved(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
	expect(moved(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
	expect(moved(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
});
test('placeAt names the row under the finger, the first above and the last below the list', () => {
	const rows = [{ top: 100, bottom: 144 }, { top: 144, bottom: 188 }, { top: 188, bottom: 232 }];
	expect([90, 120, 144, 200, 400].map((y) => placeAt(y, rows))).toEqual([0, 0, 1, 2, 2]);
});
// verdict.spec.ts
test('phone: three ranks stay at the bottom, the rated features roll above, the worst first', …);
test('a tap takes the next free rank; "Hauptfehler" stands at rank 1; the fourth is blocked', …);
test('drag at the handle and "Einen Rang nach oben" give the same order', …);       // stored ranking after both
test('a drag that ends outside or is cancelled changes nothing', …);
test('green features are missing; both empty states have their sentence', …);
	// „Noch kein Merkmal bewertet.“, „Bisher ist alles grün, es gibt keinen Fehler zum Einordnen.“
test('PC: the ranks stand above the list', …);
test('removing a written measure offers "Rückgängig" until the next action and brings it back to its place', …);
test('a seventh measure cannot be added; an empty one goes without a question', …);
test('the video stays at 27 % while writing a measure', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/ui/ranking.test.ts` und `bunx playwright test tests/e2e/verdict.spec.ts`
Expected: FAIL.

- [ ] **Step 3: Umsetzen**

Aufbau nach Spec 6.6. Jede Änderung geht über `session.set` und ersetzt damit das Gemerkte aus Task 13. Beim Ziehen folgt die Zeile dem Finger, die anderen rücken in 160 ms.

**Tests wandern:** Der Rest von `steps.spec.ts:102-215` nach `verdict.spec.ts`. Es entfällt (Spec 14, „grüne Merkmale blass dabei“) der blasse Teil von `steps.spec.ts:117`. `steps.spec.ts:310-376` (Video in jedem Schritt, Tasten beim Schreiben, Stelle im Video) gilt je einmal für Fahrt und Fazit; danach ist `steps.spec.ts` leer und wird gelöscht.

- [ ] **Step 4: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün. Danach Bilder von Fahrt und Fazit wie in Task 15, Step 5, für 360 × 680 und 1280 × 720 px.

- [ ] **Step 5: Commit**

```bash
git add -A src tests/e2e
git commit -m "feat: rank faults by drag and undo removed measures"
```

---

## Lieferung 8: Teilen

### Task 22: Ein Zeichencode für PDF und Vorschau

**Files:**
- Create: `src/lib/pdf/target.ts`, `src/lib/pdf/preview.ts`, `src/lib/pdf/input.ts`
- Modify: `src/lib/pdf/render.ts:85-290`, `src/lib/ui/Share.svelte` (`makePdf` nutzt `input.ts`)
- Test: `src/lib/pdf/target.test.ts`, `src/lib/pdf/render.test.ts`, `build/pdf-bundle.test.ts`

**Interfaces:**
- Produces:
```ts
// target.ts: the calls drawPlan uses today, with the names of jsPDF; lengths in mm, sizes in pt
export interface DrawTarget {
	setFont(family: string, style: string): unknown; setFontSize(pt: number): unknown; setCharSpace(mm: number): unknown;
	setTextColor(r: number, g: number, b: number): unknown; setDrawColor(r: number, g: number, b: number): unknown;
	setFillColor(r: number, g: number, b: number): unknown; setLineWidth(mm: number): unknown;
	text(s: string, x: number, y: number, o?: { align?: 'right' | 'center' }): unknown;
	line(x1: number, y1: number, x2: number, y2: number): unknown;
	rect(x: number, y: number, w: number, h: number, style: 'F' | 'FD'): unknown;
	addImage(data: Uint8Array, format: 'JPEG', x: number, y: number, w: number, h: number, alias: string, compression: 'NONE'): unknown;
	addPage(): unknown; setPage(n: number): unknown;
}
// render.ts
export function drawPlan(target: DrawTarget, metrics: jsPDF, input: PdfInput, plan: PagePlan): void;
// preview.ts
export function renderPreview(input: PdfInput, breitePx: number): Promise<HTMLCanvasElement[]>;   // one canvas per page, A4
// input.ts
export function pdfInput(report: ReportData, stills: StillRecord[]): Promise<PdfInput>;
```

- [ ] **Step 1: Tests schreiben**

```ts
const CALLS = ['setFont', 'setFontSize', 'setCharSpace', 'setTextColor', 'setDrawColor', 'setFillColor', 'setLineWidth', 'text', 'line', 'rect', 'addImage', 'addPage', 'setPage'];
test('jsPDF and the recorder get the same calls for every sample', () => {
	for (const input of [sample('quer'), sample('hoch'), longestFeature(), sampleWith({ gesamtbild: '' })]) {
		const safe = safeInput(input);
		const plan = planLayout(safe, realMeasure);
		const doc = spyOn(newPdfDoc(fonts), CALLS);
		const recorder = record(CALLS);
		drawPlan(doc.target, measureDoc, safe, plan);
		drawPlan(recorder.target, measureDoc, safe, plan);
		expect(recorder.calls).toEqual(doc.calls);
		expect(recorder.calls.filter(([name]) => name === 'addPage')).toHaveLength(plan.pages.length - 1);
	}
});
test('no draw call reaches jsPDF outside DrawTarget', …);   // a Proxy target that throws on any other name
```
`render.test.ts` bleibt unverändert und muss grün bleiben: Das PDF ändert sich nicht.

- [ ] **Step 2: Tests laufen lassen**

Run: `bun test src/lib/pdf`
Expected: FAIL, `target.ts` fehlt.

- [ ] **Step 3: Umsetzen**

- `render.ts` trennt Zeichnen (`target`) und Messen (`metrics`: `wrap`, `textWidth`, `measurer`). `createPdf` übergibt dasselbe Dokument zweimal.
- `renderPreview` lädt Schriften und Eingabe wie `createPdf` (`safeInput`, `planLayout`), registriert die vier TTF als `FontFace` unter eigenen Namen und dekodiert die Standbilder mit `createImageBitmap`, bevor gezeichnet wird. Die Zeichenfläche rechnet mm in Pixel, `breitePx` mal `devicePixelRatio`, höchstens 2.
- Text setzt sie Zeichen für Zeichen, Vorschub `textWidth(metrics, zeichen, …)` plus Zeichenabstand; `align` rechnet mit der Summe.
- Die Bilder werden nach dem Zeichnen mit `close()` freigegeben.

- [ ] **Step 4: Tests laufen lassen**

Run: `bun test src/lib/pdf build/pdf-bundle.test.ts` und `bun scripts/pdf-samples.ts`
Expected: PASS; `tests/output/muster-*.pdf` sehen aus wie zuvor.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pdf src/lib/ui/Share.svelte
git commit -m "refactor: draw the PDF through one interface for file and preview"
```

### Task 23: Teilen mit Vorschau

**Files:**
- Create: `src/lib/ui/Preview.svelte`
- Modify: `src/lib/ui/Share.svelte`, `src/routes/report/(stationen)/teilen/+page.svelte`
- Test: `tests/e2e/share.spec.ts`

**Interfaces:**
- Consumes: `renderPreview`, `pdfInput`, `createPdf`, `deliver`, `ReportFrame.select`.
- Produces: Bögen `vorschau` und `hinweis` (Erklärungen hinter dem „i“).

- [ ] **Step 1: Browser-Tests schreiben**

```ts
test('phone: the first page stands on the stage; "Ansehen" shows all pages, "Größer" enlarges', …);
test('PC: all pages roll on the stage; the buttons are "PDF herunterladen" and "Report-Datei herunterladen"', …);
test('preview and PDF have the same number of pages and show the name', async ({ page }) => {
	const pages = await page.locator('canvas[data-seite]').count();
	const pdf = await downloadPdf(page);
	expect(await pdfPageCount(pdf)).toBe(pages);
	expect(await inked(page, 'canvas[data-seite="1"]')).toBeGreaterThan(0.01);   // share of pixels that are not white
});
test('a missing name says "Der Name fehlt."; typing it draws the preview again', …);
test('"6 Merkmale sind noch offen." leads to the first open feature', …);
test('if the preview fails, the stage says "Vorschau nicht möglich" and the PDF still goes out', …);   // createImageBitmap rejects
test('the preview stays white in the dark scheme', …);
test('a result that arrives after a newer change does not replace it', …);
```

- [ ] **Step 2: Tests laufen lassen**

Run: `bunx playwright test tests/e2e/share.spec.ts`
Expected: FAIL in den neuen Tests; die vorhandenen zum Weg aus der App bleiben grün.

- [ ] **Step 3: Umsetzen**

Aufbau nach Spec 9. Die Vorschau entsteht beim Betreten und 400 ms nach der letzten Änderung am Namen neu; ein Zähler verwirft überholte Ergebnisse. `give`, `makeReportFile` und alle Fehlerfälle bleiben. Beim Verlassen der Station werden die Zeichenflächen auf 0 × 0 gesetzt, damit iOS den Speicher freigibt.

**Tests wandern:** `share.spec.ts:125` prüft die eine Zeile statt der Liste; `:146` und `:168` benutzen die neuen Namen der Knöpfe am PC.

- [ ] **Step 4: Ende der Lieferung prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`
Expected: alle grün. Danach Vorschau und erzeugtes PDF der beiden Musterreports Seite für Seite nebeneinander ansehen: gleiche Zeilenumbrüche, gleiche Bilder, gleiche Farben.

- [ ] **Step 5: Commit**

```bash
git add src tests/e2e
git commit -m "feat: show the PDF before it is shared"
```

---

## Lieferung 9: Abschluss

### Task 24: Altes entfernen, Größen überall prüfen

**Files:**
- Delete: `src/lib/ui/{StepPage,StepNav,StepList,StepVideo,FeatureListPopover,FeaturePanel,VideoBar,Footer,ReadOnlyNotice,StorageFullStrip,TrafficLight}.svelte`, dazu jeder Baustein ohne Nutzer
- Modify: `src/lib/testing/Bausteine.svelte`, `tests/e2e/frame.spec.ts`
- Test: `tests/e2e/sizes.spec.ts`

**Interfaces:**
- Consumes: alle Stationen und Bögen.

- [ ] **Step 1: Größen-Test schreiben (`sizes.spec.ts`)**

Für jede Ansicht (Start mit und ohne Reports, Menü, Neuer Report, Merkmale wählen, vier Stationen mit beiden Hälften, Inhaltsbogen, Pflichtseite) und jedes Schema:

```ts
test(`${view} ${scheme}: no target below its size, nothing rolls sideways`, async ({ page }) => {
	expect(await tooSmall(page, 40)).toEqual([]);              // 360 × 680 touch
	expect(await tooSmall(page, 44, MAIN_TARGETS)).toEqual([]); // traffic light, tool bar, main button
	await page.setViewportSize({ width: 320, height: 568 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
test('PC with a mouse: 32 px; wide layout with touch: as on the phone', …);
```
`tooSmall` misst die Trefferfläche, nicht den Kasten: Von der Mitte jedes sichtbaren Bedienelements aus muss `elementFromPoint` in alle vier Richtungen bis zur halben Mindestgröße noch dasselbe Element treffen. Links im Fließtext sind ausgenommen.

- [ ] **Step 2: Test laufen lassen, Funde beheben**

Run: `bunx playwright test tests/e2e/sizes.spec.ts`
Expected: zuerst Funde als Liste, nach dem Beheben PASS.

- [ ] **Step 3: Alte Bausteine löschen**

Run: `for f in src/lib/ui/*.svelte; do n=$(basename "$f" .svelte); grep -rq "/$n.svelte" src || echo "$n"; done`
Expected: Nach dem Löschen keine Ausgabe. `Bausteine.svelte` zeigt nur noch, was es gibt.

- [ ] **Step 4: Texte zählen**

Bilder jeder Ansicht aus Step 1 durchgehen und erklärende Sätze zählen, ohne die immer sichtbaren aus Spec 12.
Expected: je Bildschirm höchstens einer. Weitere wandern hinter ein „i“ oder entfallen.

- [ ] **Step 5: Alles prüfen**

Run: `bun run check`, `bun run test`, `bunx playwright test`, `bun run build`
Expected: alle grün.

- [ ] **Step 6: Commit**

```bash
git add -A src tests/e2e
git commit -m "refactor: remove the step pages and check every tap target"
```

### Task 25: Dokumente und Version

**Files:**
- Modify: `DESIGN.md` (neu gefasst), `docs/superpowers/specs/2026-12-16-erste-fassung.md` (Verweise), `GLOSSARY.md`, `docs/pruefblatt.md`, `docs/pruefblatt-kurz.md`, `README.md`, `package.json` (Version 1.1.0)

- [ ] **Step 1: `DESIGN.md` neu fassen**

Aus der fertigen App, nicht aus dem Entwurf: beide Farbsätze, Maße, vier Leisten, Blatt, Bogen, Band, Ampel als Spalte und Reihe, Zeiten. Die Regeln „nur hell“, 48, 64 und 72 px entfallen.

- [ ] **Step 2: Spec 1 mit Verweisen versehen**

An jeder Fundstelle aus Spec 14 ein Satz „Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt N.“, dazu bei 4.1 („`localStorage` nutzt die App nicht“) der Verweis auf Abschnitt 4.2. Der alte Text bleibt stehen.

- [ ] **Step 3: Begriffe, Prüfblätter, README**

`GLOSSARY.md`: Station (Fahrt, Bewerten, Fazit, Teilen), Bogen, Blatt, Band, Schema; „Übersicht“ wird „Startseite“, „Schritt“ entfällt. `docs/pruefblatt.md` und die Kurzfassung nach den neuen Wegen, mit den Zeilen aus Spec 18. README: Bilder und Beschreibung, bekannte Grenzen.

- [ ] **Step 4: Verweise prüfen**

Run: `grep -rnE "Übersicht|Schritt [1-7]|Report-Seite|48 px|1024" README.md GLOSSARY.md DESIGN.md docs/pruefblatt.md docs/pruefblatt-kurz.md src --include=*.md --include=*.svelte --include=*.ts`
Expected: Jeder Treffer ist gewollt (zum Beispiel ein Verweis auf Spec 1), sonst beheben.

- [ ] **Step 5: Version setzen und prüfen**

`package.json` auf `1.1.0`. Run: `bun run check`, `bun run test`, `bun run build`
Expected: grün.

- [ ] **Step 6: Commit**

```bash
git add DESIGN.md GLOSSARY.md README.md docs package.json
git commit -m "docs: describe the new interface and set version 1.1.0"
```

### Task 26: Abnahme und Veröffentlichung

**Files:**
- Create: `.scratch/bedienung-neu/abnahme.md` (Ergebnisse, ohne Namen von Personen)

- [ ] **Step 1: Gesamt-Review des Branches**

`git diff master...bedienung-neu` gegen Spec und Plan, mit frischem Kontext. Befunde vor der Abnahme beheben.

- [ ] **Step 2 (Go): Testinstanz**

Run: `bash scripts/deploy.sh --test --trocken`, nach Go `bash scripts/deploy.sh --test`
Expected: `pruef-live.sh` meldet alle Punkte als bestanden.

- [ ] **Step 3: Geräteprüfung**

Spec 18, Zeilen 1 bis 4, am S21 FE; Zeile 5 (iPhone) als `skipped: kein Gerät`, solange keines da ist. Dazu ein Report aus 1.0.1 (auf der Testinstanz vor dem Umstellen angelegt): Er öffnet mit allen Eingaben, Standbildern und Video.

- [ ] **Step 4: Abnahme durch den Betreiber**

Die fünf Aufgaben aus Spec 17 einhändig am Handy, danach am PC, ohne Erklärung. Je Aufgabe festhalten: gelungen oder nicht, wo gestockt. Dazu das Prüfblatt für Android und Windows.

- [ ] **Step 5 (Go): Zusammenführen und veröffentlichen**

Erst nach der Abnahme und auf Wort des Betreibers: Branch nach `master`, Tag `v1.1.0`, Push, `bash scripts/deploy.sh`. Danach `bash scripts/pruef-live.sh` gegen die echte Instanz.
Expected: Die App meldet Version 1.1.0, ein vorhandener Report öffnet.
