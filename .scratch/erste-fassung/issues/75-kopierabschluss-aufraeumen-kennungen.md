# Was gilt, wenn der Abschluss einer Kopie, das Aufräumen oder ein Import auf einen inzwischen veränderten Report trifft?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`70-video-und-report-konsistent.md` hat das Modell entschieden: Der Report zeigt auf sein Video, jeder verändernde Vorgang braucht die Sperre des Reports, die Kopie hält eine eigene Sperre. Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befunde H2, H3 und H5) nennt drei Stellen, an denen dieses Modell noch Lücken hat. Alle drei haben dieselbe Form: Ein Vorgang prüft einen Zustand, und bis er schreibt oder löscht, hat sich der Zustand geändert. Die Zeilenangaben gelten für den Spec im Stand `0891203`.

**Abschluss der Kopie (H2, Spec 4.8, Zeilen 157 bis 168).** Fenster A startet eine Kopie und geht zur Übersicht; damit ist die Sperre des Reports frei, die Kopie läuft weiter. Fenster B öffnet den Report und löscht ihn, oder ersetzt ihn durch eine Report-Datei. Aus dem anderen Fenster abgewiesen wird bisher nur „Video entfernen“.

- Unter welcher Sperre trägt A den Verweis ein, und gegen welchen Zustand prüft es vorher (Report noch da, noch derselbe, kein anderes Video inzwischen eingetragen)?
- Dürfen „Report löschen“ und „Ersetzen durch eine Report-Datei“ aus einem anderen Fenster laufen, solange die Kopie läuft, oder werden sie wie „Video entfernen“ abgewiesen?
- Was geschieht mit der fertigen Datei, wenn der Report weg ist?

**Aufräumen (H3, Spec 4.9, Zeilen 174 bis 178).** Das Aufräumen stellt einen Rest fest und fragt dann die Sperre der Kopie an. Wird die Kopie dazwischen fertig und eingetragen, bekommt das Aufräumen die Sperre und löscht eine gültige Datei. Dasselbe Fenster hat der zweite Löschversuch nach `NoModificationAllowedError`.

- Liest das Aufräumen den Verweis nach Erhalt der Sperre neu, bevor es löscht?
- Braucht das Entfernen eines Verweises auf eine fehlende Datei (Zeile 177) die Sperre des Reports und dieselbe erneute Prüfung?

**Kennungen und Import (H5, Spec 8.3, 8.4 und 8.6, Zeilen 420 bis 434, 466, 485).** Kennungen aus einer Report-Datei übernimmt die App.

- Zwei Fenster laden zugleich eine Datei mit derselben, bisher unbekannten Kennung. Ticket 70 verlangt dafür keine Sperre.
- Eine Datei nennt zweimal dieselbe Standbild-Kennung, oder eine, die ein Standbild eines anderen Reports auf dem Gerät schon trägt.
- Behalten die Standbilder einer Kopie ihre Kennungen, oder bekommen sie neue?
- Die Rückfrage beim Ersetzen erkennt eine Änderung nur an „geändert“ (Zeile 433). Ein Import übernimmt diesen Wert aus der Datei (Zeile 425). Reicht das als Nachweis, wenn der Report inzwischen gelöscht und mit derselben Kennung neu geladen wurde?
- „Ganz oder gar nicht“ (Zeile 420): Liegen Report, neue Standbilder und das Entfernen der alten in einer gemeinsamen Transaktion von IndexedDB?

Die Unterpunkte zu H5 hat die Session nur zum Teil gegen den Spec gegengelesen (Zeilen 425 und 433 treffen zu). Vor der Entscheidung sind die übrigen am Spec nachzusehen.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Nachgeschlagen im Spec (Stand `0891203`):** Er sagt nicht, in welchem Bereich eine Standbild-Kennung eindeutig ist, nicht, ob eine Kopie neue Standbild-Kennungen bekommt, und nicht, dass der Import in einer Transaktion läuft. Die Unterpunkte zu H5 treffen damit zu.

### Report während einer laufenden Kopie

