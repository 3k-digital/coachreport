# Codex-Audit der Speicherschicht (Plan, Task 12)

Stand: 2026-12-17. Geprüft: `git diff ea067f2..dcb23dd` auf `feat/erste-fassung`, also die Tasks 9 bis 11 (IndexedDB-Schicht, Report-Sitzung, OPFS mit Worker, Sperren, Aufräumen, Startprobe, Test-Hooks, Verdrahtung im Layout, E2E-Tests). Grundlage waren der Spec `docs/superpowers/specs/2026-12-16-erste-fassung.md` (vor allem 4.1 bis 4.11, 5.2, 10.2 bis 10.4), der Plan und die Rulings R11 bis R20 im Ledger.

Gestartet hat Kilian das Audit mit `/codex-audit diff ea067f2..dcb23dd`. Codex lief read-only und ohne gespeicherte Sitzung. Git-Befehle durfte Codex unter Windows nicht starten. Es hat deshalb die Git-Objekte direkt gelesen und die 25 Dateien gegen `dcb23dd` geprüft. Tests und Build hat Codex nicht ausgeführt.

Ergebnis: 9 Befunde, davon 4 hoch und 5 mittel, dazu 4 Restrisiken. Claude hat jeden Befund gegen Spec und Code geprüft. Alle 9 treffen zu. Die Code-Fixes laufen in Task 12, Step 3. Zwei Fragen gehen an den Spec und stehen in den Tickets 86 und 87.

## Befunde

### 1. Hoch: Ungesichertes geht beim Verlassen des Reports aus dem Speicherweg

**Codex:** Scheitert in `dispose()` das letzte Speichern am vollen Speicher, nimmt die Sitzung ihren Retry und den `beforeunload`-Handler weg. Die Eingaben stehen noch in `saveState.unsaved`, aber `retryAll()` versucht sie nie wieder. Öffnet man den Report erneut, lädt er den alten Stand. Der Test bei `session.test.ts:228` schreibt das sogar fest.

**Bewertung: trifft zu.** Spec 4.5 verlangt, dass ungesicherte Änderungen im Fenster bleiben und nach jedem Freigeben erneut versucht werden. Am PC fragt der Browser vor dem Schließen nach. Im Ledger stand das schon als Notiz zu Task 10 („Tasks 18/19 müssen vor dispose flushen“). Bei vollem Speicher hilft ein früheres `flush` aber nicht.

**Maßnahme:** Code-Fix F1 nach Ruling R22. Die Sitzung wird geparkt: Retry und `beforeunload` bleiben. Gespeichert wird nur unter der Sperre des Reports (`ifAvailable`) und nur bei unverändertem Zähler. `open` belebt die geparkte Sitzung wieder.

Dabei bleibt eine Spec-Lücke: Was geschieht, wenn ein anderes Fenster den Report inzwischen geändert hat? Diese Frage steht in Ticket 86.

### 2. Hoch: Videoänderungen umgehen den Zähler

**Codex:** `setVideoRef` und `clearVideoRef` schreiben den Report mit unverändertem `zaehler`, und `replaceReport` übernimmt den Zähler des Aufrufers. Die Rückfrage beim Ersetzen (Spec 8.4, Task 28) sieht eine Videoänderung aus einem anderen Fenster deshalb nicht.

**Bewertung: trifft zu.** Spec 4.2 sagt, der Zähler steige bei jedem Speichern des Reports. Ein Daten­verlust folgt daraus heute nicht, weil das Ersetzen die Video-Angaben des Geräts neu liest (8.4). Die Regel aus 4.2 ist trotzdem verletzt, und der Zähler ist die einzige Grundlage für die Rückfrage.

**Maßnahme:** Code-Fix F2. Alle drei Funktionen setzen den Zähler auf den gespeicherten Wert plus 1.

### 3. Hoch: „Video entfernen“ löscht die Angaben zum Video

