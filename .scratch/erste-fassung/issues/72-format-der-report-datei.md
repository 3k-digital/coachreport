# Wie sieht Format 1 der Report-Datei im Einzelnen aus, und welche Grenzen gelten?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`10-export-und-import.md` legt fest, dass eine Report-Datei als fremde Eingabe vollständig geprüft wird, samt Textlängen. Das Audit des Specs (`../research/68-codex-audit-spec.md`, Befunde H3, H4, M4, M5, M10) hat gezeigt, dass weder das Format noch die Grenzen bestimmt sind. Ohne sie lässt sich die Prüfung nicht bauen, und zwei Instanzen können ihre Dateien nicht sicher austauschen.

- **Aufbau:** die Felder der Datei mit Namen, Typ und Pflicht, die Darstellung fehlender Werte, das Format von Datum und Zeit, die Beziehungen (Standbild zu Merkmal, Fehler zu Merkmal).
- **Standbilder:** Kodierung in der Datei (Base64 oder Data-URL), größte Kantenlänge, größte Bytezahl je Bild, erlaubter Zeitpunkt.
- **Textgrenzen:** Höchstlängen für Fahrer\*in, Coach, Fahraufgabe, Gesamtbild, Hinweis und Korrekturmaßnahme. Gelten sie auch bei der Eingabe in der App?
- **Größe der Datei:** eine verbindliche Obergrenze, die greift, bevor die App die Datei ganz einliest. Die rund 8 MB aus `23-geraetetest-dateien.md` sind ein Messwert für den mitgelieferten Katalog mit 34 Standbildern. Ein eigener Katalog kann mehr Merkmale haben.
- **Katalogkopie aus fremder Quelle:** Sie bringt Texte und Links mit (Lizenz, Quelle). Welche Linkziele sind erlaubt, und wie groß darf ein Katalog sein (Zahl der Merkmale, Länge der Texte)?
- **PDF bei langen Texten (M10):** Ein Merkmal wird im PDF nie geteilt (`20-pdf-optik.md`). Was geschieht, wenn Fassung, Hinweis und Standbilder zusammen höher sind als eine Seite? Und was bei zwei Standbildern verschiedener Ausrichtung nach einem Videowechsel?
- **Bestätigung nach dem Speichern am PC (M4):** „PDF gespeichert. ‹Dateiname› liegt bei den Downloads des Browsers.“ (`19-pc-oberflaeche.md`) kann die App nicht wissen, sie stößt den Download nur an. Wie lautet der Satz?
- **Abgebrochenes Teilen (M5):** `AbortError` kommt nach der Spezifikation der Web Share API auch, wenn es kein Ziel zum Teilen gibt, nicht nur beim Wegtippen. Bleibt es bei „ohne Meldung“, oder steht „Speichern“ als leiser Ausweg immer bereit? Und trägt „Speichern“ als Ausweg in der Web-App auf dem iPhone, wo `03-dateien-teilen-und-laden.md` eine Sackgasse beschreibt?
- **Dateiwähler:** `accept=".txt,text/plain"` blendet umbenannte Report-Dateien aus, die laut Ticket 10 zulässig sind. Braucht es einen zweiten Weg ohne Filter?

Gesperrt durch `71-zustaende-im-report.md`, weil die Beziehungen in der Datei den Regeln im Report folgen.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde. Die Grundsätze, Grenzen und Wortlaute hat Kilian entschieden. Die Feldtabelle hat die Session nach diesen Grundsätzen ausgearbeitet; sie ist mit dem Spec abzunehmen.

**Ausgangslage, nachgeschlagen:**

- Im mitgelieferten Katalog hat die längste Fassung 192 Zeichen, die längste Fehlerfassung 142, der längste Kurztitel 56, der längste Name einer Merkmalsgruppe 33. Die Datei wiegt 11 KB bei 17 Merkmalen.
- Die Workshop-App begrenzt kein Feld des Reports.
- `20-pdf-optik.md` nennt rund 107 KB je Standbild mit 960 px. Die Testdatei mit 34 Standbildern wog 7,7 bis 7,8 MB (`23-geraetetest-dateien.md`); die Testbilder waren künstlich und schlecht komprimierbar.

### Grundsätze

- Die Datei ist JSON in UTF-8 ohne BOM.
- Feldnamen sind deutsch, in den Begriffen des Glossars, ohne Umlaute und Sternchen.
- Jedes Feld ist immer da. Ein leerer Text ist `""`, ein fehlendes Video `null`. Ein fehlendes Feld ist ein Fehler, ein unbekanntes auch (`66-neue-versionen-alte-reports.md`), auf jeder Ebene.
- Das Datum der Fahrt steht als `JJJJ-MM-TT`, Zeitpunkte als ISO 8601 in UTC, Stellen im Video in Sekunden als Zahl.
- Zeilenumbrüche gibt es nur in Gesamtbild und Hinweis. Andere Steuerzeichen sind nirgends erlaubt.

