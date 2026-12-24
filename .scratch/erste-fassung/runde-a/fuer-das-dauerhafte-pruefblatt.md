# Punkte für das dauerhafte Prüfblatt

Diese Punkte aus den Listen „Offen“ und den Prüfpunkten der Geräte-Tickets zeigt erst die fertige App oder ein Entwurf der Oberfläche, nicht die Probeseite. Sie stehen deshalb in keinem Blatt der Runde A und kommen als Zeilen in `docs/pruefblatt.md` (Spec 17.3, Ticket 67). Das Ticket der letzten Spalte führt den Befund zurück.

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android und iPhone, Tab und Web-App: bei offener Tastatur das Eingabefeld antippen. | Video und Eingabefeld bleiben zugleich sichtbar. | | 18 |
| Android und iPhone: die Zeitleiste mit dem Finger ziehen. | Die Seite rollt nicht, der Browser löst keine Wischgeste aus. | | 18 |
| Android: Videoleiste bei 320 px Breite ansehen. | Sie passt in eine Zeile. | | 18 |
| Android und iPhone, Tab und Web-App: Handy quer halten. | Der Hinweis der App erscheint (Entscheidung in Ticket 51). | | 51 |
| Android und iPhone: Handy quer halten, `pointer: coarse` und die Ausrichtung des Bildschirms ablesen, im Tab und in der Web-App. | Das Handy meldet `pointer: coarse` und im Querformat die Ausrichtung „quer“. Die Probeseite zeigt beides nicht, nur die Fenstergröße. | | 51 |
| Android und iPhone: im Hochformat die Tastatur öffnen und die gemeldete Ausrichtung ablesen. | Die offene Tastatur ändert die gemeldete Ausrichtung nicht. | | 51 |
| Windows und Mac: Dateien aus dem Dateimanager auf die Übersicht ziehen, auch eine Mischung aus Video und anderen Dateien. | Der Browser nennt beim Ziehen Art und Anzahl der Dateien, die App weist Unpassendes ab. | | 19 |
| Android, iPhone, Windows: Testinstanz und echte Instanz nebeneinander installieren. | Beide lassen sich nebeneinander installieren und teilen keinen Speicher. | | 50 |
| Android, iPhone: Testinstanz neben dem echten Symbol auf dem Startbildschirm, auch vor dunklem Hintergrundbild und in der dunklen und getönten Darstellung von iOS. | Das Symbol der Testinstanz (Spur-C auf Tinte) fällt als das andere auf; das Favicon unterscheidet sich im hellen und im dunklen Schema. | | 50, 60 |
| Android, iPhone, Windows: beide Instanzen auf Startbildschirm oder Startmenü ansehen. | Sie unterscheiden sich durch Name und Symbol, auch wenn iOS den Namen kürzt. | | 50, 60 |
| Android und iPhone: Statusleiste und Startbild der Testinstanz ansehen, nachdem die Manifestfarben der Testinstanz eingebaut sind. | Farbe und Lesbarkeit stimmen mit Ticket 61 überein. | | 61 |
| iPhone, nachrangig: Web-App mit einem Passwort vor der Adresse (Basic Auth) öffnen. | Notieren, ob sie damit zurechtkommt; die Entscheidung hängt nicht daran. | | 50 |

## Aus Runde A verschoben (Ticket 85)

Diese Zeilen standen in den Prüfblättern für iPhone und Mac. Seit Ticket 85 fährt Runde A auf diesen Geräten nur noch den Kurzlauf; was Augen, Hände oder ein Urteil braucht, prüft Kilian in Runde B mit einem geliehenen iPhone und dem Mac. Die Zeilen stehen unverändert da, auch die, die der Kurzlauf mit abdeckt, damit nichts verloren geht. Die Spalte „Ergebnis“ ist leer.

