# Speichergrenzen: Kontingent, Löschregeln und geteilter Speicher

Befunde zum Ticket [02-speichergrenzen](../issues/02-speichergrenzen.md). Stand der Recherche: 15.12.2026. Jede Aussage nennt ihre Quelle und eine Sicherheit:

- **belegt:** steht so in einer Erstquelle (WebKit, Chromium, MDN, Spezifikation, Browser-Kompatibilitätsdaten).
- **wahrscheinlich:** folgt aus Erstquellen, ohne dass eine sie für genau diesen Fall ausspricht, oder stützt sich auf Fehlerberichte und Feldtests Dritter.
- **nicht belegt:** keine Erstquelle gefunden.

Viele Erstquellen sind älter als die heute aktuellen Fassungen (iOS 26, Safari 26, Chrome ab 140). Wo das Verhalten sich seither geändert haben könnte, steht es dabei.

## Übersicht

| Umfeld | Kontingent je Adresse | Löschregel | `persist()` | Geteilter Speicher |
|---|---|---|---|---|
| iOS Safari, Tab | bis etwa 60 % der Gerätekapazität, alle Adressen zusammen bis 80 % (ab iOS 17) | Sieben-Tage-Regel ohne Nutzerinteraktion gilt; dazu LRU-Verdrängung bei Speicherdruck | Heuristik ohne Nachfrage; laut WebKit zählt u. a., ob die Seite als Web-App läuft; im Tab vermutlich oft abgelehnt (nicht belegt) | eigener Speicher des Safari-Profils, nicht mit Home-Bildschirm-Apps geteilt |
| iOS Chrome, Tab | wie Safari (Browser-App mit Standardbrowser-Berechtigung, WebKit) | Tracking-Schutz ist in allen WKWebView-Apps seit iOS 14 an; dass die Sieben-Tage-Regel genauso greift, ist wahrscheinlich, nicht ausdrücklich belegt | wie Safari, nicht eigens belegt | eigener Speicher von Chrome, nicht mit Safari und nicht mit Home-Bildschirm-Apps geteilt (wahrscheinlich) |
| iOS, Web-App auf dem Home-Bildschirm (aus Safari oder aus Chrome) | wie Browser-App, etwa 60 % | von der Sieben-Tage-Regel ausgenommen; eigene Zählung der Nutzungstage; LRU bei Speicherdruck bleibt möglich | Heuristik bevorzugt laut WebKit gerade diesen Fall | eigener, isolierter Speicher je installierter App; nur Cookies werden beim Hinzufügen einmal kopiert (ab iOS 17.2) |
| Android Chrome (Tab und installiert) | bis 60 % der Gerätekapazität, alles zusammen bis 80 % | keine Frist; LRU-Verdrängung bei Speicherdruck für nicht persistente Adressen | ohne Nachfrage, gewährt nach Engagement, Installation, Lesezeichen oder Benachrichtigungsrecht | Tab und installierte App nutzen denselben Speicher der Adresse (wahrscheinlich, siehe Frage 3) |
| PC Chrome und Edge (Windows) | bis 60 % der Datenträgergröße, alles zusammen bis 80 % | keine Frist; LRU bei Speicherdruck; „Daten beim Schließen löschen“ und Inkognito/InPrivate löschen | wie Android Chrome; Edge als Chromium-Browser vermutlich gleich (nicht eigens belegt) | Tab und installierte App teilen den Speicher (wahrscheinlich) |

## Frage 1: Kontingent und Verhalten beim Überschreiten

**Safari und WebKit ab iOS 17, iPadOS 17, macOS 14 (Safari 17.0).** Eine Browser-App bekommt je Adresse bis zu 60 % der gesamten Speicherkapazität, alle Adressen zusammen bis zu 80 %. Andere Apps mit eingebetteten Webansichten bekommen 15 % bzw. 20 %. Web-Apps auf dem Home-Bildschirm oder im Dock haben dieselben Kontingente wie eine Browser-App. Eingebettete fremde Frames bekommen ein Zehntel. Sicherheit: belegt. Quelle: WebKit-Blog „Updates to Storage Policy“, 10.08.2023, https://webkit.org/blog/14403/updates-to-storage-policy/ ; bestätigt durch MDN „Storage quotas and eviction criteria“, Stand 05.01.2026, https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria

