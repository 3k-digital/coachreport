# Trägt OPFS das Video auf allen Geräten?

Type: task
Mode: HITL (die Probeseite baut eine Session, die Geräte bedient Kilian)
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 09, 59
Part of: ../map.md

## Question

„Wie speichert die App mehrere Reports mit je eigenem Video?“ (`09-speichermodell.md`) legt das Video als Datei in das Origin Private File System, geschrieben über `createSyncAccessHandle()` in einem Worker und abgespielt über `getFile()`. Entschieden wurde das ohne die Gerätetests. Dieses Ticket prüft die Annahmen, bevor die Umsetzung darauf baut.

Die Probeseite aus „Wie geht Android mit dem Speicher der App um?“ (`22-geraetetest.md`) lässt sich erweitern.

- Ein Video von etwa 500 MB über `createSyncAccessHandle()` im Worker nach OPFS schreiben. Wie lange dauert es, und wie entwickelt sich der Arbeitsspeicher?
- Die App schließen, wieder öffnen, das Video aus `getFile()` abspielen, springen und Einzelbilder schrittweise ansehen. Läuft das flüssig?
- Speicher voll: Kommt `QuotaExceededError` beim Schreiben verlässlich, oder meldet das Schreiben Erfolg bei verkürzter Datei?
- Bricht die Probeseite mitten im Schreiben ab, lässt sich die halbe Datei beim nächsten Start finden und löschen?
- Web Locks und `BroadcastChannel` zwischen zwei Fenstern am PC.

Geräte: laufend Android (Chrome) und Windows (Chrome, Edge), in der Schlussrunde iPhone mit iOS 17 oder 18 und mit iOS 26 (Safari und die installierte Web-App).

Die Antwort hält je Punkt Gerät, Version des Betriebssystems, Browser und Ergebnis fest. Kippt der OPFS-Weg auf einem Gerät der Stufe „geprüft“, wird `09-speichermodell.md` wieder aufgemacht.

### Adresse der Probeseite (aus `50-vorschau-adressen.md`, entschieden am 2026-12-16)

Die Probeseite liegt auf der Testinstanz, die „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) bereitstellt. Vor jedem Wechsel zwischen Probeseite und App werden die Websitedaten der Testinstanz auf dem Gerät gelöscht. Danach ist zu prüfen, dass kein Service Worker und kein Speicher der vorigen Seite übrig ist.

### Beobachtungen aus „Womit lässt sich iOS ohne iPhone nachbilden?“ (`31-ios-ersatztests.md`)

Die Probeseite lief am 2026-12-16 in Chromium am PC, ohne Fenster. Drei Beobachtungen sind an den Geräten nachzuprüfen, weil die Umsetzung des Speichermodells daran hängt:

- Eine halb geschriebene Videodatei ließ sich direkt nach dem Neuladen nicht löschen (`NoModificationAllowedError`), drei Sekunden später schon. Tritt das auf Android und am iPhone ebenso auf?
- Bei vollem Speicher kam `QuotaExceededError` verlässlich, die Datei war danach aber größer als die gezählten Bytes. Bleibt auch auf den Geräten ein Teilstück zurück?
- `estimate()` zeigte einen frisch gespeicherten Blob mit 504 MB in IndexedDB nicht. Das berührt die Entscheidung nicht, weil die Speicheranzeige mit eigenen Byte-Zahlen rechnet.

## Comments

**2026-12-16, Befunde am Android-Handy.** Gerät: Samsung Galaxy S21 FE (SM-G990B), Android 16, Chrome 158.0.8127.107, 25 GB frei. Die Probeseite lief auf der Testinstanz, die Session hat sie über USB ferngesteuert und ausgelesen. Das Ticket bleibt beansprucht, weil Windows (Chrome, Edge), das iPhone und die Punkte unter „Offen“ fehlen.

