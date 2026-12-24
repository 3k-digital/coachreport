# Womit lässt sich iOS ohne iPhone nachbilden?

Type: task
Mode: AFK (Einrichten unter Windows macht die Session, den iOS-Simulator bedient Kilian, sobald ein Mac verfügbar ist)
Status: resolved
Assignee: —
Blocked by: —
Part of: ../map.md

## Question

Für Tests stehen laufend nur ein Android-Handy und ein Windows-PC zur Verfügung. iPhone und Mac kommen erst für eine Schlussrunde dazu (entschieden in „Welche Geräte- und Browserversionen trägt die erste Fassung mindestens?“, `21-mindestfassungen.md`). Bis dahin soll so viel iOS wie möglich nachgebildet werden.

- Playwright mit WebKit unter Windows einrichten (kostenlos, lokal) und mit der Probeseite unter `.scratch/erste-fassung/prototype/geraetetest/` durchprobieren.
- Welche Punkte der Listen „Am Gerät zu prüfen“ in `research/02-speichergrenzen.md`, `03-dateien-teilen-und-laden.md`, `04-videoformate.md` und `05-ios-installation.md` lassen sich damit prüfen, etwa ob es OPFS, `createSyncAccessHandle()`, `requestVideoFrameCallback` und Blob in IndexedDB gibt? Welche nicht?
- Wie weit weicht WebKit unter Windows von Safari auf iOS ab (Version der Engine, Codecs, fehlende Systemteile wie Home-Bildschirm und Teilen-Menü)?
- Sobald ein Mac verfügbar ist: Was zeigt der iOS-Simulator aus Xcode zusätzlich, etwa „Zum Home-Bildschirm“, getrennten Speicher von Tab und Web-App, das Teilen-Menü? Dass der Simulator das kann, ist bisher nicht belegt.

Die Antwort hält je Punkt fest: nachbildbar mit welchem Werkzeug, oder nur am echten Gerät prüfbar. Ein Cloud-Gerätelabor mit echten iPhones ist vorerst nicht vorgesehen.

## Answer

Bearbeitet am 2026-12-16 unter Windows 11 mit Playwright 1.66.0. Geprüft wurde die Probeseite `prototype/geraetetest/` mit Playwright-WebKit (Build „WebKit 27.2“, Playwright-Revision 2405) und zum Vergleich mit Playwright-Chromium 160.0.8195.19, beide ohne Fenster (headless). WebKit lief dreimal: mit flüchtigem Kontext (Standard von Playwright), mit dauerhaftem Profil und mit der iPhone-Emulation von Playwright („iPhone 17“). Die vollständigen Ausgaben stehen unter `prototype/geraetetest/ergebnisse/` (`chromium-ablauf.txt`, `webkit-ablauf.txt`, `webkit-dauerhaft-ablauf.txt`, `webkit-iphone-ablauf.txt`, dazu je ein Text-Export der Seite). Wie man die Läufe wiederholt, steht in `prototype/geraetetest/README.md`.

### Kurzfassung

Playwright-WebKit unter Windows bildet iOS für dieses Projekt kaum nach. Es ist ein anderer Port derselben Engine: Videos laufen über Media Foundation von Windows statt über die Medienschicht von Apple, `createSyncAccessHandle()` in OPFS scheitert, `requestVideoFrameCallback`, `navigator.share`, `navigator.standalone` und `mediaCapabilities` fehlen, und Videos aus `blob:`-Adressen spielen gar nicht. Genau daran hängen aber das Speichermodell (09), der Videoweg (11), der PDF-Weg (24), die Report-Datei (10) und die Installation (12). Nachbilden lässt sich nur, was nicht an Medien, OPFS-Schreiben, Teilen oder Home-Bildschirm hängt: Service Worker und Offline-Neuladen, IndexedDB für Text und Blobs, Web Locks, `BroadcastChannel`, Downloads mit Dateinamen und die Erkennung am User-Agent mit vorgegebenen Zeichenketten. Für die Schlussrunde ersetzt es kein Gerät. Was der iOS-Simulator zusätzlich zeigt, klärt `56-ios-simulator-pruefen.md`.

