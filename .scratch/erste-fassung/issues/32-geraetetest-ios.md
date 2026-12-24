# Was zeigt das iPhone bei Speicher und Installation?

Type: task
Mode: HITL (die Probeseite stammt aus „Wie geht Android mit dem Speicher der App um?“, iPhone und Mac leiht und bedient Kilian)
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: 59
Part of: ../map.md

## Question

Einige Research-Befunde zu iOS sind nur „wahrscheinlich“ oder „nicht belegt“, und das Speichermodell und die Installation hängen daran. iPhone und Mac stehen nicht dauerhaft zur Verfügung. Laut [Welche Geräte- und Browserversionen trägt die erste Fassung mindestens?](21-mindestfassungen.md) soll diese Runde mit geliehenen Geräten laufen, bevor Speichermodell und Installation entschieden werden. Kommen die Geräte nicht rechtzeitig, kann Kilian die Sperre dieser beiden Tickets aufheben.

Abgetrennt aus [Wie geht Android mit dem Speicher der App um?](22-geraetetest.md). Dieses Ticket nutzt dieselbe Probeseite (`.scratch/erste-fassung/prototype/geraetetest/`) und dieselbe HTTPS-Adresse. Was sich vorab ohne iPhone prüfen lässt, klärt [Womit lässt sich iOS ohne iPhone nachbilden?](31-ios-ersatztests.md). Hier bleiben die Punkte, die ein echtes Gerät brauchen.

### Speicher (aus `02-speichergrenzen.md`)

- iPhone: Hat eine aus Chrome zum Home-Bildschirm hinzugefügte Web-App eigenen Speicher, getrennt vom Chrome-Tab, vom Safari-Tab und von einer aus Safari hinzugefügten Web-App?
- iPhone: Symbol vom Home-Bildschirm löschen und neu hinzufügen. Sind die Daten weg?
- iPhone: Ein Video von etwa 500 MB als Blob in IndexedDB speichern, die App schließen, wieder öffnen, abspielen und springen. Tritt „Error preparing Blob/File“ auf? Dasselbe gestückelt und über das Origin Private File System.
- iPhone: Was liefert `navigator.storage.persist()` im Safari-Tab, im Chrome-Tab und in der installierten Web-App?
- iPhone: `navigator.storage.estimate()` vor und nach dem Speichern. Wie weit weicht `usage` von der Dateigröße ab?

### Installation (aus `05-ios-installation.md`)

Die elf Punkte der Liste „Am Gerät zu prüfen“ in [research/05-ios-installation.md](../research/05-ios-installation.md). Die wichtigsten:

- iPhone mit aktuellem iOS: genauer Menüweg und deutsche Beschriftung in Safari (je Tablayout), Chrome, Firefox und Edge. Erscheint in Chrome der Schalter „Als Web-App öffnen“, und ist er an?
- Welche Werte liefern `display-mode` und `navigator.standalone` in der Web-App, die aus Safari und aus Chrome hinzugefügt wurde?
- Messenger (WhatsApp, Signal, Telegram, Mail): Wo öffnet ein Link, gibt es dort „Zum Home-Bildschirm“, was steht im User-Agent?
- Safari-Websitedaten löschen: Bleiben die Daten der installierten Web-App erhalten?
- Start der installierten Web-App im Flugmodus, aus Safari und aus Chrome hinzugefügt.

Die Antwort hält je Punkt Gerät, Version des Betriebssystems, Browser und Ergebnis fest.

Seit dem 2026-12-15 sperrt dieses Ticket keine Entscheidung mehr. Auf seine Befunde stützt sich als Annahme „Wann und wie fordert die App zur Installation auf, und was gilt offline?“ (`12-installation-und-offline.md`). Weicht ein Befund ab, wird das Ticket wieder aufgemacht.

### Prüfpunkte aus „Wann und wie fordert die App zur Installation auf, und was gilt offline?“ (`12-installation-und-offline.md`)