### iPhone

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Safari-Tab, WLAN aus, nur Mobilnetz: Adresse der Testinstanz öffnen. | Die Seite lädt per HTTPS ohne Passwort und ohne Netzsperre. | | 32, 50 |
| Safari-Tab: Karte „Gerät, Browser, Anzeige-Modus“ lesen. | `display-mode` ist „browser“, `navigator.standalone` ist `false`, der User-Agent enthält weder `CriOS` noch `FxiOS` noch `EdgiOS`. | | 32, 12 |
| Safari-Tab: Karte „Vorhandene Schnittstellen“ lesen, vor allem OPFS, `createSyncAccessHandle` im Worker, `requestVideoFrameCallback`, `navigator.share`. | Alle für die Speicher- und Videoschicht nötigen Schnittstellen sind vorhanden. Fehlt eine, steht sie im Notizfeld. | | 32, 47 |
| Safari-Tab und Web-App, App mit Testvideo: pausiert ein Einzelbild vor, dann innerhalb desselben Bildes springen (Zeitleiste minimal verschieben), ein Standbild nehmen, gleich danach ein zweites. | Beide Standbilder entstehen sofort und zeigen das Bild auf dem Schirm; keines bleibt rund 1,5 s aus. Bleibt eines aus, meldet Safari nach dem Sprung kein neues Bild, und die Markierung „veraltet“ in `src/lib/video/frame.ts` bleibt hängen (Review von Task 15). | | 26 |
| Safari-Tab: Karte „Service Worker und Offline-Vorrat“ lesen. | Der Service Worker ist aktiv und steuert die Seite nach dem Neuladen. | | 32, 12 |
| Safari-Tab: Karten „estimate()“, „persisted()“ und „persist() anfragen“ nacheinander. | Werte im Notizfeld festhalten. Erwartet ist, dass `usage` später dem Geschriebenen folgt; `quota` wird nicht als freier Platz gedeutet. | | 32, 02 |
| Safari-Tab: „Speicher-Marke setzen“ drücken. | Die Marke wird in IndexedDB, `localStorage`, OPFS und Cache Storage gesetzt. | | 32 |
| Safari, Tab-Leiste: Favicon der Seite ansehen, auch in den Lesezeichen. | Das Favicon ist als „C“ erkennbar. Mit iOS 26 oder neuer kennt Safari SVG-Favicons. | | 32 |
| Safari: Menüweg zum Hinzufügen notieren, bei jedem Tablayout (unten, oben, Seitenmenü), mit der deutschen Beschriftung. | „Zu Home-Bildschirm hinzufügen“ ist erreichbar, der Schalter „Als Web-App öffnen“ erscheint und ist an. Die Sätze der Installationsseite („Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an.“ und „Teilen, bei kompakter Leiste vorher ‚…‘“) passen zum Gezeigten. | | 32, 12 |
| Safari: Seite mit „Als Web-App öffnen“ aus hinzufügen und vom Home-Bildschirm öffnen. | Das Lesezeichen öffnet im Tab, `display-mode` ist „browser“ und `navigator.standalone` ist `false`; die Seite meldet „nicht installiert“. Danach das Symbol wieder entfernen. | | 32, 12 |
| Safari: Seite mit „Als Web-App öffnen“ an hinzufügen und vom Home-Bildschirm öffnen. | Die Web-App startet eigenständig ohne Browserleiste. `display-mode` ist „standalone“ und `navigator.standalone` ist `true`. | | 32, 12 |
| Web-App aus Safari: „Speicher-Marken lesen“. | Die Marke aus dem Safari-Tab ist nicht da: Die Web-App hat eigenen Speicher. | | 32 |
| Web-App aus Safari: Marke setzen, dann im Safari-Tab „Speicher-Marken lesen“. | Die Marke der Web-App ist im Safari-Tab nicht da. | | 32 |
| Web-App aus Safari: Karten „persisted()“ und „persist() anfragen“, dann „estimate()“. | Werte im Notizfeld festhalten, im Vergleich zum Safari-Tab. | | 32, 02 |
| Home-Bildschirm: Spur-C-Symbol der Web-App ansehen, auch bei dunkler, getönter und durchsichtiger Symboldarstellung (iOS 18 oder neuer) und vor dunklem Hintergrundbild. | Das Symbol sitzt wie im Entwurf, mit Kupfer bis in die gerundeten Ecken und ohne fremde Füllfarbe. Die dünnen oberen Enden der beiden Spuren bleiben sichtbar, das Symbol bleibt in allen Darstellungen erkennbar. | | 32, 34, 60 |
| Web-App aus Safari: Statusleiste und Startbild beim Öffnen ansehen. | Notieren, welche Statusleiste erscheint (Farbe und Schrift lesbar) und ob und in welcher Farbe ein Startbild kommt. | | 32, 61 |
| Web-App aus Safari: Gerät quer halten, in der Karte „Gerät, Browser, Anzeige-Modus“ neu lesen. | Die Fensterhöhe liegt unter 500 px. | | 32, 51 |
| Chrome-Tab: Adresse der Testinstanz öffnen, Karte „Gerät, Browser, Anzeige-Modus“ lesen. | Der User-Agent enthält `CriOS`, `display-mode` ist „browser“. | | 32, 12 |
| Chrome-Tab: „Speicher-Marken lesen“, danach Marke setzen. | Der Speicher des Chrome-Tabs ist von dem des Safari-Tabs getrennt: Die Marke aus Safari ist nicht da. | | 32 |
| Chrome-Tab: Karten „persisted()“, „persist() anfragen“ und „estimate()“. | Werte im Notizfeld festhalten. | | 32, 02 |
| Chrome: Menüweg zum Hinzufügen notieren, mit der deutschen Beschriftung. | Erscheint der Schalter „Als Web-App öffnen“, und ist er an? Beschriftung im Notizfeld festhalten. | | 32, 12 |
| Chrome: Seite hinzufügen und vom Home-Bildschirm öffnen. | Die Web-App startet eigenständig, `display-mode` ist „standalone“, `navigator.standalone` ist `true`. | | 32, 12 |
| Web-App aus Chrome: „Speicher-Marken lesen“. | Weder die Marke aus dem Chrome-Tab noch die aus dem Safari-Tab noch die der Web-App aus Safari ist da: eigener Speicher. Marke setzen und die Werte festhalten. | | 32 |
| Web-App aus Chrome: Spur-C-Symbol auf dem Home-Bildschirm ansehen. | Das Symbol sieht aus wie bei der Web-App aus Safari. | | 32, 34 |
| Firefox und Edge für iOS, falls installiert: Menüweg zum Hinzufügen notieren. | Beschriftung und Erreichbarkeit im Notizfeld. Diese Browser sind geduldet, ohne Zusage. Sonst `skipped: nicht installiert`. | | 32, 12 |
| iPad, falls eines zur Hand ist: Karte „Gerät, Browser, Anzeige-Modus“ in Safari und in der hinzugefügten Web-App lesen. | Die Karte erkennt das Gerät als iPad (Mac-User-Agent mit Berührungspunkten) und unterscheidet es vom Mac. Sonst `skipped: kein iPad`. | | 32, 12 |
| Messenger (WhatsApp, Signal, Telegram, Mail): Link zur Testinstanz an sich selbst schicken und darin antippen. | Notieren: Öffnet der Link im Safari View Controller, in einer eigenen Ansicht oder in Safari? Gibt es dort „Zum Home-Bildschirm“? Was steht im User-Agent? | | 32, 12 |
| Im Messenger-Browser: Karte „Adresse kopieren“ drücken. | Die Adresse liegt danach in der Zwischenablage, oder die Karte meldet den Fehler. | | 32, 12 |
| Web-App aus Safari: Karte „Video über createSyncAccessHandle() im Worker nach OPFS schreiben“ mit künstlichen 500 MB. | Das Schreiben endet ohne Fehler, die Größe stimmt, die Abschlussmarke liegt daneben. Zeit und JS-Heap im Notizfeld. | | 47, 32 |
| Web-App aus Safari: ein echtes Video von rund 500 MB (lange 4K-Aufnahme) wählen und nach OPFS schreiben. | Das Schreiben endet ohne Fehler, die Größe stimmt. Zeit und Speicher im Notizfeld. | | 47, 32 |
| Web-App aus Safari: Web-App wegwischen, neu öffnen, „Aus OPFS laden“, abspielen, in die Mitte springen, Einzelbilder schalten. | Das Video aus OPFS spielt flüssig, das Springen und der Einzelbildschritt gehen. | | 47, 32 |
| Web-App aus Safari: ein Video von 500 MB als Blob in IndexedDB speichern, Web-App wegwischen, neu öffnen, „Blob lesen“, abspielen und springen. Dasselbe gestückelt. | Kein „Error preparing Blob/File“; das Video spielt. Tritt der Fehler auf, steht er im Notizfeld. | | 32 |
| Web-App aus Safari: „Schreiben und abbrechen“, die Web-App währenddessen wegwischen, neu öffnen, Karte „OPFS-Inhalt und halbe Dateien“. | Die halbe Datei liegt ohne Abschlussmarke in OPFS. „Halbe löschen“ gelingt, bei einem Fehler direkt nach dem Start nach einigen Sekunden noch einmal. Fehlername im Notizfeld. | | 47 |
| Web-App aus Safari: Karte „Speicher voll: schreiben bis zum Fehler“ mit einer Grenze, die zum freien Platz des Geräts passt. | Das Füllen endet mit `QuotaExceededError`, die Datei ist danach gelöscht, `usage` wieder nahe dem Anfang. Ist der freie Platz zu knapp für eine sichere Grenze, `skipped: Grund`. | | 47 |
| Web-App aus Safari: Karte „Löschen bei vollem Speicher“ mit derselben Grenze. Die Karte legt Video und Report an, füllt IndexedDB und räumt am Ende selbst auf. | Das Füllen endet mit `QuotaExceededError`, jeder der vier Schritte hat ein Ergebnis, und danach ist `usage` wieder nahe dem Anfang. Ob „Video entfernen“ und „Report löschen“ gelingen, steht je Schritt im Ergebnis. Echte Grenze nur, wenn der freie Platz es erlaubt, sonst `skipped: Grund`. | | 79, 09 |
| Karte „Web Locks: Bearbeiten-Sperre“ im Safari-Tab drücken, in die Web-App wechseln, dort die Sperre holen, eine Minute warten, zurück in den Tab wechseln und die Karte noch einmal drücken. | Notieren, ob die Sperre eines Tabs im Hintergrund gehalten wird oder endet, und was `query()` zeigt. Das beantwortet, was mit den Sperren einer eingefrorenen Seite geschieht. | | 70, 47 |
| Echte Videos (ohne Personen im Bild) mit dem iPhone aufnehmen: H.264 („Maximale Kompatibilität“), HEVC, HDR, 4K mit 60 Bildern, je einmal hochkant. Je Datei Gerät, Einstellung, Codec und Größe notieren. | Die Liste mit Gerät, Einstellung, Codec und Größe liegt vor; die Dateien bleiben in einem Ordner außerhalb des Repos. | | 26, 67 |
| Web-App aus Safari: je Datei Karten „Video wählen“, „Bildprobe“ und „Abspielen, Springen, Einzelbild“. | Jede Datei zeigt ein Bild und spielt. Hochkant-Dateien stehen aufrecht. | | 26 |
| Web-App aus Safari: je Datei Karte „Erstes Standbild ohne vorheriges play()“. | Nach einem Sprung steht ein Bild; ohne Sprung bleibt die Fläche leer oder schwarz. Verhalten im Notizfeld. | | 26 |
| Web-App aus Safari: je Datei Karte „Bild nach seeked gegen Bild nach requestVideoFrameCallback“. | Bei jeder Datei die Zahl der Sprünge mit verschiedenem Bild im Notizfeld festhalten. | | 26 |
| Web-App aus Safari: je Datei Karte „Einzelbildschritt über gemessene Bilddauer“, auch bei der Datei mit wechselnder Bildrate. | Bei fester Bildrate trifft fast jeder Schritt ein neues Bild; bei wechselnder Bildrate sind Fehlschritte zu erwarten. Zahlen im Notizfeld. | | 26 |
| Web-App aus Safari: Karte „Standbild vom angezeigten Bild“ bei der Hochkant-Datei. | Das Standbild ist richtig gedreht und hat die richtigen Maße. | | 26 |
| Web-App aus Safari: Karte „Standbild vom angezeigten Bild“ bei der HDR-Datei, Standbild neben dem laufenden Video ansehen. | Mit dem Auge beurteilen, wie stark die Farben abweichen (blasser, zu dunkel, kein Unterschied); im Notizfeld beschreiben. | | 26 |
| Web-App aus Safari: Karte „Arbeitsspeicher beim Laden des Videos“ mit dem Video von 500 MB. | Das Video lädt und spielt, die Seite wird nicht neu geladen. Beobachtung im Notizfeld. | | 26, 47 |
| Web-App aus Safari: Karte „Datei teilen“ mit PDF, dann mit `.coachreport.txt` (7 MB, `text/plain`). | Das Teilen-Menü erscheint mit „In Dateien sichern“; die Web-App kehrt danach normal zurück. Dateiname in „Dateien“ und Ziele des Menüs im Notizfeld. | | 23, 24, 10 |
| Web-App aus Safari: Karte „Datei teilen“ mit `test.json` und mit `test.coachreport` (zuerst als `application/octet-stream`, dann als eigener `application/vnd`-Typ). | Menüziele und Name der gesicherten Datei in „Dateien“ im Notizfeld, hängt iOS eine Endung an? | | 23, 10 |
| Web-App aus Safari: Karte „Datei speichern per `<a download>`“ mit dem PDF. | Es gibt einen Rückweg in die Web-App und keine Sackgasse. Dateiname in „Dateien“ im Notizfeld. | | 23, 24 |
| Web-App aus Safari: „Stattdessen speichern“ nachstellen: Karte „Datei speichern per `<a download>`“ mit der Report-Datei, aus der Web-App heraus, danach zurück. | Das Speichern führt nicht in eine Sackgasse ohne Rückweg (WebKit-Fehler 290847); die Web-App kehrt zurück. Führt es in die Sackgasse, entfällt der Ausweg „Stattdessen speichern“ auf dem iPhone. | | 72, 23 |
| Safari-Tab: Karte „Datei speichern per `<a download>`“ mit `test.coachreport` (Blob als `application/json`) und `test.json`. | Dateiname in „Dateien“ im Notizfeld; hängt iOS `.json` an? | | 23 |
| Safari-Tab und Chrome-Tab: Datei wählen mit den Varianten von `accept` (`.coachreport`, `.coachreport,.json`, `.coachreport,application/octet-stream`, `.txt,text/plain`, ohne `accept`). | Im Notizfeld je Variante: Was ist in „Dateien“ ausgegraut, welchen `type` liefert die Datei? Die Report-Datei mit `.txt,text/plain` ist wählbar und kommt unverändert an. | | 23, 10 |
| Chrome-Tab: Karte „Datei speichern per `<a download>`“ mit einer Datei. | Richtiger Dateiname oder „Document“, Ablageort im Notizfeld. | | 23 |
| Chrome-Tab: Karte „Datei teilen“ mit der Report-Datei. | Notieren, welche Ziele Chrome anbietet, und ob die Typliste von Chromium oder die von WebKit gilt. | | 23 |
| Dateien-App: eine `.zip`-Datei und eine Datei mit eigener Endung antippen. | Notieren, ob die `.zip` sich entpackt und ob die Datei mit eigener Endung heil bleibt. | | 23 |
| Karten „Report-Datei erzeugen“ und „Voll-PDF mit jsPDF erzeugen“ (ohne Teilen), je dreimal. | Beide Zeiten liegen deutlich unter der Frist der Nutzergeste von fünf Sekunden. Zeiten im Notizfeld; bei einem älteren iPhone dort gemessen, sonst `skipped: kein älteres Gerät`. | | 23 |
| Report-Datei (7 MB) mit dem Teilen-Menü über Mail, WhatsApp und Signal an sich selbst schicken, am PC speichern und die Prüfsumme (SHA-256) mit der Seite vergleichen. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Die Datei kommt auf jedem Weg unverändert und bytegleich an. | | 23, 10 |
| Web-App aus Safari: einmal mit Netz öffnen, dann Flugmodus an, Web-App wegwischen, vom Home-Bildschirm öffnen. | Die Web-App startet im Flugmodus mit Service Worker aus dem Vorrat; Marken und Video sind da. | | 32, 12 |
| Web-App aus Chrome: Flugmodus an, Web-App wegwischen, vom Home-Bildschirm öffnen. | Die Web-App startet im Flugmodus mit Service Worker aus dem Vorrat. Danach Flugmodus aus. | | 32, 12 |
| Safari-Websitedaten löschen (Einstellungen › Apps › Safari). Danach Web-App aus Safari öffnen und „Speicher-Marken lesen“. | Notieren, ob die Daten der installierten Web-App erhalten bleiben. | | 32, 05 |
| Symbol der Web-App aus Safari vom Home-Bildschirm entfernen, neu hinzufügen, „Speicher-Marken lesen“. | Notieren, ob die Reports weg sind. Bleiben die Daten erhalten, fällt der Warnsatz neben der Speicheranzeige. | | 32, 12 |
| Home-Bildschirm: Testinstanz neben dem echten Symbol ansehen, sobald es beide gibt. | `skipped: erst mit der App prüfbar`, steht im dauerhaften Prüfblatt. | | 50, 60 |
| Karte „Ergebnisse als Text“ unten, „Kopieren“, Text mit Gerät und Version des Betriebssystems in der ersten Zeile ablegen. | Der Text enthält User-Agent, Anzeige-Modus und Zeit, alle Karten und Notizen. | | 32 |
| Zum Schluss: Websitedaten der Testinstanz löschen (Safari und Chrome), Adresse neu öffnen, Karten „Service Worker und Offline-Vorrat“, „Speicher-Marken lesen“, „estimate()“. | Es ist kein Service Worker und kein Speicher der vorigen Seite übrig, `usage` ist nahe null. | | 50, 32 |

