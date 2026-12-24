# Coachreport, erste Fassung: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die erste Fassung von Coachreport bauen, prüfen und auf `coachreport.3k-digital.de` ausliefern, so wie der abgenommene Spec sie beschreibt.

**Architecture:** SvelteKit als statische Seite. Reine Logik (Katalog, Format 1, Regeln des Reports, PDF-Aufbau) liegt in kleinen Modulen ohne Browser-Abhängigkeit und wird mit `bun test` geprüft. Die Speicherschicht (IndexedDB, OPFS über einen Worker, Web Locks, Aufräumen) und alles, was mehrere Fenster, Service Worker oder eine Speichergrenze braucht, prüft Playwright in Chromium gegen einen Test-Build. Die Oberfläche setzt darauf auf und kommt erst, wenn `DESIGN.md` steht.

**Tech Stack:** SvelteKit mit `@sveltejs/adapter-static`, Svelte 5, Tailwind 4, TypeScript, jsPDF, Bun; zum Testen `bun test`, `fake-indexeddb` und `@playwright/test` (nur Entwicklung, nicht im Bündel).

**Spec:** `docs/superpowers/specs/2026-12-16-erste-fassung.md` (abgenommen am 2026-12-16). Der Plan verweist mit „Spec 4.5“ usw. auf dessen Abschnitte; der Spec gilt, wo der Plan knapper ist.

## Global Constraints

- Technik: SvelteKit statisch, Tailwind, jsPDF, Bun. Nur Deutsch. Kein dunkles Schema (Spec 2).
- SvelteKit 3 (nachgeprüft an 3.5.3 in Task 3): Es gibt kein `svelte.config.js`, Kit-Konfiguration und Plugins stehen in `vite.config.ts`. Statt `$lib` gilt `#lib/…` über `imports` in `package.json`, mit `.ts`-Endung. Werte der Instanz kommen über `src/env.ts` und `$app/env/public`, nicht über `$env/static/public`. Die statische Ausgabe liegt in `dist/`; `build/` hält die Build-Plugins und ihre Tests. `bun run test` ist `bun test build/ src/`, die Playwright-Tests unter `tests/e2e/` laufen getrennt. `bun test` läuft in UTC, Tests mit Ortszeit setzen `TZ` selbst.
- Kein Server, kein Konto, keine Statistik, keine Cookies, kein `localStorage`. Nach außen geht nur das Feedback, weitergegebene Dateien und angetippte Links (Spec 2, 4.1).
- Bibliotheken im Bündel nur unter MIT, ISC, BSD, Apache-2.0, MPL-2.0 oder SIL OFL; der Build bricht sonst ab (Spec 2).
- Die Kennung eines Reports steht nur im Fragment der Adresse (`/report#KENNUNG`), nie im Pfad oder als Parameter; `Referrer-Policy: no-referrer` (Spec 6.9).
- OPFS: nur unter `reports/‹Kennung›/‹Dateiname›`, Schreiben nur im Worker über `createSyncAccessHandle()`, kein `createWritable()`, kein `move()` (Spec 4.1).
- Formatnummer 1, Schema-Version 1 (Spec 10.6).
- Begriffe aus `GLOSSARY.md` in jedem sichtbaren Text; Bezeichner, Kommentare und Commit-Messages englisch, Commit-Stil `feat: …`, `test: …`, `docs: …`.
- Sichtbare Sätze, die der Spec in Anführungszeichen nennt, stehen wörtlich so im Code; „‹Name der Instanz›“ kommt aus der Konfiguration.
- Aus der Workshop-App werden nur Dateien kopiert, nie ihre Git-Historie (sie enthält Videos mit Personen). Quelle: `D:/dev/sportwissenschaft/korrigieren-schneesport`, Stand `61711e3`.
- Die Entwürfe unter `docs/design/entwuerfe/` und `.scratch/erste-fassung/prototype/` sind kein Ausgangspunkt für Code; Ausnahmen sind `pdf-optik/muster.ts` (Vorlage für das PDF), die Schriftdateien, die Symbole und die Lizenzentwürfe.
- Kein Push, kein Deploy, kein Schreiben auf dem Server ohne ausdrückliches Go des Betreibers; Schritte, die das brauchen, sind mit **(Go)** markiert.

## Review Focus

1. **Namen mit Zeichen außerhalb von ASCII im Dateinamen** (Emoji, Schrägstrich, Akzente, nur Sonderzeichen): Der Dateiname bleibt gültig, Umlaute und ß sind umgeschrieben, alles andere entfällt, ohne Namen bleibt `Report-JJJJ-MM-TT`. Test in Task 8.
2. **Zeichen, die die eingebetteten Schriften nicht kennen** (Emoji, kyrillische Buchstaben in Hinweis oder Name): Das PDF entsteht trotzdem, unbekannte Zeichen erscheinen als `?` statt als Zeichensalat oder Abbruch. Test in Task 8.
3. **Die App geht in den Hintergrund, während ein Freitext noch nicht gesichert ist** (Handy, Wischen zum Startbildschirm vor Ablauf der Verzögerung): `visibilitychange` auf `hidden` und `pagehide` sichern sofort. Test in Task 10.
4. **„Heute“ kurz vor Mitternacht**: Das vorbelegte Datum ist der lokale Tag, nicht der in UTC. Test in Task 5.
5. **Ein Datum, das es im Kalender nicht gibt** (`2026-02-30`) in einer Report-Datei: Die Datei wird abgewiesen wie jede andere fehlerhafte. Test in Task 6.

## Reihenfolge und Sperren

| Abschnitt | Tasks | Voraussetzung |
|---|---|---|
| Runde A | 1, 2 | Leihgeräte; iPhone und Mac nur im Kurzlauf (Ticket 85) |
| Logik ohne Speicher | 3 bis 8 | keine; darf neben Runde A laufen |
| Speicher und Video | 9 bis 16 | Runde A ausgewertet (Task 2), keine Annahme gekippt |
| Oberfläche | 17 bis 27 | `DESIGN.md` abgenommen (Ticket 69) |
| Späte Tasks | 28 bis 31 | Tasks 6, 7, 14, 26; vom Betreiber für die erste Version behalten |
| Auslieferung und Runde B | 32 bis 34 | alle vorigen |

Entschieden vom Betreiber am 2026-12-16: Die späten Tasks 28 bis 31 bleiben in der ersten Version; Ticket 83 ist wie vorgeschlagen gelöst (Task 15); ausgeführt wird der Plan subagent-driven.

## Datei- und Modulübersicht

```
katalog/merkmale.md                 Katalog der Instanz (Kopie der Quelle)
build/config-check.ts               Pflichtwerte der Instanz prüfen
build/licenses.ts                   Vite-Plugin: Erlaubt-Liste, drittlizenzen.json
build/catalog.ts                    Vite-Plugin: virtual:katalog
build/release-info.ts               Vite-Plugin: release.json
src/lib/config.ts                   Werte der Instanz zur Laufzeit
src/lib/catalog/{types,parse,check}.ts
src/lib/format/{types,limits,validate,jpeg,upgrade,text}.ts
src/lib/format/beispiele/format-1.coachreport.txt
src/lib/rules.ts                    Regeln aus Spec 4.3 und 4.11
src/lib/files/names.ts              Dateinamen für PDF und Report-Datei
src/lib/pdf/{fonts,layout,render}.ts, src/lib/pdf/schriften/*.ttf
src/lib/storage/{db,reports,stills,settings,locks,opfs,cleanup,startup,usage,persist,channel}.ts
src/lib/storage/video-writer.worker.ts
src/lib/report/session.svelte.ts    offener Report: Entwurf, Speichern, Ungesichertes
src/lib/report-file/{write,read,import}.ts
src/lib/video/{accept,frame,still,copy}.ts
src/lib/share.ts                    Weg aus der App
src/lib/app/{versions.svelte.ts,orientation.ts,install.ts}
src/lib/feedback.ts
src/lib/testing/hooks.ts            nur im Build mit --mode test
src/lib/ui/…                        Bausteine (Task 17)
src/routes/…                        Seiten (Tasks 18 bis 25)
src/service-worker.ts
scripts/{deploy.sh,release-check.ts}
deploy/site.conf                    Kopfzeilen und Zwischenspeicherung des Containers
tests/e2e/*.spec.ts, tests/e2e/server.ts, tests/fixtures/
```

Gemeinsame Datentypen (`src/lib/format/types.ts`), auf die sich viele Tasks beziehen. Feldnamen sind die aus Spec 8.6, weil sie Daten sind:

```ts
export type Ampel = 'gruen' | 'gelb' | 'orange' | 'rot';
export type Fassung = { fassung: string; kurz: string; fehler: string };
export type CatalogMerkmal = { id: string; gruppe: string; fassungen: Record<string, Fassung> };
export type Catalog = {
  name: string; version: number; urheber: string; einrichtung: string; jahr: number;
  lizenz: { name: string; link: string }; quelle: string;
  disziplinen: { name: string; schluessel: string }[]; merkmale: CatalogMerkmal[];
};
export type VideoInfo = { dateiname: string; groesse: number; dauer: number };
export type Bewertung = { merkmal: string; ampel: Ampel | null; hinweis: string };
export type ReportData = {
  kennung: string; angelegt: string; geaendert: string; fahrerin: string; coach: string;
  datum: string; disziplin: string; fahraufgabe: string; gesamtbild: string;
  auswahl: string[]; bewertungen: Bewertung[]; rangfolge: string[];
  korrekturmassnahmen: string[]; videoposition: number; video: VideoInfo | null; katalog: Catalog;
};
export type ReportRecord = ReportData & { format: 1; videoVerweis: string | null; zaehler: number };
export type StillEntry = { kennung: string; merkmal: string; zeit: number; breite: number; hoehe: number; jpeg: string };
export type StillRecord = { reportKennung: string; kennung: string; merkmal: string; zeit: number; breite: number; hoehe: number; jpeg: Blob };
export type ReportFile = { info: string; format: 1; app: string; instanz: string; erstellt: string; report: ReportData; standbilder: StillEntry[] };
```

---

## Runde A

### Task 1: Probeseite ergänzen und Prüfblätter für Runde A schreiben

**Files:**
- Modify: `.scratch/erste-fassung/prototype/geraetetest/app.js` (neue Probe nach `opfs-fill`, um Zeile 590)
- Modify: `.scratch/erste-fassung/prototype/geraetetest/README.md` (Probe in der Bedienung nennen)
- Create: `.scratch/erste-fassung/runde-a/pruefblatt-iphone.md`, `pruefblatt-mac.md`, `pruefblatt-windows.md`, `pruefblatt-android.md`
- Create: `.scratch/erste-fassung/runde-a/fuer-das-dauerhafte-pruefblatt.md`

Die Probeseite deckt die Annahmen aus Spec 19.2 schon ab, außer „Löschen bei vollem Speicher“ (Ticket 79).

- [x] **Step 1: Probe `idb-delete-full` in `app.js` anlegen**

Karte „Löschen bei vollem Speicher“, `refs: '79'`, mit dem Eingabefeld „Grenze in MB“ wie `opfs-fill`. Ablauf: eine OPFS-Datei `voll-video.bin` von 8 MB schreiben und einen kleinen Datensatz `voll-report` in IndexedDB anlegen; dann IndexedDB mit Blobs zu 4 MB füllen, bis `QuotaExceededError` kommt oder die Grenze erreicht ist; danach nacheinander und je mit Ergebnis im Log: `delete('voll-report')` in IndexedDB, `put` eines Datensatzes von 1 KB, `removeEntry('voll-video.bin')`, noch einmal `delete('voll-report')`, falls das erste scheiterte. Zum Schluss alle Füll-Blobs löschen. Das Ergebnis nennt je Schritt „gelungen“ oder den Fehlernamen, dazu `estimate().usage` vor und nach.

- [x] **Step 2: Probe am PC gegen eine gesetzte Grenze laufen lassen**

Seite lokal starten (`bun serve.ts` im Ordner der Probeseite), in Chrome unter DevTools › Application › Storage „Simulate custom storage quota“ auf 64 MB setzen, Probe mit Grenze 128 MB antippen.
Erwartet: Das Füllen endet mit `QuotaExceededError`, alle Schritte haben ein Ergebnis, danach ist `usage` wieder nahe dem Anfangswert.

- [x] **Step 3: Vier Prüfblätter schreiben**

Ein Blatt je Gerät, in der Reihenfolge der Handgriffe am Gerät, Tabelle mit den Spalten „Handgriff“, „erwartetes Ergebnis“, „Ergebnis“ (passt, weicht ab, nicht geprüft), „Ticket“. Quellen: jeweils die letzte Liste „Offen“ (die mit „ersetzt die Liste oben“) und die Prüfpunkte der Tickets 22, 23, 26, 32, 47 und 56, dazu je Gerät die Zeile „Video entfernen und Report löschen bei vollem Speicher“ mit der Probe aus Step 1 (Ticket 79; am Handy mit echter Grenze nur, wenn der freie Platz es erlaubt, sonst `skipped` mit Grund) und auf dem iPhone die Zeile „Stattdessen speichern in der Web-App führt nicht in eine Sackgasse“ (Ticket 72, Spec 7.3). Jede Annahme aus Spec 19.2 muss in mindestens einem Blatt als Zeile stehen; Punkte, die erst die App zeigen kann (beide Instanzen nebeneinander, offene Tastatur, Zeitleiste mit dem Finger, Hinweis beim quer gehaltenen Handy), kommen nicht ins Blatt, sondern in `fuer-das-dauerhafte-pruefblatt.md`. Kopf jedes Blatts: Gerät, Version des Betriebssystems und des Browsers, Datum, und der Satz „Vor Beginn die Websitedaten der Testinstanz löschen.“

- [x] **Step 4: Abdeckung prüfen**

Run: `grep -c "^|" .scratch/erste-fassung/runde-a/pruefblatt-*.md`
Erwartet: jedes Blatt hat Zeilen; von Hand gegengelesen, dass jeder Punkt aus Spec 19.2 und Ticket 79 in mindestens einem Blatt vorkommt.

- [x] **Step 5: Commit**

```bash
git add .scratch/erste-fassung/prototype/geraetetest/app.js .scratch/erste-fassung/prototype/geraetetest/README.md .scratch/erste-fassung/runde-a/
git commit -m "docs: add full-storage delete probe and device sheets for round A"
```

- [x] **Step 6 (Go): Probeseite auf die Testinstanz laden**

Run: `bash hochladen.sh --trocken`, dann nach Go `bash hochladen.sh` und `bash pruef-live.sh https://test.coachreport.3k-digital.de` im Ordner der Probeseite.
Erwartet: `pruef-live.sh` meldet alle Punkte als bestanden.

### Task 2: Runde A durchführen und auswerten