Das Ticket hat am 2026-12-16 auf Annahmen entschieden. Über die Listen oben hinaus ist zu prüfen:

- Passen die bedingten Sätze der Installationsseite („Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an.“ und „Teilen, bei kompakter Leiste vorher ‚…‘“) zu dem, was iOS 17 oder 18, 26 und 27 in Safari und Chrome zeigen?
- Schalter „Als Web-App öffnen“ aus: Öffnet das Lesezeichen im Tab, und melden `display-mode` und `navigator.standalone` dort „nicht installiert“?
- iPad: Lässt es sich über Berührungspunkte vom Mac unterscheiden, in Safari und in der hinzugefügten Web-App?
- Zeigt der Knopf „Adresse kopieren“ in den In-App-Browsern der Messenger Wirkung?
- Der Punkt „Symbol vom Home-Bildschirm löschen“ oben entscheidet über den Warnsatz neben der Speicheranzeige. Bleiben die Daten erhalten, fällt der Satz.

### Prüfpunkte aus „Welches Symbol zeigt Coachreport auf dem Startbildschirm und im Browser-Tab?“ (`34-app-symbol.md`)

Das Ticket hat am 2026-12-16 das Spur-C abgenommen, beurteilt nur am Bildschirm. Die Probeseite bindet dafür das Symbol aus `.scratch/erste-fassung/prototype/app-symbol/symbole/` als `apple-touch-icon` mit 180 px ein. Zu prüfen ist:

- iPhone: Erscheint das Spur-C auf dem Home-Bildschirm wie im Entwurf, mit Kupfer bis in die gerundeten Ecken und ohne fremde Füllfarbe, aus Safari und aus Chrome hinzugefügt?
- iPhone: Bleiben die dünnen oberen Enden der beiden Spuren in der Größe des Home-Bildschirms sichtbar?
- iPhone mit iOS 18 oder neuer: Bleibt das Symbol erkennbar, wenn der Home-Bildschirm auf dunkle, getönte oder durchsichtige Symbole gestellt ist? Dazu hat das Ticket keine Quelle gelesen, die Annahme ist ungeprüft.
- iPhone mit iOS 17 oder 18: Zeigt Safari im Tab und in den Lesezeichen das Favicon aus `favicon.ico`? Safari kennt SVG-Favicons erst ab Version 26.

Weicht ein Befund ab, wird `34-app-symbol.md` wieder aufgemacht.

### Adresse der Probeseite (aus `50-vorschau-adressen.md`, entschieden am 2026-12-16)

Die Probeseite liegt auf der Testinstanz, die „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) bereitstellt. Vor jedem Wechsel zwischen Probeseite und App werden die Websitedaten der Testinstanz auf dem Gerät gelöscht. Danach ist zu prüfen, dass kein Service Worker und kein Speicher der vorigen Seite übrig ist.

### Prüfpunkte aus „Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`)

- Ist die Testinstanz per HTTPS vom iPhone im Mobilnetz erreichbar, ohne Passwort und ohne Netzsperre?
- Lassen sich Testinstanz und echte Instanz nebeneinander zum Home-Bildschirm hinzufügen, und teilen sie keinen Speicher? Prüfbar erst, wenn es beide gibt.
- Unterscheiden sich beide auf dem Home-Bildschirm durch Name und Symbol, auch wenn iOS den Namen kürzt?
- Nachrangig: Kommt eine installierte Web-App mit einem Passwort vor der Adresse (Basic Auth) zurecht? Die Entscheidung hängt nicht daran, die Aussage in Ticket 50 ist unbelegt.

Weicht ein Befund ab, wird `50-vorschau-adressen.md` wieder aufgemacht.

### Prüfpunkte aus „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`)

Der Entwurf unter `.scratch/erste-fassung/prototype/handy-oberflaeche/` ist nur im Browser am PC geprüft. Am iPhone ist zu prüfen, in Safari und in der hinzugefügten Web-App:

