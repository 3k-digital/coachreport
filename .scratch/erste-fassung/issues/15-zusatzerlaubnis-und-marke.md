# Wie lautet die Zusatzerlaubnis, und was gilt für Marke und Logo im öffentlichen Repo?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Der Code steht unter PolyForm Noncommercial 1.0.0, der Katalog unter CC BY-NC-SA 4.0. Eine eigene Zusatzerlaubnis stellt den Einsatz im normalen Unterricht frei, auch in Skischulen. Zahlen soll nur, wer den Report als eigene bezahlte Leistung verkauft, per Lizenz auf Anfrage.

- Wortlaut: Wer darf was? Wo verläuft die Grenze zwischen „im Unterricht einsetzen“ und „als eigene bezahlte Leistung verkaufen“ (etwa eine Videoanalyse mit PDF als Zusatzangebot einer Skischule)?
- Gilt die Zusatzerlaubnis für Code und Katalog gleichermaßen? CC BY-NC-SA lässt sich nicht einfach erweitern: Steht die Erlaubnis als eigene Erklärung der Rechteinhaber neben beiden Lizenzen?
- Sprache: Deutsch, Englisch oder beides, und welcher Text gilt bei Abweichungen?
- Wo steht sie (eigene Datei, README, in der App), und wie fragt man eine bezahlte Lizenz an?
- Wer wird als Rechteinhaber genannt, und in welcher Form?
- Marke: Name „Coachreport“, 3K-Logo und 3K-Gestaltung liegen im öffentlichen Repo. Braucht es einen Vorbehalt, dass sie nicht mitlizenziert sind, und was heißt das für fremde Instanzen?
- Drittbestandteile: Die Schriften der Marke stehen unter SIL OFL 1.1 und müssen darunter bleiben, auch im Repo (Befund aus `25-lizenzen-bibliotheken.md`). Wie lautet der Lizenzvermerk des Repos, der Schriften und fremden Code ausdrücklich von PolyForm ausnimmt?
- Beiträge Dritter: Nimmt das Projekt Beiträge an, und unter welcher Bedingung?

Das Gegenlesen des fertigen Wortlauts steht außerhalb der Karte.

## Answer

Von Kilian am 2026-12-15 in zwei Fragerunden entschieden, jeweils wie vorgeschlagen. Entwurf des Wortlauts unter `../prototype/lizenz/`: `ZUSATZERLAUBNIS.md` (Erlaubnis, Deutsch und Englisch), `LICENSE.md` (Lizenzvermerk des Repos mit Ausnahmen und Vorbehalt für Namen und Zeichen), `CONTRIBUTING.md` (Beiträge). Die Dateien kommen erst mit dem Umsetzungsplan in den Repo-Root.