- Solange die Sperre der Kopie gehalten wird, ist der Report für jedes andere Fenster nur lesbar, mit dem Hinweis „Für diesen Report wird gerade ein Video gespeichert.“ Das gilt für das Öffnen, für „Video entfernen“, für „Report löschen“ und für das Ersetzen durch eine Report-Datei; dort bleibt „Als Kopie anlegen“.
- Das Fenster, das kopiert, darf den Report weiter öffnen und ändern. Löscht es ihn oder entfernt es das Video, bricht es die Kopie zuerst ab (wie in `70-video-und-report-konsistent.md`).
- Den Verweis trägt das kopierende Fenster in einer Transaktion ein, die den Report vorher liest. Ist der Report nicht mehr da, schreibt sie nichts, und die Datei ist ein Rest für das Aufräumen. Ein gelöschter Report entsteht so nie neu.

### Aufräumen

- Nach Erhalt der Sperre der Kopie liest das Aufräumen die Verweise neu. Es löscht eine Datei nur, wenn weiterhin kein Report auf sie zeigt. Dasselbe gilt vor dem zweiten Versuch nach `NoModificationAllowedError`.
- Einen Verweis auf eine fehlende Datei entfernt es nur unter der Sperre des Reports, ohne zu warten, und nachdem es Report und Ordner neu gelesen hat. Ist die Sperre belegt, bleibt der Verweis bis zum nächsten Aufräumen.

### Kennungen von Standbildern

- Eine Standbild-Kennung ist je Report eindeutig. Der Schlüssel in IndexedDB ist das Paar aus Report-Kennung und Standbild-Kennung.
- Eine Report-Datei, die eine Standbild-Kennung zweimal nennt, wird abgewiesen. Das gehört in den Prüfschritt „Beziehungen“.
- Eine Kopie bekommt eine neue Report-Kennung und behält ihre Standbild-Kennungen.

### Import ohne Verlust

- Der ganze Import läuft in einer Transaktion von IndexedDB: Report, neue Standbilder und beim Ersetzen das Entfernen der alten. Bricht sie ab, ist nichts geschrieben.
- Ein Report mit unbekannter Kennung wird mit „anlegen, wenn nicht vorhanden“ geschrieben. Gibt es ihn inzwischen doch, etwa weil ein zweites Fenster dieselbe Datei geladen hat, erscheint der Bogen „Diesen Report gibt es schon“. Eine Sperre braucht es dafür weiterhin nicht.
- Jeder Report trägt auf dem Gerät einen Zähler, der bei jedem Speichern steigt. Er steht nicht in der Report-Datei und ist neben dem Verweis auf das Video das zweite Feld, das nur auf dem Gerät liegt. Beim Bestätigen von „Ersetzen“ vergleicht die App diesen Zähler mit dem Stand beim Anzeigen der Rückfrage, nicht mehr „geändert“. Hat er sich bewegt oder ist der Report weg, zeigt sie die Rückfrage neu oder legt den Report neu an.

### Für den Umsetzungsplan

- Ein Test mit zwei Fenstern: A kopiert und steht auf der Übersicht, B versucht Öffnen, „Video entfernen“, „Report löschen“ und Ersetzen.
- Ein Test, in dem die Kopie zwischen dem Feststellen eines Rests und dem Löschen fertig wird; die Datei bleibt.
- Ein Test lädt in zwei Fenstern zugleich dieselbe Datei mit unbekannter Kennung; es entsteht ein Report, das zweite Fenster bekommt die Rückfrage.
- Ein Test mit doppelter Standbild-Kennung in der Datei, und einer mit einer Standbild-Kennung, die ein anderer Report auf dem Gerät schon trägt.
- Ein Test bricht den Import mitten in den Standbildern ab; Report und alte Standbilder sind unverändert.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `70-video-und-report-konsistent.md`: Die Tabelle der Sperren bekommt die Spalte für die laufende Kopie; das Aufräumen liest neu, bevor es löscht.
- `72-format-der-report-datei.md`: Eindeutigkeit der Standbild-Kennung je Report; der Datensatz auf dem Gerät hat zwei lokale Felder.
- `10-export-und-import.md`: Die Rückfrage beim Ersetzen hört auf den Zähler.

## Comments