- Bei offener Tastatur bleiben Video und Eingabefeld zugleich sichtbar.
- Die Zeitleiste lässt sich mit dem Finger ziehen, ohne dass die Seite rollt oder der Browser eine Wischgeste auslöst.

Weicht ein Befund ab, wird `18-handy-oberflaeche.md` wieder aufgemacht.

### Prüfpunkte aus „Wie sieht das Symbol der Testinstanz aus?“ (`60-symbol-testinstanz.md`)

- Fällt das Symbol der Testinstanz (Spur-C auf Tinte) auf dem Home-Bildschirm neben dem echten als das andere auf, auch vor dunklem Hintergrundbild?
- Wie sieht es in der dunklen und in der getönten Symboldarstellung von iOS aus, und bleibt der Unterschied zum echten Symbol dort erhalten?

Weicht ein Befund ab, wird `60-symbol-testinstanz.md` wieder aufgemacht.

### Prüfpunkte aus „Was zeigt die App, wenn das Handy quer gehalten wird?“ (`51-handy-quer-gehalten.md`)

- Wie hoch ist die Fensterfläche bei quer gehaltenem Handy, im Tab und in der installierten App? Bleibt sie unter 500 px?
- Meldet das Handy `pointer: coarse` und im Querformat die Ausrichtung des Bildschirms als quer?
- Ändert eine offene Tastatur im Hochformat die gemeldete Ausrichtung?

Weicht ein Befund ab, wird `51-handy-quer-gehalten.md` wieder aufgemacht.

### Prüfpunkte aus „Bekommt die Testinstanz eigene Farben im Manifest?“ (`61-manifestfarben-testinstanz.md`)

- Welche Statusleiste zeigt die installierte Web-App bei weißem und bei dunklem `theme-color`, und welchen Wert von `apple-mobile-web-app-status-bar-style` braucht es dafür?
- Zeigt iOS beim Öffnen ein Startbild, und in welcher Farbe?

Weicht ein Befund ab, wird `61-manifestfarben-testinstanz.md` wieder aufgemacht.

### Prüfpunkt aus „Wie sieht Format 1 der Report-Datei im Einzelnen aus, und welche Grenzen gelten?“ (`72-format-der-report-datei.md`)

- „Stattdessen speichern“ in der installierten Web-App: Führt das Speichern per Download in die Sackgasse ohne Rückweg (WebKit-Fehler 290847 aus `03-dateien-teilen-und-laden.md`), oder kehrt die Web-App zurück? Davon hängt ab, ob der Ausweg auf dem iPhone angeboten wird.

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

Runde A lief am iPhone als Kurzlauf (Ticket 85): iOS 26 mit Safari 26.6.1, einmal im Tab und einmal in der Web-App. OPFS, `createSyncAccessHandle()` im Worker, `requestVideoFrameCallback`, Teilen, Web Locks und `BroadcastChannel` sind vorhanden. 500 MB nach OPFS schreiben und das Abspielen aus OPFS gelingen in beiden Modi. `persist()` gewährt nur die Web-App, wie `02-speichergrenzen.md` erwartet. Die Web-App startet mit `display-mode` „standalone“ und `navigator.standalone` `true`. Der Einzelbildschritt im Tab scheiterte an einer unscharfen Probe. „Stattdessen speichern“ ist nicht geprüft; bis Runde B bleibt `IPHONE_SAVE_ALLOWED` `false`. iOS 17 und 18 bleiben Annahme.

Alle übrigen Prüfpunkte dieses Tickets (Menüwege und Schalter, getrennter Speicher von Tab und Web-App, Symbol, Statusleiste, Querformat, Teilen und „Dateien“, Chrome, Messenger, Websitedaten) stehen unter „iPhone“ in `runde-a/fuer-das-dauerhafte-pruefblatt.md`. Der Kurzlauf am Mac entfiel und steht dort unter „Mac“ (Kilian, 2026-12-17). Beleg: `runde-a/pruefblatt-iphone.md`, `runde-a/iphone-belege/`.
