# In welchem Zustand entsteht ein neuer Report, und wann wird er zum ersten Mal gespeichert?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund M2) zeigt, dass der Spec den Anfang eines Reports nicht bestimmt. Die Session hat den Befund am dritten Entwurf des Specs gegengelesen; er trifft zu.

- `09-speichermodell.md` und der Spec (4.3) sagen: Beim allerersten Report wählt man die Disziplin. Dasselbe gilt, wenn die zuletzt genutzte Disziplin im Katalog nicht mehr vorkommt (`71-zustaende-im-report.md`).
- „Neuer Report“ führt ohne Zwischenschritt zu „Angaben und Video“ (Spec 6.1), und ein Video auf der Übersicht legt sofort einen Report an (Spec 6.7). Jede Änderung wird sofort gespeichert (Spec 4.3).
- Format 1 verlangt in `disziplin` den Schlüssel einer Disziplin der Katalogkopie (Spec 8.6). Einen Wert für „noch nicht gewählt“ gibt es nicht, und der Datensatz auf dem Gerät hat dieselbe Form.

Zu entscheiden:

- **Wann der Report entsteht:** schon beim Tipp auf „Neuer Report“ oder erst mit der ersten Eingabe? Entsteht er sofort, liegt nach jedem versehentlichen Tipp ein leerer Report in der Übersicht.
- **Disziplin ohne Vorbelegung:** Bekommt der Report die erste Disziplin des Katalogs und der Coach ändert sie, oder gibt es einen Zustand „nicht gewählt“, der dann auch in Format 1 gehört? Wenn ja: Was zeigen „Merkmale wählen“ und „Merkmale bewerten“ ohne Disziplin, und lässt sich so ein Report weitergeben?
- **Anfängliche Auswahl:** Sind bei einem neuen Report alle Merkmale gewählt, keines, oder die des zuletzt bearbeiteten Reports?
- **Datum:** Der heutige Tag als Vorbelegung?
- **Video auf der Übersicht ablegen** (Spec 6.7): dieselben Anfangswerte, und was gilt, wenn dort die Disziplin noch zu wählen ist?
- **Abbruch:** Was bleibt, wenn man vor der ersten Eingabe zurückgeht oder die App schließt?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Nachgeschlagen:** Kein Ticket sagt etwas zur anfänglichen Auswahl der Merkmale oder zum vorbelegten Datum.

- **Entwurf im Fenster:** „Neuer Report“ öffnet „Angaben und Video“ mit einem Entwurf, der nur im Fenster liegt. Der Report entsteht und wird gespeichert mit der ersten Eingabe oder dem ersten Video. Wer ohne Eingabe zurückgeht oder die App schließt, hinterlässt nichts; die Übersicht zeigt nie einen leeren Report aus einem versehentlichen Tipp.
- **Disziplin ohne Vorbelegung:** Beim allerersten Report, und wenn die zuletzt genutzte Disziplin im Katalog nicht mehr vorkommt, zeigt „Angaben und Video“ zuerst nur die Disziplinen zur Wahl. Mit dem Tipp steht die Disziplin fest, und die übrigen Felder erscheinen. Vorher lässt sich nichts eingeben. Format 1 bekommt keinen Wert für „nicht gewählt“. Hat der Katalog nur eine Disziplin, entfällt die Wahl wie bisher.
- **Anfangswerte:** alle Merkmale gewählt, die es in der Disziplin gibt; Datum heute; Fahraufgabe wie zuletzt genutzt, beim allerersten Report leer; alle übrigen Texte leer; keine Bewertung, keine Rangfolge, keine Korrekturmaßnahme.
- **Video auf der Übersicht ablegen:** Mit vorbelegter Disziplin entsteht der Report sofort, das Video ist seine erste Eingabe. Ohne vorbelegte Disziplin wartet das Video im Fenster, bis die Disziplin gewählt ist; wer vorher zurückgeht, hinterlässt nichts.

### Für den Umsetzungsplan

- Ein Test: „Neuer Report“ und zurück, die Übersicht bleibt leer.
- Ein Test für den allerersten Report: Vor der Wahl der Disziplin gibt es keinen Datensatz, danach einen mit allen Merkmalen gewählt und dem heutigen Datum.
- Ein Test legt ein Video auf der Übersicht ab, ohne vorbelegte Disziplin.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `09-speichermodell.md`: „Jede Änderung wird sofort gespeichert“ gilt ab der ersten Eingabe.
- `64-ziehen-im-einzelnen.md`: Das Ablegen eines Videos auf der Übersicht legt den Report erst an, wenn die Disziplin feststeht.

## Comments