**Files:**
- Modify: die vier Blätter aus Task 1 (Spalte „Ergebnis“)
- Modify: `.scratch/erste-fassung/issues/22-geraetetest.md`, `23-…`, `26-…`, `32-…`, `47-…`, `56-…` (Kommentar, Status)
- Modify: `.scratch/erste-fassung/map.md` (Decisions so far)

- [x] **Step 1: Geräte bedienen.** Windows fährt Claude an diesem PC selbst, das Android-Handy per adb. Auf iPhone und Mac läuft nur der Kurzlauf aus Ticket 85: ein Knopf auf der Probeseite, einmal im Tab und einmal in der Web-App, das Ergebnis per „Ergebnis teilen“ an den Betreiber; die übrigen Zeilen der Blätter für iPhone und Mac wandern in Runde B. Kameradateien nimmt der Betreiber ohne Personen auf; sie liegen in einem gitignorierten Ordner, ins Repo kommt nur die Liste mit Gerät, Einstellung, Codec und Größe (`.scratch/erste-fassung/runde-a/kameradateien.md`). Erledigt am 2026-12-17; Kameradateien lagen nicht vor (`skipped`, nach Runde B), `kameradateien.md` entfällt. Der Mac-Kurzlauf ist nach Runde B verschoben (Entscheidung des Betreibers).
- [x] **Step 2: Ergebnisse eintragen.** Jede Zeile hat „passt“, „weicht ab“ oder „nicht geprüft“; Ausgelassenes steht als `skipped: <Grund>`. Jeder Befund steht zusätzlich als Kommentar im Geräte-Ticket.
- [x] **Step 3: Abweichungen einordnen.** Kippt eine Annahme aus Spec 19.2, wird das dort genannte Ticket wieder geöffnet, und die Tasks 9 bis 16 warten auf die Entscheidung. Der Betreiber ordnet jeden Befund ein (aufhaltend oder bekannte Grenze, Spec 17.4).
- [x] **Step 4: Ergebnis für Spec 7.3 festhalten.** Nach Ticket 85 prüft erst Runde B „Stattdessen speichern auf dem iPhone“; bis dahin ist `IPHONE_SAVE_ALLOWED` in Task 23 `false`.
- [x] **Step 5: Tickets 22, 23, 26, 32, 47 und 56 schließen** (`Status: resolved`, Antwort, Zeile in `map.md`).
- [x] **Step 6: Commit**

```bash
git add .scratch/erste-fassung/
git commit -m "docs: record round A results and close device tickets"
```

---

## Logik ohne Speicher

### Task 3: Gerüst, Konfiguration der Instanz und Lizenzprüfung

**Files:**
- Create: `package.json`, `vite.config.ts` (mit der Kit-Konfiguration; ein `svelte.config.js` gibt es in Kit 3 nicht), `tsconfig.json`, `src/app.html`, `src/app.css`, `src/routes/+layout.ts`, `src/routes/+page.svelte` (Platzhalter), `.gitignore`
- Create: `.env.instanz.beispiel` (Vorlage ohne Werte), `.env.test` (Platzhalterwerte für Tests, eingecheckt)
- Create: `build/config-check.ts`, `build/config-check.test.ts`
- Create: `build/licenses.ts`, `build/licenses.test.ts`
- Create: `src/lib/config.ts`
- Create: `playwright.config.ts`, `tests/e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `checkInstanceConfig(env: Record<string, string | undefined>, mode: 'production' | 'development' | 'test'): string[]` (Liste fehlender Pflichtwerte; leer heißt in Ordnung).
- Produces: `config` aus `src/lib/config.ts`: `{ name: string; kurzname: string; zusatz: string; adresse: string; betreiber: { name; anschrift; kontakt; hoster; aufsicht }; feedback: { url; key; ziel } | null; testinstanz: boolean; appVersion: string; commit: string }`.
- Produces: `licenseGuard(): Plugin` und `checkLicenses(pkgs: { name: string; version: string; license: string }[]): string[]` (Pakete außerhalb der Erlaubt-Liste); das Plugin schreibt beim Bauen `drittlizenzen.json` mit Name, Version, Lizenz, Urheberhinweis und Lizenztext je Paket im Bündel.

Umgebungsvariablen (alle `PUBLIC_`, weil sie öffentlich sind): `PUBLIC_INSTANZ_NAME`, `PUBLIC_INSTANZ_KURZNAME`, `PUBLIC_INSTANZ_ZUSATZ`, `PUBLIC_INSTANZ_ADRESSE`, `PUBLIC_BETREIBER_NAME`, `PUBLIC_BETREIBER_ANSCHRIFT`, `PUBLIC_BETREIBER_KONTAKT`, `PUBLIC_BETREIBER_HOSTER`, `PUBLIC_BETREIBER_AUFSICHT`, `PUBLIC_FEEDBACK_URL`, `PUBLIC_FEEDBACK_KEY`, `PUBLIC_FEEDBACK_ZIEL`, `PUBLIC_TESTINSTANZ`. Die echte Datei heißt `.env.instanz` und steht in `.gitignore`. App-Version aus `package.json` (Start `0.1.0`), Commit aus `git rev-parse --short HEAD` beim Bauen.

- [x] **Step 1: Gerüst anlegen.** SvelteKit mit `adapter-static` (`fallback` aus, alle Seiten vorgerendert), Tailwind 4 über `@tailwindcss/vite`, `<meta name="referrer" content="no-referrer">` in `app.html`. Skripte: `dev`, `build`, `build:test` (`vite build --mode test`), `preview`, `check`, `test` (`bun test`), `test:e2e` (`playwright test`). Playwright startet `bun run build:test && bun run preview --port 4173` als `webServer`, nur Chromium.

- [x] **Step 2: Failing tests schreiben**

```ts
// build/config-check.test.ts
test('production build without instance name fails', () => {
  expect(checkInstanceConfig({ ...full, PUBLIC_INSTANZ_NAME: '' }, 'production')).toContain('PUBLIC_INSTANZ_NAME');
});
test('production build without instance address fails', () => {
  expect(checkInstanceConfig({ ...full, PUBLIC_INSTANZ_ADRESSE: undefined }, 'production')).toContain('PUBLIC_INSTANZ_ADRESSE');
});
test('production build without operator details fails', () => {
  for (const k of ['PUBLIC_BETREIBER_NAME', 'PUBLIC_BETREIBER_ANSCHRIFT', 'PUBLIC_BETREIBER_KONTAKT', 'PUBLIC_BETREIBER_HOSTER', 'PUBLIC_BETREIBER_AUFSICHT'])
    expect(checkInstanceConfig({ ...full, [k]: '' }, 'production')).toContain(k);
});
test('development build fills placeholders', () => {
  expect(checkInstanceConfig({}, 'development')).toEqual([]);
});
// build/licenses.test.ts
test('rejects a package outside the allow list', () => {
  expect(checkLicenses([{ name: 'x', version: '1.0.0', license: 'GPL-3.0' }])).toEqual(['x@1.0.0 (GPL-3.0)']);
});
test('accepts MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0, OFL-1.1', () => { /* each → [] */ });
```

`full` ist ein Objekt mit allen Pflichtwerten gesetzt. Run: `bun test build/` — Erwartet: FAIL (Funktionen fehlen).

- [x] **Step 3: `checkInstanceConfig` und `checkLicenses` umsetzen**, dazu das Plugin `licenseGuard` (sammelt in `generateBundle` die Pakete aller Module des Bündels über ihre `package.json`, bricht mit der Liste aus `checkLicenses` ab, schreibt sonst `drittlizenzen.json`) und den Aufruf von `checkInstanceConfig` in `vite.config.ts` (bricht im Modus `production` mit den fehlenden Namen ab). SPDX-Ausdrücke mit `OR` gelten, wenn ein Teil erlaubt ist. Die Schriften trägt Task 8 und Task 17 von Hand in die Liste ein.

- [x] **Step 4: Tests laufen lassen**

Run: `bun test build/` — Erwartet: PASS. Run: `PUBLIC_INSTANZ_NAME= bun run build` — Erwartet: Abbruch mit `PUBLIC_INSTANZ_NAME`.

- [x] **Step 5: Rauchtest im Browser**

```ts
// tests/e2e/smoke.spec.ts
test('test build serves the start page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});
```

Run: `bun run test:e2e` — Erwartet: PASS.

- [x] **Step 6: Commit**

```bash
git add package.json bun.lock vite.config.ts tsconfig.json src build .env.instanz.beispiel .env.test .gitignore playwright.config.ts tests
git commit -m "feat: scaffold app with instance config and license checks"
```

### Task 4: Katalog

**Files:**
- Create: `katalog/merkmale.md` (Kopie von `D:/dev/sportwissenschaft/workshop-korrigieren-schneesport/inhalte/merkmale.md`, Stand `ff21215`)
- Create: `src/lib/catalog/parse.ts`, `src/lib/catalog/check.ts`, `src/lib/catalog/parse.test.ts`
- Create: `build/catalog.ts` (Vite-Plugin, stellt `virtual:katalog` bereit)
- Create: `src/lib/format/limits.ts`

**Interfaces:**
- Produces: `parseCatalog(md: string): Catalog` (wirft `CatalogError` mit lesbarer Begründung).
- Produces: `checkCatalog(c: unknown): string[]` — dieselbe Prüfung für den Build und für die Katalogkopie einer Report-Datei (Spec 8.3); leer heißt gültig.
- Produces: `import katalog from 'virtual:katalog'` liefert `Catalog`.
- Produces: `LIMITS` in `src/lib/format/limits.ts` mit allen Zahlen aus Spec 3.1, 4.2 und 8.6 (`maxMerkmale: 60`, `maxDisziplinen: 6`, `fassung: 400`, `kurz: 80`, `gruppe: 80`, `katalogName: 120`, `urheber: 200`, `einrichtung: 200`, `disziplinName: 40`, `lizenzName: 80`, `id: 32`, `link: 300`, `fahrerin: 80`, `coach: 80`, `fahraufgabe: 120`, `hinweis: 600`, `korrekturmassnahme: 200`, `gesamtbild: 1500`, `zeilenGesamtbild: 20`, `zeilenHinweis: 8`, `standbilderJeMerkmal: 2`, `standbilderJeReport: 50`, `fehler: 3`, `korrekturmassnahmen: 6`, `standbildKante: 960`, `standbildMinKante: 16`, `standbildBytes: 300_000`, `dateiBytes: 25_000_000`, `dateiname: 255`, `info: 300`, `app: 40`, `instanz: 300`).

Ablauf der Quelle (Spec 3.3): Vor dem Kopieren setzt der Betreiber im Repo des Autors `quelle` auf `https://github.com/3k-digital/coachreport/blob/master/katalog/merkmale.md` **(Go, außerhalb dieses Repos)**; die Version bleibt 1. Bis dahin wird die Datei unverändert kopiert.

- [x] **Step 1: Failing tests schreiben**

```ts
test('reads the shipped catalog', () => {
  const c = parseCatalog(readFileSync('katalog/merkmale.md', 'utf8'));
  expect(c.name).toBe('Merkmale hochwertiger Kurven');
  expect(c.merkmale).toHaveLength(17);
  expect(c.disziplinen.map((d) => d.schluessel)).toEqual(['Ski', 'Snowboard']);
  expect(c.merkmale.filter((m) => m.fassungen.Snowboard.fassung === '')).toHaveLength(1);
});
test('missing short title falls back to the full wording', () => { /* Kurz-Feld leer → kurz === fassung */ });
test('build fails on a missing required field', () => { expect(() => parseCatalog(without('**Gruppe:**'))).toThrow(CatalogError); });
test('build fails on a duplicate ID', () => { expect(() => parseCatalog(duplicate('gb1'))).toThrow(/gb1/); });
test('build fails on a duplicate discipline key', () => { /* … */ });
test('build fails on an incomplete header block', () => { expect(() => parseCatalog(withoutHeaderField('urheber'))).toThrow(/urheber/); });
test('build fails above each limit', () => {
  // 61 Merkmale, 7 Disziplinen, Fassung 401 Zeichen, Kurztitel 81, ID mit Großbuchstaben, Link ohne https://
});
test('groups keep file order and Anmerkung is ignored', () => { /* … */ });
```

Run: `bun test src/lib/catalog` — Erwartet: FAIL.

- [x] **Step 2: `parseCatalog` und `checkCatalog` umsetzen.** YAML-Kopfblock zwischen den ersten beiden `---` mit einem kleinen eigenen Leser für genau die Formen des Kopfblocks (Schlüssel: Wert, ein Block `lizenz`, eine Liste `disziplinen`), keine YAML-Bibliothek. Einträge ab `## `, Felder `- **Name:** Wert`; Feldnamen je Disziplin `‹Schlüssel›`, `Kurz ‹Schlüssel›`, `Fehler ‹Schlüssel›`. Vorlage für das Lesen der Einträge: `eintraege()` in `src/lib/inhalte.ts` der Workshop-App. `Anmerkung` wird gelesen und verworfen.

- [x] **Step 3: Plugin `build/catalog.ts`** liest `katalog/merkmale.md`, bricht den Build mit der Meldung von `CatalogError` ab und liefert `virtual:katalog` als JSON.

- [x] **Step 4: Tests laufen lassen.** Run: `bun test src/lib/catalog && bun run build:test` — Erwartet: PASS, Build grün.

- [x] **Step 5: Commit** — `feat: parse and check the catalog at build time`

### Task 5: Regeln im Report

**Files:**
- Create: `src/lib/rules.ts`, `src/lib/rules.test.ts`

Vorlage: die Getter `merkmale`, `gewaehlt`, `anzahlBewertet` in `src/lib/report.svelte.ts` der Workshop-App. Die Regeln aus Spec 4.11 stehen nur hier und gelten für Eingabe, Laden und PDF.

**Interfaces:**
- Produces:
  - `inDiscipline(r: ReportData): CatalogMerkmal[]` — Merkmale mit nicht leerer Fassung in `r.disziplin`, in Katalogreihenfolge.
  - `selected(r: ReportData): CatalogMerkmal[]` — gewählt und in der Disziplin.
  - `rated(r: ReportData): CatalogMerkmal[]` — gewählt, in der Disziplin, mit Ampel.
  - `counts(r: ReportData): { gewaehlt: number; bewertet: number; offen: number }`.
  - `rankable(r: ReportData, id: string): boolean` — gewählt, mit Ampel, nicht grün, in der Disziplin.
  - `applyRankingRules(r: ReportData): { report: ReportData; dropped: string[] }` — nimmt Fehler ohne Voraussetzung heraus, die folgenden rücken auf.
  - `rankingEmptyState(r: ReportData): 'keine-bewertung' | 'alle-gruen' | null`.
  - `missingOnSwitch(r: ReportData, disziplin: string): string[]` — gewählte oder bewertete Merkmale, die es in der neuen Disziplin nicht gibt (für die Rückfrage in Spec 4.11).
  - `newReport(catalog: Catalog, prefs: { disziplin?: string; fahraufgabe?: string }, now: Date, uuid: () => string): ReportData | { needsDiscipline: true }` — Anfangswerte nach Spec 4.3.
  - `todayLocal(now: Date): string` — `JJJJ-MM-TT` des lokalen Tags.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Je Auslöser …“; Leerzustand; Review Focus 4)

