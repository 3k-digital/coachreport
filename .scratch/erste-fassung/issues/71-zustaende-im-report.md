# Was passiert mit Bewertungen, wenn man Disziplin, Auswahl oder Ampel ändert?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Ein Report bleibt immer bearbeitbar (`GLOSSARY.md`). Das Audit des Specs (`../research/68-codex-audit-spec.md`, Befund M1) hat gezeigt, dass kein Ticket regelt, was bei späteren Änderungen mit dem schon Eingegebenen geschieht.

- **Disziplin wechseln:** Bewertungen, Hinweise und Standbilder hängen an Merkmals-IDs, die Fassungen an der Disziplin. Bleiben sie? Was gilt für ein Merkmal, das es in der neuen Disziplin nicht gibt, aber schon bewertet ist oder in der Rangfolge steht?
- **Bewertetes Merkmal abwählen:** Gehen Ampel, Hinweis und Standbilder verloren, oder bleiben sie verborgen und kommen beim erneuten Wählen zurück? Fragt die App nach?
- **Ampel aufheben:** Erneutes Tippen hebt die Wahl auf (`17-design-richtung.md`). Bleiben Hinweis und Standbilder am unbewerteten Merkmal? Das Glossar bindet den Hinweis an ein bewertetes Merkmal.
- **Rangfolge:** Ein Fehler ist ein Merkmal, das der Coach in die Rangfolge gewählt hat. Was geschieht mit ihm, wenn sein Merkmal abgewählt wird, die Ampel verliert oder grün wird? Kann ein unbewertetes oder grünes Merkmal überhaupt in die Rangfolge?
- **Alles abwählen:** Was zeigen „Merkmale bewerten“, „Fehler in Rangfolge“ und „Weitergeben“ ohne ein gewähltes Merkmal?
- **Vorbelegung:** Was gilt, wenn die zuletzt genutzte Disziplin im Katalog der Instanz nicht mehr vorkommt?
- **Dieselben Regeln beim Laden:** Eine Report-Datei, die diese Regeln verletzt (Fehler ohne bewertetes Merkmal, Standbild an einem nicht gewählten Merkmal), wird abgewiesen oder bereinigt?

Vor der ersten Fragerunde ist nachzuschlagen, was der übernommene Code der Workshop-App heute in diesen Fällen tut.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Ausgangslage, nachgeschlagen im Code der Workshop-App** (`src/lib/report.svelte.ts`, die Seite „Fehler wählen“, `report-pdf.ts`):

- Nichts hängt aneinander. Abwählen entfernt nur die ID aus der Auswahl; Ampel, Hinweis und Standbilder bleiben gespeichert und kommen beim erneuten Wählen zurück.
- Ampel aufheben löscht nur die Stufe, der Hinweis bleibt.
- Fehler wählt man dort aus allen Merkmalen der Disziplin, auch aus nicht gewählten und unbewerteten.
- Das PDF zeigt nur gewählte und bewertete Merkmale. Fehler druckt es unabhängig davon. Findet es das Merkmal eines Fehlers in der Disziplin nicht, lässt es ihn still weg, während die Report-Seite weiter „2 von 3 gewählt“ zählt.
- Im mitgelieferten Katalog hat ein Merkmal keine Snowboard-Fassung.

### Grundsatz

Eingaben hängen an der Merkmals-ID und gehen durch eine spätere Änderung nie verloren. Was gerade nicht passt, ist verborgen, nicht gelöscht. Die einzige Ausnahme ist die Rangfolge.

### Bewertetes Merkmal abwählen

- Ampel, Hinweis und Standbilder bleiben verborgen gespeichert. Wer das Merkmal wieder wählt, findet alles vor.
- Es gibt keine Rückfrage. „Keines“ über der Liste verhält sich genauso.
- Das PDF lässt das Merkmal weg. Die Speicheranzeige zählt seine Standbilder weiter mit.

### Ampel aufheben

- Hinweis und Standbilder bleiben am unbewerteten Merkmal und sind in „Merkmale bewerten“ sichtbar.
- Das PDF lässt das ganze Merkmal weg, wie jedes unbewertete. Der Schritt „Weitergeben“ zählt es unter „noch offen“.
- `GLOSSARY.md` ist angepasst: Der Hinweis gehört zu einem Merkmal und erscheint nur mit Ampel im PDF.