### Format 1

Oberste Ebene:

| Feld | Typ | Inhalt |
|---|---|---|
| `info` | Text | Der lesbare Satz, was die Datei ist und wo man sie öffnet. Nicht `hinweis`, weil „Hinweis“ im Glossar vergeben ist. Die App wertet ihn nicht aus. |
| `format` | Zahl | `1` |
| `app` | Text | Version der App, die die Datei erzeugt hat |
| `instanz` | Text | Adresse der Instanz, beginnt mit `https://`, bis 300 Zeichen |
| `erstellt` | Zeitpunkt | Erstellung der Datei |
| `report` | Objekt | siehe unten |
| `standbilder` | Liste | siehe unten |

`report`:

| Feld | Typ | Grenze und Regel |
|---|---|---|
| `kennung` | Text | UUID |
| `angelegt`, `geaendert` | Zeitpunkt | |
| `fahrerin`, `coach` | Text | je bis 80 Zeichen |
| `datum` | Datum | `JJJJ-MM-TT` |
| `disziplin` | Text | Schlüssel einer Disziplin der Katalogkopie |
| `fahraufgabe` | Text | bis 120 Zeichen |
| `gesamtbild` | Text | bis 1500 Zeichen |
| `auswahl` | Liste von Merkmals-IDs | jede ID höchstens einmal, jede aus der Katalogkopie |
| `bewertungen` | Liste von Objekten | je Merkmal höchstens ein Eintrag aus `merkmal`, `ampel` und `hinweis` |
| `rangfolge` | Liste von Merkmals-IDs | höchstens 3, jede höchstens einmal, jede nach den Regeln aus `71-zustaende-im-report.md` |
| `korrekturmassnahmen` | Liste von Texten | höchstens 6, je bis 200 Zeichen |
| `videoposition` | Zahl | Sekunden, nicht negativ |
| `video` | Objekt oder `null` | `dateiname` (bis 255 Zeichen), `groesse` in Bytes, `dauer` in Sekunden |
| `katalog` | Objekt | die Katalogkopie, siehe unten |

Ein Eintrag in `bewertungen`: `merkmal` (ID aus der Katalogkopie), `ampel` (`"gruen"`, `"gelb"`, `"orange"`, `"rot"` oder `null`), `hinweis` (bis 600 Zeichen). Einträge zu abgewählten, unbewerteten oder in der Disziplin fehlenden Merkmalen sind gültig und reisen mit.

Ein Eintrag in `standbilder`:

| Feld | Typ | Grenze und Regel |
|---|---|---|
| `kennung` | Text | UUID |
| `merkmal` | Text | ID aus der Katalogkopie; höchstens 2 Standbilder je Merkmal |
| `zeit` | Zahl | Sekunden, von 0 bis zur Dauer des Videos, mit einer halben Sekunde Spielraum; ohne Angaben zum Video nur nicht negativ |
| `breite`, `hoehe` | Zahl | Pixel, die lange Kante höchstens 960; müssen zum Bild passen |
| `jpeg` | Text | das JPEG als Base64, keine Data-URL; entpackt höchstens 300 KB |

`katalog`: `name` (bis 120 Zeichen), `version` (ganze Zahl ab 1), `urheber` und `einrichtung` (je bis 200 Zeichen), `jahr` (ganze Zahl), `lizenz` aus `name` und `link`, `quelle`, `disziplinen` als Liste aus `name` und `schluessel`, `merkmale` als Liste. Ein Merkmal hat `id`, `gruppe` und je Disziplin unter deren Schlüssel `fassung`, `kurz` und `fehler`. Eine leere `fassung` heißt wie in der Katalogdatei: Das Merkmal gibt es in dieser Disziplin nicht. Das Feld `Anmerkung` der Katalogdatei steht nicht in der Kopie.

### Grenzen für den Katalog

Sie gelten beim Bauen und für die Katalogkopie in einer fremden Datei.

- Höchstens 60 Merkmale und 6 Disziplinen.
- Fassung und Fehlerfassung je bis 400 Zeichen, Kurztitel und Name der Merkmalsgruppe bis 80, Name des Katalogs bis 120.
- Eine Merkmals-ID hat bis 32 Zeichen aus Kleinbuchstaben, Ziffern und Bindestrich. Dasselbe gilt für den Schlüssel einer Disziplin, dort sind auch Großbuchstaben erlaubt (der mitgelieferte Katalog nutzt `Ski` und `Snowboard`).
- Links (Lizenz, Quelle) beginnen mit `https://` und haben bis 300 Zeichen.