Laut MDN gilt die 60-%-Grenze für Safari „und andere Apps mit Standardbrowser-Berechtigung“, also auch für Chrome auf iOS. Sicherheit: belegt (MDN), von WebKit nur allgemein als „browser app“ formuliert.

Beim Überschreiten des Kontingents einer Adresse scheitert der Schreibvorgang mit `QuotaExceededError`. Safari 17 fragt nicht mehr nach mehr Platz. Wird das Gesamtkontingent erreicht, verdrängt WebKit Daten anderer Adressen. Sicherheit: belegt. Quelle: WebKit-Blog 14403 (2023).

Ältere Angaben (etwa 1 GB je Adresse, danach Nachfrage in Schritten von 200 MB) betreffen Safari vor Version 17. Die Seite „Storage for the web“ auf web.dev nennt diese Werte noch, obwohl sie 2024 überarbeitet wurde. Für iOS 17 und neuer sind sie überholt. Quelle: https://web.dev/articles/storage-for-the-web ; MDN (s. o.) bestätigt, dass die 1-GB-Grenze mit Nachfrage zu früheren Fassungen gehört.

Das Kontingent ist eine Obergrenze, keine Zusage. WebKit kann den Wert nach bisheriger Nutzung und Besuchshäufigkeit verändern. Sicherheit: belegt. Quelle: WebKit-Blog 14403.

Im EU-Raum dürfen ab iOS 17.4 andere Browser-Engines eigene Regeln anwenden. Sicherheit: belegt (MDN). Ob Chrome auf iOS das heute irgendwo tut: nicht belegt; die Recherche hat keine Quelle gefunden, dass Chrome auf iOS mit eigener Engine ausgeliefert wird.

**Chrome und Edge (Chromium), Android und Windows.** Je Adresse bis zu 60 % der Datenträgergröße, sowohl im Modus „best-effort“ als auch „persistent“. Der Browser selbst belegt höchstens 80 %. Sicherheit: belegt. Quellen: MDN (s. o.); web.dev „Storage for the web“ (Überarbeitung 2024). Edge nennt MDN als Chromium-Browser in derselben Zeile; eine eigene Edge-Quelle fand sich nicht.

Im Inkognito-Modus sinkt das Kontingent auf etwa 5 % der Datenträgergröße, und mit der Einstellung „Cookies und Websitedaten beim Schließen aller Fenster löschen“ auf etwa 300 MB. Sicherheit: belegt für Chrome, Stand 2024. Quelle: web.dev „Storage for the web“. Für Edge InPrivate: nicht belegt.

Beim Überschreiten bricht eine IndexedDB-Transaktion mit `QuotaExceededError` ab, die Cache API lehnt mit `QuotaExceededError` ab, OPFS ebenso. Chromium fragt nicht nach. Sicherheit: belegt. Quellen: web.dev „Storage for the web“; MDN (s. o.).

**Stilles Scheitern** ist in den Erstquellen nicht als reguläres Verhalten beschrieben. Bekannte Ausnahmen sind Fehlerberichte in WebKit (siehe Frage 4: `close()` eines Schreibstroms meldet Erfolg trotz verkürzter Datei, Blob-Fehler „Error preparing Blob/File“). Sicherheit: wahrscheinlich, gestützt auf Fehlerberichte und Erfahrungen Dritter.

## Frage 2: Wann der Browser von selbst löscht

### Safaris Sieben-Tage-Regel

Seit iOS und iPadOS 13.4 und Safari 13.1 (März 2020) löscht Safari allen skriptgeschriebenen Speicher einer Seite (IndexedDB, LocalStorage, SessionStorage, Media Keys, Service-Worker-Registrierungen und deren Cache), wenn sie an sieben Tagen der Safari-Nutzung keine Nutzerinteraktion hatte. Gezählt werden Tage, an denen Safari benutzt wird, nicht Kalendertage. Als Interaktion zählen Klick, Tippen oder Tastatureingabe, Scrollen nicht. Sicherheit: belegt. Quellen: WebKit-Blog „Full Third-Party Cookie Blocking and More“, 24.03.2020, https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ ; WebKit „Tracking Prevention in WebKit“ (ohne Datum), https://webkit.org/tracking-prevention/

