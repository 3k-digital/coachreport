# Wie heißen die Dinge in Coachreport?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Welche Begriffe gelten in Oberfläche, PDF, Code und Doku, und was bedeuten sie genau? Ergebnis ist `GLOSSARY.md` im Repo-Root.

- „Coachreport“ ist die App. Heißt das einzelne Erzeugnis „Report“, und wo taucht „Coaching-Report“ (der Name aus der Workshop-App) noch auf?
- Die gecoachte Person heißt im übernommenen Code „Partner“, daneben steht „Coach“. Im Workshop coachten sich Teilnehmende gegenseitig. Passt „Partner“ auch im Unterricht mit Schüler\*innen?
- „Merkmal“ (positive Fassung für die Ampel) und „Fehler“ (negative Fassung für die Rangfolge): Sind das zwei Seiten desselben Eintrags oder zwei Begriffe?
- Wie heißen die vier Stufen der Ampel in Text und PDF?
- „Hinweis“ je Merkmal, „Gesamtbild“, „Standbild“, „Korrekturmaßnahme“ (ersetzt „Übung“), „Fahraufgabe“, „Disziplin“, „Katalog“: je eine Definition.
- Ist ein Report irgendwann „fertig“, oder bleibt er immer bearbeitbar? Gibt es einen Unterschied zwischen einem Report in Arbeit und einem abgeschlossenen?
- Der übernommene Code benennt die Domäne deutsch (`gesamtbild`, `fehler`, `bilder`). Bleibt das so?

## Answer

Die Begriffe stehen in [GLOSSARY.md](../../../GLOSSARY.md). Entschieden mit Kilian am 2026-12-15:

- **Report** heißt das einzelne Erzeugnis, „Coachreport“ nur die App. „Coaching-Report“ fällt überall weg, auch im PDF-Titel und im Dateinamen. Der genaue PDF-Titel gehört zum PDF-Ticket.
- Die gecoachte Person heißt **Fahrer\*in** (statt „Partner\*in“), die andere Rolle **Coach**, grammatisch maskulin (der Coach) für jede Person.
- **Merkmal** ist ein Begriff mit zwei Formulierungen: **Fassung** (positiv, für die Ampel) und **Fehlerfassung** (negativ). Ein **Fehler** ist ein Merkmal in der **Rangfolge** (höchstens drei), Rang 1 ist der **Hauptfehler**. Die PDF-Beschriftung „1. Hauptfehler, 2. Fehler, 3. Fehler“ bleibt.
- Die **Ampel**-Stufen heißen grün, gelb, orange, rot, ohne Bedeutungswörter.
- **Korrekturmaßnahme** ersetzt „Übung“ und das bisherige PDF-Wort „Korrekturhinweise“.
- **Hinweis** bleibt der Freitext je bewertetem Merkmal. **Gesamtbild** meint nur den Freitext je Report, nicht die gleichnamige Merkmalsgruppe des Katalogs (deren Namen gehört dem Autor).
- **Auswahl** sind die Merkmale, die in einem Report bewertet werden sollen. Im PDF stehen nur bewertete.
- **Standbild**, **Fahraufgabe** (freier Text je Report), **Disziplin** („Ski alpin“, „Snowboard“), **Katalog**, **Merkmalsgruppe**, **Kurztitel**, **Übersicht**, **Report-Datei** und **Feedback** sind definiert.
- Ein Report bleibt immer bearbeitbar, einen Zustand „abgeschlossen“ gibt es nicht. Das **PDF** ist ein Abzug zum Zeitpunkt der Erstellung. Ob die Übersicht ein erstelltes PDF anzeigt, gehört zum Speichermodell-Ticket.
- „Fassung“ meint nur die Formulierung eines Merkmals. Für den Stand von App, Katalog oder Browser gilt „Version“. Bestehende Ticket-Titel werden nicht umbenannt.
- Umsetzungsregel: Der Code benennt die Domäne weiter deutsch und folgt dem Glossar. Wo das Glossar umbenennt, zieht der Code nach (etwa `uebungen` zu `korrekturmassnahmen`, `partner` zu `fahrer`).

Neue Tickets sind keine entstanden. Die offenen Punkte (PDF-Titel, Aufbau der Report-Datei, Version des Katalogs) liegen schon in bestehenden Tickets.

Nachtrag (2026-12-15, auf Kilians Anweisung): Das Glossar hat jetzt einen eigenen Eintrag „Version“. „Erste Fassung“ bleibt als fester Name für den Umfang der ersten Veröffentlichung zulässig. In der Karte und den offenen Tickets heißt der Stand von App, Katalog, Browser und Betriebssystem jetzt „Version“. Titel, Dateinamen, gelöste Tickets und Befunddateien sind unverändert.