**Quellen.** PolyForm Noncommercial 1.0.0 (https://polyformproject.org/licenses/noncommercial/1.0.0, Wortlaut aus `polyformproject/polyform-licenses`), CC BY-NC-SA 4.0 Legal Code (https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.en), CC+ im Wiki von Creative Commons (http://wiki.creativecommons.org/CCPlus), Befunde aus `../research/25-lizenzen-bibliotheken.md`, Design-Richtung aus `17-design-richtung.md`. Abgerufen am 2026-12-15.

**Warum es die Zusatzerlaubnis braucht.** PolyForm erlaubt „any noncommercial purpose“ und stellt „educational institution“ sowie gemeinnützige und staatliche Einrichtungen ausdrücklich frei. Eine gewerbliche Skischule gehört nicht dazu. CC BY-NC-SA schließt Nutzung aus, die „primarily intended for or directed towards commercial advantage or monetary compensation“ ist. Ohne Zusatzerlaubnis wäre der Einsatz in einer gewerblichen Skischule also mindestens unklar.

**Entscheidungen.**

1. **Form:** eine eigene Erklärung beider Rechteinhaber für Code und Katalog zugleich, neben den unveränderten Lizenzen. Sie erweitert sie, ändert sie nicht. Das folgt dem Muster CC+ von Creative Commons, und PolyForm lässt Rechteinhabern weitere Lizenzen ausdrücklich offen („No Other Rights“).
2. **Grenze:** Erlaubt ist der Einsatz im Unterricht und in der Ausbildung im Schneesport, auch gegen Entgelt für den Unterricht und auch in gewerblichen Skischulen, Vereinen und Verbänden. Nicht erlaubt ist, Reports, Videoanalysen oder PDF als eigene Leistung mit eigenem Preis anzubieten, also als Zusatzleistung, im Paket oder als Posten auf Preisliste oder Rechnung. Maßstab ist, ob der Report gesondert berechnet wird. Die „Videoanalyse mit PDF für 30 €“ braucht deshalb die Lizenz auf Anfrage, der Report ohne eigenen Preis im Kurs nicht.
3. **Umfang:** Die Erlaubnis deckt auch eine eigene Instanz und eigene Anpassungen von Code und Katalog, solange sie nur im Unterricht der eigenen Einrichtung genutzt werden. Nicht gedeckt ist, Coachreport, eine Instanz oder angepasste Fassungen Dritten gegen Entgelt bereitzustellen.
4. **Sprache:** Deutsch ist maßgeblich, dazu eine englische Übersetzung. Bei Abweichungen gilt der deutsche Text.
5. **Rechteinhaber:** Beide für das Ganze, als PolyForm-Zeile `Required Notice: Copyright 2026 Kilian Kimmeskamp und Arno Krombholz (https://coachreport.3k-digital.de)`. Den Katalog nennt der Vermerk mit „Arno Krombholz, © 2026 Kilian Kimmeskamp und Arno Krombholz, CC BY-NC-SA 4.0“. Wie Arno genannt werden möchte, bleibt bis zur Zusage ein Platzhalter.
6. **Namen und Zeichen:** „Coachreport“, „3K“, Logos und Symbole sind nicht mitlizenziert. CC BY-NC-SA nimmt Marken ohnehin aus (2(b)(2)), PolyForm gewährt „no other licenses“. Eine fremde Instanz trägt einen eigenen Namen und darf nicht den Eindruck erwecken, von den Rechteinhabern oder 3K betrieben zu werden. „Beruht auf Coachreport“ mit Link ist erlaubt. Farben, Schriftwahl und Gestaltung sind Teil des Codes und stehen unter PolyForm.
7. **Lizenzvermerk:** Eine Übersichtsdatei im Repo-Root sagt, was unter PolyForm, was unter CC BY-NC-SA und was unter der Zusatzerlaubnis steht. Ausgenommen sind ausdrücklich die Schriftdateien (SIL OFL 1.1, Text und Urheberhinweis neben den Dateien) und fremder Code, auch im ausgelieferten Bündel, mit Verweis auf eine Datei mit Drittlizenzen. Wie diese entsteht, gehört zu „Welche Pflichtangaben braucht die Instanz, und wo stehen sie?“ (`14-pflichtangaben.md`).
8. **Beiträge:** In der ersten Fassung keine Pull Requests, Fehler und Vorschläge als Issue. Grund: Die Lizenz auf Anfrage setzt volle Rechte an jedem Teil voraus.
9. **Ort und Anfrage:** Die Erlaubnis bekommt eine eigene Datei im Repo-Root, README und Seite „Über“ verweisen darauf. Anfragen gehen an eine Kontaktadresse von 3K, im Entwurf als Platzhalter. Preise und Bedingungen stehen nicht im Repo.
10. **Dauer:** unwiderruflich für jede Version, mit der die Erlaubnis veröffentlicht wurde. Eine geänderte Fassung gilt nur für spätere Versionen.
11. **Fremde Fassungen:** Die Erlaubnis gilt für den Code und den Katalog der Rechteinhaber, auch in Kopien und Bearbeitungen anderer. Für Änderungen Dritter gilt sie nur, wenn deren Urheber sie ebenso erteilen.
12. **Haftung:** nur ein Verweis, „Gewährleistung und Haftung richten sich nach den Lizenzen“.
13. **Namensnennung im PDF:** schon in „Wie sieht das PDF aus?“ (`20-pdf-optik.md`) entschieden. Am Ende des PDF steht eine Zeile mit Urheber, Version und Lizenz des Katalogs. Kein eigenes Ticket.

**Zur Zusage des Mitinhabers.** Der Entwurf unter `../prototype/lizenz/` geht mit „Zusage des Mitinhabers zu beiden Lizenzen einholen“ (`16-zusage-mitinhaber.md`) an Arno. Dort klären sich auch die Platzhalter für seine Nennung und für die Kontaktadresse.

**Neu aufgetaucht:** „Was heißt ‚Instanz‘ im Glossar?“ (`43-begriff-instanz.md`).