### Disziplin wechseln

- Alles bleibt an seinen Merkmals-IDs. Die App zeigt danach die Fassungen, Kurztitel und Fehlerfassungen der neuen Disziplin.
- Ein Merkmal, das es in der neuen Disziplin nicht gibt, verschwindet aus allen Listen und aus dem PDF. Seine Daten bleiben verborgen und kommen beim Zurückwechseln wieder.
- Eine Rückfrage gibt es nur, wenn ein gewähltes oder bewertetes Merkmal betroffen ist, etwa: „1 Merkmal gibt es in Snowboard nicht. Seine Bewertung wird ausgeblendet.“ mit „Wechseln“ und „Abbrechen“. Sonst wechselt die Disziplin ohne Nachfrage.
- **Vorbelegung:** Kommt die zuletzt genutzte Disziplin im Katalog der Instanz nicht mehr vor, wählt man sie wie beim allerersten Report.

### Wer in die Rangfolge kann

- Nur gewählte Merkmale mit Ampel, und nicht die grünen. Grüne stehen in der Liste blass und ohne Tipp.
- Das ist enger als in der Workshop-App und folgt dem Entwurf aus `18-handy-oberflaeche.md`. Ein Fehler ohne Bewertung stünde im PDF unter „Fehler“, ohne dass sein Merkmal darüber vorkommt, und ein grünes Merkmal als Fehler widerspricht sich.

### Ein Fehler verliert seine Voraussetzung

- Wird sein Merkmal abgewählt, verliert es die Ampel, wird es grün oder fehlt es in der neuen Disziplin, fällt der Fehler aus der Rangfolge. Die folgenden rücken auf.
- Dort, wo es passiert, steht kurz: „‹Kurztitel› steht nicht mehr in der Rangfolge.“
- Er kommt nicht von selbst zurück, wenn das Merkmal später wieder passt.
- Report-Seite und PDF zeigen so immer dieselbe Zahl. Das stille Weglassen der Workshop-App entfällt.
- Verworfen: den Fehler markiert stehen lassen. Das bräuchte einen eigenen Zustand in Liste, Zähler und PDF.

### Leere Fälle

- Ohne gewähltes Merkmal zeigt „Merkmale bewerten“ den Satz „Noch keine Merkmale gewählt.“ mit dem Knopf „Merkmale wählen“.
- Ohne bewertetes, nicht grünes Merkmal zeigt „Fehler in Rangfolge“ entsprechend „Noch kein Merkmal bewertet.“
- Das PDF lässt sich immer erstellen, auch nur mit Kopf und Gesamtbild. Der Schritt „Weitergeben“ sagt, was fehlt.

### Report-Datei

- Eine Datei, die diese Regeln verletzt, wird ganz abgewiesen, wie in `10-export-und-import.md`: ein Fehler ohne gewähltes, bewertetes, nicht grünes Merkmal der Disziplin; ein Standbild oder eine Bewertung an einer ID, die die Katalogkopie nicht kennt; mehr als drei Fehler; ein Fehler doppelt.
- Bereinigt wird nichts, weil die App selbst solche Dateien nie schreibt.
- Verborgene Daten (Bewertungen, Hinweise und Standbilder abgewählter, unbewerteter oder in der Disziplin fehlender Merkmale) sind gültig und reisen in der Datei mit.

### Für den Umsetzungsplan

- Die Regeln gelten an einer Stelle im Code für Eingabe, Laden und PDF.
- Ein Test je Auslöser belegt, dass der Fehler aus der Rangfolge fällt und die Zähler stimmen: abwählen, Ampel aufheben, auf grün setzen, Disziplin wechseln.
- Ein Test belegt, dass Abwählen und erneutes Wählen Ampel, Hinweis und Standbilder zurückbringt.

### Folgen für andere Tickets

- `72-format-der-report-datei.md` ist nicht mehr gesperrt und übernimmt die Regeln für die Beziehungen in der Datei.
- `18-handy-oberflaeche.md`: Die Liste unter der Rangfolge zeigt grüne Merkmale blass; dazu kommen die Meldung beim Herausfallen und die leeren Fälle. Die ältere Antwort bleibt stehen, der Spec übernimmt diese Fassung.

Neue Tickets sind keine entstanden.