```ts
test.each([
  ['deselect', (r) => setSelected(r, 'gb2', false)],
  ['clear light', (r) => setAmpel(r, 'gb2', null)],
  ['set to green', (r) => setAmpel(r, 'gb2', 'gruen')],
  ['switch to a discipline without the feature', (r) => ({ ...r, disziplin: 'Snowboard' })],
])('%s drops the error from the ranking and counts stay right', (_, change) => {
  const before = reportWithRanking(['gb1', 'gb2', 'gb3']);   // gb2 hat keine Snowboard-Fassung im Testkatalog
  const { report, dropped } = applyRankingRules(change(before));
  expect(dropped).toEqual(['gb2']);
  expect(report.rangfolge).toEqual(['gb1', 'gb3']);
  expect(counts(report)).toEqual(expectedCounts);
});
test('deselect and reselect brings light and hint back', () => { /* Ampel und Hinweis bleiben in bewertungen */ });
test('dropped error does not come back on its own', () => { /* wieder rot → rangfolge unverändert */ });
test('empty state with only green ratings', () => { expect(rankingEmptyState(allGreen())).toBe('alle-gruen'); });
test('empty state without ratings', () => { expect(rankingEmptyState(unrated())).toBe('keine-bewertung'); });
test('first report needs a discipline', () => { expect(newReport(catalog, {}, now, uuid)).toEqual({ needsDiscipline: true }); });
test('vanished last discipline counts as first report', () => { expect(newReport(catalog, { disziplin: 'Telemark' }, now, uuid)).toEqual({ needsDiscipline: true }); });
test('new report starts with all features of the discipline selected and today', () => {
  const r = newReport(catalog, { disziplin: 'Snowboard', fahraufgabe: 'S5' }, new Date(2026, 11, 14, 10), uuid) as ReportData;
  expect(r.auswahl).toEqual(inDiscipline(r).map((m) => m.id));
  expect(r.datum).toBe('2026-12-14');
  expect(r.fahraufgabe).toBe('S5');
  expect([r.fahrerin, r.coach, r.gesamtbild, r.rangfolge.length, r.korrekturmassnahmen.length, r.bewertungen.length]).toEqual(['', '', '', 0, 0, 0]);
});
test('today is the local day shortly before midnight', () => {
  expect(todayLocal(new Date(2026, 11, 14, 23, 50))).toBe('2026-12-14');
});
```

Run: `bun test src/lib/rules.test.ts` — Erwartet: FAIL.

- [x] **Step 2: Funktionen umsetzen.** `newReport` setzt `angelegt` und `geaendert` auf `now.toISOString()`, `videoposition` 0, `video` null und die Katalogkopie als tiefe Kopie.
- [x] **Step 3: Tests laufen lassen.** Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: add report rules for ranking, hidden data and initial values`

### Task 6: Format 1 prüfen und Eingabegrenzen

**Files:**
- Create: `src/lib/format/types.ts` (Typen oben), `src/lib/format/validate.ts`, `src/lib/format/jpeg.ts`, `src/lib/format/text.ts`
- Test: `src/lib/format/validate.test.ts`, `src/lib/format/jpeg.test.ts`, `src/lib/format/text.test.ts`
- Create: `tests/fixtures/report-file.ts` (Erzeuger einer gültigen Report-Datei für Tests)

**Interfaces:**
- Consumes: `LIMITS`, `checkCatalog` (Task 4), `rankable` aus Task 5 (für die Rangfolge).
- Produces: `validateReportFile(input: unknown): Check<ReportFile>` mit `type Check<T> = { ok: true; value: T } | { ok: false; reason: 'kaputt'; detail: string }`. Prüft Aufbau, Typen, Grenzen, unbekannte und fehlende Felder auf jeder Ebene, Beziehungen (IDs gegen die Katalogkopie, Rangfolge nach Spec 4.11, Standbilder je Merkmal und je Report, jede Standbild-Kennung einmal) und den Kopf jedes JPEG (`readJpegSize`), aber dekodiert keine Bilder.
- Produces: `validateReportData(r: unknown, catalog?: Catalog): string[]` — dieselbe Prüfung für den Report allein, genutzt beim Speichern (Spec 8.6: eine Prüffunktion für Eingabe, Laden und Beispieldatei).
- Produces: `readJpegSize(bytes: Uint8Array): { width: number; height: number } | null` (liest den SOF-Marker, `null` bei kaputtem Kopf).
- Produces: `limitText(field: 'fahrerin' | 'coach' | 'fahraufgabe' | 'hinweis' | 'korrekturmassnahme' | 'gesamtbild', value: string): string` (schneidet auf die Länge in UTF-16-Einheiten und die Zahl der Zeilenumbrüche; Zeilenumbrüche nur in `hinweis` und `gesamtbild`).

Zahlenbereiche in dieser Task: endlich; `videoposition` und `zeit` nicht negativ; `video.dauer` größer als 0; `groesse` ganze Zahl ab 1; `breite`, `hoehe` ganze Zahlen von 16 bis 960; `jahr` 2000 bis 2100; `version` ganze Zahl ab 1. Die Obergrenze 86 400 und die Längen von `app` und `info` kommen in Task 30.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Je Grenze von Format 1“, „neue Grenzen“, Zeilenumbrüche, Kennungen, Review Focus 5)

```ts
const ok = () => makeReportFile();             // aus tests/fixtures/report-file.ts
test('valid file passes', () => expect(validateReportFile(ok()).ok).toBe(true));
test.each([
  ['too long text', (f) => { f.report.fahrerin = 'x'.repeat(81); }],
  ['21st line break in gesamtbild', (f) => { f.report.gesamtbild = 'a\n'.repeat(21); }],
  ['9th line break in hinweis', (f) => { f.report.bewertungen[0].hinweis = 'a\n'.repeat(9); }],
  ['line break in fahraufgabe', (f) => { f.report.fahraufgabe = 'a\nb'; }],
  ['control character', (f) => { f.report.coach = 'a\u0007'; }],
  ['51 stills', (f) => { f.standbilder = fiftyOneStillsOverManyFeatures(); }],
  ['3 stills on one feature', (f) => { f.standbilder = threeStillsOn('gb1'); }],
  ['still above 300 KB', (f) => { f.standbilder[0].jpeg = base64OfBytes(300_001); }],
  ['still above 960 px', (f) => { f.standbilder[0] = still(961, 540); }],
  ['size in JSON differs from JPEG header', (f) => { f.standbilder[0] = { ...still(960, 540), breite: 540, hoehe: 960 }; }],
  ['broken JPEG header', (f) => { f.standbilder[0].jpeg = btoa('not a jpeg'); }],
  ['unknown field at top level', (f) => { f.extra = 1; }],
  ['unknown field in report', (f) => { f.report.extra = 1; }],
  ['unknown field in catalog feature', (f) => { f.report.katalog.merkmale[0].extra = 1; }],
  ['missing field', (f) => { delete f.report.coach; }],
  ['non-integer width', (f) => { f.standbilder[0].breite = 959.5; }],
  ['negative time', (f) => { f.standbilder[0].zeit = -1; }],
  ['missing discipline key in fassungen', (f) => { delete f.report.katalog.merkmale[0].fassungen.Snowboard; }],
  ['extra key in fassungen', (f) => { f.report.katalog.merkmale[0].fassungen.Telemark = { fassung: '', kurz: '', fehler: '' }; }],
  ['duplicate still ID', (f) => { f.standbilder[1].kennung = f.standbilder[0].kennung; }],
  ['ranking with a green feature', (f) => { rankGreen(f); }],
  ['date that does not exist', (f) => { f.report.datum = '2026-02-30'; }],
  ['data URL instead of plain Base64', (f) => { f.standbilder[0].jpeg = 'data:image/jpeg;base64,' + f.standbilder[0].jpeg; }],
])('rejects: %s', (_, mutate) => {
  const f = ok(); mutate(f);
  expect(validateReportFile(f)).toMatchObject({ ok: false, reason: 'kaputt' });
});
test('hidden data stays valid', () => { /* abgewähltes Merkmal mit Ampel, Hinweis, Standbild → ok */ });
// text.test.ts
test('9th line break in hinweis is not accepted at input', () => {
  expect(limitText('hinweis', 'a\n'.repeat(9)).split('\n')).toHaveLength(9);
});
test('21st line break in gesamtbild is not accepted at input', () => {
  expect(limitText('gesamtbild', 'a\n'.repeat(21)).split('\n')).toHaveLength(21);
});
test('length counts UTF-16 units', () => { expect(limitText('fahrerin', '😀'.repeat(41))).toHaveLength(80); });
```

Run: `bun test src/lib/format` — Erwartet: FAIL.

- [x] **Step 2: `readJpegSize` umsetzen** (SOI prüfen, Segmente bis SOF0 bis SOF15 außer DHT/JPG/DAC lesen). Test mit einem echten JPEG aus `tests/fixtures/` und einem abgeschnittenen.

- [x] **Step 3: `validateReportFile`, `validateReportData`, `limitText` umsetzen.** Die Prüfung der Rangfolge ruft `rankable` aus `src/lib/rules.ts` (Task 5). Datum: Format `JJJJ-MM-TT` und Rundreise über `Date.UTC`. Zeitpunkte: ISO 8601 in UTC mit `Z`. UUID: Form `8-4-4-4-12` in Kleinbuchstaben-Hex. Fehlende Felder und unbekannte Felder über eine Liste erlaubter Schlüssel je Ebene.

- [x] **Step 4: Tests laufen lassen.** Run: `bun test src/lib/format` — Erwartet: PASS.

- [x] **Step 5: Commit** — `feat: validate report file format 1 and input limits`

### Task 7: Anhebe-Kette und Beispieldatei

**Files:**
- Create: `src/lib/format/upgrade.ts`, `src/lib/format/upgrade.test.ts`
- Create: `src/lib/format/beispiele/format-1.coachreport.txt`
- Create: `src/lib/format/beispiele.test.ts`

**Interfaces:**
- Produces: `CURRENT_FORMAT = 1`; `type UpgradeStep = { from: number; introduces: string[]; apply(input: Record<string, unknown>): Record<string, unknown> }`; `UPGRADE_STEPS: UpgradeStep[] = []`.
- Produces: `upgradeFile(input: unknown): { ok: true; value: unknown } | { ok: false; reason: 'kaputt' | 'neuer' }` — liest `format`, weist eine höhere Formatnummer mit `'neuer'` ab, wendet die Schritte von `format` bis `CURRENT_FORMAT` an und reicht unbekannte Felder unverändert weiter. Die Eingabe gilt als ungeprüft (fehlendes `format` → `'kaputt'`).

- [x] **Step 1: Failing tests schreiben**

```ts
test('format 1 passes through unchanged with zero steps', () => {
  const f = makeReportFile();
  expect(upgradeFile(structuredClone(f))).toEqual({ ok: true, value: f });
});
test('newer format is rejected as newer', () => { expect(upgradeFile({ ...makeReportFile(), format: 2 })).toEqual({ ok: false, reason: 'neuer' }); });
test('missing or non-integer format is broken', () => { /* format fehlt, 1.5, '1' → kaputt */ });
// beispiele.test.ts
test('the example file for each format number loads', () => {
  for (const file of readdirSync('src/lib/format/beispiele')) {
    const up = upgradeFile(JSON.parse(readFileSync(join('src/lib/format/beispiele', file), 'utf8')));
    expect(up.ok && validateReportFile(up.value).ok).toBe(true);
  }
});
test('example file 1 shows fassungen with two disciplines and one feature without a wording in one', () => { /* … */ });
```

Run: `bun test src/lib/format/upgrade.test.ts src/lib/format/beispiele.test.ts` — Erwartet: FAIL.

- [x] **Step 2: `upgradeFile` umsetzen und die Beispieldatei schreiben.** Die Beispieldatei ist eine echte Report-Datei mit der Katalogkopie aus `katalog/merkmale.md` (17 Merkmale, das eine ohne Snowboard-Fassung), erfundenen Namen, zwei Standbildern aus `tests/fixtures/` und `info` nach Spec 8.1. Sie ist UTF-8 ohne BOM.

- [x] **Step 3: Tests laufen lassen.** Erwartet: PASS. `bun test` läuft in `bun run build` mit, damit die Beispieldatei bei jedem Build geladen wird (Spec 10.5): Skript `build` = `bun test src/lib/format && vite build`.

- [x] **Step 4: Commit** — `feat: add zero-step upgrade chain and example file for format 1`

### Task 8: PDF

**Files:**
- Create: `src/lib/pdf/schriften/` (die vier TTF aus `docs/design/entwuerfe/pdf-optik/fonts/` samt `OFL.txt` und Urheberhinweis)
- Create: `src/lib/pdf/fonts.ts`, `src/lib/pdf/layout.ts`, `src/lib/pdf/render.ts`, `src/lib/files/names.ts`
- Test: `src/lib/pdf/layout.test.ts`, `src/lib/pdf/render.test.ts`, `src/lib/files/names.test.ts`

Vorlage: `docs/design/entwuerfe/pdf-optik/muster.ts` (Maße, Farben, Schriften, Anordnung) und `src/lib/report-pdf.ts` der Workshop-App (Ablauf). Muster zum Vergleich: `pdf-optik/muster/abgenommen-quer.pdf` und `abgenommen-hoch.pdf`.

**Interfaces:**
- Consumes: `rated`, `selected` aus Task 5; `config` aus Task 3.
- Produces: `type PdfInput = { report: ReportData; stills: { merkmal: string; jpeg: Uint8Array; breite: number; hoehe: number }[]; instanz: { name: string; adresse: string; testinstanz: boolean } }`.
- Produces: `planLayout(input: PdfInput, measure: (text: string, font: FontKey, sizePt: number, widthMm: number) => number): PagePlan` — reine Funktion, liefert je Seite eine Liste von Blöcken (`{ kind: 'kopf' | 'gesamtbild-zeilen' | 'legende' | 'gruppe' | 'merkmal-text' | 'merkmal-bilder' | 'fehler' | 'korrektur' | 'katalog'; merkmal?: string; y: number; h: number }`).
- Produces: `createPdf(input: PdfInput): Promise<File>` (Dateiname aus `pdfFilename`, Eigenschaften nach Spec 7.1).
- Produces: `pdfFilename(fahrerin: string, datum: string): string`, `reportFileName(fahrerin: string, datum: string): string` (Endung `.coachreport.txt`), `asciiName(s: string): string`.
- Produces: `pdfSafeText(s: string): string` — ersetzt Zeichen außerhalb der eingebetteten Schriften durch `?`.

Feste Werte aus Spec 7.1: A4, nutzbare Höhe 257 mm; Titel 24 pt, Abschnitt 14 pt, Merkmal 11 pt SemiBold, Text 10,5 bis 11 pt, Label 7,5 pt Mono in Versalien; Ampelfeld 24 × 7,5 mm; Standbild quer 85 mm breit, hoch 40 mm breit, höchstens 72 mm hoch; lange Zeichenfolgen brechen mitten im Wort.

- [x] **Step 1: Failing tests schreiben** (Spec 18, PDF-Tests; Review Focus 1 und 2)

```ts
// names.test.ts
test('file name of the sample', () => expect(pdfFilename('Jona Muster', '2026-12-14')).toBe('Report-Jona-Muster-2026-12-14.pdf'));
test('umlauts and ß are transliterated, other characters dropped', () =>
  expect(pdfFilename('Jöna/Mü ß 😀', '2026-12-14')).toBe('Report-Joena-Mue-ss-2026-12-14.pdf'));
