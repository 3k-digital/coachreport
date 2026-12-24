# Was zeigt die Übersicht nach „Video entfernen“: „kein Video“ oder „Video fehlt“?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Entstanden beim Review von Task 18 des Plans (Übersicht und Bogen „Speicher“).

Spec 6.1 sagt zur Zeile der Übersicht: „Ohne Video steht statt der Größe „kein Video“, nach dem Laden einer Report-Datei „Video fehlt“.“ Spec 4.9 gibt „Video fehlt“ auch einem Report, dessen Datei das Aufräumen nicht mehr fand. Für ein Video, das jemand mit „Video entfernen“ bewusst gelöscht hat, nennt der Spec keine Anzeige.

Seit Ruling R25 (Codex-Audit, Spec 4.4 und 5.3) behält der Report nach „Video entfernen“ die Angaben zum Video: Dateiname, Größe, Dauer. Spec 5.3 braucht sie, um beim Nachladen die Dauer zu vergleichen, und fasst beide Fälle zusammen („nach „Video entfernen“ oder nach dem Laden einer Report-Datei“). In den gespeicherten Daten sehen beide Zustände gleich aus: Angaben da, Verweis leer. Der Code zeigt deshalb heute in beiden Fällen „Video fehlt“, in der Zeile und auf der Report-Seite als „Video fehlt: ‹Dateiname›, ‹Dauer›“.

Zu entscheiden:

- **Vorschlag: „Video fehlt“ auch nach „Video entfernen“.** Der Name und die Dauer sagen, welches Video man nachladen müsste, damit die Standbilder passen. Spec 6.1 bekommt den Zusatz „und nach „Video entfernen““. Kein Umbau der Daten.
- **Alternative: „kein Video“ nach „Video entfernen“.** Dann muss der Report sich merken, dass das Video bewusst entfernt wurde, etwa mit einem Feld nur auf dem Gerät. Das ist eine neue Form des Datensatzes; weil Format 1 noch nicht veröffentlicht ist, geht das ohne neue Nummer (Spec 10.1). Preis: ein Feld mehr, das beim Laden, Ersetzen und Aufräumen mitgeführt werden muss, und die Angaben zum alten Video bleiben unsichtbar, obwohl der Vergleich der Dauer sie weiter nutzt.

Betroffen: Spec 6.1 (und 6.3, 6.4 für die Anzeige auf der Report-Seite), `src/lib/ui/ReportRow.svelte`, der Test `tests/e2e/overview.spec.ts`.

## Answer

Entschieden von Kilian am 2026-12-17: wie vorgeschlagen. Auch nach „Video entfernen“ zeigt die Übersicht „Video fehlt“, die Report-Seite „Video fehlt: ‹Dateiname›, ‹Dauer›“. Name und Dauer sagen, welches Video man nachladen müsste, damit die Standbilder passen. Spec 6.1 nennt jetzt beide Fälle. Kein Umbau der Daten; der Code zeigt das schon so.
