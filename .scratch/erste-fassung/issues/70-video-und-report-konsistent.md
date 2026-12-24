# Was gilt für Video und Report, wenn ein Vorgang mittendrin abbricht oder zwei zugleich laufen?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das Video liegt in OPFS, der Report in IndexedDB (`09-speichermodell.md`). Beide haben keine gemeinsame Transaktion. Das Audit des Specs (`../research/68-codex-audit-spec.md`, Befunde H1, H2, H5, H8, M2, M6) hat gezeigt, dass mehrere Fälle ungeregelt sind.

- **Aufräumen gegen laufende Kopie (H1):** Eine Videodatei ohne Abschlussmarke ist entweder abgebrochen oder wird gerade geschrieben. Ein zweites Fenster, das startet, würde sie löschen. Woran erkennt das Aufräumen eine laufende Kopie, und was gilt ohne Web Locks?
- **Was die Abschlussmarke beweist (Restrisiko im Audit):** Die Marke allein belegt nicht, dass alle Bytes geschrieben und auf den Datenträger gebracht sind. Prüft die App vor dem Setzen die geschriebene Bytezahl gegen die Größe der Quelle, und was gilt bei einem Fehler im abschließenden Schreiben?
- **Ersetzen (H2):** Wann verschwindet das alte Video, vor oder nach der vollständigen Kopie des neuen? Was bleibt, wenn die Kopie scheitert oder der Speicher nicht für beide reicht? `66-neue-versionen-alte-reports.md` legt fest, dass die Ablage in OPFS (eine Datei je Report unter seiner Kennung) sich nie ändert; verträgt sich das mit einem Zwischennamen?
- **Löschen während der Kopie (H2):** Der Report wird gelöscht oder das Video entfernt, während die Kopie noch läuft.
- **Verwaiste und widersprüchliche Zustände (H2):** eine vollständige Videodatei ohne Report, ein Report mit Angaben zum Video ohne Datei, ein Entfernen, das nur in einer der beiden Ablagen gelang. Wie erkennt die App das, und was tut sie?
- **Reichweite der Sperre (H5):** Die Sperre je Report gilt bisher für das Bearbeiten. Was gilt für „Video entfernen“ aus dem Bogen „Speicher“, für „Report löschen“, für das Laden einer Report-Datei und für die Kopie im Hintergrund? Muss die Rückfrage „Diesen Report gibt es schon“ beim Bestätigen noch einmal prüfen, ob sich inzwischen etwas geändert hat?
- **Web Locks als Voraussetzung (H5):** Alle unterstützten Browser kennen Web Locks. Wird die Funktion eine harte Startvoraussetzung, damit „ohne Web Locks gilt die letzte Speicherung“ entfällt?
- **Voller Speicher beim Start (H8):** Die Schreibprobe beim Start ist eine harte Voraussetzung. Scheitert sie nur, weil der Speicher voll ist, landet man auf der Hinweisseite zum privaten Modus und kommt nicht an den Bogen „Speicher“. Wie unterscheidet die App „Funktion fehlt“ von „kein Platz“?
- **Report-Datei ersetzt einen Report mit Video (M2):** Das Video auf dem Gerät bleibt. Welche Angaben zum Video gelten danach, die des Geräts oder die der Datei, und wann erscheint die Warnung zur Dauer?
- **Kennung in der Adresse (M6):** Steht die Kennung des Reports im Pfad, geht sie beim Neuladen an den Server. Wie adressiert die App einen Report, ohne dass seine Kennung das Gerät verlässt, und was gilt für Referrer bei Links nach außen?

Die Antwort legt für jeden Fall fest, was erhalten bleibt und was die Nutzer\*in sieht.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in zwei Runden.

**Nachgeschlagen in den eigenen Tests:** Ein zweiter Zugriff auf eine Datei, die ein Worker gerade schreibt, scheitert mit `NoModificationAllowedError` (`47-opfs-video-pruefen.md`, an Handy und PC). `move()` für Dateien in OPFS meldete Chrome 158 im Worker als nicht vorhanden, Umbenennen nach dem Schreiben trägt also nicht überall. Die Workshop-App adressiert ihren einen Report ohne Kennung, `13-feedback-knopf.md` nennt für Coachreport das Muster `/report/[id]`.