### Mac

Der Kurzlauf am Mac entfiel in Runde A und ist nach Runde B verschoben (Kilian, 2026-12-17). Die Zeilen unten decken alles ab, was er geprüft hätte; Safari am Mac ist bis dahin nur Annahme, gestützt auf den bestandenen Kurzlauf am iPhone mit derselben Engine.

#### Safari auf dem Mac (früher Teil 1)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Safari: Adresse der Testinstanz öffnen, Karte „Gerät, Browser, Anzeige-Modus“ lesen. | Die Seite lädt per HTTPS ohne Passwort. Die Karte erkennt einen Mac, `maxTouchPoints` ist 0, sie meldet kein iPad. | | 32, 12, 50 |
| Karte „Vorhandene Schnittstellen“ lesen. | OPFS, `createSyncAccessHandle` im Worker, `requestVideoFrameCallback`, Web Locks und `BroadcastChannel` sind vorhanden. Fehlendes im Notizfeld. | | 47, 31 |
| Karte „Service Worker und Offline-Vorrat“ lesen, dann die Seite ohne Netz neu laden. | Der Service Worker steuert die Seite, sie lädt ohne Netz. | | 12, 32 |
| Karten „estimate()“, „persisted()“ und „persist() anfragen“. | Werte im Notizfeld; `usage` folgt dem Geschriebenen, `quota` zählt nicht als freier Platz. | | 22, 02 |
| Zum Dock hinzufügen (falls Safari es anbietet), Web-App öffnen, dort „persisted()“ und „persist() anfragen“. | Notieren, ob die Installation `persist()` auf „ja“ setzt, und ob die Web-App den Speicher des Tabs teilt (Marke setzen, lesen). Bietet Safari es nicht an: `skipped: Grund`. | | 09, 22 |
| Karte „Video über createSyncAccessHandle() im Worker nach OPFS schreiben“ mit künstlichen 500 MB. | Ohne Fehler, Größe stimmt, Abschlussmarke da. Zeit und Heap im Notizfeld. | | 47 |
| Ein echtes Video von rund 500 MB wählen, nach OPFS schreiben, Seite neu laden, „Aus OPFS laden“, abspielen, springen, Einzelbilder. | Schreiben ohne Fehler, flüssiges Abspielen, Sprung und Einzelbildschritt gehen. | | 47 |
| Karte „Schreiben und abbrechen“, danach „OPFS-Inhalt und halbe Dateien“ und „Halbe löschen“. | Die halbe Datei liegt ohne Abschlussmarke; Löschen gelingt, bei Fehler direkt nach dem Start nach einigen Sekunden noch einmal. | | 47 |
| Karte „Speicher voll: schreiben bis zum Fehler“ mit einer Grenze passend zum freien Platz. | `QuotaExceededError`, Datei danach gelöscht. Echte Grenze nur, wenn der freie Platz es erlaubt, sonst `skipped: Grund`. | | 47 |
| Karte „Löschen bei vollem Speicher“ mit derselben Grenze. | `QuotaExceededError` beim Füllen, alle vier Schritte mit Ergebnis, danach `usage` nahe dem Anfang. Ob „Video entfernen“ und „Report löschen“ gelingen, steht je Schritt im Ergebnis. | | 79, 09 |
| Zwei Fenster derselben Adresse: Karte „Web Locks: Bearbeiten-Sperre“ im ersten drücken, im zweiten drücken, dann das erste in den Hintergrund legen oder minimieren, eine Minute warten, im zweiten noch einmal drücken. | Das zweite Fenster meldet „belegt“, nach der Freigabe bekommt es die Sperre. Was mit der Sperre eines Fensters im Hintergrund geschieht, im Notizfeld. | | 70, 47 |
| Karte „BroadcastChannel zwischen Fenstern“ in zwei Fenstern. | Nachrichten kommen im anderen Fenster an. | | 47 |
| Echte Videodateien (H.264, HEVC, HDR, 4K60, hochkant) wählen, je Karten „Bildprobe“ und „Abspielen, Springen, Einzelbild“. | Jede Datei zeigt ein Bild und spielt; HEVC spielt in Safari. Hochkant-Dateien stehen aufrecht. | | 26, 11 |
| Je Datei Karten „Erstes Standbild ohne vorheriges play()“ und „Bild nach seeked gegen Bild nach requestVideoFrameCallback“. | Verhalten und Anzahl der Abweichungen im Notizfeld. | | 26 |
| Je Datei Karte „Einzelbildschritt über gemessene Bilddauer“, auch mit wechselnder Bildrate. | Fester Takt trifft fast jedes Bild, wechselnde Bildrate zeigt Fehlschritte. Zahlen im Notizfeld. | | 26 |
| Karte „Standbild vom angezeigten Bild“ bei der Hochkant-Datei und bei der HDR-Datei. | Hochkant: richtig gedreht, richtige Maße. HDR: Abweichung der Farben vom laufenden Video mit dem Auge beschreiben. | | 26 |
| Karte „Arbeitsspeicher beim Laden des Videos“ mit dem Video von 500 MB. | Es lädt und spielt; Speicherverbrauch im Notizfeld. | | 26, 47 |
| Karte „Datei teilen“ mit PDF und `.coachreport.txt`, falls Safari `share()` anbietet. | Notieren, ob das Teilen-Menü erscheint und welche Ziele es bietet. Sonst `skipped: share() fehlt`. | | 23, 24 |
| Karte „Datei speichern per `<a download>`“ mit allen Varianten. | Dateinamen und Ablageort im Notizfeld, hängt Safari Endungen an, fragt es nach? | | 23 |
| Datei wählen mit den Varianten von `accept`. | Im Notizfeld je Variante: Was ist ausgegraut, welchen `type` liefert die Datei? | | 23, 10 |
| Karten „Report-Datei erzeugen“ und „Voll-PDF mit jsPDF erzeugen“. | Beide Zeiten liegen weit unter fünf Sekunden. | | 23 |
| Report-Datei (7 MB) per Mail und Messenger an sich selbst schicken und die Prüfsumme (SHA-256) vergleichen. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Die Datei kommt bytegleich an. | | 23, 10 |
| Favicon im Tab in 16 px ansehen, hell und dunkel. | Das „C“ ist lesbar. | | 22, 34 |
| Karte „Ergebnisse als Text“, „Kopieren“, mit Gerät und Version des Betriebssystems in der ersten Zeile ablegen. | Der Text enthält User-Agent, Anzeige-Modus, Zeit, Karten und Notizen. | | 22 |
| Websitedaten der Testinstanz löschen, Adresse neu öffnen, Karten „Service Worker und Offline-Vorrat“, „Speicher-Marken lesen“, „estimate()“. | Es ist kein Service Worker und kein Speicher der vorigen Seite übrig. | | 50 |