Der Chromium-Lauf ist für iOS ohne Aussage, prüft aber die Probeseite selbst und liefert Vergleichswerte für Android und PC (siehe unten).

### Wie weit WebKit unter Windows von Safari auf iOS abweicht

| Bereich | Gemessen in Playwright-WebKit unter Windows | Safari auf iOS laut Quelle | Folge |
|---|---|---|---|
| Engine und Version | User-Agent `Macintosh; Intel Mac OS X 10_15_7 … Version/27.2 Safari/605.1.15`, `navigator.platform` „Win32“. Playwright baut WebKit aus dem aktuellen Hauptzweig und mit eigenen Patches (Quelle 1). | Die Mindestfassung ist iOS 17 (`21-mindestfassungen.md`). | Der Stand ist neuer als jedes unterstützte iOS und nicht Safari. Ältere iOS-Fassungen lassen sich damit nicht nachbilden. |
| Medienschicht | `canPlayType` sagt „probably“ zu HEVC, Dolby Vision, VP9, AV1 und Matroska. VP9 in WebM lädt trotzdem nicht (kein `loadedmetadata` nach 10 s). Die Camcorder-Datei `.mts` spielt, obwohl `canPlayType("video/mp2t")` leer ist. HEVC spielt auf diesem PC. | WebKit unter Windows nutzt Media Foundation (`OptionsWin.cmake`: `USE_MEDIA_FOUNDATION` folgt `ENABLE_VIDEO`, `ENABLE_MEDIA_SOURCE` ist aus; Quelle 2). Playwright schreibt selbst, dass die Codecs zwischen Linux, macOS und Windows „substantially“ abweichen und man für Video WebKit auf dem Mac nehmen soll (Quelle 1). | Codec-Ergebnisse sagen nur etwas über die Codecs dieses Windows-Rechners, nichts über iOS. Ob HEVC hier über die HEVC-Erweiterung aus dem Store läuft, ist unbelegt. |
| Video aus `blob:` | Video aus IndexedDB, aus OPFS und aus dem Dateiwähler: jeweils `MediaError 4`. Dieselbe Datei über `http://` spielt. | Ein Projekt Dritter berichtet dasselbe für Playwright 1.64.1 unter Windows 11 (Quelle 3, keine Herstellerquelle). | Alle Wege, über die die App Videos zeigt, sind in WebKit unter Windows nicht prüfbar. |
| Drehung | Das Hochkant-Video mit Drehangabe 90° meldet 1280x720, das Standbild ist quer. Chromium dreht richtig (720x1280, Standbild 540x960). | nicht nachgeschlagen | Drehung von Standbildern ist hier nicht prüfbar. |
| Bildgrößen | Der sichtbare Player meldet bei allen Videos `videoWidth` 768x432, bei VP9 864x432. Die Ursache ist ungeklärt. | – | `videoWidth` taugt in WebKit unter Windows nicht als Messwert. |
| `requestVideoFrameCallback` | fehlt | seit Safari 15.4, auf iOS gleich (Quelle 4) | Der Einzelbildschritt aus 11 lässt sich nicht nachbilden. Die Probeseite weicht dort auf einen Pixelvergleich aus. |
| OPFS | Flüchtiger Kontext: schon `getDirectory().entries()` scheitert mit `UnknownError`. Dauerhaftes Profil: Dateien anlegen, auflisten und löschen geht, `createSyncAccessHandle()` scheitert im Worker mit `NotSupportedError: Backend does not support this operation`. | `createSyncAccessHandle` und `getFile` seit Safari 15.2, `createWritable` seit 26, auf iOS gleich (Quelle 5). | Das Speichermodell aus 09 ist hier nicht prüfbar. |
| IndexedDB mit Blob | Flüchtiger Kontext: Speichern eines Blobs scheitert mit `Error: null`. Dauerhaftes Profil: Ein Blob mit 504 MB wird gespeichert und ist nach dem Neuladen am Anfang und am Ende lesbar. | Die WebKit-Fehlergeschichte mit Blob in IndexedDB betrifft iOS (`02-speichergrenzen.md`). | Ein Hinweis, kein Beleg: Ob der Fehler „Error preparing Blob/File“ unter iOS auftritt, entscheidet das Gerät. |
| Speicherangaben | `quota` steht fest bei 1000 MB. `usage` wächst nach 504 MB in IndexedDB um 0 MB. `persist()` liefert `false`. | Bis etwa 60 % des Geräts (`02-speichergrenzen.md`). | Kontingent, `estimate()` und `persist()` sind hier nicht übertragbar. |
| Teilen und Dateien | `navigator.share` und `canShare` fehlen. `showSaveFilePicker` und `launchQueue` fehlen (fehlen auch in Safari). | `share` seit Safari 12.1, `canShare` seit 14, auf iOS gleich (Quelle 6). | Alle Teilen-Punkte bleiben am Gerät. |
| Weitere Schnittstellen | `mediaCapabilities`, `VideoDecoder`, `MediaRecorder` und `OffscreenCanvas` fehlen. | `mediaCapabilities.decodingInfo` seit Safari 13 (Quelle 7). Die übrigen drei wurden nicht nachgeschlagen. | `decodingInfo` aus der Videoprüfung lässt sich nicht nachbilden. |
| Installation | `display-mode` ist immer „browser“, `navigator.standalone` fehlt, kein `beforeinstallprompt`, kein `navigator.install`. Es gibt keinen Home-Bildschirm, kein Teilen-Menü und keine App „Dateien“. | – | Alle Installationspunkte bleiben am Gerät. |
| Berührung | Auch mit iPhone-Emulation bleibt `maxTouchPoints` 0. Der emulierte User-Agent widerspricht sich (`iPhone OS 18_7` mit `Version/27.2`). | – | Die iPad-Erkennung über Berührungspunkte aus 12 lässt sich nicht nachbilden. Mit vorgegebenem User-Agent lässt sich nur die Zeichenkettenlogik testen. |
| Was übereinstimmt | Service Worker mit Cache Storage, Neuladen ohne Netz aus dem Vorrat, `navigator.onLine` wird `false`, Web Locks, `BroadcastChannel`, IndexedDB, `localStorage`, `clipboard.writeText`, Downloads mit dem verlangten Dateinamen, jsPDF. | `serviceWorker` seit Safari 11.1, `storage` seit 15.2 (Quelle 6). | Diese Logik lässt sich als Rauchtest mit WebKit laufen lassen. |

