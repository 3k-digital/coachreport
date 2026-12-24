# Vermerk zur Veröffentlichung von Coachreport 1.1.0

Plan Task 26, Step 5. Stand 2026-12-24.

## Ausgeliefert

- Version `1.1.0+5d5c875`, Tag `v1.1.0` auf `master`, Release `20261224-093428` unter `https://coachreport.3k-digital.de`. Davor lief `1.0.1+cc49d0c`.
- Vor dem Tag, auf genau diesem Stand: Typprüfung ohne Befund, 854 Unit-Tests und 966 E2E-Tests bestanden. Die Platzhalter-Prüfung der Pflichtseiten läuft beim Ausliefern mit und war sauber.
- Von außen: `scripts/pruef-live.sh` meldet alle Punkte als bestanden, `release.json` trägt den Commit `5d5c875`.
- In einem frischen Browser: Die Startseite erscheint ohne Fehler in der Konsole, das Menü meldet „Offline bereit · Version 1.1.0“, die App lädt auch ohne Netz neu, die Pflichtseiten sind da.

## Geräte und Ergebnis

| Gerät, Browser | Wo | Ergebnis |
|---|---|---|
| Android-Handy, Chrome | Testinstanz, `1.1.0+416072d` | passt: die fünf Aufgaben aus Spec 2, Abschnitt 17, die Punkte für das echte Handy aus `abnahme.md`, Report im Flugmodus, Report-Datei zum PC. TalkBack: `skipped: vom Betreiber ausgelassen`. |
| Android-Handy, Chrome | echte Instanz, `1.1.0+5d5c875` | passt: Update der App von 1.0.1 am selben Tag, Reports vollständig, Startbild und Statusleiste in Hell und Dunkel. |
| Windows-PC | Testinstanz, `1.1.0+416072d` | passt: die fünf Aufgaben, Tastatur, Report-Datei vom Handy geladen. |
| iPhone, Mac | — | `skipped: kein Gerät`. 1.1.0 erscheint ohne Zusage für beide, siehe README. |

Der ausgelieferte Stand unterscheidet sich von `416072d` nur in Dokumenten. Versionen von Betriebssystem und Browser sind nicht festgehalten.

## Noch nicht am Gerät gesehen

- Chrome und Edge unter Windows je für sich, Zeile für Zeile nach dem Prüfblatt.

## Danach

- Das öffentliche Repo beginnt mit einem frischen Verlauf. Kennungen von Commits und die Tags bis `v1.1.0`, die in den Dokumenten stehen, gehören zum Verlauf davor und lassen sich hier nicht aufrufen.
- Punkte für das iPhone: `abnahme.md`, Anhang A.
