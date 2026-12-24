# Wird ein Report im zweiten Fenster von selbst wieder bearbeitbar, wenn das erste ihn freigibt?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-18)
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Windows, Chrome 158 und Edge 159, echte zweite Fenster), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Abschnitt 2.1.

Beobachtet: Derselbe Report ist in zwei Fenstern offen. Fenster 2 zeigt von Anfang an „In einem anderen Fenster geöffnet. Nur lesen.“ Das passt zu Spec 4.8: Das erste Fenster hält die Sperre des Reports von der Report-Seite durch alle Schritte und gibt sie auf der Übersicht frei. Wählt Fenster 1 ein Video, erscheint in Fenster 2 nie „Für diesen Report wird gerade ein Video gespeichert.“, weil der erste Grund schon gilt. Geht Fenster 1 zur Übersicht, bleibt Fenster 2 trotzdem bei „Nur lesen“, auch im Vordergrund nach 5 s. Bearbeitbar wird es erst nach Neuladen (in Edge geprüft).

Der Spec sagt, wann die Sperre frei wird, aber nicht, ob ein Fenster, das nur lesen durfte, das bemerkt. Die Zeile im Prüfblatt („danach wieder bearbeiten“) setzt es voraus.

Zu entscheiden:

- **Vorschlag: Fenster 2 wartet auf die Sperre und wird von selbst bearbeitbar.** Es fragt die Sperre im Hintergrund an (Web Locks warten ohnehin in einer Schlange). Bekommt es sie, liest es den Report neu aus der Datenbank, nimmt den Hinweis weg und gibt die Bearbeitung frei. Der Spec bekommt in 4.8 einen Satz dazu, die Zeile im Prüfblatt bleibt. Preis: ein Übergang mehr (Nur lesen zu Bearbeiten) mit Neu-Lesen, der getestet werden muss; Ticket 86 (Sperre bleibt bis zum Sichern ungesicherter Eingaben) wirkt dabei mit.
- **Alternative: Neuladen bleibt der Weg.** Der Hinweis bekommt den Zusatz „Lade neu, sobald es dort geschlossen ist.“, die Zeile im Prüfblatt wird angepasst. Preis: Wer zwei Fenster offen hat, muss selbst neu laden.

Nebenbei zu bereinigen: Die Prüfblattzeile erwartet den Hinweis zum Speichern eines Videos, der in diesem Ablauf nie erscheinen kann. Sie prüft besser mit Fenster 1 auf der Übersicht, während dort eine Kopie läuft (Spec 15, „Zwei Fenster, im ersten läuft eine Kopie“). Beleg: `runde-b/windows-belege/msedge-zweites-fenster-nach-speichern.png`.

## Antwort

Kilian, 2026-12-18: wie vorgeschlagen. Das Fenster, das nur lesen darf, wartet in der Schlange der Sperre (`waitForReportLock`), liest den Report neu, sobald es sie bekommt, und gibt ihn zur Bearbeitung frei. Spec 4.8 hat dazu den Punkt „Nur lesen endet von selbst“. Die beiden Zeilen im Prüfblatt prüfen jetzt den Wechsel des ersten Fensters zur Übersicht statt eines Hinweises zum Speichern, der in diesem Ablauf nicht erscheint.