### Je Punkt der Listen „Am Gerät zu prüfen“

„Nachbildbar“ heißt: Playwright-WebKit unter Windows beantwortet die Frage für iOS. „Teilweise“ heißt: ein Teil der Logik lässt sich prüfen, die Aussage für iOS aber nicht. „Nur Gerät“ heißt: nur am echten Gerät (oder vielleicht im Simulator, siehe Ticket 56).

#### Speicher (`02-speichergrenzen.md`)

Das Research hat keine eigene Liste „Am Gerät zu prüfen“. Die Punkte stehen in seinem Schlussabschnitt und als Listen in `22-geraetetest.md` und `32-geraetetest-ios.md`. Geprüft wurden diese.

1. **Android, `estimate()` vor und nach dem Speichern eines Videos:** nur Gerät (Android). Chromium am PC: Für 3,4 MB in IndexedDB und 100 MB in OPFS wächst `usage` genau um die Dateigröße. Für einen Blob mit 504 MB in IndexedDB wächst `usage` direkt danach nur um 5 MB, obwohl der Blob nach dem Neuladen vollständig lesbar ist. Auch Zufallsdaten änderten daran nichts.
2. **Android, Tab und installierte App, gleicher Speicher:** nur Gerät. Playwright kann nicht installieren: `navigator.install()` ist in Chromium 160 vorhanden, antwortet ohne Fenster aber nicht (30 s Wartezeit).
3. **Android, `persist()` im Tab und installiert:** nur Gerät. Chromium ohne Fenster liefert `false`.
4. **iPhone, Web-App aus Chrome mit eigenem Speicher:** nur Gerät. Kein Home-Bildschirm.
5. **iPhone, Symbol löschen und neu hinzufügen:** nur Gerät.
6. **iPhone, 500 MB als Blob in IndexedDB, Neustart, Abspielen und Springen, dazu gestückelt und über OPFS:** teilweise. Speichern und Lesen über einen Neustart geht mit dauerhaftem Profil (504 MB, ohne Fehler), aber Abspielen scheitert an der `blob:`-Adresse, und OPFS-Schreiben scheitert an `createSyncAccessHandle()`. Für iOS ohne Aussage.
7. **iPhone, `persist()` in Safari-Tab, Chrome-Tab und Web-App:** nur Gerät.
8. **iPhone, `estimate()` gegen Dateigröße:** nur Gerät. WebKit unter Windows zählt den Blob gar nicht und meldet ein festes Kontingent von 1000 MB.