#### iOS-Simulator (früher Teil 2, entfällt; nur wenn Xcode auf dem Mac ist, sonst die ganze Tabelle `skipped: kein Xcode`)

Je Punkt festhalten: geht im Simulator, geht nicht, oder weicht vom echten Gerät erkennbar ab, und ob der Simulator den Punkt für die Schlussrunde ersetzt oder nur vorprüft. Die Probeseite läuft über `http://localhost:8787/` (Start siehe README der Probeseite) oder über die Adresse der Testinstanz.

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Xcode öffnen: welche Versionen von iOS bietet es als Simulator an? | Versionen im Notizfeld; Mindestfassung iOS 17 ist darunter oder nicht. | | 56 |
| Simulator, Safari: Probeseite öffnen. Ist `localhost` des Macs aus dem Simulator erreichbar? | Die Seite lädt, sonst die Testinstanz nehmen. | | 56 |
| Safari im Simulator: „Zu Home-Bildschirm hinzufügen“ mit „Als Web-App öffnen“, Web-App starten. | Sie startet eigenständig; `display-mode` und `navigator.standalone` melden „installiert“. | | 56 |
| Marke im Safari-Tab setzen, in der Web-App „Speicher-Marken lesen“, und umgekehrt. | Der Speicher ist getrennt. | | 56, 32 |
| Symbol vom Home-Bildschirm entfernen, neu hinzufügen, Marken lesen. | Notieren, ob die Marken weg sind. | | 56 |
| Websitedaten von Safari löschen (Einstellungen › Apps › Safari). | Notieren, ob die Daten der Web-App bleiben. | | 56 |
| OPFS: künstliche 500 MB und ein Video nach OPFS schreiben, „Aus OPFS laden“, abspielen, springen, Einzelbild; dazu „Schreiben und abbrechen“ und „Speicher voll“. | Ergebnis je Probe im Notizfeld, Abweichungen vom Mac-Safari. | | 56, 47 |
| Blob mit 500 MB in IndexedDB, Web-App neu starten, lesen. | Kein „Error preparing Blob/File“, oder der Fehler steht im Notizfeld. | | 56, 32 |
| Video: Bildprobe, Standbild ohne `play()`, Einzelbildschritt, Hochkant, HEVC und HDR aus `testvideos/`. | Ergebnis je Datei im Notizfeld. | | 56, 26 |
| Teilen: PDF und `.coachreport.txt` aus Tab und Web-App teilen. | Erscheint „In Dateien sichern“, kehrt die Web-App zurück, wie heißt die Datei in „Dateien“? | | 56, 23 |
| `<a download>` in der Web-App. | Sackgasse wie in WebKit-Fehler 290847 oder Rückweg. | | 56, 72 |
| Datei wählen mit den fünf Varianten von `accept`. | Im Notizfeld, was ausgegraut ist. | | 56, 23 |
| Offline-Start der Web-App, nachdem der Mac das Netz trennt. | Die Web-App startet aus dem Vorrat. | | 56, 12 |
| Chrome für iOS im Simulator installieren versuchen. | Geht es nicht, bleiben die Chrome-Punkte am echten iPhone (`skipped: kein Weg`). | | 56 |