**Codex:** `clearVideoRef` setzt ohne `keepInfo` auch `video` auf `null`. Der Test bei `reports.test.ts:73` erwartet das.

**Bewertung: trifft zu.** Nach Spec 4.4 bleibt beim Entfernen alles andere erhalten. Spec 5.3 vergleicht beim Nachladen nach „Video entfernen“ die Dauer mit den gespeicherten Angaben. Ruling R18 hat die Angaben nur beim Aufräumen geschützt.

**Maßnahme:** Code-Fix F3 nach Ruling R25. `clearVideoRef` behält die Angaben immer, `keepInfo` entfällt.

### 4. Hoch: Die Startprobe verschluckt Versions- und Umbaufehler

**Codex:** Die Probe öffnet die echte Datenbank samt Umbau.

- Eine höhere Schema-Version zählt als bestanden, danach schreibt die App noch die Probedatei in OPFS.
- Ein gescheitertes Anheben wird zu `fehlt/indexeddb` oder zu `voll`.
- Das Layout verwirft beim zweiten Öffnen jeden Zustand außer `ok`.

**Bewertung: trifft zu.**

- Nach Spec 10.3 liest und schreibt die App bei höherer Version nichts.
- Nach 10.2 führt ein gescheitertes Anheben auf die Fehlerseite, nicht auf die Hinweisseite.
- `startApp` (Plan, Task 18) prüft in der Reihenfolge `checkStartup` und dann `openDb`. Er würde deshalb auf der falschen Seite enden, bevor `openDb` den Umbaufehler meldet.
- `openDb` meldet zudem jeden Öffnungsfehler ohne Umbau als `anheben-gescheitert`. Dazu gehört auch eine fehlende IndexedDB, für die die Hinweisseite gedacht ist.

**Maßnahme:** Code-Fix F4 nach Ruling R23. `checkStartup` reicht `neuer` und `anheben-gescheitert` durch und startet dann keine OPFS-Probe. `openDb` verwirft das Promise bei einem Öffnungsfehler ohne Umbau.

Zwei Fälle regelt der Spec nicht genau: das gescheiterte Anlegen beim allerersten Start und das Anheben, das am vollen Speicher scheitert. Beide stehen in Ticket 87.

### 5. Mittel: Die Startverbindung blockiert einen Versionswechsel bis zu 40 s

**Codex:** Das Layout hält seine Verbindung über alle Wiederholungen des Aufräumens offen (R12, zusammen 40,5 s), ohne `onVersionChange`.

**Bewertung: trifft zu.** Nach Spec 10.4 weicht jedes Fenster bei `versionchange`. Das Review von Task 11 hatte das als Minor aufgeschoben. Mit dem Audit wird es jetzt behoben.

**Maßnahme:** Code-Fix F5. `cleanup` lässt sich über ein `AbortSignal` abbrechen. Bei `versionchange` bricht das Layout das Aufräumen ab und schließt die Verbindung.

### 6. Mittel: Der Produktions-Worker enthält den Pausenmechanismus

**Codex:** `pauseAt`, `paused` und `resume` stehen bedingungslos im Worker und damit im Prod-Bündel. Der Hauptthread schickt `pauseAt` nur im Test-Build mit. Ein Angriffsweg ist nicht belegt.

**Bewertung: trifft zu.** Der Plan verlangt bei Task 11, dass die Test-Hooks außerhalb des Test-Builds leer sind und vom Bündel entfernt werden. Claude hatte nach Task 11 nur die Hauptbündel geprüft, nicht den Worker.

**Maßnahme:** Code-Fix F6. Die Pause steht im Worker hinter `import.meta.env.MODE === 'test'`. Der Nachweis ist ein Grep im Prod-Bündel des Workers.

### 7. Mittel: Ein Fehler beim Schreiben der Vorbelegung macht den Report ungesichert

**Codex:** `saveReport` und `setPrefs` stehen im selben `try`. Scheitert nur `setPrefs`, gilt der schon gespeicherte Report als ungesichert und wird erneut geschrieben.