Aus `47-opfs-video-pruefen.md`, weil es dieselbe Speicherfrage ist:

- **500 MB über `createSyncAccessHandle()` schreiben:** nur Gerät. Chromium: 100 MB in 158 ms, Größe stimmt, kein Anstieg des JS-Heaps.
- **Abspielen aus `getFile()`, springen, Einzelbild:** nur Gerät. In Chromium geht es (Bildprobe auf der OPFS-Datei: Bild da).
- **Speicher voll:** nur Gerät. Chromium mit per DevTools-Protokoll auf 200 MB gesetztem Kontingent: `QuotaExceededError` kam verlässlich, aber erst nach 176 MB gezähltem Schreiben, und die Datei war danach 189 MB groß, also mit einem Teilstück. Ohne Vorgabe liefen 1024 MB durch.
- **Abbruch mitten im Schreiben:** nur Gerät. Chromium: Nach dem Neuladen lag eine halbe Datei von 183 MB ohne Abschlussmarke da. Direkt nach dem Laden scheiterte das Löschen mit `NoModificationAllowedError`, drei Sekunden später ging es.
- **Web Locks und `BroadcastChannel` zwischen zwei Fenstern:** nachbildbar. Beide Engines: Das zweite Fenster bekommt die Sperre nicht und nach der Freigabe schon, Nachrichten kommen im anderen Fenster an.

#### Dateien (`03-dateien-teilen-und-laden.md`)

1. **Installierte Web-App, PDF per `<a download>`:** nur Gerät. WebKit unter Windows löst den Download aus, der Dateiname bleibt `Report-Test-2026-12-16.pdf`, die Prüfsumme stimmt. Die Sackgasse aus WebKit-Fehler 290847 betrifft die installierte Web-App auf iOS und ist hier nicht darstellbar.
2. **Dasselbe mit `navigator.share({ files })`:** nur Gerät. `share` fehlt.
3. **`share()` mit `test.coachreport` und `test.json`:** nur Gerät.
4. **`<a download="test.coachreport">` mit Typ `application/json`:** nur Gerät. WebKit unter Windows hängt keine Endung an (vorgeschlagener Name `test.coachreport`), für iOS und die App „Dateien“ ohne Aussage.
5. **Dateiwähler mit vier `accept`-Varianten:** nur Gerät. Playwright setzt Dateien am Dialog vorbei, ausgegraute Einträge sind nicht sichtbar, und den `file.type` vergibt dabei Playwright, nicht der Browser.
6. **Chrome auf iOS, Download:** nur Gerät.
7. **Chrome auf Android, `share()` mit JSON und eigener Endung:** nur Gerät (Android). Chromium am PC ohne Fenster hat kein `navigator.share`.
8. **Laufzeit von jsPDF für einen vollen Report:** nur Gerät. Am PC zum Vergleich: 17 Seiten mit 34 JPEG-Standbildern (5,8 MB) in 39 bis 43 ms (Chromium) und 19 bis 26 ms (WebKit). Schnellere Engines am PC sagen nichts über ein älteres iPhone.
9. **Dateien-App, ZIP antippen:** nur Gerät.
10. **Windows, `file_handlers`, Doppelklick:** nur von Hand am PC, nicht mit WebKit. Chromium ohne Fenster kann nicht installieren. `10-export-und-import.md` hat `file_handlers` inzwischen verworfen.

Zusatzpunkte aus `23-geraetetest-dateien.md` zur Report-Datei: Erzeugen und Wiedereinlesen lassen sich in beiden Engines prüfen. Die Datei `Report-Test-2026-12-16.coachreport.txt` mit 34 Standbildern wog 7,7 MB (Chromium) und 7,8 MB (WebKit). Gebaut war sie in 54 ms (Chromium) und 528 ms (WebKit). Nach Download und Dateiwähler kam sie bytegleich an (gleiche SHA-256) und ließ sich als JSON lesen. Teilen, Messenger und die Frist der Nutzergeste am Handy: nur Gerät.