test('without a usable name', () => expect(pdfFilename('😀 /', '2026-12-14')).toBe('Report-2026-12-14.pdf'));
test('report file name', () => expect(reportFileName('Jona Muster', '2026-12-14')).toBe('Report-Jona-Muster-2026-12-14.coachreport.txt'));
// layout.test.ts — mit der echten Schrift gemessen (measure aus fonts.ts)
test('longest allowed feature fits on one page', () => {
  const plan = planLayout(longestFeature(), realMeasure);       // 400 Zeichen Fassung, 600 Zeichen Hinweis, 2 Standbilder
  expect(blocksOf(plan, 'gb1').every((b) => b.page === blocksOf(plan, 'gb1')[0].page)).toBe(true);
});
test('two stills of different orientation stand below the hint, 40 and 85 mm wide', () => { /* … */ });
test('hint with 8 line breaks and 600 wide characters', () => { /* 'W'.repeat … mit 8 \n */ });
test('still of 96 × 960 px is scaled to at most 72 mm height', () => { /* … */ });
test('600 characters without a space break inside the word', () => { /* alle Zeilen ≤ Breite */ });
test('forced exception: text stays together, stills move to the next page', () => {
  const plan = planLayout(featureTallerThanAPage(), realMeasure);
  const text = blocksOf(plan, 'gb1').find((b) => b.kind === 'merkmal-text');
  const pics = blocksOf(plan, 'gb1').find((b) => b.kind === 'merkmal-bilder');
  expect(pics.page).toBe(text.page + 1);
});
test('group name stays with its first feature; unrated selected feature is left out', () => { /* … */ });
// render.test.ts
test('PDF has properties and page footer', async () => {
  const file = await createPdf(sample());
  expect(file.name).toBe('Report-Jona-Muster-2026-12-14.pdf');
  const text = await pdfText(file);   // kleiner Leser in tests/fixtures/pdf-text.ts
  expect(text).toContain('Seite 1 von');
});
test('unknown glyphs become ? and the PDF is still created', async () => {
  expect(pdfSafeText('Жора 😀 ok')).toBe('???? ? ok');
  await expect(createPdf(sampleWith({ fahrerin: 'Жора 😀' }))).resolves.toBeInstanceOf(File);
});
test('test instance writes Testversion in the footer', async () => { /* testinstanz: true → 'Testversion' */ });
```

Run: `bun test src/lib/pdf src/lib/files` — Erwartet: FAIL.

- [x] **Step 2: `names.ts` umsetzen** (ä→ae, ö→oe, ü→ue, Ä→Ae, Ö→Oe, Ü→Ue, ß→ss, dann NFD und Entfernen der Akzente, alles außer `[A-Za-z0-9]` wird Trenner, mehrfache Trenner zu einem `-`).
- [x] **Step 3: `fonts.ts`** lädt die TTF als `Uint8Array` (im Browser per `fetch` aus dem Bündel, im Test per `readFileSync`), registriert sie bei jsPDF und liefert `measure` über `getStringUnitWidth`; die Menge der Zeichen je Schrift kommt aus der `cmap` beim Laden und speist `pdfSafeText`.
- [x] **Step 4: `planLayout` umsetzen** (Reihenfolge und Umbruchregeln aus Spec 7.1), dann `createPdf` als Zeichner des Plans.
- [x] **Step 5: Tests laufen lassen.** Erwartet: PASS. Ein erzeugtes PDF für das quer- und das hochkant-Muster unter `tests/output/` (gitignoriert) neben die abgenommenen Muster legen und von Hand vergleichen.
- [x] **Step 6: Commit** — `feat: generate the report PDF with embedded fonts and page break rules`

---

## Speicher und Video

Voraussetzung: Task 2 ist abgeschlossen und keine Annahme ist gekippt.

### Task 9: IndexedDB-Schicht

**Files:**
- Create: `src/lib/storage/db.ts`, `src/lib/storage/reports.ts`, `src/lib/storage/stills.ts`, `src/lib/storage/settings.ts`
- Test: `src/lib/storage/db.test.ts`, `src/lib/storage/reports.test.ts` (mit `fake-indexeddb`)

**Interfaces:**
- Produces: `DB_NAME = 'coachreport'`, `SCHEMA_VERSION = 1`; Objektspeicher `reports` (Schlüssel `kennung`), `standbilder` (Schlüssel `[reportKennung, kennung]`, Index `reportKennung`), `einstellungen` (Schlüssel Text).
- Produces: `openDb(opts?: { version?: number; onBlocked?: () => void; onVersionChange?: () => void }): Promise<OpenResult>` mit `type OpenResult = { status: 'ok'; db: IDBDatabase } | { status: 'neuer' } | { status: 'anheben-gescheitert'; error: unknown }`. `VersionError` → `'neuer'`. Das Anheben läuft im `upgradeneeded` derselben Transaktion; die Schritte für die Datenbank stehen in `DB_UPGRADES: ((tx: IDBTransaction, from: number) => void)[]` (in Version 1: nur Anlegen der Speicher).
- Produces in `reports.ts`: `getReport(db, id): Promise<ReportRecord | undefined>`, `listReports(db): Promise<ReportRecord[]>`, `createIfAbsent(db, r: ReportRecord, stills: StillRecord[]): Promise<'angelegt' | 'vorhanden'>`, `saveReport(db, r: ReportData): Promise<ReportRecord>` (erhöht `zaehler`, setzt `geaendert` nur, wenn der Aufrufer es verlangt), `setVideoRef(db, id, name: string, video: VideoInfo): Promise<'gesetzt' | 'report-fehlt'>` (liest den Report in derselben Transaktion, Spec 4.8), `clearVideoRef(db, id)`, `deleteReport(db, id)` (Report und Standbilder in einer Transaktion), `replaceReport(db, r: ReportRecord, stills: StillRecord[])` (eine Transaktion, Spec 8.3).
- Produces in `stills.ts`: `addStill(db, s: StillRecord)`, `deleteStill(db, reportId, id)`, `listStills(db, reportId)`.
- Produces in `settings.ts`: `getPrefs(db): Promise<{ disziplin?: string; fahraufgabe?: string }>`, `setPrefs(db, p)`.
- Alle Schreibfunktionen werfen den `DOMException` von IndexedDB unverändert weiter (Name `QuotaExceededError` bleibt erkennbar).

Das Feld `zaehler` liegt von Anfang an im Datensatz, auch wenn die Rückfrage, die es nutzt, ein später Task ist (Task 28): Ein Feld, das später dazukommt, erhöht Formatnummer und Schema-Version (Spec 10.1).

- [x] **Step 1: Failing tests schreiben**

```ts
test('opening a database with a higher schema version reports newer', async () => {
  await openRaw('coachreport', 2);
  expect(await openDb()).toEqual({ status: 'neuer' });
});
test('failed upgrade leaves data unchanged and reports failure', async () => { /* DB_UPGRADES mit werfendem Schritt, Version 2 → status anheben-gescheitert, Version bleibt 1 */ });
test('save increments the device counter and keeps format 1', async () => { /* zaehler 0 → 1 → 2 */ });
test('setVideoRef does not resurrect a deleted report', async () => {
  await deleteReport(db, id);
  expect(await setVideoRef(db, id, 'a.mp4', info)).toBe('report-fehlt');
  expect(await getReport(db, id)).toBeUndefined();
});
test('createIfAbsent does not overwrite', async () => { /* zweiter Aufruf → vorhanden, Daten unverändert */ });
test('same still ID in two reports is fine', async () => { /* zwei Reports mit Standbild-Kennung s1 */ });
test('replaceReport writes report and stills in one transaction', async () => { /* Abbruch im Standbild 3 → alter Stand */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/storage` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add IndexedDB schema 1 with reports, stills and settings`

### Task 10: Report-Sitzung: Entwurf, Speichern, Ungesichertes

**Files:**
- Create: `src/lib/report/session.svelte.ts`, `src/lib/report/save-state.svelte.ts`
- Test: `src/lib/report/session.test.ts`

Vorlage: `src/lib/report.svelte.ts` der Workshop-App (Klasse mit `$state`), ohne `localStorage` und ohne festen Schlüssel.

**Interfaces:**
- Consumes: Task 5 (`newReport`, `applyRankingRules`), Task 9 (Speicherfunktionen), `limitText` (Task 6).
- Produces: `class ReportSession` mit `static draft(catalog, prefs): ReportSession` (Entwurf, nichts gespeichert), `static open(db, id): Promise<ReportSession>`, `report: ReportData` (`$state`), `persisted: boolean`, `chooseDiscipline(key: string)`, `edit(field, value)` (Freitext, sichert 400 ms nach der letzten Eingabe und bei `blur`), `set(change: (r: ReportData) => ReportData)` (sofort), `flush(): Promise<void>`, `droppedNotice: string | null` (Satz „‹Kurztitel› steht nicht mehr in der Rangfolge.“).
- Produces: `saveState` (`$state`): `{ full: boolean; unsaved: Map<string, { label: string; text: string }> }`; bei `QuotaExceededError` bleibt die Änderung im Fenster, `full` wird wahr, jeder weitere Speicherversuch und `retryAll()` versucht alles Ungesicherte; nach dem ersten Erfolg ist `full` falsch.
- `geaendert` steigt nur bei echten Eingaben, nicht bei `videoposition` (Spec 4.2).
- Bei `visibilitychange` auf `hidden` und bei `pagehide` ruft die Sitzung `flush()`; am PC setzt sie `beforeunload`, solange `unsaved` nicht leer ist.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Neuer Report und zurück …“, „allererster Report …“; Review Focus 3)

```ts
test('draft without input leaves nothing behind', async () => {
  ReportSession.draft(catalog, { disziplin: 'Ski' });
  expect(await listReports(db)).toEqual([]);
});
test('first report: no record before the discipline, one after', async () => {
  const s = ReportSession.draft(catalog, {});
  expect(await listReports(db)).toEqual([]);
  s.chooseDiscipline('Ski'); await s.flush();
  const [r] = await listReports(db);
  expect(r.auswahl).toHaveLength(17); expect(r.datum).toBe(todayLocal(new Date()));
});
test('free text is saved when the page goes to the background', async () => {
  s.edit('gesamtbild', 'abc'); document.dispatchEvent(hiddenVisibilityChange());
  await tick(); expect((await getReport(db, s.report.kennung)).gesamtbild).toBe('abc');
});
test('video position does not change geaendert', async () => { /* … */ });
test('quota error keeps the edit in the window and sets full', async () => { /* saveReport wirft QuotaExceededError */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/report` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add report session with draft, autosave and unsaved buffer`

### Task 11: OPFS, Sperren und Aufräumen

**Files:**
- Create: `src/lib/storage/locks.ts`, `src/lib/storage/opfs.ts`, `src/lib/storage/video-writer.worker.ts`, `src/lib/storage/cleanup.ts`, `src/lib/storage/startup.ts`, `src/lib/storage/channel.ts`
- Create: `src/lib/testing/hooks.ts`
- Test: `tests/e2e/opfs-cleanup.spec.ts`, `tests/e2e/startup.spec.ts`

**Interfaces:**
- Produces in `locks.ts`: `reportLock(id) = 'report:' + id`, `copyLock(id) = 'kopie:' + id`; `holdLock(name: string, opts?: { ifAvailable?: boolean }): Promise<{ release(): void } | null>`; `isHeld(name): Promise<boolean>` (über `navigator.locks.query()`).
- Produces in `opfs.ts`: `REPORTS_DIR = 'reports'`; `writeVideo(reportId: string, file: File, onProgress: (p: number) => void, signal: AbortSignal): Promise<string>` (startet den Worker, liefert den neuen zufälligen Dateinamen erst nach Schreiben, Vergleich der Bytezahl mit `file.size` und Schließen; bei Fehler oder Abbruch löscht er die angefangene Datei); `getVideo(reportId, name): Promise<File | null>`; `deleteVideo(reportId, name): Promise<void>`; `listEntries(): Promise<{ reportId: string; name: string | null }[]>` (nur unter `reports/`).
- Produces in `cleanup.ts`: `cleanup(db): Promise<void>` nach Spec 4.9 (Sperre der Kopie mit `ifAvailable`, Verweise nach Erhalt neu lesen, `NoModificationAllowedError` einmal nach 500 ms erneut versuchen, fehlende Datei setzt den Verweis nur unter der Sperre des Reports mit `ifAvailable` zurück).
- Produces in `startup.ts`: `checkStartup(): Promise<{ status: 'ok' } | { status: 'voll' } | { status: 'fehlt'; was: 'indexeddb' | 'opfs' | 'locks' }>` — Probe in IndexedDB (Schreiben und Löschen in `einstellungen`) und im Worker (`reports/.startprobe` schreiben und löschen); `QuotaExceededError` → `'voll'`.
- Produces in `channel.ts`: `broadcast(msg: { kind: 'reports-geaendert' })`, `onBroadcast(fn)`; ohne `BroadcastChannel` tun beide nichts.
- Produces in `hooks.ts` (nur bei `import.meta.env.MODE === 'test'`, sonst leer und vom Bündel entfernt): `testHooks = { beforeCleanupDelete?: () => Promise<void>; failNextDelete?: boolean; pauseCopyAt?: number; failStillWriteAt?: number; failUpgrade?: boolean; blockSaves?: boolean }` (die letzten drei nutzen Tasks 14 und 26) und `window.__coachreport` für Playwright.

- [x] **Step 1: Failing tests schreiben** (Spec 18, OPFS-Tests)

```ts
test('a rest in OPFS is deleted at start, also when the first attempt fails', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => writeOpfs('reports/r1/rest.mp4', 1000));
  await page.evaluate(() => (window.__coachreport.hooks.failNextDelete = true));
  await page.reload();
  await expect.poll(() => page.evaluate(() => opfsExists('reports/r1/rest.mp4'))).toBe(false);
});
test('a file outside reports/ survives cleanup', async ({ page }) => { /* fremd.bin im Wurzelordner bleibt */ });
test('a copy that finishes between detection and deletion stays', async ({ context }) => {
  // Fenster A startet eine Kopie, die an pauseCopyAt hält; Fenster B setzt beforeCleanupDelete so,
  // dass A dort die Kopie abschließt und den Verweis setzt; B räumt auf → Datei bleibt, Report zeigt auf sie
});
test('missing file resets the reference only under the report lock', async ({ context }) => { /* … */ });
// startup.spec.ts
test('startup probe passes and leaves nothing in OPFS', async ({ page }) => { /* reports/.startprobe fehlt danach */ });
```

`writeOpfs`, `opfsExists` sind Hilfen in `tests/e2e/helpers.ts`, die per `page.evaluate` OPFS direkt bedienen.

- [x] **Step 2: Umsetzen.** Worker: Stücke zu 4 MB aus `file.slice()`, `write` mit `at`, `flush`, `close`; Dateiname `crypto.randomUUID() + Endung der Quelle`.
- [x] **Step 3: Tests laufen lassen.** Run: `bunx playwright test tests/e2e/opfs-cleanup.spec.ts tests/e2e/startup.spec.ts` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: store videos in OPFS via worker with locks and cleanup`