**Bewertung: trifft zu.** Im Ledger stand das schon als Minor zu Task 10.

**Maßnahme:** Code-Fix F7 nach Ruling R24. Der Report-Erfolg wird zuerst verbucht. Ein Fehler bei `setPrefs` geht als Warnung hinaus und wird beim nächsten Speichern wiederholt.

### 8. Mittel: Die OPFS-Probe prüft die geschriebenen Bytes nicht

**Codex:** `probe()` ignoriert den Rückgabewert von `handle.write()`.

**Bewertung: trifft zu.** Spec 4.10 verlangt, dass OPFS sich beschreiben lässt. Der Schreibweg für Videos prüft das schon.

**Maßnahme:** Code-Fix F8. Die Probe schreibt in einer Schleife und prüft danach die Größe.

### 9. Mittel: Zwei Aufräumfälle sind nicht belastbar getestet

**Codex:** Der Test mit zwei Fenstern beendet die Kopie, bevor gelöscht wird. Die belegte Sperre der Kopie prüft er deshalb nicht. Der R12-Test würde auch ohne Wiederholungen bestehen, weil das Handle erst nach dem Lauf frei wird.

**Bewertung: trifft zu.** Beides stand schon als Minor zu Task 11 im Ledger. Spec 4.9 macht die belegte Sperre der Kopie zur zentralen Schutzregel des Aufräumens.

**Maßnahme:** Test-Fix F9. Ein Aufräumlauf läuft vollständig, während die Kopie pausiert. Im R12-Test wird das Handle zwischen zwei Versuchen desselben Laufs frei, und die Datei muss nach diesem einen Lauf weg sein.

## Restrisiken

- **Die Sperre der Kopie beim Zurücksetzen fehlender Verweise:** `cleanup.ts` prüft dort nur die Sperre des Reports, genau wie Spec 4.9. `onlyIf` verhindert, dass ein inzwischen neu gesetzter Verweis verloren geht. Einen Verlust konnte auch Codex nicht zeigen. **Bewertung:** keine Maßnahme.
- **Workerfehler:** `messageerror` ist nicht behandelt. Ein synchroner Fehler beim ersten `postMessage` oder in `startWorker()` übergeht `finish()`. **Bewertung:** trifft zu, ist klein und kostet wenig. Es wird als Code-Fix R mit behoben.
- **Vorbelegung zwischen Fenstern:** Die Sitzung vergleicht mit ihrer lokalen Kopie der Einstellungen. Hat ein anderes Fenster sie inzwischen geändert, kann die zuletzt genutzte Vorbelegung veraltet bleiben. **Bewertung:** Randfall ohne Datenverlust. Keine Maßnahme, die Notiz steht im Ledger.
- **Spätere Integration:** Die Löschreihenfolge mit der Ausnahme bei vollem Speicher, die Steuerung der Kopie und die Übernahme einer neuen Version gehören zu den Tasks 13, 16 und 26. **Bewertung:** Diese Tasks prüfen ihren Teil selbst.

## Was danach kommt

- Die Code-Fixes F1 bis F9 und R gehen mit Tests in Task 12, Step 3. Der Commit lautet `fix: address storage layer audit findings`.
- Kilian hat die Tickets 86 und 87 am 2026-12-17 wie vorgeschlagen entschieden. Bei Ticket 86 behält das Fenster die Sperre, bis seine ungesicherten Eingaben gespeichert sind. Bei Ticket 87 führt der erste Start auf die Hinweisseite, und die Fehlerseite bekommt einen eigenen Satz zum vollen Speicher. Beides steht im Spec (4.8, 4.10, 10.2) und im Ledger (R26, R27). Die Fixes F1 und F4 setzen es um.
- Die Diff-Datei `research/speicherschicht.diff` wird nach Abschluss von Task 12 gelöscht und nie committet.