### Standbild und Dateigröße

- Ein Standbild ist ein JPEG mit höchstens 960 px an der langen Kante und höchstens 300 KB. Liegt ein Bild der App darüber, komprimiert sie stärker, bis es passt.
- Die Report-Datei darf höchstens 25 MB groß sein. Das prüft die App an der Dateigröße, bevor sie etwas einliest.
- Mit dem mitgelieferten Katalog sind rechnerisch höchstens rund 14 MB möglich (34 Standbilder zu 300 KB, als Base64 um ein Drittel größer).

### Reihenfolge der Prüfung beim Laden

1. Dateigröße gegen 25 MB.
2. Als JSON lesen.
3. Formatnummer: neuer als die App wird abgewiesen, älter wird angehoben.
4. Aufbau, Typen, Grenzen und unbekannte Felder.
5. Beziehungen: IDs gegen die Katalogkopie, die Regeln der Rangfolge, Zahl der Standbilder je Merkmal.
6. Jedes Standbild öffnen: JPEG, Maße wie angegeben, lange Kante höchstens 960 px.

Scheitert ein Schritt, entsteht nichts.

### Textgrenzen bei der Eingabe

Dieselben Grenzen gelten in der App. Ein Feld nimmt nicht mehr an, als die Grenze erlaubt, und zeigt ab 80 Prozent einen Zähler.

### PDF

- Mit diesen Grenzen passt jedes Merkmal auf eine Seite: 400 Zeichen Fassung, 600 Zeichen Hinweis und zwei Standbilder brauchen rund 150 mm. Die Regel „ein Merkmal wird nie geteilt“ aus `20-pdf-optik.md` bleibt ohne Ausnahme. Die Rechnung ist eine Schätzung und im Umsetzungsplan mit dem längsten zulässigen Merkmal zu prüfen.
- Sind die zwei Standbilder eines Merkmals verschieden ausgerichtet, stehen beide unter dem Hinweis, das hohe mit 40 mm Breite, das quere mit 85 mm.

### Bestätigung nach dem Speichern am PC

„Download gestartet: ‹Dateiname›. Du findest die Datei bei den Downloads des Browsers.“ Derselbe Satz gilt für PDF und Report-Datei. Er ersetzt „PDF gespeichert. …“ aus `19-pc-oberflaeche.md`, weil die App den Download nur anstößt.

### Abgebrochenes Teilen

- Endet ein Teilen ohne Erfolg, gleich aus welchem Grund, erscheint unter dem Knopf der leise Ausweg „Stattdessen speichern“, ohne Fehlermeldung. `AbortError` kann Wegtippen heißen oder „kein Ziel zum Teilen“.
- Auf dem iPhone gilt das nur, wenn Runde A zeigt, dass Speichern in der Web-App nicht in die Sackgasse aus `03-dateien-teilen-und-laden.md` führt. Sonst bleibt dort nur der erneute Versuch.
- Die Meldung „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ bleibt für Fehler, die kein Abbruch sind.

### Dateiwähler ohne Filter

Schließt der Dateiwähler ohne Auswahl, erscheint unter „Report-Datei laden“ der Link „Datei nicht dabei? Alle Dateien zeigen“. Er öffnet den Dateiwähler ohne Filter, damit auch eine umbenannte Report-Datei wählbar ist.

### Für den Umsetzungsplan

- Eine Prüffunktion für Format 1, die Eingabe, Laden und die Beispieldatei gemeinsam nutzen.
- Tests je Grenze: zu langer Text, zu viele Standbilder, zu großes Bild, falsche Maße, unbekanntes Feld, fehlendes Feld, zu große Datei.
- Ein PDF-Test mit dem längsten zulässigen Merkmal und mit zwei verschieden ausgerichteten Standbildern.
- Prüfpunkt für Runde A: „Stattdessen speichern“ in der Web-App auf dem iPhone.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `10-export-und-import.md`: „höchstens rund 7 MB“ wird zur Grenze von 25 MB; der erste Satz der Datei heißt `info`.
- `08-katalog-als-datei.md`: Der Build prüft zusätzlich die Grenzen für den Katalog.
- `09-speichermodell.md`: Ein Standbild hat höchstens 300 KB.
- `19-pc-oberflaeche.md`: Wortlaut der Bestätigung.
- `20-pdf-optik.md`: gemischt ausgerichtete Standbilder.
- `18-handy-oberflaeche.md`: Zähler in Textfeldern, „Stattdessen speichern“, „Alle Dateien zeigen“.
- `32-geraetetest-ios.md`: der Prüfpunkt zu „Stattdessen speichern“.

Neue Tickets sind keine entstanden.