Die Regel gilt laut WebKit-Dokumentation allgemein, nicht nur für als Tracker eingestufte Domains. Sicherheit: belegt (tracking-prevention-Seite). MDN beschreibt sie als „proactive eviction“ bei eingeschaltetem Schutz vor websiteübergreifendem Tracking (Standard).

**Für wen sie nicht gilt:** Die Erstpartei-Domain einer Web-App auf dem Home-Bildschirm ist ausgenommen. Solche Apps führen eine eigene Zählung der Nutzungstage. WebKit erwartet dort keine Löschung und nennt eine solche „einen ernsten Fehler“. Sicherheit: belegt. Quellen: WebKit-Blog 10218 (2020), webkit.org/tracking-prevention/.

**Chrome auf iOS:** Seit iOS 14 ist Intelligent Tracking Prevention in allen WKWebView-Apps standardmäßig an. Quelle: WebKit-Blog „App-Bound Domains“, 2020, https://webkit.org/blog/10882/app-bound-domains/ . Dass damit auch die Sieben-Tage-Regel für den Chrome-Tab gilt und wie Chrome die Tage zählt, steht in keiner Erstquelle. Sicherheit: wahrscheinlich.

**Schützt `persist()` im Safari-Tab vor der Sieben-Tage-Regel?** WebKit sagt nur, dass eine Adresse im persistenten Modus von der Verdrängung ausgenommen werden „kann“. Ob das die Sieben-Tage-Regel einschließt: nicht belegt.

### Verdrängung bei knappem Speicher

Alle Browser verdrängen bei Speicherdruck Adressen im Modus „best-effort“ nach dem Prinzip „am längsten nicht benutzt zuerst“ (LRU), und zwar immer alle Daten einer Adresse zugleich (IndexedDB, Cache, OPFS). Persistente Adressen bleiben verschont. Sicherheit: belegt. Quellen: MDN (s. o.); WebKit-Blog 14403 (WebKit: Löschung je Adresse, LRU nach letzter Interaktion oder letztem Speichervorgang); WHATWG Storage Standard, Stand 19.10.2026, https://storage.spec.whatwg.org/ (Abschnitt „Storage pressure“: zuerst best-effort, persistente nur bei anhaltendem Druck und dann mit Hinweis an den Nutzer).

Eine Adresse mit gerade geöffneter Seite kann laut WebKit von der Verdrängung ausgenommen sein. Sicherheit: belegt (WebKit-Blog 14403).

### Privater Modus

Daten aus privaten Fenstern werden mit dem Ende der Sitzung gelöscht, und die Kontingente können abweichen. Sicherheit: belegt (MDN). `persist()` liefert in privaten Fenstern immer `false`. Sicherheit: wahrscheinlich (nur Sekundärquellen gefunden).

Im privaten Modus von Safari lehnt IndexedDB Blobs ab („private mode does not have support for IndexedDB blobs“). Das schrieb ein Meldender 2019 in WebKit-Fehler 198278 (iOS 12), ohne Bestätigung durch WebKit; derselbe Fehler trat laut Kommentar in Fehler 188438 noch 2021 unter iOS 14.7.1 im privaten Modus auf, und Erfahrungsberichte aus 2026 melden ihn weiterhin. Quellen: https://bugs.webkit.org/show_bug.cgi?id=198278 , https://bugs.webkit.org/show_bug.cgi?id=188438 . Sicherheit: wahrscheinlich, für iOS 26 nicht belegt.

### Was `persist()` bewirkt und wann es gewährt wird

Die Spezifikation kennt zwei Modi je Speicherbereich: „best-effort“ (Standard) und „persistent“. `persist()` bittet um die Berechtigung „persistent-storage“; wird sie gewährt, ist der Speicher nur noch durch den Nutzer löschbar (oder bei anhaltendem Druck mit Hinweis). Der Browser entscheidet selbst. Sicherheit: belegt. Quelle: WHATWG Storage Standard (19.10.2026).