- **Schreiben (Punkt 1):** 500 MB künstliche Daten über `createSyncAccessHandle()` im Worker in 1,9 s (rund 260 MB/s), in Stücken von 8 MB. Die Größe stimmte, die Abschlussmarke lag daneben. Der JS-Heap der Seite blieb bei 2,7 MB. Den Arbeitsspeicher des Workers und des Systems hat die Probe nicht gemessen.
- **Abspielen aus `getFile()` (Punkt 2):** Ein Testvideo (H.264, 1280 × 720, 60 Bilder je Sekunde, 4,4 MB) wurde nach OPFS geschrieben und nach dem Neuladen der Seite über `getFile()` abgespielt. Metadaten nach 24 ms, Bild da, Sprung in die Mitte ohne Fehler. Der Einzelbildschritt über die gemessene Bilddauer (16,67 ms) traf 150 von 150 Bildern, keines wiederholt, keines übersprungen. Dasselbe Video war danach auch in der installierten App vorhanden.
- **Speicher voll (Punkt 3):** am Handy nicht geprüft. Chrome meldet als `quota` immer den Verbrauch plus 10 240 MB (siehe `22-geraetetest.md`), die echte Grenze wäre also nur zu erreichen, indem man den Gerätespeicher füllt. Schreiben bis 2 048 MB lief ohne Fehler in 4,9 s, die Datei hatte die gezählte Größe und war nach dem Löschen aus `usage` verschwunden. Die Beobachtung vom PC (Teilstück größer als die gezählten Bytes) ist damit am Handy weder bestätigt noch widerlegt.
- **Abbruch mitten im Schreiben (Punkt 4):** Die Seite lud bei der ersten Fortschrittsmeldung (88 MB von 2 000 MB) neu. 1,7 s nach dem Laden lag `abbruch.bin` mit 1 072 MB ohne Abschlussmarke in OPFS: Der Worker der alten Seite hat nach dem Auslösen des Neuladens noch fast 1 GB geschrieben. Löschen scheiterte sofort mit `NoModificationAllowedError` und gelang 1,2 s später. Das deckt sich mit der Beobachtung vom PC. Für die Umsetzung heißt das: Halbe Dateien erkennt man an der fehlenden Abschlussmarke, und das Aufräumen beim Start muss das Löschen wiederholen, statt beim ersten Fehler aufzugeben.
- **Web Locks und `BroadcastChannel` (Punkt 5):** zwischen Chrome-Tab und installierter App auf dem Handy geprüft. Hält der Tab die Sperre, bekommt die App sie mit `ifAvailable` nicht und sieht sie in `locks.query()` als gehalten. Nach der Freigabe bekommt die App sie sofort. Eine Nachricht der App kam im Tab an, obwohl der Tab im Hintergrund lag. Zwei Fenster am PC hat `31-ios-ersatztests.md` in Chromium geprüft.

### Offen

- Ein echtes Video von rund 500 MB: schreiben, abspielen, springen. Die Testvideos sind höchstens 4,7 MB groß, die 500 MB waren künstliche Daten.
- App wirklich schließen und neu öffnen, oder sie während des Schreibens wegwischen. Geprüft ist nur das Neuladen der Seite.
- „Speicher voll“ auf einem Gerät, dessen Grenze sich gefahrlos erreichen lässt.
- Windows mit Chrome und Edge, iPhone in der Schlussrunde.

Nichts davon kippt den OPFS-Weg aus `09-speichermodell.md`.

**2026-12-16, Befunde am Windows-PC.** Windows 11, Chrome 158.0.8127.108 und Edge 159.0.4402.55, je mit sichtbarem Fenster und frischem Profil, gesteuert über Playwright (`ersatztest.mjs` mit `KANAL=chrome` oder `KANAL=msedge`, `SICHTBAR=1`). Die Probeseite lief lokal unter `http://localhost:8787`. Die Abläufe liegen unter `../prototype/geraetetest/ergebnisse/chrome-sichtbar-ablauf.txt` und `msedge-sichtbar-ablauf.txt`. Beide Browser verhielten sich gleich.

