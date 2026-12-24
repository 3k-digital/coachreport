# Was geschieht mit ungesicherten Eingaben eines verlassenen Reports, wenn ein anderes Fenster ihn inzwischen ändert?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Entstanden beim Codex-Audit der Speicherschicht (Plan, Task 12; Bericht `research/codex-audit-speicherschicht.md`, Befund 1).

Spec 4.5 sagt: Lassen sich Eingaben nicht speichern, bleiben sie im Fenster, und die App versucht nach jedem Freigeben und bei jeder weiteren Eingabe, alles Ungesicherte zu speichern. Spec 4.8 sagt: Jeder Vorgang, der einen Report verändert, braucht dessen Sperre, und das Fenster gibt die Sperre auf der Übersicht frei.

Beides zusammen lässt einen Fall offen. Jemand tippt bei vollem Speicher im Report, die Eingabe bleibt ungesichert, und er geht zur Übersicht. Das Fenster gibt die Sperre frei. Ein zweites Fenster öffnet denselben Report, ändert ihn und speichert (etwa nachdem dort Platz frei wurde). Danach versucht das erste Fenster seine alten Eingaben zu speichern. Schreibt es, überschreibt es die neueren Änderungen des zweiten Fensters mit einem älteren Stand des ganzen Reports.

Vorläufig (Ruling R22 im Ledger) schreibt das erste Fenster dann nichts: Der Versuch nimmt die Sperre ohne zu warten, liest den Report neu und speichert nur, wenn sich dessen Zähler (Spec 4.2) seit dem letzten eigenen Speichern nicht bewegt hat. Sonst bleiben die Eingaben im Streifen gelistet, bis das Fenster schließt. Öffnet man den Report im ersten Fenster wieder, solange sich nichts bewegt hat, sind die ungesicherten Eingaben wieder da.

Zu entscheiden:

- **Vorschlag: Das Fenster behält die Sperre, solange es ungesicherte Eingaben zu dem Report hat.** Dann kann kein anderes Fenster den Report ändern, der Konflikt entsteht nicht. Andere Fenster sehen den Report nur lesbar mit „in einem anderen Fenster geöffnet“. Preis: Spec 4.8 bekommt eine Ausnahme zur Freigabe auf der Übersicht; schließt man das erste Fenster nicht, bleibt der Report dort gesperrt, bis gespeichert ist.
- **Alternative: Nichts überschreiben, die Eingaben zum Kopieren anbieten.** Wie beim Weichen vor einer neuen Version (Spec 10.4) zeigt die App jedes Feld, das sich nicht mehr sichern lässt, mit Text und Knopf „Kopieren“. Preis: neue Anzeige und neuer Wortlaut; die Eingaben gehen verloren, wenn niemand kopiert.
- **Alternative: Die ungesicherten Eingaben gewinnen.** Das erste Fenster schreibt seine Felder in den neu gelesenen Report, statt den ganzen alten Stand zu schreiben. Preis: Feld für Feld zusammenführen, auch bei Bewertungen, Rangfolge und Auswahl; ein Feld, das beide Fenster geändert haben, verliert die Änderung des zweiten.

Betroffen: Spec 4.5 und 4.8, `src/lib/report/session.svelte.ts`, die Report-Seite und die Übersicht (Plan, Tasks 18 und 19).

## Answer

Entschieden von Kilian am 2026-12-17: wie vorgeschlagen, das Fenster behält die Sperre.

- Hat ein Fenster zu einem Report Eingaben, die sich nicht speichern ließen, gibt es die Sperre des Reports auf der Übersicht nicht frei. Es gibt sie erst nach dem ersten gelungenen Speichern frei oder mit dem Schließen des Fensters. Andere Fenster sehen den Report so lange nur lesbar, mit „in einem anderen Fenster geöffnet“. Der Konflikt mit einer fremden Änderung entsteht damit nicht.
- Im Code (Task 12): `locks.ts` führt ein fensterweites Register der Report-Sperren. Eine Sitzung, die mit Ungesichertem endet, behält die Sperre oder nimmt sie ohne Warten und speichert beim nächsten Versuch unter ihr. Nach dem Erfolg gibt sie sie frei. Öffnet man den Report im selben Fenster wieder, sind die ungesicherten Eingaben da. Die Prüfung des Zählers bleibt als Sicherung.
- Die Report-Seite und die Übersicht (Plan, Tasks 18 und 19) nehmen und geben die Sperre über dasselbe Register; die Übersicht gibt nur frei, wenn zum Report nichts Ungesichertes wartet.
- Im Spec steht die Ausnahme in 4.8.