### Android

Verschoben am 2026-12-17 nach dem Lauf per adb (Kilian). Die Spalte „Ergebnis“ ist für Runde B leer; was Runde A dazu gemessen hat, steht in `pruefblatt-android.md` im Verlauf von Git (Commit a1a4013).

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Chrome-Tab, nur Mobilnetz: Adresse der Testinstanz öffnen. | Die Seite lädt per HTTPS ohne Passwort und ohne Netzsperre. |  | 22, 50 |
| Favicon im Tab in 16 px ansehen, im hellen und im dunklen Schema des Browsers. | Das „C“ ist lesbar. |  | 22, 34 |
| Gerät quer halten, in der Karte „Gerät, Browser, Anzeige-Modus“ neu lesen, im Tab und in der installierten Web-App. | Die Fensterhöhe liegt unter 500 px. |  | 22, 51 |
| Symbol der Web-App auf dem Startbildschirm ansehen, mit hellem und dunklem Hintergrundbild. | Das Spur-C sitzt in der Maske des Launchers, die dünnen oberen Enden bleiben sichtbar. |  | 22, 34, 60 |
| Karte „Speicher voll: schreiben bis zum Fehler“ mit einer Grenze, die zum freien Platz passt. | `QuotaExceededError`, Datei danach gelöscht. Chrome meldet `quota` als Verbrauch plus 10 240 MB; eine echte Grenze ist nur erreichbar, wenn der Gerätespeicher fast voll ist. Sonst `skipped: freier Platz zu groß für eine sichere Grenze`. |  | 47, 09 |
| Karte „Löschen bei vollem Speicher“ mit derselben Grenze. | `QuotaExceededError` beim Füllen, alle vier Schritte mit Ergebnis, danach `usage` nahe dem Anfang. Echte Grenze nur, wenn der freie Platz es erlaubt, sonst `skipped: Grund`. |  | 79, 09 |
| Echte Videos aufnehmen oder wählen (Android HEVC, iPhone-Dateien vom anderen Gerät, Actioncam, je auch hochkant), Karten „Bildprobe“ und „Abspielen, Springen, Einzelbild“. | Jede Datei zeigt ein Bild und spielt. Hochkant steht aufrecht. |  | 26, 11 |
| Karte „Standbild vom angezeigten Bild“ bei der HDR-Datei, neben dem laufenden Video ansehen. | Abweichung der Farben mit dem Auge beschreiben. |  | 26 |
| Karte „Einzelbildschritt über gemessene Bilddauer“ bei den echten Dateien. | Fester Takt trifft fast jedes Bild; Zahlen im Notizfeld. |  | 26 |
| Report-Datei per Mail, WhatsApp und Signal an sich selbst schicken, am PC speichern, Prüfsumme (SHA-256) vergleichen. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Die Datei kommt auf jedem Weg bytegleich an. |  | 23, 10 |
| Samsung Internet: Adresse öffnen, Karten „Gerät, Browser, Anzeige-Modus“, „Vorhandene Schnittstellen“, „Service Worker und Offline-Vorrat“. | Browser erkannt, OPFS, Worker und Service Worker vorhanden. |  | 22 |
| Samsung Internet: OPFS schreiben, „Aus OPFS laden“, abspielen, Einzelbildschritt. | Wie in Chrome. |  | 47, 26 |
| Samsung Internet: Karte „Datei teilen“ und „Datei speichern per `<a download>`“ mit der Report-Datei und dem PDF. | Teilen-Menü erscheint, Datei kommt mit richtigem Namen an. |  | 23 |
| Samsung Internet: Karte „Löschen bei vollem Speicher“ mit passender Grenze. | Alle vier Schritte mit Ergebnis; sonst `skipped: Grund`. |  | 79 |
| Teilen-Menü für die Report-Datei und das PDF mit eigenen Augen ansehen, auch unter „Mehr“. | Gmail oder ein anderes Mail-Programm steht als Ziel bereit; in Runde A fand der Agent per Bildschirmstruktur nur WhatsApp und Quick Share. |  | 23, 10 |
| Karte „Video über createSyncAccessHandle() im Worker nach OPFS schreiben“ mit einem echten Video von rund 500 MB, danach Web-App wegwischen und neu öffnen. | Schreiben ohne Fehler, Größe stimmt; nach dem Neustart ist das Video da. |  | 47 |
| „Aus OPFS laden“, abspielen, in die Mitte springen, Einzelbilder schalten. | Das Video spielt flüssig, Sprung und Einzelbildschritt gehen. |  | 47 |
| Karte „Arbeitsspeicher beim Laden des Videos“ mit dem Video von 500 MB. | Es lädt und spielt; Speicherverbrauch im Notizfeld. |  | 26, 47 |