### Task 12: Codex-Audit der Speicherschicht

Der Spec sieht am ersten Diff der Speicherschicht ein Audit vor (Spec 23).

- [x] **Step 1:** Diff der Tasks 9 bis 11 bereitstellen: `git diff <Commit vor Task 9>..HEAD -- src/lib/storage src/lib/report tests/e2e > .scratch/erste-fassung/research/speicherschicht.diff`; die Datei wird nicht committet und nach dem Audit gelöscht.
- [x] **Step 2:** Claude hält an und bittet den Betreiber, `/codex-audit` auf diesen Diff zu starten.
- [x] **Step 3:** Befunde einzeln bewerten; was den Spec betrifft, wird ein Ticket unter `.scratch/erste-fassung/issues/`, was nur den Code betrifft, wird hier behoben, mit Test. Befundbericht unter `.scratch/erste-fassung/research/` ablegen.
- [x] **Step 4: Commit** — `fix: address storage layer audit findings`

### Task 13: Löschen, voller Speicher, Speicheranzeige, dauerhafter Speicher

**Files:**
- Create: `src/lib/storage/remove.ts`, `src/lib/storage/usage.ts`, `src/lib/storage/persist.ts`
- Test: `src/lib/storage/usage.test.ts`, `tests/e2e/full-storage.spec.ts`

**Interfaces:**
- Produces: `removeVideo(db, id): Promise<'entfernt' | 'gesperrt'>` und `deleteReportFully(db, id): Promise<'geloescht' | 'gesperrt'>` — beide brauchen die Sperre des Reports (`ifAvailable`), brechen eine laufende Kopie desselben Fensters zuerst ab (`AbortController` aus Task 16, hier als Parameter `abortCopy?: () => Promise<void>`), schreiben zuerst in IndexedDB und löschen dann die Datei; nur bei `QuotaExceededError` erst die Datei, dann das Schreiben (Spec 4.5).
- Produces: `usageOf(r: ReportRecord, stills: StillRecord[]): number` (Video, wenn `videoVerweis` gesetzt, plus Standbilder plus Länge des Datensatzes als JSON in Bytes) und `totalUsage(list): number`.
- Produces: `requestPersistence(): Promise<boolean | null>` (still; `null`, wenn `persist` fehlt) und die Regel: beim Anlegen des ersten Reports und danach bei jedem Start, solange die Antwort „nein“ ist.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Mit gesetzter Speichergrenze …“)

```ts
test.beforeEach(async ({ page }) => { await setQuota(page, 8_000_000); });  // CDP Storage.overrideQuotaForOrigin
test('reference cannot be saved after a finished copy, and the file is cleaned up', async ({ page }) => {
  // IndexedDB fast voll, Kopie eines Videos von 1 MB → setVideoRef wirft QuotaExceededError
  await expect.poll(() => page.evaluate(() => opfsCount('reports/'))).toBe(0);
});
test('remove video fails on write and succeeds through the exception', async ({ page }) => {
  // IndexedDB bis QuotaExceededError gefüllt; removeVideo → 'entfernt', Datei weg, videoVerweis null
});
test('after freeing space the unsaved input is saved and the strip is gone', async ({ page }) => {
  // saveState.full wahr mit Eingabe 'abc'; Grenze aufheben; retryAll → gespeichert, full falsch
});
```