#### Video (`04-videoformate.md`)

1. **Windows, Chrome und Edge, HEVC mit und ohne Erweiterung:** nur Gerät (PC, von Hand in Chrome und Edge). Playwright-Chromium hat kein HEVC: `canPlayType` ist leer, das Video lädt mit Ton, `readyState` 4, kein Fehler, aber `videoWidth` 0 und kein Bild. Das ist genau der Fall „nur Ton“. Die Bildprobe der Seite erkennt ihn.
2. **`canPlayType`, `decodingInfo` und Bildprobe gegen die Wiedergabe:** teilweise, nur für die Probeseite selbst. In WebKit unter Windows widersprechen sich `canPlayType` und Wiedergabe in beide Richtungen (VP9 „probably“, lädt nicht; `.mts` leer, spielt), `decodingInfo` fehlt. Chromium bestätigt den Befund aus `04-videoformate.md`, Abschnitt 1.2: `canPlayType("video/quicktime")` ist leer, die MOV-Datei spielt.
3. **Standbild von iPhone-HDR:** nur Gerät.
4. **Standbild von Hochkant-Videos:** nur Gerät. WebKit unter Windows ignoriert die Drehangabe, Chromium dreht richtig.
5. **Bild nach `seeked` gegen Bild nach `requestVideoFrameCallback`:** nur Gerät. In WebKit fehlt `requestVideoFrameCallback`. Chromium: in allen geprüften Videos gleich.
6. **Einzelbildschritt bei 30, 60 und wechselnder Bildrate:** nur Gerät. Chromium: 30 und 60 Bilder je Sekunde treffen in 149 bis 150 von 150 Schritten ein neues Bild. Bei wechselnder Bildrate (30, 24, 30) gab es einen übersprungenen Schritt am Übergang 30 nach 24 und zwei Wiederholungen am Übergang 24 nach 30. In WebKit nur Ersatzmessung über Pixelvergleich.
7. **iOS-Safari, erstes Standbild ohne `play()`:** nur Gerät. WebKit unter Windows zeichnet aus einem frisch geladenen Video auch nach dem Sprung kein Bild, aus dem sichtbaren Player schon. Für iOS ohne Aussage.
8. **Umpacken von `.mts`:** entfällt, Umwandeln und Umpacken stehen seit `11-video-am-pc.md` außerhalb der Karte. Die Probeseite enthält die Probe deshalb nicht.
9. **Arbeitsspeicher beim Laden von 500 MB am Handy:** nur Gerät. `performance.memory` gibt es nur in Chromium.

#### Installation (`05-ios-installation.md`)

1. **Safari, Seitenmenü und Teilen-Blatt:** nur Gerät.
2. **Chrome auf iOS, Beschriftung und Schalter:** nur Gerät.
3. **Firefox und Edge auf iOS:** nur Gerät.
4. **Messenger, In-App-Browser und User-Agent:** nur Gerät. Erkennungslogik mit bekannten User-Agent-Zeichenketten lässt sich über die Playwright-Option `userAgent` prüfen, die Zeichenketten selbst liefert nur das Gerät.
5. **`display-mode` und `navigator.standalone` in der Web-App:** nur Gerät. WebKit unter Windows meldet nur „browser“ und kennt `navigator.standalone` nicht.
6. **iPad, User-Agent und Erkennung:** nur Gerät. Die Emulation setzt `maxTouchPoints` nicht.
7. **Chrome auf iOS, Offline-Vorrat nach sieben Tagen:** nur Gerät.
8. **Web-App entfernen und neu hinzufügen:** nur Gerät.
9. **Safari-Websitedaten löschen:** nur Gerät.
10. **Nach einem iOS-Update:** nur Gerät.
11. **Offline-Start der Web-App:** teilweise. Der Service Worker liefert die Seite in beiden Engines nach dem Trennen des Netzes aus dem Vorrat, und die Zeile „Offline bereit“ ließe sich so prüfen. Der Start einer installierten Web-App im Flugmodus bleibt am Gerät.

