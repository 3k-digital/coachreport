# Was gilt bei vollem Speicher, wenn das Schreiben in IndexedDB selbst scheitert?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund M3) nennt drei Fälle, die 4.5 des Specs nicht regelt. Den dort behaupteten Widerspruch zwischen 4.5 und 5.3 gibt es nicht: 5.2 trennt schon das erste Laden vom Ersetzen. Die drei Fälle bleiben offen; die Session hat sie am dritten Entwurf gegengelesen.

- **Die Kopie ist fertig, der Verweis lässt sich nicht speichern.** Die Datei liegt vollständig in OPFS, das Schreiben des Verweises in IndexedDB scheitert mit `QuotaExceededError`. Nach dem Modell aus `70-video-und-report-konsistent.md` ist die Datei dann ein Rest. Welche Meldung sieht man, und bleibt die Datei für einen zweiten Versuch liegen, oder wird sie sofort aufgeräumt?
- **„Video entfernen“ und „Report löschen“ schreiben selbst.** Der Spec sagt, Löschen und Videos entfernen gehen bei vollem Speicher immer (4.5). Beides beginnt aber mit einem Schreiben in IndexedDB (4.4: IndexedDB immer zuerst). Ist belegt, dass ein Löschen oder ein kleineres Überschreiben bei vollem Speicher gelingt? Wenn nicht: Darf die App in diesem einen Fall zuerst die Datei löschen, obwohl 4.4 die umgekehrte Reihenfolge verlangt? Die Aussage ist nachzuschlagen oder am Gerät zu prüfen, bevor entschieden wird.
- **Wiederaufnahme.** Der Streifen „Änderungen werden nicht gespeichert“ steht, der Coach tippt weiter und gibt dann Speicher frei. Speichert die App die inzwischen geänderten Felder von selbst nach, oder erst bei der nächsten Eingabe? Wann verschwindet der Streifen: nach dem Freigeben oder erst nach dem ersten gelungenen Speichern? Was geschieht mit ungesicherten Eingaben, wenn man die App vorher schließt?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Nachgeschlagen am 2026-12-16:** Dass ein Löschen in IndexedDB bei vollem Speicher gelingt, ist nicht belegt. Ein Fehlerbericht zu Firefox zeigt ein Löschen, das selbst mit `QuotaExceededError` abbricht (https://bugzilla.mozilla.org/show_bug.cgi?id=1182987). Für Chrome und Safari fand sich weder ein Beleg dafür noch dagegen.

- **Kopie fertig, Verweis lässt sich nicht speichern:** Die App zeigt dieselbe Meldung wie bei einem Video, das nicht passt. Die fertige Datei wird sofort aufgeräumt, damit der Platz frei wird. Beim Ersetzen bleibt das alte Video am Report.
- **Entfernen und Löschen:** Die Regel „IndexedDB zuerst“ bleibt. Scheitert dieses Schreiben mit `QuotaExceededError`, und nur dann, löscht die App zuerst die Videodatei und schreibt danach. Bricht sie dazwischen ab, zeigt der Report auf eine fehlende Datei; das Aufräumen entfernt den Verweis, und der Report steht mit „Video fehlt“ da. Bei „Report löschen“ gilt dasselbe: erst die Datei, dann Report und Standbilder.
- **Der Satz „Lesen, Löschen und Videos entfernen gehen bei vollem Speicher immer“** wird zur Annahme. Runde A prüft an einer echten oder gesetzten Speichergrenze, ob „Video entfernen“ und „Report löschen“ gelingen.
- **Wiederaufnahme:** Ungesicherte Änderungen bleiben im Fenster. Die App versucht nach jedem Freigeben und bei jeder weiteren Eingabe, alles Ungesicherte zu speichern. Der Streifen verschwindet erst nach dem ersten gelungenen Speichern. Wer vorher schließt, verliert die ungesicherten Eingaben; am PC fragt der Browser vor dem Schließen nach.

### Für den Umsetzungsplan

- Tests mit gesetzter Speichergrenze: Der Verweis lässt sich nach fertiger Kopie nicht speichern; „Video entfernen“ scheitert beim Schreiben und gelingt über die Ausnahme; nach dem Freigeben sind die ungesicherten Eingaben gespeichert, und der Streifen ist weg.
- Prüfpunkt für Runde A: „Video entfernen“ und „Report löschen“ bei vollem Speicher, auf jedem Gerät.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `09-speichermodell.md`: „gehen immer“ ist Annahme, nicht Zusage.
- `70-video-und-report-konsistent.md`: Die Reihenfolge „IndexedDB zuerst“ hat die eine Ausnahme bei vollem Speicher.

## Comments