`usage.test.ts`: nur Videos mit Verweis zählen; Standbilder abgewählter Merkmale zählen mit.

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/storage/usage.test.ts && bunx playwright test tests/e2e/full-storage.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: delete videos and reports safely when storage is full`

### Task 14: Report-Datei schreiben und laden

**Files:**
- Create: `src/lib/report-file/write.ts`, `src/lib/report-file/read.ts`, `src/lib/report-file/import.ts`
- Test: `src/lib/report-file/write.test.ts`, `tests/e2e/report-file.spec.ts`

**Interfaces:**
- Consumes: `validateReportFile`, `upgradeFile` (Tasks 6, 7), Task 9, `reportFileName` (Task 8), `config`.
- Produces: `createReportFile(r: ReportRecord, stills: StillRecord[], now: Date): Promise<File>` — `info` nach Spec 8.1 mit Format und Adresse der Instanz, `text/plain`, UTF-8 ohne BOM, ohne `videoVerweis` und `zaehler`.
- Produces: `readReportFile(file: File, decode: (jpeg: Blob) => Promise<void>): Promise<ReadResult>` mit `type ReadResult = { ok: true; file: ReportFile } | { ok: false; reason: 'kaputt' | 'neuer' | 'zu-gross' }`. Reihenfolge Spec 8.3: Größe vor dem Lesen, `JSON.parse`, `upgradeFile`, `validateReportFile`, dann jedes Standbild nacheinander mit `decode` (im Browser `createImageBitmap` und sofort `close()`).
- Produces: `importReport(db, f: ReportFile): Promise<{ status: 'angelegt'; id } | { status: 'konflikt'; vorhanden: ReportRecord; datei: ReportData; aelter: boolean } | { status: 'voll' }>` und `resolveConflict(db, f: ReportFile, choice: 'kopie' | 'ersetzen'): Promise<{ status: 'fertig'; id } | { status: 'gesperrt' } | { status: 'voll' }>`. Ersetzen nimmt die Sperre des Reports erst hier (`ifAvailable`), liest neu, behält ein vorhandenes Video mit den Angaben des Geräts und meldet in `warnDuration` eine Abweichung der Dauer über 0,5 s; gibt es den Report nicht mehr, legt es ihn an. Eine Kopie bekommt eine neue Kennung und behält die Kennungen der Standbilder. Läuft in einem anderen Fenster die Kopie eines Videos oder ist der Report dort offen, liefert `ersetzen` `'gesperrt'`. Der Vergleich mit dem Zähler kommt in Task 28.

- [x] **Step 1: Failing tests schreiben** (Spec 18, Report-Datei)

```ts
// write.test.ts
test('60 features, 50 stills of 300 KB: file stays below 25 MB and loads again', async () => {
  const f = await createReportFile(bigReport(catalog60), stills50x300k, now);
  expect(f.size).toBeLessThan(25_000_000);
  const back = await readReportFile(f, async () => {});
  expect(back.ok).toBe(true);
});
test('file above 25 MB is rejected before reading', async () => { /* File mit size 25_000_001 → zu-gross, text() nie aufgerufen */ });
// report-file.spec.ts
test('broken JPEG rejects the whole file', async ({ page }) => { /* Kopf gültig, Daten kaputt → kaputt, kein Report */ });
test('still ID already used by another report on the device does not matter', async ({ page }) => { /* … */ });
test('two windows load the same file with an unknown ID at once: one report, the second gets the question', async ({ context }) => { /* … */ });
test('import aborted in the middle of the stills leaves report and old stills unchanged', async ({ page }) => {
  // Ersetzen mit hooks.failStillWriteAt = 3 → Transaktion bricht ab
});
test('loaded report keeps angelegt and geaendert from the file and has no video', async ({ page }) => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/report-file && bunx playwright test tests/e2e/report-file.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: write, read and import report files`

### Task 15: Video annehmen, Einzelbild und Standbild

**Files:**
- Create: `src/lib/video/accept.ts`, `src/lib/video/frame.ts`, `src/lib/video/still.ts`
- Create: `tests/fixtures/make-videos.ts` (ffmpeg, synthetisch, ohne Personen) und die erzeugten Dateien `quer-2s.mp4`, `hoch-2s.mp4` (Drehangabe 90°), `kurz-1s.mp4`, `ton.m4a`
- Test: `tests/e2e/video.spec.ts`

Ticket 83 (Video ohne feste Dauer) ist entschieden: Meldet der Browser nach der Bildprobe keine endliche Dauer, springt die App einmal ans Ende und liest die Dauer neu, begrenzt wie die übrigen Wartezeiten; bleibt sie unbestimmt, gilt das Video als nicht abspielbar (Meldung aus Spec 5.1).

**Interfaces:**
- Produces: `probeVideo(file: File, timeoutMs = 3000): Promise<{ ok: true; dauer: number; breite: number; hoehe: number } | { ok: false; grund: 'kein-bild' | 'camcorder' }>` — spielt stumm in einem verborgenen `<video>`, wartet auf ein Bild über `requestVideoFrameCallback`, `.mts`/`.m2ts` → `'camcorder'` für die Auswege aus Spec 5.1. Die Dauer kommt aus `finiteDuration`; liefert sie `null`, ist das Ergebnis `{ ok: false, grund: 'kein-bild' }`.
- Produces: `finiteDuration(video: { duration: number; currentTime: number; addEventListener; removeEventListener }, timeoutMs = 1500): Promise<number | null>` — gibt `duration` zurück, wenn sie endlich und größer als 0 ist; sonst setzt sie `currentTime` auf `Number.MAX_SAFE_INTEGER`, wartet auf `durationchange` oder `seeked` und liest erneut; `null` nach Ablauf der Frist oder bei weiter unbestimmter Dauer (Ticket 83).
- Produces: `waitForFrame(video: HTMLVideoElement, timeoutMs = 1500): Promise<boolean>`; `measureFrameDuration(video): number` (Messung aus aufeinanderfolgenden `mediaTime`, Start 1/30 s); `stepFrame(video, dir: 1 | -1): Promise<boolean>`; `seekSeconds(video, s)`.
- Produces: `captureStill(video: HTMLVideoElement): Promise<{ blob: Blob; breite: number; hoehe: number } | null>` — 960 px an der langen Kante, JPEG mit Qualität 0,85, bei mehr als 300 000 Bytes in Schritten von 0,1 bis 0,4 weiter, danach Kante in Schritten von 10 % kleiner; `null`, wenn nach einem Sprung kein Bild kam.
- Produces: `canCapture(counts: { amMerkmal: number; imReport: number; verborgen: number }): { ok: true } | { ok: false; grund: 'merkmal-voll' | 'report-voll'; verborgene: boolean }`.
- Produces: `canJumpTo(zeit: number, dauer: number): boolean` (`zeit <= dauer + 0.5`).

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Das 51. Standbild wird bei der Eingabe gesperrt“, „Tipp auf ein Standbild hinter dem Ende springt nicht“)

```ts
test('the 51st still is blocked at input', () => {
  expect(canCapture({ amMerkmal: 0, imReport: 50, verborgen: 3 })).toEqual({ ok: false, grund: 'report-voll', verborgene: true });
});
test('a third still on one feature is blocked', () => { expect(canCapture({ amMerkmal: 2, imReport: 2, verborgen: 0 }).ok).toBe(false); });
test('jump target behind the end of the current video', () => { expect(canJumpTo(1.6, 1.0)).toBe(false); expect(canJumpTo(1.4, 1.0)).toBe(true); });
test('a video with picture is accepted with its duration', async ({ page }) => { /* quer-2s.mp4 → ok, dauer ≈ 2 */ });
test('audio only is rejected', async ({ page }) => { /* ton.m4a → kein-bild */ });
test('portrait still is rotated and at most 300 KB', async ({ page }) => { /* hoch-2s.mp4 → hoehe 960, breite 540, size ≤ 300000 */ });
test('still before first play waits for the frame', async ({ page }) => { /* readyState 1 → captureStill liefert Bild */ });
test('a recording with infinite duration gets its real duration', async ({ page }) => {
  // im Browser 2 s Canvas per MediaRecorder als WebM aufnehmen (Chromium meldet duration Infinity) → probeVideo ok, dauer ≈ 2
});
// limits.test.ts
test('duration that stays undetermined gives null', async () => {
  expect(await finiteDuration(fakeVideo({ duration: Infinity, neverChanges: true }), 50)).toBeNull();
});
```

`canCapture` und `canJumpTo` laufen zusätzlich als `bun test` in `src/lib/video/limits.test.ts`.

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/video && bunx playwright test tests/e2e/video.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: accept videos by frame, step frames and capture stills`

### Task 16: Kopie und Ersetzen des Videos

**Files:**
- Create: `src/lib/video/copy.ts`
- Test: `tests/e2e/copy.spec.ts`

**Interfaces:**
- Consumes: `writeVideo`, `copyLock`, `setVideoRef`, `cleanup`, `probeVideo`.
- Produces: `startCopy(db, reportId: string, file: File, meta: VideoInfo): CopyJob` mit `type CopyJob = { progress: number /* $state, 0..1 */; result: Promise<'gespeichert' | 'nur-sitzung' | 'zurueck-zum-alten' | 'abgebrochen' | 'voll'>; abort(): Promise<void> }`. Hält `copyLock(reportId)` im Fenster für die ganze Dauer, setzt den Verweis erst nach vollständiger Kopie, löscht danach das alte Video; scheitert sie, bleibt das alte (`'zurueck-zum-alten'`) oder das neue nur für die Sitzung (`'nur-sitzung'`), danach `cleanup`.
- Produces: `durationMismatch(alt: number, neu: number): boolean` (> 0,5 s).
- Produces: `copyRunningElsewhere(reportId): Promise<boolean>` (für „nur lesen“, Spec 4.8).

- [x] **Step 1: Failing tests schreiben** (Spec 18, Kopie-Tests)

```ts
test('replacing aborts in the middle of the copy: the old video stays', async ({ page }) => {
  // Report mit altem Video; hooks.pauseCopyAt = 1 Stück; abort() → Verweis zeigt aufs alte, neue Datei weg
});
test('app starts in a second window while the first copies: the copy survives', async ({ context }) => { /* … */ });
test('two windows, first copies and stands on the overview: second can only read', async ({ context }) => {
  // B: openReport → nur lesen mit Hinweis; removeVideo → gesperrt; deleteReportFully → gesperrt; resolveConflict ersetzen → gesperrt
});
test('report is shared after switching to a shorter video and loaded again', async ({ page }) => {
  // Standbild bei 1,8 s aus quer-2s.mp4, dann Ersetzen durch kurz-1s.mp4, Report-Datei erzeugen, löschen, laden → ok, Standbild zeit 1,8 bleibt
});
test('duration mismatch warns after replacing', () => { expect(durationMismatch(2.0, 1.0)).toBe(true); });
```

- [x] **Step 2: Umsetzen.** Run: `bunx playwright test tests/e2e/copy.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: copy and replace videos in the background under a copy lock`

---

## Oberfläche

Voraussetzung: Ticket 69 ist gelöst, `DESIGN.md` im Repo-Root ist abgenommen. Farben, Schriften, Maße und Bausteine kommen aus `DESIGN.md`; der Plan nennt nur, was Spec und Tests festlegen. Jeder Oberflächen-Task endet mit einem Blick in den Browser (Handy-Größe 360 × 680 und PC 1440 × 810) gegen die Entwürfe unter `docs/design/entwuerfe/handy-oberflaeche/` und `pc-oberflaeche/`.

### Task 17: Gestaltungsgrundlagen und Rahmen der Seiten

**Files:**
- Create: `src/app.css` (Tailwind-Theme aus `DESIGN.md`), `static/fonts/` (die WOFF2 aus `docs/design/entwuerfe/design-richtung/fonts/` mit OFL-Text)
- Create: `src/lib/ui/Button.svelte`, `Sheet.svelte` (Bogen von unten oder mittig, Spec 6.5), `Header.svelte`, `Footer.svelte`, `StorageFullStrip.svelte`, `TestBand.svelte`, `PortraitNotice.svelte`, `TrafficLight.svelte` (Ampelwahl), `LightStrip.svelte` (Ampelstreifen), `CharCounter.svelte`, `TextField.svelte`, `TextArea.svelte`
- Create: `src/lib/app/orientation.ts`, `src/lib/app/layout.svelte.ts`
- Modify: `src/routes/+layout.svelte`
- Test: `src/lib/app/orientation.test.ts`, `tests/e2e/frame.spec.ts`

**Interfaces:**
- Produces: `isHeldSideways(env: { landscape: boolean; height: number; coarse: boolean }): boolean` (alle drei Bedingungen aus Spec 6.6).
- Produces: `layout` (`$state`): `'handy' | 'breit'` (breit ab 1024 px Breite und 500 px Höhe der Fensterfläche).
- Produces: `TextField`/`TextArea` mit `field`-Prop, die `limitText` nutzen und ab 80 % der Grenze einen Zähler zeigen.
- `+layout.svelte` trägt in dieser Reihenfolge: `PortraitNotice` über allem, `TestBand` (nur mit `config.testinstanz`), `StorageFullStrip` (aus `saveState.full`, Text „Änderungen werden nicht gespeichert. Der Speicher ist voll.“ und Knopf „Freigeben“), dann die Seite.

- [x] **Step 1: Failing tests schreiben**

```ts
test('portrait notice needs all three conditions', () => {
  expect(isHeldSideways({ landscape: true, height: 400, coarse: true })).toBe(true);
  expect(isHeldSideways({ landscape: true, height: 400, coarse: false })).toBe(false);
  expect(isHeldSideways({ landscape: true, height: 600, coarse: true })).toBe(false);
});
test('text field takes no more than the limit and shows a counter from 80 percent', async ({ page }) => { /* Fahrer*in: 65 Zeichen → Zähler sichtbar, 81. Zeichen nicht angenommen */ });
test('wide layout from 1024 × 500', async ({ page }) => { /* setViewportSize 1024×499 → handy, 1024×500 → breit */ });
```

- [x] **Step 2: Umsetzen.** Video hält beim Wechsel ins Querformat an (Spec 6.6); der Zustand der Seite bleibt, weil der Hinweis nur darüber liegt.
- [x] **Step 3: Tests laufen lassen.** Run: `bun test src/lib/app && bunx playwright test tests/e2e/frame.spec.ts` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: add design tokens, base components and page frame`

### Task 18: Übersicht und Bogen „Speicher“

**Files:**
- Create: `src/routes/+page.svelte` (Übersicht; auf iPhone und iPad im Tab die Installationsseite aus Task 25), `src/lib/ui/ReportRow.svelte`, `src/lib/ui/StorageSheet.svelte`, `src/lib/app/startup.svelte.ts`
- Test: `tests/e2e/overview.spec.ts`

**Interfaces:**
- Consumes: `checkStartup`, `openDb`, `cleanup`, `listReports`, `usageOf`, `removeVideo`, `requestPersistence`, `onBroadcast`.
- Produces: `startApp(): Promise<'bereit' | 'hinweisseite' | 'weigerung' | 'anheben-gescheitert'>` — Reihenfolge: `checkStartup`, `openDb`, `cleanup`, `requestPersistence` (wenn schon ein Report da ist). `'hinweisseite'` zeigt die Seite zu fehlenden Voraussetzungen mit dem privaten Modus als häufigster Ursache (Spec 4.10).

Inhalt nach Spec 6.1 und 6.5: Liste nach „geändert“, Zeile mit Fahrer\*in, Fahraufgabe, Disziplin, Datum, Speicher („kein Video“, „Video fehlt“), Ampelstreifen; Name und Version des Katalogs bei Abweichung vom Katalog der Instanz (Spec 3.2); „Neuer Report“, „Report-Datei laden“ (Knopf aus Task 23), erster Start mit „Noch kein Report“; Bogen „Speicher“ mit Nachfrage in der Zeile; Hinweis zu `persist()` (Spec 4.7); Fuß mit Offline-Zeile (aus Task 26), Links, „Feedback geben“ (Task 24), Name der Instanz mit Zusatz; „Video entfernen“ meldet bei gehaltener Sperre „in einem anderen Fenster geöffnet“ oder „Für diesen Report wird gerade ein Video gespeichert.“

- [x] **Step 1: Failing tests schreiben**

```ts
test('first start shows the empty state', async ({ page }) => { await expect(page.getByText('Noch kein Report')).toBeVisible(); });
test('reports are sorted by geaendert, newest first, and show storage', async ({ page }) => { /* … */ });
test('storage sheet lists videos by size and removes after confirmation in the row', async ({ page }) => { /* … */ });
test('overview updates across windows', async ({ context }) => { /* Report in B angelegt → A zeigt ihn */ });
test('missing hard requirement shows the notice page', async ({ page }) => { /* navigator.locks per addInitScript entfernt */ });
```

- [x] **Step 2: Umsetzen.** Run: `bunx playwright test tests/e2e/overview.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add overview with storage sheet`

### Task 19: Report-Seite, Angaben und Video

**Files:**
- Create: `src/routes/report/+page.svelte` (Report-Seite), `src/routes/report/angaben/+page.svelte`, `src/lib/ui/StepList.svelte`, `src/lib/ui/StepNav.svelte`, `src/lib/ui/VideoMessages.svelte`, `src/lib/ui/DeleteReportSheet.svelte`
- Create: `src/lib/report/route.ts`
- Test: `tests/e2e/report-page.spec.ts`

Vorlage: `src/routes/report/+page.svelte` und `src/routes/report/angaben/+page.svelte` der Workshop-App.

**Interfaces:**
- Produces: `reportIdFromHash(hash: string): string | null`, `stepHref(step: StepKey, id: string): string` (immer `#‹Kennung›`, nie im Pfad); `type StepKey = 'angaben' | 'merkmale' | 'bewerten' | 'fehler' | 'gesamtbild' | 'korrekturmassnahmen' | 'weitergeben'`.
- Die Report-Seite hält die Sperre des Reports von der Report-Seite durch alle Schritte und gibt sie auf der Übersicht frei; ist sie belegt, zeigt jede Seite nur lesend den Hinweis „in einem anderen Fenster geöffnet“ (Spec 4.8).
- „Angaben und Video“: beim allerersten Report zuerst nur die Disziplinen, nach dem Tipp die übrigen Felder; Rückfrage beim Wechsel der Disziplin mit `missingOnSwitch`; Video wählen, ersetzen mit Rückfrage („Ersetzen“, „Abbrechen“), entfernen mit Rückfrage; Fortschritt der Kopie („Wird auf diesem Gerät gespeichert, 64 %. Du kannst schon bewerten.“); Meldungen aus Spec 5.1, 5.3 und 4.5; Hinweis ab 1 GB mit „Trotzdem nehmen“; der Satz zum Einverständnis gedämpft und ohne Rahmen.

- [x] **Step 1: Failing tests schreiben** (Spec 18, Anfangszustand in der Oberfläche)

```ts
test('"Neuer Report" and back: the overview stays empty', async ({ page }) => {
  await page.getByRole('button', { name: 'Neuer Report' }).click();
  await page.getByRole('link', { name: /zurück/i }).click();
  await expect(page.getByText('Noch kein Report')).toBeVisible();
});
test('first report shows only the disciplines until one is chosen', async ({ page }) => { /* Felder erst nach Tipp auf „Ski alpin“ */ });
test('the report ID never leaves the fragment', async ({ page }) => { /* page.url() hat keine Kennung in pathname oder search */ });
test('delete report asks and names what is lost', async ({ page }) => { /* … */ });
test('replace asks with the current video name', async ({ page }) => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bunx playwright test tests/e2e/report-page.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add report page and details step with video`

### Task 20: Schritte Merkmale wählen, Fehler, Gesamtbild, Korrekturmaßnahmen

**Files:**
- Create: `src/routes/report/merkmale/+page.svelte`, `src/routes/report/fehler/+page.svelte`, `src/routes/report/gesamtbild/+page.svelte`, `src/routes/report/korrekturmassnahmen/+page.svelte`
- Test: `tests/e2e/steps.spec.ts`

Vorlage: die gleichnamigen Seiten der Workshop-App (`uebungen` wird `korrekturmassnahmen`).

Sätze und Verhalten nach Spec 6.2: „Alle“, „Keines“; „Noch keine Merkmale gewählt.“; Fehler mit Fehlerfassung im Wortlaut, Rang 1 „Hauptfehler“, „einen Rang nach oben“, „herausnehmen“, grüne blass und ohne Tipp, „Noch kein Merkmal bewertet.“ und „Alle bewerteten Merkmale sind grün. Einen Fehler gibt es so nicht.“; bis zu sechs Korrekturmaßnahmen mit „Korrekturmaßnahme hinzufügen“; die Meldung aus `droppedNotice` dort, wo der Fehler herausfällt.

- [x] **Step 1: Failing tests schreiben**

```ts
test('only green ratings show their own empty sentence', async ({ page }) => {
  await expect(page.getByText('Alle bewerteten Merkmale sind grün. Einen Fehler gibt es so nicht.')).toBeVisible();
});
test('21st line break in gesamtbild is not accepted at input', async ({ page }) => {
  await page.getByRole('textbox').fill('a\n'.repeat(21));
  expect((await page.getByRole('textbox').inputValue()).split('\n')).toHaveLength(21);
});
test('deselecting a ranked feature shows the dropped notice', async ({ page }) => { /* „… steht nicht mehr in der Rangfolge.“ */ });
test('a seventh corrective measure cannot be added', async ({ page }) => { /* … */ });
```

(Der Hinweis-Test steht in Task 21, weil das Feld dort liegt.)

- [x] **Step 2: Umsetzen.** Run: `bunx playwright test tests/e2e/steps.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add selection, ranking, overall impression and corrective measures steps`

### Task 21: Bewerten am Handy und am PC

**Files:**
- Create: `src/routes/report/bewerten/+page.svelte`, `src/lib/ui/VideoPane.svelte`, `src/lib/ui/VideoBar.svelte`, `src/lib/ui/FeaturePanel.svelte`, `src/lib/ui/FeatureListPopover.svelte`, `src/lib/ui/StillThumbs.svelte`
- Create: `src/lib/app/keys.ts`
- Test: `src/lib/app/keys.test.ts`, `tests/e2e/rate.spec.ts`

Vorlage: `src/routes/report/bewerten/+page.svelte` der Workshop-App.

**Interfaces:**
- Produces: `keyAction(e: { key: string; shiftKey: boolean; target: { tagName: string; isContentEditable: boolean; role?: string } }): 'play' | 'frame-back' | 'frame-fwd' | 'sec-back' | 'sec-fwd' | 'still' | 'slow' | 'leave-field' | null` — nichts, solange ein Textfeld den Fokus hat (außer Esc); Leertaste nichts, wenn ein Knopf den Fokus hat (Spec 6.8).
- Ein Mausklick auf einen Knopf der Videoleiste nimmt den Fokus danach wieder ab (`pointerdown` → `preventDefault` des Fokus oder `blur` nach `click`, wenn `e.detail > 0`).

Layouts nach Spec 6.3 und 6.4 (Handy quer und hoch gefilmt, offene Tastatur, ohne Video; PC zwei Spalten, dritte Spalte ab 1200 px bei hochkant gefilmtem Video), Videoleiste nach Spec 5.4 mit Kappen nur im breiten Layout, Standbild nach Spec 5.5 mit `canCapture` und `canJumpTo`, Meldung „Diese Stelle gibt es im jetzigen Video nicht.“, Hinweis unter dem Textfeld „Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.“, die Meldung zum Standbild bei vollem Speicher im rollenden Teil.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Klick auf Standbild, dann Leertaste“; 51. Standbild; 9. Zeilenumbruch im Hinweis)

