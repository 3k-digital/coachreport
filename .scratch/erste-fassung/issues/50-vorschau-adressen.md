# Was gilt für die Testadresse der App?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 49, 12
Part of: ../map.md

## Question

Seit „Wie kommt eine neue Version der App auf `coachreport.3k-digital.de`?“ (`49-auslieferung.md`) gibt es keine automatischen Vorschauen je Zweig, aber eine feste Testadresse nach demselben Muster wie die echte, etwa `test.coachreport.3k-digital.de`. Sie hat ihren eigenen Gerätespeicher und keinen Feedback-Knopf. Reports, die dort entstehen, sieht die echte Adresse nicht.

Offen:

- Wer erreicht die Testadresse: jede Person mit dem Link, oder ist sie geschützt?
- Zeigt die App dort deutlich, dass sie die Testversion ist, damit niemand echte Reports anlegt?
- Registriert die Testadresse einen Service Worker und lässt sie sich installieren (hängt an „Wann und wie fordert die App zur Installation auf, und was gilt offline?“)? Die Gerätetests brauchen genau das.
- Sollen Suchmaschinen die Testadresse auslassen?
- Welcher Stand liegt dort: immer der letzte von `master`, oder was du gerade prüfen willst?
- Trägt die Testadresse eigene Angaben des Betreibers, oder dieselben wie die echte?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16.

**Ausgangslage:** Die Gerätetests 22, 23, 26, 32 und 47 laufen vor der Umsetzung, die App gibt es dann also noch nicht. Ihre Probeseite braucht trotzdem eine HTTPS-Adresse mit Service Worker und Installation. Eine Probeseite unter derselben Adresse wie die App teilt mit ihr Gerätespeicher und Service Worker.

### Entscheidungen

1. **Begriff:** Die Testadresse gehört zu einer Instanz, der **Testinstanz**: eigene Adresse, eigener Gerätespeicher, derselbe Betreiber. Die Instanz von 3K hat genau eine. Weil sie öffentlich erreichbar ist, braucht sie Impressum und Datenschutz wie jede Instanz.
2. **Zugang:** Die Testinstanz ist offen für alle mit dem Link. Sie wird nirgends verlinkt, auch nicht von der echten Instanz. Auf dem Server liegen keine Daten, zu schützen gibt es also nichts, und gegen Verwechslung hilft die Kennzeichnung.
3. **Suchmaschinen:** `noindex` steht als Meta-Tag im Build der Testinstanz und als Header `X-Robots-Tag` vom Server. Ein `Disallow` in `robots.txt` gibt es nicht, damit der Crawler das `noindex` überhaupt sieht.
4. **Ein Build:** Die Testinstanz läuft mit demselben Build wie die echte, die Unterschiede kommen allein aus der Konfiguration. Service Worker, Installationsseite auf iPhone und iPad, Knopf „Installieren“, Zeile „Offline bereit“ und das Warten auf eine neue Version verhalten sich wie an der echten Adresse.
5. **Angaben des Betreibers:** dieselben wie an der echten Adresse, als zweiter Satz Werte in derselben nicht eingecheckten Datei. Die drei Werte des Feedback-Knopfs bleiben leer. Damit fehlt der Knopf, und der Abschnitt zum Feedback fällt aus der Datenschutzerklärung (beides laut `13-feedback-knopf.md` und `14-pflichtangaben.md`). Ein weiterer Wert kennzeichnet die Instanz als Testinstanz und schaltet die Kennzeichnung unten ein.
6. **Stand:** Das Deploy-Skript aus `49-auslieferung.md` bekommt einen Schalter für die Testinstanz. Damit nimmt es jeden sauberen, committeten Stand, auch von einem Zweig und ohne Tag. Die Version zeigt dort Nummer und Commit, etwa `1.2.0+a1b2c3d`. Sauber, getaggt und von `master` bleibt Pflicht für die echte Instanz.
7. **Kennzeichnung in der App:** Ein schmales, festes Band oben auf jeder Seite, auch auf der Installationsseite: „Testinstanz · Reports hier sind nur zum Ausprobieren“. Es ist dunkelneutral gesetzt, nicht in Kupfer und nicht in einer Ampelfarbe. Vor dem Seitentitel steht „Test ·“, die Zeile „Offline bereit“ zeigt die Version mit Commit.
8. **Installierte Testversion:** Im Manifest heißt sie „Coachreport Test“, kurz „CR Test“. Dazu kommt eine Variante des App-Symbols, die sich auf dem Home-Bildschirm ohne Lesen des Namens vom echten unterscheidet. Wie die Variante aussieht, legt `60-symbol-testinstanz.md` fest (zuerst `34-app-symbol.md` zugedacht). Speicher und Identität im Manifest sind durch die eigene Adresse ohnehin getrennt.
9. **PDF und Report-Datei:** Im Fuß des PDF steht „Testversion“ neben der Adresse. Die Report-Datei bleibt ohne Kennzeichnung, und der Import geht in beide Richtungen.
10. **Probeseite:** Solange es die App nicht gibt, belegt die Probeseite die Testinstanz als gewöhnlicher Release. Danach ersetzt sie die App dort nur vorübergehend, und anschließend wird zurückgerollt. Vor jedem Wechsel zwischen Probeseite und App werden auf den Testgeräten die Websitedaten der Testinstanz gelöscht.
11. **Einrichtung vorziehen:** Die Testinstanz muss vor der Umsetzung stehen, die Instanz unter `coachreport.3k-digital.de` erst danach. Die Einrichtung samt vorläufigem Weg für die Probeseite ist [Testinstanz einrichten](59-testinstanz-einrichten.md).