- **Chrome und Chromium-Browser:** keine Nachfrage. Gewährt wird, wenn die Seite als wichtig gilt: hohes Engagement, installiert oder als Lesezeichen gespeichert, Benachrichtigungsrecht erteilt. Sonst still abgelehnt; ein erneuter Aufruf wird nach denselben Kriterien geprüft. Sicherheit: belegt. Quelle: web.dev „Persistent storage“ (ohne Datum), https://web.dev/articles/persistent-storage . Hinweis: Die Seite trägt kein Datum; dass die Kriterien unverändert gelten, ist wahrscheinlich, aber nicht für Chrome 2026 bestätigt. Edge: nicht eigens belegt.
- **Safari (ab 15.2 vorhanden, Speicherpolitik ab 17):** keine Nachfrage, Entscheidung nach Heuristik, etwa ob die Seite als Home-Bildschirm-Web-App geöffnet ist. Sicherheit: belegt. Quelle: WebKit-Blog 14403. Weitere Kriterien sind nicht dokumentiert. Dass ein Safari-Tab beim ersten Besuch meist `false` bekommt, berichten nur Sekundärquellen: nicht belegt.
- **Firefox** (kein Zielgerät, zum Vergleich): fragt den Nutzer. Quelle: MDN.

Unterstützung laut MDN-Kompatibilitätsdaten (`@mdn/browser-compat-data`, Stand 15.12.2026, https://github.com/mdn/browser-compat-data): `persist()` Chrome 55, Safari und Safari iOS 15.2.

## Frage 3: Teilen sich Safari-Tab und installierte Web-App den Speicher?

**Nein.** Eine Web-App auf dem Home-Bildschirm hat auf iOS eigenen, isolierten Speicher. Ein WebKit-Entwickler schrieb 2022 in Fehler 181849: Home-Bildschirm-Apps werden „als isolierte Einheiten ohne geteilten Zustand mit dem Browser“ angelegt, und das sei so gewollt. Der Fehler ist offen, aber seit 2022 unverändert. Sicherheit: belegt. Quelle: https://bugs.webkit.org/show_bug.cgi?id=181849 (Kommentar vom 01.02.2022).

Seit iOS und iPadOS 17.2 kopiert iOS beim Hinzufügen einmalig die Cookies, und zwar ausdrücklich auch, wenn der Nutzer in Safari View Controller „oder einem anderen Browser“ auf „Zum Home-Bildschirm“ tippt. „No other kind of local storage is copied over“, danach werden keine Websitedaten mehr geteilt. IndexedDB, Cache API, Service Worker und OPFS werden also nicht übernommen. Sicherheit: belegt. Quellen: WebKit-Blog „WebKit Features in Safari 17.2“, 11.12.2023, https://webkit.org/blog/14787/ ; WebKit-Blog „News from WWDC23“ (2023), https://webkit.org/blog/14205/news-from-wwdc23-webkit-features-in-safari-17-beta/ . Dass Service-Worker-Registrierung und Cache nicht übernommen werden, folgt daraus; eigens genannt sind sie nicht. Sicherheit: wahrscheinlich.

Die Richtung gilt in beide Richtungen: Was im Tab gespeichert wurde, sieht die App nicht, und was in der App gespeichert wird, sieht der Tab nicht. Ein Feldtest eines Drittanbieters unter iOS 18.6.2 bestätigt das für localStorage und IndexedDB. Quelle (Wegweiser): https://openpwa.net/reference/storage/home-screen-storage-isolation/ (Stand 20.10.2026). Sicherheit: belegt durch WebKit-Aussage, im Detail durch Feldtest gestützt.

**Installation aus Chrome auf iOS.** Seit iOS und iPadOS 16.4 dürfen Browser mit Standardbrowser-Berechtigung „Zum Home-Bildschirm“ anbieten; dabei reichen sie eine WKWebView an das System weiter. Quelle: WebKit-Blog „Web Push for Web Apps on iOS and iPadOS“, 16.02.2023, https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ . Die so erzeugte Web-App öffnet „wie jede andere App“, nicht im Browser. Die Cookie-Kopie aus Chrome gilt ab 17.2 (s. o.). Daraus folgt: Auch die aus Chrome installierte Web-App ist eine System-Web-App mit eigenem Speicher, getrennt von Chrome und von Safari. Sicherheit: wahrscheinlich. Keine Erstquelle sagt ausdrücklich, dass eine aus Chrome angelegte Web-App denselben Speichercontainer wie eine aus Safari angelegte nutzt oder nicht.

**Mehrere Installationen derselben Adresse.** Seit iOS 16.4 identifiziert iOS eine Web-App über Manifest-ID und Namen und erlaubt mehrere Installationen derselben Seite (WebKit-Blog 13878). Der Feldtest auf openpwa.net fand je Installation eine eigene Cookie-Ablage. Dass jede Installation auch eigene IndexedDB hat: wahrscheinlich, nicht durch Erstquelle belegt.

**Ab iOS 26** öffnet jede Seite, die zum Home-Bildschirm hinzugefügt wird, standardmäßig als Web-App, auch ohne Manifest; der Nutzer kann „Als Web-App öffnen“ abschalten und bekommt dann ein Lesezeichen für den Standardbrowser. Quellen: WebKit-Blog „News from WWDC25“, 09.06.2025, https://webkit.org/blog/16993/news-from-wwdc25-web-technology-coming-this-fall-in-safari-26-beta/ ; „WebKit Features in Safari 26.0“, 15.09.2025, https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ . Sicherheit: belegt. Ein so angelegtes Lesezeichen öffnet im Browser und nutzt dann dessen Speicher. Sicherheit: wahrscheinlich.

**Was beim Löschen des Symbols mit den Daten geschieht:** nicht belegt.

**Android und PC:** Keine Erstquelle beschreibt für Chrome oder Edge einen getrennten Speicher der installierten App; Speicher gehört dort der Adresse (Origin), und MDN beschreibt Kontingent und Löschung je Adresse ohne Unterschied zwischen Tab und App. Sicherheit: wahrscheinlich, dass Tab und installierte App denselben Speicher teilen.

## Frage 4: Blob in IndexedDB gegen Origin Private File System

### Unterstützung (MDN-Kompatibilitätsdaten, Stand 15.12.2026)

| Funktion | Chrome | Chrome Android | Edge | Safari / Safari iOS |
|---|---|---|---|---|
| `navigator.storage.getDirectory()` (OPFS) | 86 | 109 | wie Chrome | 15.2 |
| `createSyncAccessHandle()` (nur im Worker) | 102 | 109 | wie Chrome | 15.2 |
| `createWritable()` / `FileSystemWritableFileStream` | 86 | 109 | wie Chrome | 26 |
| `navigator.storage.estimate()` | 61 | 61 | wie Chrome | 17 |

Quelle: https://github.com/mdn/browser-compat-data (Dateien `api/FileSystemFileHandle.json`, `api/FileSystemWritableFileStream.json`, `api/StorageManager.json`). Safari 26 führt laut WebKit den „File System WritableStream API“ ein (WebKit-Blog 17333, 15.09.2025). Sicherheit: belegt.

Damit kann Safari vor Version 26 (also unter iOS 18 und älter) in OPFS nur über `createSyncAccessHandle()` in einem Web Worker schreiben. Sicherheit: belegt (aus den Kompatibilitätsdaten).

OPFS unterliegt demselben Kontingent und denselben Löschregeln wie IndexedDB; das Löschen der Websitedaten löscht auch OPFS. Quelle: MDN „Origin private file system“, Stand 14.07.2025, https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system . Sicherheit: belegt. Ob die Sieben-Tage-Regel auch OPFS erfasst, nennt die WebKit-Liste (Stand 2020) nicht, weil es OPFS damals nicht gab; da WebKit je Adresse alles zusammen löscht, ist es wahrscheinlich.

### Bekannte Fehler in WebKit

- **„Error preparing Blob/File data to be stored in object store“ (Fehler 188438).** 2018 unter iOS 11.4 gemeldet und mit WebKit r238283 (November 2018) behoben; Ursache war ein Sandbox-Zugriff auf temporäre Dateien. Der Fehler kehrte als Regression in einer Beta von iOS 14.5 kurz zurück und wird seither weiter gemeldet: im Januar 2026 unter iOS 18.7, im Juli 2026 unter iOS 26.5.2. WebKit hat zu den neuen Meldungen keine Ursache genannt. Quelle: https://bugs.webkit.org/show_bug.cgi?id=188438 . Sicherheit: belegt, dass gemeldet wird; Häufigkeit und Auslöser nicht belegt. Eine Ausweichlösung aus Projekten Dritter ist das Speichern als ArrayBuffer-Stücke (z. B. 8 MB) statt als ein Blob; das ist nicht durch WebKit empfohlen.
- **Blob im privaten Modus abgelehnt** (Fehler 198278, siehe Frage 2). Sicherheit: wahrscheinlich.
- **Wiedergabe eines Videos aus Blob-URL auf iOS (Fehler 232076).** Ab iOS 15 sandte WebKit bei `blob:`-Adressen keinen Range-Header und lud den ganzen Blob; laut WebKit über Fehler 232195 entschärft (Februar 2022), Probleme beim Springen wurden an Fehler 238170 weitergegeben. Der Fehler ist als behoben markiert, eine konkrete iOS-Version für die Behebung nennt der Verlauf nicht. Quelle: https://bugs.webkit.org/show_bug.cgi?id=232076 . Sicherheit: belegt für iOS 15; ob große Video-Blobs unter iOS 26 flüssig springen, nicht belegt.
- **`createWritable` in Safari 26.** Berichte aus Projekten Dritter (2026) sagen: WebKit legt beim Schreiben eine vollständige Kopie der Datei an, die gegen das Kontingent zählt (eine große Datei braucht beim Ersetzen etwa das Doppelte), Kopien bleiben im temporären Ordner liegen, und `close()` kann bei fast vollem Gerät Erfolg melden, obwohl die Datei verkürzt ist. Quellen (Wegweiser, keine Erstquellen): https://github.com/drualcman/BlazorBasics.Opfs , https://github.com/kamiru-art/mxm_video_converter/pull/27 . Ein passender Eintrag in der WebKit-Fehlerdatenbank wurde nicht gefunden. Sicherheit: nicht belegt (nur Berichte Dritter).
- **Speicherdruck beim Schreiben großer Blobs** (Absturz der Seite bei sehr großen Dateien): nur in Diskussionen Dritter beschrieben, etwa https://github.com/GoogleChrome/workbox/issues/3004 . Sicherheit: nicht belegt.
- **Belegung in IndexedDB wächst und wird nicht freigegeben (Fehler 178204):** in der Suche aufgetaucht, nicht im Detail geprüft. Sicherheit: nicht belegt.

### Chromium

Für Chrome und Edge fanden sich keine Fehler, die IndexedDB-Blobs oder OPFS bei Dateien dieser Größe grundsätzlich in Frage stellen. Ein Chromium-Fehler (2026) betrifft nur Storage Buckets mit eigenem Kontingent: `FileSystemSyncAccessHandle.write()` überschreitet dort das Bucket-Kontingent, `createWritable()` lehnt korrekt ab. Quelle: https://issuetracker.google.com/issues/578118307 (nicht im Detail geprüft). Sicherheit: wahrscheinlich.

## Frage 5: Wie verlässlich ist `navigator.storage.estimate()`?

**Spezifikation:** `usage` ist eine grobe, implementierungsabhängige Zahl, die wegen Deduplizierung und Kompression „kein exakter Betrag sein kann“. `quota` ist eine vorsichtige Schätzung und darf nicht vom gerade freien Platz abhängen, weil das Fingerprinting erlaubt. Quelle: WHATWG Storage Standard, Stand 19.10.2026. Sicherheit: belegt.

**Chrome und Chromium ab Version 133:** `estimate().quota` meldet für Seiten ohne unbegrenzte Speicherberechtigung `usage + 10 GiB`, in normalen und Inkognito-Fenstern gleich, um die Erkennung des Inkognito-Modus zu erschweren. Das tatsächlich durchgesetzte Kontingent bleibt unverändert. Quelle: blink-dev, „Web-Facing Change PSA: Predictable reported storage quota“, 06.12. und 12.12.2024, https://www.mail-archive.com/blink-dev@chromium.org/msg12243.html . Sicherheit: belegt für Chrome; für Edge wahrscheinlich, weil es denselben Chromium-Code nutzt, aber nicht eigens belegt. Ältere Angaben („Chrome meldet immer 60 % der Datenträgergröße“, web.dev) sind damit überholt.

**Freier Gerätespeicher** lässt sich aus `quota` deshalb in keinem Browser ablesen. MDN weist darauf hin, dass eine Adresse ihr gemeldetes Kontingent unter Umständen nicht erreicht. Quelle: MDN (s. o.). Sicherheit: belegt.

**`usage` in Chromium** zählt IndexedDB, Cache API und OPFS. Fremde (opake) Antworten im Cache werden aufgebläht gezählt; das betrifft eine App nur, wenn sie Antworten fremder Adressen speichert. Quellen: web.dev „Storage for the web“; MDN. Sicherheit: belegt. `usageDetails` (Aufteilung nach Speicherart) gibt es nur in Chromium. Quelle: MDN-Kompatibilitätsdaten.

**Safari:** `estimate()` ab Safari 17. `quota` ist das Kontingent der Adresse und kann sich nach bisheriger Nutzung und Besuchshäufigkeit ändern, ausdrücklich auch, um Fingerprinting zu erschweren. Quelle: WebKit-Blog 14403 (2023). Sicherheit: belegt. Ob Safari `usage` rundet oder künstlich verändert: nicht belegt. In der WebKit-Fehlerdatenbank fand sich kein Eintrag zu ungenauen Werten.

**Folgerung für eine Anzeige:** `usage` taugt als ungefähre Angabe des eigenen Verbrauchs. Eine eigene Summe der gespeicherten Dateigrößen ist genauer; das ist eine Folgerung, kein Quellenbefund.

## Was das für die Entscheidung heißt

- **Installieren vor dem ersten Report ist auf iOS keine Kosmetik.** Ein Report, der im Safari-Tab (oder Chrome-Tab) angelegt wurde, ist nach dem Hinzufügen zum Home-Bildschirm in der App nicht sichtbar, und umgekehrt. Nur Cookies wandern einmalig mit. Wer im Tab beginnt und später installiert, steht in der App vor einer leeren Liste. Die Entscheidung muss festlegen, ob die App auf iOS erst nach der Installation Reports anlegt, ob sie den Wechsel per Export und Import begleitet, oder ob beides geht und der Hinweis den Unterschied erklärt.
- **Im iOS-Tab droht die Sieben-Tage-Regel.** Ein Lehrer, der Safari täglich nutzt, die App aber eine Woche nicht anfasst, verliert im Tab alle Reports samt Videos. Die installierte Web-App ist davon ausgenommen. Das spricht dafür, den Tab auf iOS höchstens als Vorschau zu behandeln; ob und wie, ist zu entscheiden.
- **`persist()` hilft auf Android und am PC, auf iOS vor allem in der installierten App.** Chrome gewährt es ohne Nachfrage nach Installation oder Lesezeichen. Safari entscheidet undokumentiert; die Web-App auf dem Home-Bildschirm gilt als günstiger Fall. Der Aufruf kostet nichts; offen ist, wann die App ihn stellt und ob sie das Ergebnis anzeigt.
- **Platz ist nicht der Engpass, Verlässlichkeit schon.** 60 % der Gerätekapazität je Adresse reichen auf allen Zielgeräten für mehrere Videos von 500 MB. Die Risiken liegen bei Löschung und bei Schreibfehlern großer Dateien. Jeder Schreibvorgang braucht eine sichtbare Fehlerbehandlung für `QuotaExceededError` und für sonstige Fehler; ein stilles Scheitern muss ausgeschlossen werden, etwa durch Rücklesen der Größe.
- **Speicherform für Videos:** IndexedDB mit Blob läuft überall, hat aber in WebKit eine lange Fehlergeschichte, die bis iOS 26 gemeldet wird; Stückelung in ArrayBuffer ist ein verbreiteter Ausweg. OPFS mit `createWritable()` gibt es in Safari erst ab 26 und mit Berichten über doppelte Belegung; der Schreibweg über `createSyncAccessHandle()` im Worker reicht bis Safari 15.2 zurück. Welche Mindestversion die App für iOS verlangt, beeinflusst diese Wahl.
- **Die Speicheranzeige sollte den eigenen Verbrauch zeigen, nicht den freien Platz.** `estimate().quota` ist in Chrome ab 133 ein Kunstwert (`usage + 10 GiB`), in Safari variabel. `usage` ist brauchbar als Näherung; eine eigene Summe der Dateigrößen ist genauer.
- **Vor der Festlegung lohnt ein Gerätetest** der Punkte, die hier nur „wahrscheinlich“ oder „nicht belegt“ sind: Speicher der aus Chrome installierten Web-App, Verhalten beim Löschen des Symbols, Speichern eines Videos von 500 MB als Blob unter iOS 26, `persist()` im Safari-Tab und in der Web-App.
