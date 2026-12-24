# Wie sieht das PDF aus?

Type: prototype
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 17
Part of: ../map.md

## Question

Der Inhalt des PDF bleibt wie in der Workshop-App (Angaben, bewertete Merkmale mit Ampel, Hinweis und Standbildern, Fehler in Rangfolge, Gesamtbild, Korrekturmaßnahmen). Offen ist nur die Optik. Das Ticket läuft über `design-hub:impeccable` und liefert ein Muster-PDF zum Reagieren.

- Schrift: Das heutige PDF nutzt Helvetica aus jsPDF. Kommen die Schriften der Marke hinein (Dateigröße, Einbettung), oder bleibt es bei einer eingebauten Schrift?
- Ampel im Druck: Farbe, Form oder beides, damit sie auch in Graustufen lesbar bleibt?
- Kopf und Fuß: Wie viel Marke trägt ein Dokument, das Lehrer\*innen an ihre Schüler\*innen geben (Wortmarke, Adresse der App, Katalog und Lizenz)?
- Standbilder: Größe und Anordnung bei hoch und bei quer gefilmtem Video, ein oder zwei je Merkmal.
- Seitenumbruch bei vielen Merkmalen, Dateiname des PDF.

## Answer

Von Kilian am 2026-12-15 abgenommen. Muster-PDF: `../prototype/pdf-optik/muster/abgenommen-quer.pdf` und `abgenommen-hoch.pdf`, erzeugt mit jsPDF aus `../prototype/pdf-optik/muster.ts`. Die Vergleichsseite `../prototype/pdf-optik/index.html` zeigt auch die verworfenen Varianten (Ampelleiste, Anordnung wie heute) und schaltet Graustufen und Handybreite. Beispieldaten erfunden, Standbilder sind Platzhalter ohne Personen.

**Leselage.** Die Fahrer\*in liest das PDF meist am Handy, gedruckt wird selten (Kilian). A4 bleibt, gestaltet wird für das Lesen am Bildschirm.

**Inhalt und Reihenfolge** bleiben wie in der Workshop-App: Kopf, Gesamtbild (ohne eigene Überschrift), Erklärung der Ampel, bewertete Merkmale nach Merkmalsgruppe, Fehler in Rangfolge, Korrekturmaßnahmen. Dazu kommt am Ende die Quelle des Katalogs.

**Schrift.** Das Markentrio wird eingebettet: Bricolage Grotesque SemiBold für Titel und Abschnitte, Hanken Grotesk Regular und SemiBold für Text und Merkmale, JetBrains Mono für Labels, Datum und Seitenzahl. jsPDF braucht statische TTF-Schnitte (kein WOFF2, keine variable Schrift), die App liefert also vier TTF-Dateien (zusammen rund 300 KB) mit OFL-Text aus. Im PDF kostet das nur rund 43 KB mehr als Helvetica, weil jsPDF nur die benutzten Zeichen einbettet. Größen: Titel 24 pt, Abschnitt 14 pt, Merkmal 11 pt SemiBold, Text 10,5 bis 11 pt, Labels 7,5 pt Mono in Versalien.

**Ampel.** Ein Feld rechts neben dem Merkmal, 24 × 7,5 mm, in der Ampelfarbe mit dem Namen der Stufe (grün und rot mit weißer, gelb und orange mit Tinte-Schrift, gelb und orange mit dunklerer Kante). In Graustufen trägt der Name die Stufe, weil grün und rot dort fast gleich hell sind. Neben der Erklärung der Ampel steht eine Legende mit allen vier Stufen. Kein farbiger Randstreifen mehr.

**Anordnung.** Einspaltig. Je Merkmal: Merkmalstext links, Ampelfeld rechts, darunter der Hinweis, darunter die Standbilder. Merkmale trennt eine Haarlinie, jede Merkmalsgruppe beginnt mit ihrem Namen als Label über einer dunklen Linie.

**Standbilder.** Quer gefilmt: bis zu zwei nebeneinander, je 85 mm breit (16:9), unter dem Hinweis. Hoch gefilmt: bis zu zwei nebeneinander links, je 40 mm breit (9:16), der Hinweis rechts daneben. Keine Zeitangabe unter dem Standbild.

**Seitenumbruch.** Ein Merkmal wird nie geteilt, es rückt ganz auf die nächste Seite. Der Name einer Merkmalsgruppe bleibt bei ihrem ersten Merkmal, die Überschriften „Fehler“ und „Korrekturmaßnahmen“ bei ihrer ersten Zeile. Das Gesamtbild darf zeilenweise umbrechen.

**Kopf und Fuß.** Kopf auf Seite 1: „Coachreport“ klein in Kupfer, rechts das Datum, darunter der Titel „Report für ‹Fahrer\*in›“ (ohne Namen nur „Report“) und vier Angaben: Fahraufgabe, Disziplin, Datum, Coach. Fuß auf jeder Seite: „Coachreport · coachreport.3k-digital.de“ links, „‹Fahrer\*in› · ‹Datum› · Seite n von m“ rechts. Kein 3K-Logo, keine Lizenz der App (das PDF ist ein Erzeugnis, keine Kopie der Software). Am Ende eine Zeile mit Urheber, Version und Lizenz des Katalogs, weil CC BY-NC-SA die Namensnennung verlangt, wo Merkmalstexte weitergegeben werden. Woher Name, Version und Lizenz kommen, entscheidet „Welche Form hat der Katalog als austauschbare Datei?“ (`08-katalog-als-datei.md`); das Muster nutzt Platzhalter.

**Titel und Dateiname.** PDF-Eigenschaften: Titel „Report für Jona Muster, 14.12.2026“, Thema Fahraufgabe mit Disziplin, Autor der Coach, Ersteller „Coachreport (coachreport.3k-digital.de)“, Sprache de-DE. Dateiname `Report-Jona-Muster-2026-12-14.pdf`: ASCII ohne Leerzeichen (Umlaute umschreiben, ß zu ss), Datum ISO, ohne Namen `Report-2026-12-14.pdf`. Das erledigt die Frage „Wie heißt die Datei?“ in „Wie verlässt das PDF die App?“ (`24-pdf-weg.md`).

**Größe und Laufzeit.** Mit acht Standbildern (je rund 107 KB, 960 px) wiegt das Muster rund 700 KB, fast alles Standbilder. Am PC dauert das Erzeugen 20 bis 50 ms. Am Handy misst es „Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?“ (`23-geraetetest-dateien.md`) gegen die Fünf-Sekunden-Frist; `muster.ts` taugt als Vorlage.

Neue Tickets sind keine entstanden.