### Was Playwright-WebKit unter Windows trotzdem taugt

Als schneller Rauchtest für die spätere App, nicht als Ersatz für das Gerät: Service Worker und Offline-Neuladen, Aufbau und Prüfung der Report-Datei beim Import, IndexedDB-Datensätze, Web Locks mit zwei Fenstern, `BroadcastChannel`, Dateinamen von Downloads und die Auswahl der Installationsschritte nach vorgegebenem User-Agent. Videos müssen dafür über `http://` kommen, nicht aus dem Speicher der App. Der Kontext muss dauerhaft sein, sonst scheitern OPFS und Blob in IndexedDB schon vorher.

### Was das für andere Tickets heißt

Keine Annahme aus `09-speichermodell.md`, `10-export-und-import.md`, `11-video-am-pc.md`, `12-installation-und-offline.md` oder `24-pdf-weg.md` kippt durch diese Läufe, weil keiner der Läufe ein Zielgerät ist. Drei Beobachtungen aus Chromium schärfen die Umsetzung von 09:

- Eine halbe Videodatei ließ sich direkt nach dem Neuladen nicht löschen (`NoModificationAllowedError`), drei Sekunden später schon. Das Aufräumen beim Start braucht einen späteren zweiten Versuch.
- Bei vollem Speicher kam `QuotaExceededError` verlässlich, die Datei war danach aber größer als die gezählten Bytes. Nach dem Fehler muss die Datei gelöscht werden, nicht nur der Zähler stimmen.
- `estimate()` zeigte einen frisch gespeicherten Blob mit 504 MB nicht. Das stützt die Speicheranzeige mit eigenen Byte-Zahlen.

Für 11 bestätigt Chromium, dass die Bildprobe den Fall „nur Ton“ erkennt (dort ohne Fehler und mit `readyState` 4) und dass der gemessene Schritt bei fester Bildrate jedes Bild trifft. Für 10 ein Hinweis ohne Widerspruch: Mit verrauschten Platzhalterbildern wog die Report-Datei mit 34 Standbildern 7,7 MB statt „höchstens rund 7 MB“. Wie groß echte Standbilder werden, zeigt erst die Umsetzung.

### Folgeticket

Den iOS-Simulator aus Xcode prüft `56-ios-simulator-pruefen.md`, sobald ein Mac verfügbar ist. Ein Cloud-Gerätelabor bleibt außen vor.

### Quellen

1. Playwright, „Browsers“, Abschnitt WebKit, abgerufen am 2026-12-16: https://playwright.dev/docs/browsers
2. WebKit, `Source/cmake/OptionsWin.cmake`, Hauptzweig, abgerufen am 2026-12-16: https://github.com/WebKit/WebKit/blob/main/Source/cmake/OptionsWin.cmake
3. haudiobe/mpeg-webtracks-demo, Pull Request 11 (Projekt Dritter, Bericht zu `blob:`-Medien in WebKit unter Windows): https://github.com/haudiobe/mpeg-webtracks-demo/pull/11
4. MDN-Kompatibilitätsdaten, `api/HTMLVideoElement.json`, `requestVideoFrameCallback`: https://github.com/mdn/browser-compat-data/blob/main/api/HTMLVideoElement.json
5. MDN-Kompatibilitätsdaten, `api/FileSystemFileHandle.json`: https://github.com/mdn/browser-compat-data/blob/main/api/FileSystemFileHandle.json
6. MDN-Kompatibilitätsdaten, `api/Navigator.json` (`share`, `canShare`, `serviceWorker`, `storage`): https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json
7. MDN-Kompatibilitätsdaten, `api/MediaCapabilities.json`: https://github.com/mdn/browser-compat-data/blob/main/api/MediaCapabilities.json

Unbelegt bleiben: ob WebKit unter Windows HEVC über die Store-Erweiterung abspielt, warum der Player 768x432 meldet, und ob `VideoDecoder`, `MediaRecorder` und `OffscreenCanvas` in Safari auf iOS 17 vorhanden sind (nicht nachgeschlagen, für die erste Fassung nicht gebraucht).