### Verworfene Alternativen

- Ein Passwort vor der Testinstanz (Basic Auth) entfällt, weil installierte Web-Apps auf iOS damit nach verbreiteter Erfahrung schlecht zurechtkommen. Das ist nicht belegt, siehe Annahmen.
- Eine Sperre nach Netzen entfällt, weil das Handy im Mobilnetz die Probeseite erreichen muss.
- Nur `robots.txt` entfällt, weil ein gesperrter Crawler das `noindex` nicht sieht und die Adresse trotzdem aufnehmen kann.
- Immer der letzte Stand von `master` oder ein automatischer Deploy bei jedem Push entfallen, weil die Testinstanz Stände vor dem Tag prüfen soll und es keine CI gibt.
- Eine Testinstanz ohne Service Worker entfällt, weil sie das Falsche prüfen würde.
- Die Probeseite unter `/probe/` neben der App entfällt, weil der gemeinsame Speicher `estimate()`, `persist()` und den Vergleich zwischen Tab und installierter App verfälscht.
- Eine dritte Adresse nur für Probeseiten entfällt, weil der Wechsel per Release auf der Testinstanz dasselbe ohne weiteren Container leistet.
- Ein Hinweis nur in der Übersicht oder ein Hinweis zum Bestätigen beim ersten Start entfällt, weil man ihn beim Bewerten nicht mehr sieht.
- Nur ein anderer Name ohne eigene Variante des Symbols entfällt, weil iOS den Namen unter dem Symbol kürzt.
- Eine Sperre für Report-Dateien aus der Testinstanz entfällt, weil der Import mit echten Daten prüfbar bleiben soll und das Format eines bleibt.

### Annahmen für die Gerätetests

Kippt eine davon, wird dieses Ticket wieder aufgemacht.

- Die Testinstanz ist per HTTPS vom Handy im Mobilnetz erreichbar, ohne Passwort und ohne Netzsperre.
- Auf iPhone und Android lassen sich Testinstanz und echte Instanz nebeneinander installieren, und sie teilen keinen Speicher.
- Auf dem Home-Bildschirm unterscheiden sich beide durch Name und Symbol, auch wenn iOS den Namen kürzt.
- Nach dem Löschen der Websitedaten bleibt beim Wechsel zwischen Probeseite und App kein Service Worker und kein Speicher der vorigen Seite zurück.
- Basic Auth ist für installierte Web-Apps auf iOS untauglich. Nur nachrangig zu prüfen, die Entscheidung hängt nicht daran.

### Für den Umsetzungsplan

- Ein Konfigurationswert für die Testinstanz schaltet Band, Titelpräfix, Name im Manifest, Symbol-Variante, „Testversion“ im PDF und das Meta-Tag `noindex` ein.
- Das Deploy-Skript bekommt einen Schalter für die Testinstanz mit gelockerten Regeln für den Stand.
- Ein Test belegt, dass ohne den Wert nichts davon in der echten Instanz erscheint.

### Folgen für andere Tickets

- „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) ist neu. Die Gerätetests 22, 23, 26, 32 und 47 warten auf die Adresse.
- `34-app-symbol.md` bekommt die Vorgabe für eine Variante des Symbols für die Testinstanz.
- Neu in `GLOSSARY.md`: „Testinstanz“.