```ts
test('click on Standbild, then space: the video plays and there is exactly one still', async ({ page }) => {
  await page.getByRole('button', { name: 'Standbild' }).click();
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => !document.querySelector('video')!.paused)).toBe(true);
  await expect(page.getByTestId('still-thumb')).toHaveCount(1);
});
test('the still button is blocked with 50 stills in the report', async ({ page }) => { /* 50 Standbilder, 3 verborgen → gesperrt, Hinweis nennt abgewählte Merkmale */ });
test('9th line break in the hint is not accepted', async ({ page }) => { /* … */ });
test('keys rest while a text field has focus', async ({ page }) => { /* … */ });
test('tap on a still behind the end does not jump', async ({ page }) => { /* … */ });
// keys.test.ts
test('space on a focused button is not the video', () => { expect(keyAction({ key: ' ', shiftKey: false, target: { tagName: 'BUTTON', isContentEditable: false } })).toBeNull(); });
test('shift with arrow is one second', () => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/app && bunx playwright test tests/e2e/rate.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Blick in den Browser:** 360 × 680 mit quer gefilmtem Video (Kurztitel, Fassung und Ampel ohne Rollen sichtbar) und 1440 × 810 (Merkmal ohne Rollen).
- [x] **Step 4: Commit** — `feat: add rating step for phone and wide layout with keys`

### Task 22: Ziehen und Ablegen

**Files:**
- Create: `src/lib/ui/DropVeil.svelte`, `src/lib/app/drop.ts`
- Modify: `src/routes/+layout.svelte`
- Test: `src/lib/app/drop.test.ts`, `tests/e2e/drop.spec.ts`

**Interfaces:**
- Produces: `dropDecision(page: 'uebersicht' | 'angaben' | 'bewerten-ohne-video' | 'bewerten-mit-video' | 'andere', items: { kind: 'file' | 'dir' | 'unbekannt'; type: string }[]): { veil: 'blau' | 'grau' | 'neutral' | 'keiner'; text: string; action: 'report-datei' | 'video-neuer-report' | 'video' | 'video-ersetzen' | 'nichts' }` — alle Fälle der Tabelle in Spec 6.7.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Ein Video, das ohne vorbelegte Disziplin auf der Übersicht abgelegt wird, wartet bis zur Wahl“)

```ts
test.each(tableFromSpec67)('drop on %s with %s', (page, items, expected) => expect(dropDecision(page, items)).toMatchObject(expected));
test('video dropped on the overview without a prefilled discipline waits for the choice', async ({ page }) => {
  await dropFile(page, 'tests/fixtures/quer-2s.mp4');
  expect(await page.evaluate(() => countReports())).toBe(0);
  await page.getByRole('button', { name: 'Ski alpin' }).click();
  await expect.poll(() => page.evaluate(() => countReports())).toBe(1);
});
test('two files show "Bitte nur eine Datei ablegen." and take nothing', async ({ page }) => { /* … */ });
test('unplayable video on the overview creates no report', async ({ page }) => { /* ton.m4a → Meldung aus 5.1 auf der Übersicht */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/app/drop.test.ts && bunx playwright test tests/e2e/drop.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: drop videos and report files anywhere in the window`

### Task 23: Weitergeben und Report-Datei laden

**Files:**
- Create: `src/lib/share.ts`, `src/routes/report/weitergeben/+page.svelte`, `src/lib/ui/LoadReportFile.svelte`, `src/lib/ui/ConflictSheet.svelte`
- Test: `src/lib/share.test.ts`, `tests/e2e/share.spec.ts`

**Interfaces:**
- Produces: `deviceKind(ua: string, maxTouchPoints: number, platform: string): 'iphone' | 'ipad' | 'android' | 'pc'` (iPad meldet sich als Mac und hat Berührungspunkte).
- Produces: `IPHONE_SAVE_ALLOWED: boolean` — `false`, bis Runde B das Speichern in der Web-App auf dem iPhone geprüft hat (Ticket 85).
- Produces: `deliver(file: File, kind: DeviceKind): Promise<'geteilt' | 'teilen-ohne-erfolg' | 'teilen-fehler' | 'download-gestartet' | 'erzeugen-fehler'>` — Handy teilt, PC lädt herunter, fehlendes Teilen am Handy speichert (auf dem iPhone nur mit `IPHONE_SAVE_ALLOWED`); `AbortError` → `'teilen-ohne-erfolg'` ohne Meldung, aber mit dem leisen Ausweg „Stattdessen speichern“.
- Produces: `saveAsDownload(file: File): void`.

Schritt „Weitergeben“ nach Spec 7.2 und 8.2 (Warnung zu offenen Merkmalen, Liste, Satz „Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.“, „PDF weitergeben“ fest unten in Kupfer mit „PDF wird erstellt“, „PDF ist fertig“ mit zweitem Tipp, wenn die Frist der Nutzergeste abläuft, Abschnitt „Auf einem anderen Gerät weiterarbeiten“). Laden nach Spec 8.3 bis 8.5 (`accept=".txt,text/plain"`, „Datei nicht dabei? Alle Dateien zeigen“, Bogen „Diesen Report gibt es schon“ mit beiden Änderungsdaten und dem Hinweis bei älterer Datei, die drei Meldungen aus 8.5).

- [x] **Step 1: Failing tests schreiben**

```ts
test('iPad reporting as Mac is recognised by touch points', () => expect(deviceKind(macUa, 5, 'MacIntel')).toBe('ipad'));
test('PC downloads and names the file', async ({ page }) => {
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'PDF weitergeben' }).click();
  expect((await dl).suggestedFilename()).toMatch(/^Report-.*\.pdf$/);
  await expect(page.getByText(/^Download gestartet: Report-/)).toBeVisible();
});
test('aborted share shows no message but offers "Stattdessen speichern"', async ({ page }) => { /* navigator.share → AbortError per addInitScript */ });
test('loading a newer format says to update', async ({ page }) => { /* format 2 → „Diese Datei stammt aus einer neueren Version. Aktualisiere ‹Name›.“ */ });
test('loading an existing report asks with both dates', async ({ page }) => { /* … */ });
test('PDF can always be created, also with only header and overall impression', async ({ page }) => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/share.test.ts && bunx playwright test tests/e2e/share.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: share PDF and report file and load report files`

### Task 24: Pflichtangaben und Feedback

**Files:**
- Create: `src/routes/impressum/+page.svelte`, `datenschutz/+page.svelte`, `ueber/+page.svelte`, `drittlizenzen/+page.svelte`, `zusatzerlaubnis/+page.svelte`
- Create: `src/lib/feedback.ts`, `src/lib/ui/FeedbackSheet.svelte`
- Test: `src/lib/feedback.test.ts`, `tests/e2e/feedback.spec.ts`

Vorlagen: `src/lib/feedback-logik.ts` der Workshop-App (Felder des Dienstes) und deren Datenschutzseite; Wortlaut der Zusatzerlaubnis aus `.scratch/erste-fassung/prototype/lizenz/ZUSATZERLAUBNIS.md`.

**Interfaces:**
- Produces: `feedbackEnabled(cfg: typeof config): boolean` (alle drei Werte gesetzt und keine Testinstanz).
- Produces: `feedbackSection(appVersion: string, pathname: string): string` — `coachreport ${version}:${pathname}`, auf 200 Zeichen gekürzt; nimmt nur `pathname`, nie `hash` oder `search`.
- Produces: `sendFeedback(text: string, name: string): Promise<'gesendet' | 'fehler'>` mit `{ text, name, honeypot: '', source: 'coachreport', section }` an `config.feedback.url`; Grenzen aus Spec 11.2 (Text 1 bis 4000, Name 200).

Inhalt der Seiten nach Spec 11.1; „Über“ zeigt App-Version, Katalogversion und den vollen Hinweis zum Katalog, Drittlizenzen liest `drittlizenzen.json` (Task 3) und trägt die drei Schriften mit OFL dazu; Datenschutz ohne Abschnitt zum Feedback, wenn `feedbackEnabled` falsch ist. Der Satz über „Senden“ wörtlich aus Spec 11.2.

- [x] **Step 1: Failing tests schreiben** (Spec 18, Feedback und Kennung)

```ts
test.each(['url', 'key', 'ziel'])('without feedback %s there is no button and no privacy section', (k) => {
  expect(feedbackEnabled({ ...cfg, feedback: null })).toBe(false);
});
test('feedback section never contains the report ID', () => {
  expect(feedbackSection('1.0.0', '/report/bewerten')).toBe('coachreport 1.0.0:/report/bewerten');
});
test('with an open report no outgoing request carries the ID', async ({ page }) => {
  const urls: string[] = []; page.on('request', (r) => urls.push(r.url() + (r.postData() ?? '')));
  await openReportAndSendFeedback(page);          // Feedback-Dienst per page.route abgefangen
  const id = await page.evaluate(() => location.hash.slice(1));
  expect(urls.some((u) => u.includes(id))).toBe(false);
});
test('offline send keeps the text and says so', async ({ page, context }) => { /* „Senden ging nicht. Bist du offline?“ */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/feedback.test.ts && bunx playwright test tests/e2e/feedback.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add legal pages and feedback button`

### Task 25: Installation

**Files:**
- Create: `src/lib/app/install.ts`, `src/lib/ui/InstallPage.svelte`, `src/lib/ui/InstallButton.svelte`
- Modify: `src/routes/+page.svelte`
- Test: `src/lib/app/install.test.ts`, `tests/e2e/install.spec.ts`

**Interfaces:**
- Produces: `isInstalled(): boolean` (`display-mode: standalone` oder `navigator.standalone`), `installPath(ua: string): 'chrome' | 'safari'` (`CriOS` → Chrome), `mustInstall(kind: DeviceKind, installed: boolean): boolean` (iPhone und iPad im Tab).
- Produces: `installAvailable` (`$state`) aus `<install>`/`navigator.install()` oder `beforeinstallprompt`.

Inhalt der Installationsseite nach Spec 9.2 (zwei Sätze, Schritte als Text mit dem Teilen-Symbol, bedingte Sätze, Hinweis zur anderen App mit „Adresse kopieren“, Fuß mit allen fünf Pflichtseiten und Feedback, kein Laden). In der Web-App auf dem iPhone unter „Reports“ der Satz aus Spec 9.1. Leiser Knopf „Installieren“ und der Satz zum Speicher auf Android und am PC; Safari am Mac mit dem Satz zur Sieben-Tage-Löschung (Wortlaut vor der Veröffentlichung nach WebKit nachschlagen, Spec 9.3).

- [x] **Step 1: Failing tests schreiben**

```ts
test('Chrome on iPhone gets the Chrome path', () => expect(installPath('… CriOS/140 …')).toBe('chrome'));
test('iPhone tab shows only the install page', async ({ browser }) => { /* Kontext mit iPhone-UA und Touch → keine Übersicht, kein Report */ });
test('install page has no report file loading', async ({ page }) => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test src/lib/app/install.test.ts && bunx playwright test tests/e2e/install.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add install page for iPhone and iPad and install button`

### Task 26: Service Worker, neue Version und Weichen

**Files:**
- Create: `src/service-worker.ts`, `src/lib/app/versions.svelte.ts`, `src/lib/ui/YieldPage.svelte`, `src/lib/ui/RefusalPage.svelte`, `src/lib/ui/UpgradeFailedPage.svelte`, `src/lib/ui/BlockedNotice.svelte`
- Create: `tests/e2e/server.ts` (kleiner Server, dessen Wurzelordner der Test zwischen zwei Builds umschalten kann), `tests/e2e/global-setup.ts` (baut `build-a` und `build-b` mit verschiedenem Commit)
- Test: `tests/e2e/versions.spec.ts`

**Interfaces:**
- Produces in `service-worker.ts`: Vorrat `coachreport-${version}`, ganz oder gar nicht (`cache.addAll` über alle Dateien aus `$service-worker` `build`, `files`, `prerendered`); kein `skipWaiting()` außer auf die Nachricht `{ kind: 'jetzt-aktualisieren' }`; erst Vorrat, dann Netz. (Commit im Namen: Task 31.)
- Produces in `versions.svelte.ts`: `offlineState` (`'vorbereiten' | 'bereit' | 'nicht-verfuegbar'`), `updateWaiting` (`$state`), `applyUpdate()`, `watchVersionChanges(db: IDBDatabase, session: ReportSession | null)` — bei `versionchange` oder `controllerchange`: höchstens 2 s `session.flush()`, `db.close()`, alle Sperren frei, Seite „Hier läuft jetzt eine andere Version von ‹Name der Instanz›. Lade neu, um weiterzuarbeiten.“ mit „Neu laden“ und je ungesichertem Feld „Diese Eingabe wurde nicht mehr gespeichert:“, Name, Text und „Kopieren“; eine laufende Kopie bricht ab.
- Weigerungsseite und Fehlerseite mit den Sätzen aus Spec 10.2 und 10.3; Meldung nach 3 s bei blockiertem Umbau (Spec 10.4); scheitert das Laden eines Programmteils, lädt die Seite einmal neu (Spec 15, Merker in `sessionStorage` gegen Schleifen).

- [x] **Step 1: Failing tests schreiben** (Spec 18, Versionen)

```ts
test('raised schema version: the old window yields and older code shows the refusal page', async ({ context }) => {
  const a = await openApp(context);
  const b = await context.newPage(); await b.goto('/');
  await b.evaluate(() => new Promise((ok) => { const r = indexedDB.open('coachreport', 2); r.onsuccess = () => { r.result.close(); ok(null); }; }));
  await expect(a.getByText(/Hier läuft jetzt eine andere Version/)).toBeVisible();
  await a.reload();
  await expect(a.getByText(/stammen aus einer neueren Version/)).toBeVisible();
});
test('two windows, one updates: the other yields without data change and shows an unsaved text', async ({ context }) => { /* build-a → build-b, „Jetzt aktualisieren“ in A */ });
test('takeover without data change: old window yields on controllerchange, frees the report lock and shows two unsaved fields', async ({ context }) => {
  // B mit offenem Report, zwei Felder ungesichert (Speichern per Hook blockiert); Übernahme durch A
  // → zwei Einträge „Diese Eingabe wurde nicht mehr gespeichert:“, navigator.locks.query() ohne report:‹id›
});
test('offline line becomes ready and the app reloads offline', async ({ page, context }) => { /* … context.setOffline(true) … */ });
test('failed upgrade shows the error page and keeps reports', async ({ page }) => { /* Test-Build mit werfendem DB_UPGRADES-Schritt per Hook */ });
```

- [x] **Step 2: Umsetzen.** Run: `bunx playwright test tests/e2e/versions.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add offline service worker, update flow and version yielding`

### Task 27: Testinstanz, Manifest und Symbole

**Files:**
- Create: `static/symbole/instanz/` und `static/symbole/test/` (PNG 192, 512, 512 maskable, 180, SVG-Favicon, `favicon.ico`, erzeugt aus den Quellen in Spec 13.1 und 13.2 mit `scripts/make-icons.ts`)
- Create: `build/manifest.ts` (Vite-Plugin: `manifest.webmanifest` und Symbole je nach `PUBLIC_TESTINSTANZ`)
- Modify: `src/app.html` (Titel, `theme-color`, `noindex`, Symbole über `%sveltekit.…%`-Platzhalter aus dem Plugin)
- Test: `build/manifest.test.ts`, `tests/e2e/test-instance.spec.ts`

**Interfaces:**
- Produces: `manifestFor(cfg): object` — `display: standalone`, keine `orientation`, keine `file_handlers`; echte Instanz `theme_color` und `background_color` `#ffffff`; Testinstanz Name „Coachreport Test“, kurz „CR Test“, `theme_color` `#14181c`, `background_color` `#ffffff`.

- [x] **Step 1: Failing tests schreiben** (Spec 18, „Ohne den Wert Testinstanz …“)

```ts
test('without the test instance value nothing from 12.2 appears', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Testinstanz ·/)).toHaveCount(0);
  await expect(page).not.toHaveTitle(/^Test ·/);
  expect(await page.locator('meta[name=robots]').count()).toBe(0);
  expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe('#ffffff');
  const m = await (await page.request.get('/manifest.webmanifest')).json();
  expect(m.name).not.toContain('Test');
  await expect(page.getByText(/\+[0-9a-f]{7}/)).toHaveCount(0);   // Offline-Zeile ohne Commit
});
test('manifest has no orientation and no file handlers', () => { /* … */ });
test('test instance switches on band, title, manifest, icons, theme color, noindex, PDF footer and commit', () => { /* manifestFor + Build mit PUBLIC_TESTINSTANZ=1 */ });
```

„Testversion“ im PDF prüft schon Task 8.

- [x] **Step 2: Umsetzen.** Run: `bun test build/manifest.test.ts && bunx playwright test tests/e2e/test-instance.spec.ts` — Erwartet: PASS.
- [x] **Step 3: Commit** — `feat: add manifest, icons and test instance marking`

---

## Späte Tasks

Diese vier Regeln verlangt der Spec. Ein Coach merkt ihr Fehlen kaum; deshalb stehen sie abgegrenzt am Ende. Der Betreiber hat am 2026-12-16 entschieden, dass alle vier in die erste Version gehören. Der Absatz „Ohne diesen Task …“ in jedem Task beschreibt das Verhalten der vorigen Tasks, bis er umgesetzt ist.

### Task 28: Zähler für die Rückfrage beim Ersetzen (Ticket 75)

Ohne diesen Task ersetzt „Ersetzen“ den Report so, wie er beim Bestätigen auf dem Gerät liegt, auch wenn er sich seit dem Anzeigen der Rückfrage geändert hat. Das Feld `zaehler` liegt trotzdem im Datensatz (Task 9).

**Files:** Modify: `src/lib/report-file/import.ts`, `src/lib/ui/ConflictSheet.svelte`; Test: `tests/e2e/report-file.spec.ts`

- [x] **Step 1: Failing test:** Rückfrage zeigen, im zweiten Fenster eine Eingabe am Report, dann „Ersetzen“ → die Rückfrage erscheint noch einmal mit dem neuen Änderungsdatum.
- [x] **Step 2:** `resolveConflict(db, f, choice, shownZaehler: number)` vergleicht nach dem Neulesen unter der Sperre und liefert `{ status: 'erneut-fragen'; vorhanden: ReportRecord }`.
- [x] **Step 3:** Run: `bunx playwright test tests/e2e/report-file.spec.ts` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: ask again when the report changed before replacing`

### Task 29: Regel für Anhebe-Schritte (Ticket 81)

Ohne diesen Task reicht die Kette unbekannte Felder weiter, prüft aber nicht, ob eine Eingabe ein Feld schon trägt, das erst der Schritt einführt. Mit null Schritten ändert das am Verhalten von Version 1 nichts.

**Files:** Modify: `src/lib/format/upgrade.ts`; Test: `src/lib/format/upgrade.test.ts`

- [x] **Step 1: Failing test** mit einem Schritt nur im Test (`{ from: 1, introduces: ['neu'], apply }`): Eingabe mit Formatnummer 1 und Feld `neu` → `'kaputt'`; ohne `neu` → angehoben.
- [x] **Step 2:** `upgradeFile(input, steps = UPGRADE_STEPS)` prüft vor jedem Schritt die Felder aus `introduces` auf jeder Ebene, die der Schritt nennt (`introduces` als Pfade wie `report.neu`).
- [x] **Step 3:** Run: `bun test src/lib/format` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: reject inputs that already carry fields an upgrade step introduces`

### Task 30: Wertebereiche bis 86 400 Sekunden und Längen von `app` und `info` (Ticket 81)

Ohne diesen Task nimmt Format 1 in `videoposition`, `zeit` und `video.dauer` jede endliche, nicht negative Zahl und in `app` und `info` jeden Text. Wird der Task nach 1.0.0 nachgeholt, kann 1.1 eine Datei abweisen, die 1.0 angenommen hat; die Formatnummer bleibt 1.

**Files:** Modify: `src/lib/format/validate.ts`; Test: `src/lib/format/validate.test.ts`

- [x] **Step 1: Failing tests:** `videoposition: 86_400.5`, `zeit: 86_401`, `video.dauer: 86_401`, `app` mit 41 Zeichen, `info` mit 301 Zeichen → je `'kaputt'`; `86_400` bleibt gültig.
- [x] **Step 2:** Grenzen aus `LIMITS` (`maxSekunden: 86_400`, `app: 40`, `info: 300`) in `validateReportFile`.
- [x] **Step 3:** Run: `bun test src/lib/format` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: bound seconds and app and info lengths in format 1`

### Task 31: Eigener Vorrat je Commit-Stand (Ticket 80)

Ohne diesen Task heißt der Vorrat `coachreport-${version}`. Zwei Stände mit derselben App-Version (auf der Testinstanz ohne Tag üblich) teilen sich dann einen Vorrat, und ein Fenster kann nach einem Wechsel mit alten Dateien laufen; auf der echten Instanz kommt das nur vor, wenn eine Version ohne neue Nummer ausgeliefert wird, was das Deploy-Skript verhindert (Task 32).

**Files:** Modify: `src/service-worker.ts`; Test: `tests/e2e/versions.spec.ts`

- [x] **Step 1: Failing test:** `build-a` und `build-b` mit gleicher Version und verschiedenem Commit nacheinander ausliefern → `caches.keys()` enthält zwei Namen, je mit Commit.
- [x] **Step 2:** Vorrat `coachreport-${version}+${commit}`; beim Aktivieren alle anderen `coachreport-…` löschen.
- [x] **Step 3:** Run: `bunx playwright test tests/e2e/versions.spec.ts` — Erwartet: PASS.
- [x] **Step 4: Commit** — `feat: name the service worker cache by version and commit`

---

## Auslieferung und Runde B

### Task 32: Auslieferung

**Files:**
- Create: `build/release-info.ts` (schreibt `release.json` mit `{ app, schema, format, commit }` in den Build)
- Create: `scripts/release-check.ts`, `scripts/release-check.test.ts`, `scripts/deploy.sh`
- Create: `deploy/site.conf` (Konfiguration des Datei-Containers: Zwischenspeicherung, `X-Robots-Tag: noindex` nur für die Testinstanz, kein Zugriffsprotokoll)

Muster: `.scratch/erste-fassung/prototype/geraetetest/hochladen.sh` und `pruef-live.sh`. Ziel und Zugang stehen nicht im Repo, sondern in `.env.deploy` (gitignoriert), Vorlage `.env.deploy.beispiel`.

**Interfaces:**
- Produces: `needsRollbackConfirmation(running: ReleaseInfo, target: ReleaseInfo): boolean` (wahr, wenn `target.schema < running.schema`) und `rollbackWarning(running, target): string` mit der Folge aus Spec 10.3.
- `deploy.sh [--test] [--trocken] [--zurueck ORDNER]`: ohne `--test` nur sauberer, getaggter Stand von `master`, Tag gleich Version aus `package.json`; mit `--test` jeder saubere, committete Stand und `PUBLIC_TESTINSTANZ=1`; baut, lädt den Inhalt von `dist/` in einen neuen Release-Ordner, setzt `current` um, behält die drei letzten; vor dem Umsetzen `release.json` des laufenden Stands lesen und bei `needsRollbackConfirmation` die Warnung zeigen und die Eingabe `ZURUECKROLLEN` verlangen.

- [x] **Step 1: Failing tests**

```ts
test('rolling back below a schema version needs confirmation', () => {
  expect(needsRollbackConfirmation({ app: '1.1.0', schema: 2, format: 2, commit: 'b' }, { app: '1.0.0', schema: 1, format: 1, commit: 'a' })).toBe(true);
});
test('same schema needs none', () => { /* … */ });
```

- [x] **Step 2: Umsetzen.** Run: `bun test scripts && bash scripts/deploy.sh --test --trocken` — Erwartet: PASS, die Dateiliste enthält `release.json`, `drittlizenzen.json`, `manifest.webmanifest`, `service-worker.js`.
- [x] **Step 3: Commit** — `feat: add release info and deploy script with rollback confirmation`
- [x] **Step 4 (Go): erster Lauf auf die Testinstanz.** Vorher auf den Testgeräten die Websitedaten der Testinstanz löschen (Spec 12.2). Run: `bash scripts/deploy.sh --test`, dann `bash .scratch/erste-fassung/prototype/geraetetest/pruef-live.sh https://test.coachreport.3k-digital.de`.

### Task 33: Repo-Dateien und Prüfblätter

**Files:**
- Create: `README.md`, `LICENSE.md`, `ZUSATZERLAUBNIS.md`, `CONTRIBUTING.md` (aus `.scratch/erste-fassung/prototype/lizenz/`, Platzhalter für die Kontaktangabe von 3K füllt der Betreiber), `LICENSES/PolyForm-Noncommercial-1.0.0.md`, `LICENSES/CC-BY-NC-SA-4.0.md`, `LICENSES/OFL-1.1.txt`
- Create: `docs/pruefblatt.md`, `docs/pruefblatt-kurz.md`

- [x] **Step 1: README** nach Spec 16.3 in acht Abschnitten, mit den drei Zeilen zu Browsern aus Spec 17.1 und den bekannten Grenzen aus Spec 19.3 und Runde A.
- [x] **Step 2: `docs/pruefblatt.md`** in der Form aus Spec 17.3 aus dem Erfolgskriterium (Spec 1), aus `.scratch/erste-fassung/runde-a/fuer-das-dauerhafte-pruefblatt.md` und mit der Zeile „Flugmodus, App neu öffnen, Report anlegen“ für jedes Gerät der ersten beiden Stufen (Ticket 82).
- [x] **Step 3: `docs/pruefblatt-kurz.md`** mit den sieben Schritten aus Spec 17.3, je „ging“ oder „ging nicht, und zwar …“.
- [x] **Step 4:** Run: `bun run build` — Erwartet: grün; `LICENSE.md` nennt die Required-Notice-Zeile aus Spec 16.1 wörtlich.
- [x] **Step 5: Commit** — `docs: add README, license files and device check sheets`

### Task 34: Runde B und Inbetriebnahme

- [x] **Step 1:** `docs/pruefblatt.md` auf der Testinstanz durchgehen: Android (Chrome, einmal Samsung Internet), Windows (Chrome, Edge), Leih-iPhone (Safari, Chrome), Mac (Safari). Ergebnisse ins Blatt; Abweichungen ordnet der Betreiber ein (Spec 17.4). Erledigt am 2026-12-20 für Android und Windows (`.scratch/erste-fassung/runde-b/pruefblatt-runde-b.md`); iPhone und Mac skipped nach Entscheidung des Betreibers, die Testinstanz bleibt dafür offen. Punkt 17 (beide Instanzen nebeneinander) folgt nach Step 2.
- [x] **Step 2 (Go):** Inbetriebnahme der echten Instanz nach Spec 15 (Container mit `deploy/site.conf`, Proxy-Eintrag, DNS, Nachweis des Vertrags zur Auftragsverarbeitung, Coachreport als Absender des Feedback-Dienstes, Löschen nach zwölf Monaten). Erledigt am 2026-12-20, siehe `.scratch/erste-fassung/veroeffentlichung.md`.
- [x] **Step 3 (Go):** Version `1.0.0` in `package.json`, Tag `v1.0.0`, `bash scripts/deploy.sh`; kurz auf der echten Instanz das Erfolgskriterium prüfen. Erledigt am 2026-12-20: `1.0.0+bb1f0b0` live, `pruef-live.sh` OK.
- [x] **Step 4:** Vermerk zur Veröffentlichung mit Gerät, Betriebssystem und Ergebnis, ohne Namen. Die Punkte aus Spec 22 (rechtliches Gegenlesen, Markensuche, Zusage des Mitinhabers) liegen außerhalb dieses Plans und müssen vor der Veröffentlichung des Repos erledigt sein.

---

## Abdeckung der Tests aus Spec 18

| Test aus Spec 18 | Task |
|---|---|
| Ohne Feedback-Wert kein Knopf; Abschnitt ohne Kennung | 24 |
| Ohne „Testinstanz“ nichts aus 12.2 | 27 |
| Produktions-Build ohne Name, Adresse, Betreiber bricht ab | 3 |
| Build bricht bei fehlerhaftem Katalog und fremder Lizenz ab | 4, 3 |
| Klick auf „Standbild“, dann Leertaste | 21 |
| Beispieldatei je Formatnummer lädt | 7 |
| Erhöhte Schema-Version: Weichen und Weigerungsseite | 26 |
| Unbekanntes Feld, zu viele Standbilder, kaputtes JPEG | 6, 14 |
| Rest in OPFS beim Start gelöscht, auch nach gescheitertem erstem Versuch | 11 |
| Zweites Fenster während der Kopie: Kopie überlebt | 16 |
| Ersetzen bricht mitten in der Kopie ab | 16 |
| Mit offenem Report trägt keine Anfrage die Kennung | 24 |
| Je Auslöser fällt der Fehler aus der Rangfolge; Abwählen und Wählen bringt alles zurück | 5 |
| Je Grenze von Format 1 | 6, 14 (zu große Datei) |
| PDF: längstes Merkmal, zwei Ausrichtungen, Grenzfälle | 8 |
| PDF: Ausnahme beim Seitenumbruch | 8 |
| 9. und 21. Zeilenumbruch bei Eingabe und in Datei | 6, 20, 21 |
| Kürzeres Video, weitergeben und laden; Tipp hinter dem Ende | 16, 15, 21 |
| 60 Merkmale, 50 Standbilder unter 25 MB; 51. gesperrt; Datei mit 51 abgewiesen | 14, 15, 21, 6 |
| Zwei Fenster während einer Kopie: das zweite nur lesend | 16 |
| Kopie fertig zwischen Feststellen und Löschen | 11 |
| Zwei Fenster laden dieselbe Datei mit unbekannter Kennung | 14 |
| Doppelte Standbild-Kennung; fremde Kennung stört nicht | 6, 14 |
| Laden bricht in den Standbildern ab | 14 |
| „Neuer Report“ und zurück; allererster Report; Video ohne Disziplin | 10, 19, 22 |
| Gesetzte Speichergrenze: Verweis, „Video entfernen“, Freigeben | 13 |
| Übernahme ohne Änderung der Datenform; eigener Vorrat je Stand | 26, 31 |
| Neue Grenzen: Bereich, ganze Zahl, `app` und `info`, `fassungen`; JPEG-Kopf | 6, 30 |
| Leerzustand mit nur grünen Bewertungen | 5, 20 |
| Datei außerhalb von `reports/` übersteht das Aufräumen | 11 |
| Zwei Fenster, eines aktualisiert | 26 |
| Deploy-Skript verlangt Bestätigung beim Zurückrollen | 32 |

## Was die erste Fassung für spätere Versionen enthält (Spec 10.6)

| Punkt | Task |
|---|---|
| 1. Formatnummer 1, Schema-Version 1 | 6, 7, 9 |
| 2. Weichen bei `versionchange` und jeder Übernahme, mit ungesicherten Texten | 26 |
| 3. Weigerungsseite | 9, 26 |
| 4. Fehlerseite bei gescheitertem Anheben | 9, 26 |
| 5. Anhebe-Kette mit null Schritten, Beispieldatei, Tests | 7 |
| 6. Strenge Prüfung unbekannter Felder, `release.json`, Bestätigung im Deploy-Skript | 6, 32 |
| 7. Meldung bei blockiertem Umbau | 26 |