**Aus dem Gedächtnis, nicht nachgeschlagen:** Eine Web-Lock-Sperre wird freigegeben, sobald das Fenster oder der Worker endet, der sie hält. Ein Fragment in der Adresse sendet der Browser nie an den Server. Der Spec schlägt beides nach, bevor er sich darauf stützt.

### Web Locks sind eine harte Voraussetzung

- Web Locks zählen zu den harten Startvoraussetzungen, neben IndexedDB und OPFS. Fehlen sie, erscheint die Hinweisseite.
- Damit entfällt „Ohne Web Locks gilt die letzte Speicherung“ aus `09-speichermodell.md`. Die Zusage, dass ein anderswo offener Report nie ersetzt wird, gilt ohne Einschränkung.
- Alle unterstützten Browser kennen Web Locks (Safari ab 15.4, Chrome ab 69).

### Der Report sagt, welches Video gilt

- Jeder Report hat in OPFS einen Ordner unter seiner Kennung. Jedes Video darin hat einen eigenen zufälligen Namen.
- Erst wenn der Worker alle Bytes geschrieben, die Bytezahl gegen die Größe der Quelle geprüft und die Datei ohne Fehler geschlossen hat, trägt die App den Dateinamen in den Report ein.
- Gültig ist genau die Datei, auf die der Report zeigt. Alles andere im Ordner ist Rest.
- Die Abschlussmarke neben der Datei entfällt. Der Wechsel geschieht in einem einzigen Schreiben in IndexedDB, Umbenennen braucht es nicht.
- `66-neue-versionen-alte-reports.md` bleibt gewahrt: Die Ablage in OPFS ändert sich nie, nur ist sie ein Ordner je Report statt einer Datei.

### Ersetzen

- Das alte Video verschwindet erst, wenn das neue vollständig kopiert und im Report eingetragen ist. Während der Kopie braucht es Platz für beide.
- Scheitert die Kopie, kehrt die App sofort zum alten Video zurück: „Das neue Video konnte nicht gespeichert werden. ‹Alter Name› ist weiter das Video dieses Reports.“ Auswege: „Speicher freigeben“ und „Altes Video entfernen und noch einmal versuchen“. Das zweite ist eine bewusste zweite Entscheidung.
- Der Report zeigt so nie ein anderes Video, als gespeichert ist. Standbilder, die man inzwischen vom neuen Video übernommen hat, bleiben; die Warnung zur Dauer deckt das ab.
- Die Regel aus `09-speichermodell.md` („scheitert die Kopie, bleibt das Video nur für diese Sitzung“) gilt weiter für den Fall ohne altes Video.
- Der Satz der Rückfrage aus `64-ziehen-im-einzelnen.md` („verschwindet vom Gerät“) stimmt weiter, nur etwas später.

### Laufende Kopie und Aufräumen

- Die Kopie hält für ihre Dauer eine eigene Sperre je Report („Video dieses Reports wird geschrieben“), getrennt von der Sperre fürs Bearbeiten. So läuft sie weiter, wenn man zur Übersicht zurückgeht.
- Das Aufräumen fragt für jeden Rest diese Sperre an, ohne zu warten. Bekommt es sie nicht, läuft eine Kopie, und die Datei bleibt liegen. Bekommt es sie, ist der Rest verwaist und wird gelöscht.
- Aufgeräumt wird beim Start und nach jeder beendeten oder gescheiterten Kopie.

### Reihenfolge und widersprüchliche Zustände

- IndexedDB immer zuerst: Die App entfernt erst den Verweis oder den Report und löscht dann die Datei. Scheitert das zweite, bleibt ein Rest für das Aufräumen. Nie umgekehrt.
- Datei oder Ordner ohne Report, der darauf zeigt: Rest, wird nach der Prüfung der Sperre gelöscht.
- Report zeigt auf eine Datei, die fehlt: Der Verweis wird gelöscht, der Report steht mit „Video fehlt: ‹Dateiname›, ‹Dauer›“ da, wie nach dem Laden einer Report-Datei. Eine eigene Fehlermeldung gibt es nicht.
- Die Speicheranzeige zählt nur Videos, auf die ein Report zeigt.