- **Schreiben (Punkt 1):** 100 MB künstliche Daten über `createSyncAccessHandle()` im Worker in rund 0,2 s (Chrome 490 MB/s, Edge 555 MB/s), Größe stimmt. Der JS-Heap wuchs dabei nicht.
- **Abspielen aus `getFile()` (Punkt 2):** Ein Testvideo (H.264, 1280 × 720, 3,4 MB) aus OPFS zeigte nach dem Sprung sofort ein Bild.
- **Speicher voll (Punkt 3):** Füllen bis 1 024 MB lief fehlerfrei in rund 2 s. Mit einer über das DevTools-Protokoll auf 200 MB gesetzten Grenze kam nach 176 MB `QuotaExceededError` („No space available for this operation“) aus `write()` des Handles, die angefangene Datei ließ sich danach löschen. `estimate()` zeigte die künstliche Grenze nicht an, `quota` blieb bei Verbrauch plus 10 240 MB.
- **Abbruch mitten im Schreiben (Punkt 4):** Nach dem Neuladen lag `abbruch.bin` mit 168 MB ohne Abschlussmarke in OPFS. Löschen direkt nach dem Laden scheiterte wie am Handy mit `NoModificationAllowedError`, 3 s später ging es.
- **Web Locks und `BroadcastChannel` (Punkt 5):** zwischen zwei Fenstern desselben Profils wie erwartet. Das zweite Fenster bekam die Sperre nicht, nach der Freigabe schon. Nachrichten kamen im anderen Fenster an.

Nicht geprüft: 500 MB am Stück (der Lauf schrieb 100 MB und füllte bis 1 024 MB) und ein echtes Video dieser Größe.

### Offen (ersetzt die Liste oben)

- Ein echtes Video von rund 500 MB: schreiben, abspielen, springen, an Handy und PC.
- ~~App am Handy wirklich schließen und neu öffnen, oder sie während des Schreibens beenden.~~ Erledigt, siehe den Kommentar „Hartes Beenden am Android-Handy“ unten.
- „Speicher voll“ an einer echten Grenze. Am PC ist nur die künstliche Grenze geprüft.
- iPhone in Runde A.

Nichts davon kippt den OPFS-Weg aus `09-speichermodell.md`. Für die Umsetzung gilt an Handy und PC: Eine halbe Datei lässt sich direkt nach dem Start noch nicht löschen, das Aufräumen muss den Fehler abfangen und es kurz darauf noch einmal versuchen.

**2026-12-16, Hartes Beenden am Android-Handy.** Samsung Galaxy S21 FE, Android 16, Chrome 158, installierte Probeseite auf der Testinstanz. Beendet wurde über `adb shell am force-stop` für Chrome und die installierte App, danach lief kein Chrome-Prozess mehr. Gelesen wurde über das DevTools-Protokoll.

- **Schließen und neu öffnen:** Nach dem Neustart waren alle Marken in IndexedDB, `localStorage`, OPFS und Cache Storage noch da, `persisted()` blieb `true`, der Service Worker steuerte die Seite. Das Video in OPFS (4,4 MB, mit Abschlussmarke) zeigte über `getFile()` nach dem Sprung ein Bild.
- **Beenden während des Schreibens:** Der Worker schrieb 2 000 MB künstliche Daten, bei gemeldeten 288 MB wurde beendet. Beim Neustart lag `abbruch.bin` mit 561 MB ohne Abschlussmarke in OPFS. Sie ließ sich knapp 4 s nach dem Seitenstart beim ersten Versuch löschen, ohne `NoModificationAllowedError`. Der Fehler trat bisher nur nach einem Neuladen der Seite auf, bei dem der alte Worker die Datei offenbar noch kurz hält.
- **Nebenbefund:** Direkt nach dem Löschen nannte `estimate()` unter `usage` keine Dateien in OPFS mehr, obwohl das Video von 4,4 MB noch dort lag. `usage` hinkt also kurz nach, die App rechnet ohnehin mit eigenen Byte-Zahlen (`09-speichermodell.md`).

