# Katalogquelle für die Veröffentlichung vorbereiten

Type: task
Mode: HITL
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 08
Part of: ../map.md

## Question

Coachreport kopiert die Katalogdatei eins zu eins aus dem Repo des Autors (siehe „Welche Form hat der Katalog als austauschbare Datei?“, `08-katalog-als-datei.md`). Dafür muss die Quelle selbst veröffentlichungsfähig sein. Heute fehlen ihr Name, Version, Urheber und Lizenz, und ihr Kopf enthält interne Kommentare mit Daten, Namen von Word-Dateien (darunter ein Personenname) und Entscheidungen.

- Den YAML-Kopfblock in die Quelle einfügen: `name`, `version`, `urheber`, `jahr`, `lizenz`, `quelle`, `disziplinen` (Anzeigename und Schlüssel je Disziplin).
- Die internen Kommentare aus dem Kopf in eine Notiz im Repo des Autors verschieben. Prüfen, ob auch Felder `Anmerkung` Angaben enthalten, die nicht öffentlich sein sollen.
- Arno bestätigen lassen: die Kurztitel als Teil seines Katalogs und den Katalognamen (Arbeitstitel „Merkmale guter Kurven“).
- Prüfen, dass die Workshop-App die geänderte Datei weiter einliest.

Das ist eine Sperre vor der Veröffentlichung, nicht vor dem Spec.

## Comments

**2026-12-16:** Arno hat den Katalognamen festgelegt: „Merkmale hochwertiger Kurven“ (nicht der Arbeitstitel). Mit dem Kopfblock und dem Auslagern der internen Kommentare ist er einverstanden, genannt wird er als „Dr. Arno Krombholz, Ruhr-Universität Bochum, Fakultät für Sportwissenschaft, Lehr- und Forschungsbereich Sportarten und Bewegungsfelder“ (siehe `16-zusage-mitinhaber.md`). Offen: seine ausdrückliche Bestätigung, dass die Kurztitel Teil seines Katalogs sind.

**2026-12-16, Sichtung der Quelle:** Die Bestätigung der Kurztitel liegt schon vor. Im Repo des Autors gibt es dazu einen Commit von Arno („Kurztitel der 17 Merkmale von Arno bestätigt“), der in der Kopie der Workshop-App noch fehlt. Er ändert eine Kommentarzeile im Kopf, die Kopie ist seitdem nicht mehr bytegleich. Fünf Felder `Anmerkung` tragen interne Vermerke mit Datum („Entschieden 27.11.: …“), aber keine Namen. Beide Leser der Workshop-App (`src/lib/inhalte.ts`, `scripts/merkmal-seed.ts`) überspringen alles vor dem ersten `##`, ein Kopfblock stört sie also nicht. Geändert ist an der Quelle noch nichts.

**2026-12-16, Quelle geändert (noch nicht committet):** Im Repo des Autors trägt `inhalte/merkmale.md` jetzt den Kopfblock (`name` „Merkmale hochwertiger Kurven“, `version` 1, `urheber`, `einrichtung`, `jahr` 2026, `lizenz` mit Name und Link, `quelle`, `disziplinen` mit Name und Schlüssel). Die sieben internen Kommentare und der bisherige Wortlaut der Anmerkungen stehen in `inhalte/merkmale-notizen.md`. Die fünf belegten Felder `Anmerkung` behalten ihren Satz ohne Datum. Geprüft: Beide Leser der Workshop-App liefern aus der neuen Datei dieselben 17 Merkmale mit denselben Feldern, nur `Anmerkung` weicht in fünf Einträgen ab, und die erzeugte Seed-Datei bleibt gleich. Die Workshop-App selbst ist unverändert.

Abweichungen von `08-katalog-als-datei.md`, von Kilian zu bestätigen: Das Feld `einrichtung` ist neu, weil Arno mit Einrichtung genannt werden möchte. `quelle` zeigt vorerst auf das Coachreport-Repo, der Pfad der Katalogdatei steht erst mit dem Umsetzungsplan fest.

Offen: Commit und Push im Repo des Autors.

## Answer

Erledigt am 2026-12-16, im Repo des Autors committet und gepusht.

- **Kopfblock:** `inhalte/merkmale.md` beginnt mit einem YAML-Block: `name` „Merkmale hochwertiger Kurven“, `version` 1, `urheber` „Dr. Arno Krombholz“, `einrichtung` (Ruhr-Universität Bochum, Fakultät für Sportwissenschaft, Lehr- und Forschungsbereich Sportarten und Bewegungsfelder), `jahr` 2026, `lizenz` mit Name und Link, `quelle` und `disziplinen` mit Anzeigename und Schlüssel („Ski alpin“ mit `Ski`, „Snowboard“ mit `Snowboard`).
- **Abweichungen von `08-katalog-als-datei.md`, von Kilian bestätigt:** Das Feld `einrichtung` ist neu. `quelle` zeigt vorerst auf das Coachreport-Repo, weil der Pfad der Katalogdatei erst mit dem Umsetzungsplan feststeht. `lizenz` und jede Disziplin sind kleine Blöcke aus zwei Werten.
- **Interne Kommentare:** Die sieben Kommentare aus dem Kopf und der frühere Wortlaut der Anmerkungen stehen in `inhalte/merkmale-notizen.md` jenes Repos. In der Katalogdatei bleiben vier Kommentare, die nur das Format erklären.
- **Felder `Anmerkung`:** Fünf waren belegt, mit Vermerken wie „Entschieden 27.11.: …“. Sie behalten ihren Satz ohne Datum. Namen standen dort keine.
- **Bestätigung durch Arno:** Katalogname und Nennung am 2026-12-16 (siehe `16-zusage-mitinhaber.md`), die Kurztitel schon vorher per Commit in seinem Repo (laut Vermerk am 2026-12-10).
- **Workshop-App:** Beide Leser der Workshop-App liefern aus der neuen Datei dieselben 17 Merkmale mit denselben Feldern, nur `Anmerkung` weicht in den fünf Einträgen ab, und die erzeugte Seed-Datei bleibt gleich. Die Kopie in der Workshop-App ist nicht ersetzt, sie ist seit Arnos Commit zur Bestätigung der Kurztitel ohnehin nicht mehr bytegleich.

### Für den Umsetzungsplan

- `quelle` auf den endgültigen Pfad der Katalogdatei im Coachreport-Repo setzen, sobald er feststeht. Das ist keine Textänderung, die Version bleibt.
- Der Parser von Coachreport liest `lizenz` und `disziplinen` als Blöcke und kennt `einrichtung`.