### Windows

Verschoben am 2026-12-17 beim Schließen von Runde A (Kilian). Die Spalte „Ergebnis“ ist für Runde B leer; was Runde A dazu gemessen oder ersatzweise geprüft hat, steht in `pruefblatt-windows.md`.

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Seite als App installieren (Chrome: Menü „Seite als App installieren“, Edge: „App verfügbar“), Web-App öffnen. | Die Web-App startet in eigenem Fenster, `display-mode` ist „standalone“. |  | 22, 12 |
| In der installierten Web-App: „persisted()“ und „persist() anfragen“. | Notieren, ob die Installation `persist()` auf „ja“ setzt. |  | 22, 09 |
| Marke im Tab setzen, in der Web-App „Speicher-Marken lesen“, und umgekehrt. | Notieren, ob Tab und Web-App denselben Speicher teilen. |  | 22, 12 |
| Web-App ohne Netz starten (Netzwerk trennen). | Die Web-App startet aus dem Vorrat. |  | 12, 22 |
| Symbol der Web-App in der Taskleiste und im Startmenü ansehen. | Spur-C-Symbol sieht aus wie im Entwurf. |  | 34 |
| Ein echtes Video von rund 500 MB wählen, nach OPFS schreiben, Seite neu laden, „Aus OPFS laden“, abspielen, springen, Einzelbilder. | Schreiben ohne Fehler, flüssiges Abspielen, Sprung und Einzelbildschritt gehen. |  | 47 |
| Echte Videodateien wählen (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam, je auch hochkant), Karten „Bildprobe“ und „Abspielen, Springen, Einzelbild“. | Jede Datei zeigt ein Bild und spielt, nicht nur Ton. Fehlt der Decoder, im Notizfeld festhalten. Hochkant steht aufrecht. |  | 26, 11 |
| Karte „canPlayType und decodingInfo“ je Datei. | Ergebnis stimmt mit der Wiedergabe überein; Abweichungen im Notizfeld. |  | 26, 11 |
| Karte „Standbild vom angezeigten Bild“ bei der HDR-Datei, auf einem SDR- und, falls vorhanden, einem HDR-Bildschirm. | Abweichung der Farben vom laufenden Video mit dem Auge beschreiben. |  | 26 |
| Karte „Einzelbildschritt über gemessene Bilddauer“ bei den echten Dateien. | Fester Takt trifft fast jedes Bild; Zahlen im Notizfeld. |  | 26 |
| Karte „Arbeitsspeicher beim Laden des Videos“ mit dem Video von 500 MB. | Es lädt und spielt; Speicherverbrauch im Notizfeld. |  | 26, 47 |
| Windows ohne HEVC-Erweiterung und mit älterer Grafikkarte. | Spielt HEVC nicht, kommt nur Ton oder ein schwarzes Bild, und erkennt die Bildprobe es? Ohne zweiten PC oder entfernbare Erweiterung: `skipped: Grund`. |  | 26, 11 |
| Karte „Datei speichern per `<a download>`“, alle Varianten, mit echten Klicks. | Dateiname und Ablageort im Notizfeld; fragt der Browser bei mehreren Downloads nach? |  | 23 |
| Karte „Datei speichern per `<a download>`“ zweimal mit demselben Namen. | Notieren, was der Browser tut. |  | 23 |
| Datei wählen mit den fünf Varianten von `accept` (Dateiwähler von Hand). | Im Notizfeld je Variante, was ausgegraut ist; die Report-Datei ist mit `.txt,text/plain` wählbar. |  | 23, 10 |
| Report-Datei, die am Handy per Mail, WhatsApp und Signal verschickt wurde, am PC speichern, Prüfsumme (SHA-256) vergleichen. Das Verschicken führt der Prüfer von Hand aus. | Die Datei kommt auf jedem Weg bytegleich an. |  | 23, 10 |