Für die Umsetzung: Die Abschlussmarke trägt als Erkennung einer halben Datei auch nach einem harten Ende. Das Aufräumen beim Start fängt den Löschfehler ab und versucht es noch einmal.

2026-12-17: Runde A, Windows: Chrome 158 und Edge 159, Abbruch per Neuladen auf der Testinstanz. Direkt nach dem Neuladen lag `abbruch.bin` halb in OPFS (Chrome 1592 MB, Edge 1504 MB) ohne Abschlussmarke und `removeEntry` scheiterte mit `NoModificationAllowedError`. Der alte Worker schrieb nach dem Neuladen aber weiter, bis 2000 MB erreicht und die Abschlussmarke gesetzt war, sodass „Halbe löschen“ 4 s später nichts mehr fand. Ein Neuladen ist deshalb kein sauberer Abbruch: Für eine echte halbe Datei braucht es das harte Beenden des Browsers (Prozess beenden), und die App darf sich nicht darauf verlassen, dass ein Worker nach dem Neuladen sofort stoppt.

2026-12-17: Runde A, iPhone (Kurzlauf, Ticket 85): iOS 26, Safari 26.6.1, im Safari-Tab und in der Web-App vom Home-Bildschirm. In beiden Modi schreibt `createSyncAccessHandle()` im Worker 500 MB in rund 1 s nach OPFS (488 und 517 MB/s), die Größe stimmt, `usage` folgt dem Geschriebenen (515,5 MB), das Löschen gelingt. Das Testvideo spielt aus OPFS über `getFile()`, das Standbild gelingt. `persist()` antwortet im Tab `false`, in der Web-App `true`, wie in `02-speichergrenzen.md` erwartet. Die Annahme, die das Speichermodell kippen könnte, hält damit; die Tickets 09 und 47 werden nicht wieder geöffnet. Abbruch, halbe Datei und voller Speicher am iPhone prüft Runde B. Beleg: `runde-a/pruefblatt-iphone.md`, `runde-a/iphone-belege/`.

2026-12-20: Runde A, Windows, Nachtrag (Prüfblatt-Zeile echtes Video): Edge 159, Playwright, sichtbares Fenster, Probeseite unter `localhost:8787` (die Testinstanz liefert die Probeseite nicht mehr aus). Echte Drohnenaufnahme, HEVC Main 10, 3840x2160, 59,94 fps, 469 MB: nach OPFS in 0,52 s und 1,75 s ohne Fehler, Größe stimmt, nach Neuladen Abschlussmarke da und `getFile()` bis readyState 4. Abspielen 10 s mit 5 von 598 Bildern verworfen (erster Lauf 0), Sprung zur Mitte 68 ms, Einzelbildschritt über gemessene Bilddauer 150 von 150 Treffern, JS-Heap unter 9 MB. Damit ist der PC-Teil von „echtes Video von 500 MB“ auf der Probeseite erledigt; der Ablauf in der App (Runde B) und das Handy bleiben offen. Nebenbefund Probeseite: Vor der Messung der Bilddauer schreitet „Bild vor“ mit 1/30 s und überspringt bei 60 fps jedes zweite Bild. Beleg: `runde-a/windows-belege/msedge-echtes-video-ablauf.txt`.

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

OPFS trägt das Video. Schreiben über `createSyncAccessHandle()` im Worker gelingt auf Android, unter Windows in Chrome und Edge und am iPhone im Tab und in der Web-App (500 MB in rund 1 s), das Abspielen über `getFile()` ebenso. Nach hartem Beenden am Android-Handy sind alle Daten da. Bekannte Grenze: Nach einem Neuladen schreibt der alte Worker weiter, und eine halbe Datei lässt sich direkt danach nicht löschen. Task 11 versucht das Löschen erneut, und was der Report nicht verweist, ist Rest für das Aufräumen (Spec 4.9).

Offen und in `runde-a/fuer-das-dauerhafte-pruefblatt.md` für Runde B: echtes Video von 500 MB an Handy und PC, Speicher voll an echter Grenze, Abbruch und halbe Datei am iPhone, der Mac.
