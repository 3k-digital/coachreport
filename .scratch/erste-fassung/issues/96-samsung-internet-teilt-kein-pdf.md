# Was gilt, wenn Samsung Internet das Teilen eines PDF ablehnt?

Type: task
Status: resolved
Assignee: Claude
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Galaxy S21 FE, Android 16, Samsung Internet 31.0.0.81 auf Chromium 148), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Nachtrag 2026-12-19.

Zwei Befunde beim Weitergeben, beide mit echten Tipps:

- **PDF:** `navigator.canShare({ files: [pdf] })` sagt Ja, `navigator.share()` scheitert aber mit `NotAllowedError: Permission denied`, obwohl die Nutzergeste noch gilt (`userActivation.isActive` wahr, 95 ms nach dem Tipp). Zum Vergleich auf derselben Seite: reiner Text und eine Textdatei öffnen das Teilen-Menü. Die App deutet den Fehler als abgelaufene Geste und zeigt „PDF ist fertig, jetzt teilen“; der zweite Tipp scheitert genauso, danach erscheint „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ Über „Speichern“ liegt `Report-Samsung-2026-12-19.pdf` mit 77 489 Bytes im Download-Ordner. Der Weg endet also richtig, braucht aber drei Tipps und führt über einen Satz, der hier nicht stimmt.
- **Report-Datei:** Das Teilen-Menü erscheint. Als Dateiname zeigt es `share3216991146158818047.txt` statt `Report-Samsung-2026-12-19.coachreport.txt`. Ob ein Ziel die Datei unter diesem Namen bekommt, ist nicht geprüft, weil nichts gesendet wurde. Das Laden prüft den Inhalt, und der Dateiwähler hat einen Weg ohne Filter ([Ticket 72](72-format-der-report-datei.md)); der Name ist dafür nicht nötig.

In Chrome auf demselben Handy gehen beide Wege (Prüfblatt, Abschnitt 1 und Nachtrag 2026-12-18).

Zu entscheiden:

1. Bekannte Grenze. Der Ausweg „Stattdessen speichern“ trägt, das Prüfblatt hält es fest.
2. In Samsung Internet das PDF gleich speichern statt teilen (Erkennung am User-Agent, wie die Art des Geräts in `src/lib/share.ts`). Das spart die zwei vergeblichen Tipps.
3. Bei `NotAllowedError` trotz geltender Geste nicht „jetzt teilen“ anbieten, sondern sofort „Stattdessen speichern“. Das gilt dann für jeden Browser mit diesem Verhalten, ohne Erkennung am User-Agent.

## Antwort

Weg 3 (Kilian, 2026-12-19). `deliver()` in `src/lib/share.ts` merkt sich vor dem Teilen, ob die Geste gilt (`navigator.userActivation.isActive`). Lehnt der Browser dann trotzdem mit `NotAllowedError` ab und darf das Gerät speichern, ist das Ergebnis sofort „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ mit „Speichern“, ohne den Umweg über „ist fertig, jetzt teilen“. Das gilt ohne Erkennung am User-Agent. Das iPhone behält den zweiten Tipp, weil es dort kein Speichern gibt (`IPHONE_SAVE_ALLOWED`), ebenso ein Browser ohne `userActivation`. Tests: `src/lib/share.test.ts` und `tests/e2e/share.spec.ts`.

Der andere Dateiname der Report-Datei im Teilen-Menü bleibt bekannte Grenze, sie steht mit dem PDF im README und in `docs/pruefblatt.md`, Abschnitt 2.3.
