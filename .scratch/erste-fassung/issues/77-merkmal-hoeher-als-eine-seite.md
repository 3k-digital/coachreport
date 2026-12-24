# Was geschieht im PDF, wenn ein Merkmal höher ist als eine Seite?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`20-pdf-optik.md` legt fest, dass ein Merkmal im PDF nie geteilt wird. `72-format-der-report-datei.md` hat daraus geschlossen, dass mit den Textgrenzen jedes Merkmal auf eine Seite passt (geschätzt 150 mm, Spec 7.2, Zeile 370). Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund H6) nennt zwei zulässige Eingaben, für die das nicht stimmt. Die Zeilenangaben gelten für den Spec im Stand `0891203`.

- **Zeilenumbrüche im Hinweis.** Der Hinweis hat bis 600 Zeichen und darf Zeilenumbrüche haben (Spec 4.3, Zeile 121). Die Grenze zählt Zeichen, nicht Zeilen. Wer nach jedem Zeichen umbricht, kommt auf einige hundert Zeilen; bei 10,5 pt ist ein A4-Blatt spätestens nach rund 70 Zeilen voll.
- **Schmale Standbilder.** Format 1 begrenzt nur die lange Kante auf 960 px (Spec 8.6, Zeile 488). Ein JPEG mit 96 × 960 px ist gültig und wird bei 40 mm Breite 400 mm hoch. Aus der App selbst entsteht so ein Bild nur bei einem Video mit diesem Seitenverhältnis, aus einer fremden Report-Datei jederzeit.

Der Spec verspricht zugleich, dass sich das PDF immer erstellen lässt (7.3, Zeile 381).

Zu entscheiden:

- **Zeilen im Hinweis und im Gesamtbild:** eine Grenze für die Zahl der Zeilen oder der Zeilenumbrüche, bei der Eingabe und beim Laden, oder keine Zeilenumbrüche im Hinweis?
- **Seitenverhältnis eines Standbilds:** eine Grenze beim Übernehmen und beim Laden, oder eine größte Höhe im PDF, auf die das Bild verkleinert wird?
- **Wenn es trotzdem nicht passt:** Wird ein zu hohes Merkmal doch geteilt, verkleinert oder abgewiesen? „Nie geteilt“ und „lässt sich immer erstellen“ können nicht beide ohne Ausnahme gelten.
- **Tests:** Grenzfälle mit vielen Zeilenumbrüchen, einem sehr schmalen Bild und einer langen Zeichenfolge ohne Trennstelle, zusätzlich zum längsten zulässigen Merkmal.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in zwei Runden.

**Nachgeschlagen im abgenommenen Muster** (`../prototype/pdf-optik/muster.ts`): Die Seite hat 257 mm nutzbare Höhe (Rand oben 18 mm, unten 22 mm) und 174 mm Breite, der Zeilenabstand ist das 1,38-Fache der Schriftgröße. Die Zeichen je Zeile sind geschätzt, nicht mit der Schrift gemessen.

### Grenzen

- **Zeilenumbrüche:** Der Hinweis nimmt höchstens 8 an, das Gesamtbild höchstens 20. Die Eingabe nimmt keinen weiteren an, eine Report-Datei mit mehr wird abgewiesen.
- **Höhe eines Standbilds im PDF:** höchstens 72 mm. Ist ein Bild bei seiner Breite (40 oder 85 mm) höher, verkleinert das PDF es im Seitenverhältnis. Ein hoch gefilmtes Bild in 9:16 ist bei 40 mm Breite 71 mm hoch und bleibt unverändert. Format 1 bekommt keine Grenze für das Seitenverhältnis.
- **Lange Zeichenfolgen ohne Trennstelle** bricht das PDF mitten im Wort an der Zeilenbreite um.

### Wenn ein Merkmal höher ist als eine leere Seite

- Der Text des Merkmals (Fassung, Ampelfeld, Hinweis) bleibt zusammen. Seine Standbilder wandern geschlossen auf die nächste Seite.
- Das ist die einzige Ausnahme von „ein Merkmal wird nie geteilt“. Sie greift nur, wenn das Merkmal auf eine leere Seite nicht passt; sonst beginnt es wie bisher auf der nächsten Seite.
- Das PDF lässt sich damit immer erstellen. Der Satz im Spec, dass mit den Grenzen jedes Merkmal auf eine Seite passt, entfällt.

### Rechnung

| Fall | Fassung | Hinweis | Bilder | Abstände | Summe |
|---|---|---|---|---|---|
| gewöhnlicher Text, Bilder unter dem Hinweis | 32 mm | 77 mm | 72 mm | 18 mm | 199 mm |
| nur breite Buchstaben, Bilder unter dem Hinweis | 59 mm | 107 mm | 72 mm | 18 mm | 256 mm |
| nur breite Buchstaben, zwei hohe Bilder neben dem Hinweis | 59 mm | 164 mm | daneben | 18 mm | 241 mm |

Der schlimmste Fall liegt mit 256 mm einen Millimeter unter der Seitenhöhe, und die Zeichenbreiten sind geschätzt. Deshalb verlässt sich die Regel nicht auf die Rechnung. Text allein kommt auf höchstens rund 185 mm, Bilder allein auf 72 mm; beides passt immer auf eine Seite.

### Für den Umsetzungsplan

- Tests des PDF: Hinweis mit 8 Zeilenumbrüchen und 600 breiten Zeichen, ein Standbild mit 96 × 960 px, eine Zeichenfolge von 600 Zeichen ohne Leerzeichen, zwei verschieden ausgerichtete Standbilder, dazu das längste zulässige Merkmal.
- Ein Test erzwingt die Ausnahme und prüft, dass der Text zusammenbleibt und die Standbilder auf der Folgeseite stehen.
- Tests der Grenzen: der 9. Zeilenumbruch im Hinweis und der 21. im Gesamtbild, bei der Eingabe und in einer Report-Datei.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `20-pdf-optik.md`: „Ein Merkmal wird nie geteilt“ bekommt die eine Ausnahme; Standbilder haben eine größte Höhe.
- `72-format-der-report-datei.md`: Die Textgrenzen bekommen die Zahl der Zeilenumbrüche; die Aussage, dass jedes Merkmal auf eine Seite passt, gilt nicht mehr.

## Comments