### Reichweite der Sperre je Report

Alle Vorgänge, die einen Report verändern, brauchen seine Sperre.

| Vorgang | Wenn die Sperre belegt ist |
|---|---|
| Report öffnen: hält sie von der Report-Seite durch alle Schritte und gibt sie auf der Übersicht frei | nur lesen, „in einem anderen Fenster geöffnet“ |
| „Video entfernen“ im Bogen „Speicher“ | abgewiesen, mit demselben Hinweis |
| „Report löschen“ | geht nur im Fenster, das den Report offen hat |
| Ersetzen durch eine Report-Datei | nur „Als Kopie anlegen“ |

- Beim Ersetzen durch eine Report-Datei nimmt die App die Sperre erst beim Bestätigen und liest den Report dann neu. Hat sich „geändert“ seit dem Anzeigen der Rückfrage bewegt, zeigt sie die Rückfrage noch einmal mit den neuen Daten.
- Eine Report-Datei mit unbekannter Kennung braucht keine Sperre.

### Löschen oder Entfernen während der Kopie

- Im selben Fenster bricht die App die Kopie zuerst ab und löscht dann.
- Aus einem anderen Fenster wird „Video entfernen“ abgewiesen: „Für diesen Report wird gerade ein Video gespeichert.“ Ein Fenster kann den Worker eines anderen nicht sauber anhalten.

### Voller Speicher beim Start

- Die Probe beim Start unterscheidet zwei Fälle. Meldet der Browser „kein Platz“ (`QuotaExceededError`), startet die App normal und zeigt den Streifen „Änderungen werden nicht gespeichert. Der Speicher ist voll.“ mit „Freigeben“. Jeder andere Fehler führt auf die Hinweisseite.
- Lesen, Löschen und Videos entfernen gehen bei vollem Speicher immer.

### Report-Datei ersetzt einen Report mit Video

- Das Video auf dem Gerät bleibt (`10-export-und-import.md`), und es gelten die Angaben des Geräts: Dateiname, Größe, Dauer, letzte Videoposition. Die Angaben zum Video aus der Datei werden verworfen.
- Weicht die Dauer aus der Datei um mehr als eine halbe Sekunde ab, zeigt die App einmal die Warnung, dass die Standbilder aus einem anderen Video stammen könnten.

### Kennung in der Adresse

- Die Kennung eines Reports steht im Fragment der Adresse, etwa `/report#KENNUNG`, nie im Pfad und nie als Parameter.
- Die App setzt `Referrer-Policy: no-referrer`, damit auch Links nach außen keine Adresse mitgeben.
- Der Abschnitt im Feedback bleibt das Muster ohne Kennung (`13-feedback-knopf.md`). Das dortige Beispiel `/report/[id]` ist überholt, das Muster folgt der neuen Adressform.

### Für den Umsetzungsplan

- Ein Test prüft mit offenem Report, dass keine ausgehende Anfrage die Kennung trägt.
- Ein Test startet die App in einem zweiten Fenster, während im ersten eine Kopie läuft, und belegt, dass die Kopie überlebt.
- Ein Test bricht das Ersetzen mitten in der Kopie ab und belegt, dass das alte Video am Report bleibt.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `09-speichermodell.md`: Web Locks hart statt weich; die Probe beim Start unterscheidet „kein Platz“; „halbe Datei“ heißt jetzt „Datei, auf die kein Report zeigt“.
- `47-opfs-video-pruefen.md`: Die Abschlussmarke der Probeseite ist nicht der Weg der App.
- `10-export-und-import.md`: Angaben zum Video nach dem Ersetzen, erneute Prüfung beim Bestätigen.
- `13-feedback-knopf.md`: Beispiel für den Abschnitt.
- `64-ziehen-im-einzelnen.md`: Zeitpunkt, zu dem das alte Video verschwindet.

Neue Tickets sind keine entstanden.
