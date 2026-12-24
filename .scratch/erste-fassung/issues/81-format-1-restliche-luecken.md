# Welche Regeln fehlen Format 1 noch, damit zwei Instanzen ihre Dateien sicher austauschen?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`72-format-der-report-datei.md` hat Grundsätze und Grenzen entschieden, die Feldtabelle hat die Session ausgearbeitet; sie steht in 8.6 des Specs und ist noch abzunehmen. Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befunde M1 und M4, Restrisiko R1) nennt Stellen, an denen die Tabelle nichts sagt. Nachgetragen sind im dritten Entwurf schon „UTF-8 ohne BOM“ und die gemeinsame Prüffunktion, beide aus Ticket 72. Offen bleibt:

- **Katalogkopie in der Datei.** Ein Merkmal trägt `id`, `gruppe` und je Disziplin ein Objekt unter deren Schlüssel. Der Schlüssel einer Disziplin darf damit nicht `id` oder `gruppe` heißen, und kein Schlüssel darf doppelt vorkommen. Gilt das als Regel schon für den Katalog beim Bauen (Spec 3.1)? Oder stehen die Fassungen besser unter einem eigenen Feld, etwa `fassungen`, damit es keine Kollision geben kann?
- **Wertebereiche.** `groesse` und `dauer` des Videos, `videoposition`, `breite` und `hoehe`, `jahr`: ganze Zahl oder nicht, kleinster und größter Wert. Eine Mindestgröße für ein Standbild?
- **Längen ohne Grenze.** `app`, `info`, der Name einer Disziplin, der Name der Lizenz.
- **Einheiten.** Zählt eine Textgrenze Unicode-Zeichen oder Code-Einheiten von JavaScript? Sind KB und MB dezimal (1000) oder binär (1024)? Die Rechnung in `76-groesse-der-report-datei.md` trägt in beiden Lesarten.
- **Doppelte Schlüssel im JSON.** `JSON.parse` nimmt still den letzten Wert. Abweisen verlangt einen eigenen Leser; hinnehmen heißt, dass ein Teil der Datei ungeprüft verschwindet.
- **Anheben mit Namenskollision (M4).** Eine Datei mit Formatnummer 1 trägt ein Feld, das Format 1 nicht kennt, das aber ein späteres Format einführt. Der Anhebe-Schritt reicht es weiter, und die Prüfung am Ende hält es für gültig (Spec 10.5). Weist jeder Anhebe-Schritt eine Eingabe ab, die ein Feld schon trägt, das erst er einführt? Die erste Fassung hat noch keinen Schritt, die Regel bestimmt aber, wie der erste gebaut wird.
- **Standbilder prüfen, ohne sie ganz zu entpacken (R1).** Die Maße im JSON sind nicht vertrauenswürdig. Liest die App Breite und Höhe aus dem Kopf des JPEG, bevor sie es dekodiert, und dekodiert sie die Standbilder nacheinander statt alle zugleich?
- **Leerzustand der Rangfolge (aus M10).** „Noch kein Merkmal bewertet.“ (`71-zustaende-im-report.md`, Spec 6.2) steht auch dann, wenn alle bewerteten Merkmale grün sind. Bleibt der Wortlaut, oder bekommt dieser Fall einen eigenen Satz?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde. Format 1 ist noch nicht veröffentlicht, die Formatnummer bleibt 1.

**Nicht nachgeschlagen, aus dem Gedächtnis der Session:** `JSON.parse` nimmt bei doppelten Schlüsseln den letzten Wert, und `maxlength` eines Eingabefelds zählt UTF-16-Einheiten. Beides ist vor der Umsetzung zu prüfen.

- **Katalogkopie:** Ein Merkmal hat `id`, `gruppe` und `fassungen`. `fassungen` ist ein Objekt mit einem Eintrag je Disziplinschlüssel, darin `fassung`, `kurz` und `fehler`. Jeder Schlüssel aus `disziplinen` kommt darin genau einmal vor, kein anderer. Der Build weist einen Katalog mit doppeltem Disziplinschlüssel ab.
- **Wertebereiche:** Alle Zahlen sind endlich.

  | Feld | Bereich |
  |---|---|
  | `groesse` | ganze Zahl ab 1 |
  | `dauer` | größer als 0, höchstens 86 400 |
  | `videoposition`, `zeit` | 0 bis 86 400 |
  | `breite`, `hoehe` | ganze Zahlen von 16 bis 960 |
  | `jahr` | ganze Zahl von 2000 bis 2100 |

- **Längen:** `app` bis 40 Zeichen, `info` bis 300, Name einer Disziplin bis 40, Name der Lizenz bis 80. Die beiden letzten gelten auch für den Katalog beim Bauen.
- **Einheiten:** Ein Zeichen ist eine UTF-16-Einheit, wie das Eingabefeld zählt. 1 KB sind 1000 Bytes, 1 MB sind 1 000 000 Bytes.
- **Doppelte Schlüssel im JSON:** werden hingenommen. Geprüft und gespeichert wird genau das, was `JSON.parse` liefert. Was dabei verschwindet, kommt nie auf das Gerät.
- **Anheben:** Jeder Anhebe-Schritt weist eine Eingabe ab, die ein Feld schon trägt, das erst er einführt. So gilt die Zusage weiter, dass ein unbekanntes Feld auch in einer alten Datei auffällt.
- **Standbilder prüfen:** Breite und Höhe liest die App aus dem Kopf des JPEG, bevor sie es dekodiert, und weist das Bild ab, wenn sie die Grenzen überschreiten oder nicht zu `breite` und `hoehe` passen. Sie dekodiert die Standbilder nacheinander, nie alle zugleich.
- **Leerzustand der Rangfolge:** Gibt es bewertete Merkmale und sind alle grün, steht dort: „Alle bewerteten Merkmale sind grün. Einen Fehler gibt es so nicht.“ Ohne bewertetes Merkmal bleibt „Noch kein Merkmal bewertet.“ Der neue Satz ist ein Vorschlag der Session, den Kilian übernommen hat.

### Für den Umsetzungsplan

- Die Beispieldatei für Formatnummer 1 zeigt `fassungen` mit zwei Disziplinen und einem Merkmal ohne Fassung in einer davon.
- Tests je neuer Grenze: Zahl außerhalb des Bereichs, nicht ganze Zahl, zu langer Wert in `app` und `info`, fehlender oder überzähliger Schlüssel in `fassungen`.
- Ein Test mit einem JPEG, dessen Kopf andere Maße nennt als das JSON.
- Ein Test für den Leerzustand mit nur grünen Bewertungen.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `72-format-der-report-datei.md`: Die Feldtabelle bekommt `fassungen`, die Wertebereiche, die Längen und die Einheiten.
- `66-neue-versionen-alte-reports.md`: die Regel für Anhebe-Schritte.
- `71-zustaende-im-report.md`: der zweite Satz für den Leerzustand.
- `08-katalog-als-datei.md`: zwei neue Längengrenzen und das Verbot doppelter Disziplinschlüssel.

## Comments

**2026-12-16, nachgeschlagen:** Beide Aussagen treffen zu. Bei doppelten Namen in einem Objekt überschreibt der spätere Wert den früheren (ECMAScript-Spezifikation, Abschnitt 25.5.2.1 „ParseJSON“, Anmerkung 2, https://tc39.es/ecma262/multipage/structured-data.html); in Node 22 ausprobiert, auch verschachtelt. `maxlength` zählt bei `<input>` und `<textarea>` UTF-16-Einheiten (MDN, https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/maxlength). Die Antwort oben bleibt unverändert, der Spec nennt die Belege in 8.3 und 8.6.
