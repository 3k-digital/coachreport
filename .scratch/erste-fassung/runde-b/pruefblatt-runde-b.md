# Prüfblatt Runde B: Android und Windows

Blatt für Runde B nach `docs/pruefblatt.md`, Abschnitte 1 (Android Chrome, Windows Chrome, Windows Edge), 2.1, 2.2 und 2.3, gegen die Testinstanz.

- Gerät: Samsung SM-G990B, per USB-Kabel mit adb verbunden; Windows-PC mit NVIDIA GeForce RTX 3060 Ti und HEVC-Erweiterung
- Version des Betriebssystems: Android 16 (Build BP2A.250605.031.A3.G990BXXSMIZK1); Windows 11 Pro, Build 10.0.26300
- Browser und Version: Android Chrome 159.0.8154.81, Samsung Internet nicht installiert; Windows Chrome 158.0.8127.108, Edge 159.0.4402.55
- Version der App (Zeile im Fuß der Übersicht): „Offline bereit · Version 0.1.0+7033436“ (Android-Tab, Android-Web-App, Chrome und Edge gleich)
- Instanz: Testinstanz https://test.coachreport.3k-digital.de (die echte Instanz ist noch nicht in Betrieb)
- Datum: 2026-12-17 (Lauf bis kurz nach Mitternacht)
- Methode: automatisiert. Am Handy steuerte Playwright Chrome über das DevTools-Protokoll (`adb forward`, `connectOverCDP`). Echte Tipps, Wischgesten und Tastatur liefen per `adb shell input`, das Teilen-Menü wurde per Oberflächen-Auslese (`uiautomator dump`) geprüft, nicht per Bildschirmfoto. Bildschirmfotos zeigen nur die Seite oder sind unterhalb der Statusleiste zugeschnitten. Am PC liefen die installierten Browser Chrome und Edge, je mit frischem temporärem Profil, gestartet mit `--remote-debugging-port` und per Playwright verbunden. Downloads gingen mit dem browsereigenen Verhalten in einen Testordner, also mit echten Dateinamen und „(1)“. Vor jedem Browser wurden die Websitedaten der Testinstanz per `Storage.clearDataForOrigin` (alle Typen) gelöscht. Videos sind die synthetischen Testvideos aus Runde A (`prototype/geraetetest/testvideos/`) und ein synthetisches H.264-Video 1080p von 491,7 MB (120 s, SHA-256 `06cb10c0…`); echte Kameradateien lagen nicht vor. Am Handy kam das Video als Datei über den abgefangenen Dateiwähler in die Seite. Chrome darf `/sdcard`-Pfade nicht lesen (`ERR_ACCESS_DENIED`), und die echte Fotoauswahl von Android zeigt private Medien. Das Heimnetz war während des Laufs langsam (Ping 300 bis 900 ms, am Handy und am PC). Belege: `android-belege/`, `windows-belege/`.

Gesamt: Android 11 passt, 2 weicht ab, 13 nicht geprüft. Windows Chrome 13 passt, 1 weicht ab, 8 nicht geprüft. Windows Edge 13 passt, 1 weicht ab, 8 nicht geprüft. Gezählt wird jede Zeile je Gerät, für das sie gilt.

## 1. Erfolgskriterium

### Android (Chrome)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz im Chrome-Tab öffnen und warten, bis im Fuß der Übersicht „Offline bereit“ mit der Version steht. | Die Übersicht erscheint, die Zeile im Fuß nennt die Version, die veröffentlicht werden soll. | passt: „Offline bereit · Version 0.1.0+7033436“. Nach dem Löschen der Websitedaten stand bei langsamem Netz über 90 s „Wird für offline vorbereitet …“, beim nächsten Öffnen kam „Offline bereit“ nach 0,1 s. Der Service Worker ist aktiv und steuert die Seite, `persisted()` ist true. | 21, 12 |
| „Neuer Report“, Disziplin und Fahraufgabe setzen, ein eigenes Video einer Fahrt wählen. | Das Video zeigt ein Bild und spielt; der Report steht in der Übersicht. | passt (Ersatz): Ski alpin, „Testfahrt“, „Kurzschwung“ und `h264-30fps.mp4` über den Dateiwähler gesetzt. Das Video hat 1280x720, readyState 4 und Bildhelligkeit 127,8 (nicht schwarz); nach „Abspielen“ lief es von 0 auf 2,04 s. Die Übersicht zeigt „Testfahrt Kurzschwung Ski alpin · 17.12.2026 · 3,6 MB“. Kein eigenes Video, und die Android-Fotoauswahl wurde nicht bedient (siehe „Für Kilian von Hand“). | 21 |
| Ein Merkmal mit der Ampel bewerten. | Die gewählte Stufe trägt den dicken Rahmen und den Haken. | passt: „grün“ hat `aria-pressed` true und den Haken, Rahmen `box-shadow` 0 0 0 3px weiß plus 0 0 0 6px rgb(20,24,28); die anderen drei Stufen sind false. Beleg: `android-belege/tab-bewerten-ampel-standbild.png`. | 21 |
| Ein Standbild übernehmen. | Das Standbild erscheint beim Merkmal. | passt: Bei 0:03,0 „Standbild“ getippt, beim Merkmal erscheint „Standbilder 1 von 2 0:03,0“ mit einem Bild von 960x540. | 21 |
| Im Schritt „Weitergeben“ das PDF weitergeben. | Das Teilen-Menü erscheint. Das PDF zeigt das Merkmal mit Ampel und Standbild. | passt: Das System-Teilen-Menü (`com.android.intentresolver`, ChooserActivity) erscheint mit „Report-Testfahrt-2026-12-17.pdf“, ein zweiter Tipp war nicht nötig. Das Menü wurde per Zurück geschlossen, die Datei danach über „Stattdessen speichern“ geholt. PDF mit 75 720 Bytes (SHA-256 `701bbf50…`), Textauszug: „Dem Kurvenverlauf angepasste, rhythmische Aktionen“ mit „grün“, ein Bild 960x540. Beleg: `android-belege/android-Report-Testfahrt-2026-12-17.pdf`. | 21 |
| Im Schritt „Weitergeben“ die Report-Datei weitergeben und an den Windows-PC bringen. | Das Teilen-Menü erscheint, die Datei endet auf `.coachreport.txt`. | passt: Das Teilen-Menü erscheint mit „Report-Testfahrt-2026-12-17.coachreport.txt“, nach Zurück kam die Datei über „Stattdessen speichern“ in den Ordner Download. Per adb an den PC geholt: 55 160 Bytes, SHA-256 `ba8b1220…`, ein Standbild, kein Video. Beleg: `android-belege/android-Report-Testfahrt-2026-12-17.coachreport.txt`. | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, App ganz schließen und neu öffnen, einen neuen Report mit Video, Standbild und PDF anlegen. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | passt (Netz emuliert): Der Flugmodus per `cmd connectivity airplane-mode enable` schaltete das WLAN nicht ab, ein Ping ging weiter durch (Samsung behält WLAN im Flugmodus). Zweiter Lauf: Chrome per `am force-stop` ganz beendet und neu geöffnet, Netz per DevTools offline gesetzt (`fetch` scheitert, `navigator.onLine` false), dann neu geladen. Die App startet aus dem Vorrat mit „Offline bereit“, Report mit Video (spielt 0 auf 2,02 s), „orange“, Standbild 960x540 bei 0:05. PDF „Report-Offline-2026-12-17.pdf“ mit 76 432 Bytes, „orange“ beim Merkmal, ein Bild. Flugmodus danach aus (`airplane_mode_on` 0). Beleg: `android-belege/android-offline-Report-Offline-2026-12-17.pdf`. | 82, 21 |

### Windows (Chrome)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz öffnen und warten, bis im Fuß der Übersicht „Offline bereit“ mit der Version steht. | Die Übersicht erscheint, die Zeile im Fuß nennt die Version, die veröffentlicht werden soll. | passt: „Offline bereit · Version 0.1.0+7033436“ nach 12,8 s, nach Neuladen sofort. Der Service Worker steuert die Seite, `persisted()` false, der Knopf „Installieren“ ist da. Beleg: `windows-belege/chrome-uebersicht.png`. | 21, 12 |
| „Neuer Report“, Disziplin und Fahraufgabe setzen, ein eigenes Video einer Fahrt wählen oder ins Fenster ziehen. | Das Video zeigt ein Bild und spielt; der Report steht in der Übersicht. | passt (Ersatz, synthetisches Video): `h264-30fps.mp4` über den Dateiwähler, 1280x720, spielt von 0 auf 1,98 s. Die Übersicht zeigt „Testfahrt Kurzschwung Ski alpin 17.12.2026 3,6 MB“. Beleg: `windows-belege/chrome-video.png`. | 21 |
| Ein Merkmal mit der Ampel bewerten. | Die gewählte Stufe trägt den dicken Rahmen und den Haken. | passt: „grün“ mit `aria-pressed` true, Haken, Rahmen 3 px weiß und 6 px Tinte. Beleg: `windows-belege/chrome-ampel-gruen.png`. | 21 |
| Ein Standbild übernehmen. | Das Standbild erscheint beim Merkmal. | passt: „Standbilder 1 von 2 0:03,0“, Bild 960x540. Beleg: `windows-belege/chrome-standbild.png`. | 21 |
| Im Schritt „Weitergeben“ das PDF weitergeben. | Das PDF kommt mit richtigem Namen an und zeigt das Merkmal mit Ampel und Standbild. | passt: Meldung „Download gestartet: Report-Testfahrt-2026-12-17.pdf“, Datei mit diesem Namen und 76 141 Bytes. Titel „Report für Testfahrt, 17.12.2026“, das Merkmal mit „grün“, ein Bild 960x540. Beleg: `windows-belege/chrome-Report-Testfahrt-2026-12-17.pdf`. | 21 |
| Im Schritt „Weitergeben“ die Report-Datei weitergeben. | Die Datei kommt an und endet auf `.coachreport.txt`. | passt: `Report-Testfahrt-2026-12-17.coachreport.txt`, 55 724 Bytes. | 21, 10 |
| In der Übersicht „Report-Datei laden“ mit der Report-Datei vom Android-Handy (in Runde B auch der vom iPhone). | Der Report erscheint mit seinen Eingaben und Standbildern, ohne Video. | passt (Android-Teil; die iPhone-Datei gehört nicht zu diesem Lauf): Die Android-Datei wurde im frischen Profil geladen. Der Report „Testfahrt · Kurzschwung · Ski alpin“ erscheint, „Video fehlt“, „1 von 17 bewertet“. „Weitergeben“ zählt ein bewertetes Merkmal und ein Standbild; das daraus erzeugte PDF enthält das Merkmal mit „grün“ und das Bild 960x540. Beleg: `windows-belege/chrome-android-report-geladen.png`. | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Browser ganz schließen und die Adresse neu öffnen, einen neuen Report mit Video, Standbild und PDF anlegen. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | passt (Netz emuliert, das Netz des PCs blieb an): Browser ganz geschlossen und mit totem Proxy (`--proxy-server=127.0.0.1:9`) neu gestartet, ein `fetch` nach außen scheitert. Die Adresse lädt aus dem Vorrat, „Offline bereit“ nach 59 ms. Report mit Video (spielt), „gelb“, Standbild 0:04,0. PDF „Report-Offline-2026-12-17 (1).pdf“ mit 76 619 Bytes, ein Bild, „gelb“ im Text. | 82, 21 |

### Windows (Edge)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz öffnen und warten, bis im Fuß der Übersicht „Offline bereit“ mit der Version steht. | Die Übersicht erscheint, die Zeile im Fuß nennt die Version, die veröffentlicht werden soll. | passt: „Offline bereit · Version 0.1.0+7033436“ nach 15,3 s, der Service Worker steuert die Seite. Beleg: `windows-belege/msedge-uebersicht.png`. | 21, 12 |
| „Neuer Report“, Disziplin und Fahraufgabe setzen, ein eigenes Video einer Fahrt wählen oder ins Fenster ziehen. | Das Video zeigt ein Bild und spielt; der Report steht in der Übersicht. | passt (Ersatz, synthetisches Video): 1280x720, spielt von 0 auf 1,97 s, der Report steht in der Übersicht. Beleg: `windows-belege/msedge-video.png`. | 21 |
| Ein Merkmal mit der Ampel bewerten. | Die gewählte Stufe trägt den dicken Rahmen und den Haken. | passt: wie Chrome. Beleg: `windows-belege/msedge-ampel-gruen.png`. | 21 |
| Ein Standbild übernehmen. | Das Standbild erscheint beim Merkmal. | passt: „Standbilder 1 von 2 0:03,0“, 960x540. Beleg: `windows-belege/msedge-standbild.png`. | 21 |
| Im Schritt „Weitergeben“ das PDF weitergeben. | Das PDF kommt mit richtigem Namen an und zeigt das Merkmal mit Ampel und Standbild. | passt: `Report-Testfahrt-2026-12-17.pdf`, 76 141 Bytes, Merkmal mit „grün“ und ein Bild 960x540. Beleg: `windows-belege/msedge-Report-Testfahrt-2026-12-17.pdf`. | 21 |
| Im Schritt „Weitergeben“ die Report-Datei weitergeben. | Die Datei kommt an und endet auf `.coachreport.txt`. | passt: `Report-Testfahrt-2026-12-17.coachreport.txt`, 55 724 Bytes. | 21, 10 |
| In der Übersicht „Report-Datei laden“ mit der Report-Datei vom Android-Handy. | Der Report erscheint mit seinen Eingaben und Standbildern, ohne Video. | passt: wie Chrome. „Video fehlt“, ein bewertetes Merkmal, ein Standbild; das PDF daraus enthält Merkmal, „grün“ und das Bild. Beleg: `windows-belege/msedge-android-report-geladen.png`. | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Browser ganz schließen und die Adresse neu öffnen, einen neuen Report mit Video, Standbild und PDF anlegen. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | passt (Netz emuliert wie bei Chrome): „Offline bereit“ nach 48 ms, Report, „gelb“, Standbild. PDF `Report-Offline-2026-12-17.pdf` mit 76 619 Bytes und einem Bild. | 82, 21 |

## 2. Was erst die App zeigt

### 2.1 Android und Windows

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android, Tab und Web-App: in einem Report bei offener Tastatur ein Eingabefeld antippen, etwa einen Hinweis. | Video und Eingabefeld bleiben zugleich sichtbar. | weicht ab: Nach einem echten Tipp (`adb input tap`) auf „Hinweis“ ist die Tastatur offen und das Feld sichtbar. Chrome schiebt dabei aber den sichtbaren Ausschnitt nach unten: Im Tab bleiben vom Video 31 von 216 px sichtbar (sichtbare Höhe 409 von 719 px), in der Web-App 0 px (438 von 748 px). Das Viewport-Meta-Tag hat kein `interactive-widget`, das Layout schrumpft also nicht mit der Tastatur. Belege: `android-belege/tab-tastatur-offen.png`, `android-belege/app-tastatur-offen.png`. | 18 |
| Android: die Zeitleiste des Videos mit dem Finger ziehen. | Die Seite rollt nicht, der Browser löst keine Wischgeste aus. | passt (Tab und Web-App): Eine echte Wischgeste (`adb input swipe`) über die Zeitleiste setzt die Zeit von 0 auf 8,0 s. Seite und Scrollbereich rollen nicht (scrollY 0, scrollTop unverändert). Ein Zug bis an den linken Bildrand setzt die Zeit auf 0; Adresse und Verlauf bleiben gleich, keine Zurück-Geste. | 18 |
| Android: Videoleiste bei 320 px Breite ansehen. | Sie passt in eine Zeile. | weicht ab (Breite per DevTools auf 320 px gesetzt, Schriftgröße des Geräts): Die Knöpfe stehen in zwei Reihen. Oben stehen Bild zurück, Abspielen, Bild vor und Zeitlupe, darunter „Standbild“; die Leiste ist 128 px hoch, nichts läuft über. Tab und Web-App gleich. Beleg: `android-belege/tab-videoleiste-320px.png`. | 18 |
| Android, Tab und Web-App: Handy auf einer Bewertungsseite quer halten. | Der Hinweis der App zum Querformat erscheint. | passt (Querformat per DevTools emuliert, 832x384, `landscapePrimary`): In Tab und Web-App erscheint „Bitte halte das Handy hochkant. Coachreport gibt es am Handy nur im Hochformat.“ und verschwindet im Hochformat wieder. Das Handy wurde nicht gedreht, das bleibt beim Prüfer. Belege: `android-belege/tab-quer-emuliert.png`, `android-belege/app-quer-emuliert.png`. | 51 |
| Android: im Hochformat die Tastatur öffnen. | Die App bleibt im Layout für das Handy, der Hinweis zum Querformat erscheint nicht. | passt: Die Tastatur ist offen (echter Tipp, `mInputShown` true, sichtbare Höhe 409 px im Tab und 438 px in der Web-App). Das Handy-Layout bleibt (Breite 384 px), der Querformat-Hinweis erscheint nicht. | 51 |
| Windows: Dateien aus dem Explorer auf die Übersicht ziehen, auch eine Mischung aus Video und anderen Dateien. | Die App nimmt ein Video oder eine Report-Datei an und weist Unpassendes mit einer Meldung ab. | passt (Ziehen per DevTools mit echten Dateipfaden, `Input.dispatchDragEvent`, nicht aus dem Explorer; Chrome und Edge gleich): Ein Video allein öffnet einen neuen Report („vp9.webm kommt dazu, sobald die Disziplin feststeht.“). Die Report-Datei öffnet den Report. Ein PDF ergibt „Das ist keine Report-Datei von Coachreport. Es wurde nichts angelegt.“ Video plus PDF ergibt „Bitte nur eine Datei ablegen.“, angelegt wird nichts. Zwei Videos ergeben dasselbe. Beleg: `windows-belege/chrome-ziehen-mischung.png`. | 19 |
| Windows: PDF und Report-Datei desselben Reports zweimal hintereinander weitergeben. | Beide Dateien kommen mit richtigem Namen an; was der Browser beim zweiten gleichen Namen tut, steht im Befund. | passt (Chrome und Edge gleich): Beide fragen nicht nach und hängen beim zweiten Mal „ (1)“ an. Es entstehen `Report-Testfahrt-2026-12-17 (1).pdf` und `Report-Testfahrt-2026-12-17.coachreport (1).txt`. Die zweite Report-Datei endet damit nicht mehr auf `.coachreport.txt`. Sie lädt trotzdem: In ein Fenster gezogen, kommt „Diesen Report gibt es schon“ mit „Als Kopie anlegen / Ersetzen / Abbrechen“. | 23 |
| Windows: „Report-Datei laden“ und im Dateiwähler die Report-Datei suchen. | Die Datei `….coachreport.txt` ist wählbar und lädt. | passt (Chrome und Edge): Der Dateiwähler hat `accept=".txt,text/plain"`, die Datei lädt. Die eigene Datei bringt „Diesen Report gibt es schon“, die Android-Datei legt den Report an. Ob der echte Windows-Dialog andere Dateien ausgraut, wurde nicht angesehen (Playwright fängt den Dialog ab). | 23, 10 |
| Windows: denselben Report in zwei Fenstern öffnen, im ersten ein Video wählen. | Während des Speicherns lässt sich der Report im zweiten Fenster nur lesen; danach wieder bearbeiten. | weicht ab (Chrome und Edge, echte zweite Fenster): Fenster 2 zeigt schon vor der Videowahl „In einem anderen Fenster geöffnet. Nur lesen.“. In Fenster 1 wurde das 492-MB-Video gewählt; „Für diesen Report wird gerade ein Video gespeichert.“ erschien nie, die Abfrage lief alle 100 ms. Nach dem Speichern bleibt Fenster 2 bei „Nur lesen“, auch nachdem Fenster 1 zur Übersicht gegangen ist. In Edge geprüft: auch mit Fenster 2 im Vordergrund nach 5 s. Erst nach Neuladen von Fenster 2 ließ sich die Fahraufgabe ändern (Edge). Beleg: `windows-belege/msedge-zweites-fenster-nach-speichern.png`. | 70 |
| Android: Report-Datei und PDF weitergeben, das Teilen-Menü auch unter „Mehr“ mit eigenen Augen ansehen. | Ein Mail-Programm steht als Ziel bereit. Fehlt es, bleibt es eine bekannte Grenze. | nicht geprüft — skipped: Prüfung mit eigenen Augen und Tipp auf „Mehr“ bleiben beim Prüfer. Befund aus der Oberflächen-Auslese (für PDF und Report-Datei gleich): Mit Namen stehen nur „Quick Share“ und „Mehr“ in der ersten Ansicht, kein Gmail, Outlook oder E-Mail. Direktziele mit Kontakten wurden nicht ausgelesen. | 23, 10 |

### 2.2 Android und Windows

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android und Windows: Testinstanz und echte Instanz nebeneinander installieren, in beiden einen Report anlegen. | Beide lassen sich nebeneinander installieren; der Report der einen erscheint nicht in der Übersicht der anderen. | nicht geprüft — skipped: echte Instanz noch nicht in Betrieb. Hälfte der Testinstanz, Android: Vorher gab es keine WebAPK der Testinstanz (die aus Runde A ist weg). Über „Installieren“ und den Chrome-Dialog „App installieren · Coachreport Test“ wurde sie installiert (`org.chromium.webapk.a3e603c3723638661_v2`, 23:12:50) und bleibt installiert. Die Web-App startet mit `display-mode` standalone und zeigt die Reports des Tabs. Windows: Installation nicht automatisierbar (siehe unten). | 50 |
| Android: beide Symbole auf dem Startbildschirm ansehen, mit hellem und dunklem Hintergrundbild. Windows: Taskleiste und Startmenü. | Sie unterscheiden sich durch Name und Symbol; das Spur-C sitzt in der Maske des Launchers, die dünnen oberen Enden bleiben sichtbar. | nicht geprüft — skipped: Prüfung mit eigenen Augen am Startbildschirm; die echte Instanz fehlt. Am Startbild der Web-App sitzt das Spur-C in der Samsung-Maske (abgerundetes Quadrat, Tinte), die oberen Enden sind sichtbar (`android-belege/webapp-startbild.png`). | 50, 34, 60 |
| Android und Windows: Favicon der App im Tab ansehen, im hellen und im dunklen Schema des Browsers. | Das „C“ ist lesbar, das der Testinstanz unterscheidet sich. | Windows: passt (Näherung wie Runde A). `favicon.svg` der Testinstanz (live) und der echten Instanz (aus `symbole/instanz/`) in 16 px auf hellem und dunklem Tab-Grund von Chrome und Edge gerendert. Das weiße „C“ ist lesbar; die Testinstanz steht auf Tinte, die echte auf Kupfer. Auf dunklem Tab hebt sich die Tinten-Kachel nur schwach ab, das „C“ bleibt lesbar. Der echte Tabstreifen wurde nicht fotografiert. Belege: `windows-belege/favicon-16px-*.png`. Android: nicht geprüft — skipped: Favicon im Chrome-Tab-Umschalter nur mit eigenen Augen. | 34, 60 |
| Android: Statusleiste und Startbild der Web-App beider Instanzen ansehen. | Farbe und Lesbarkeit stimmen mit Ticket 61 überein. | passt (Testinstanz; echte Instanz skipped, nicht in Betrieb): Die Statusleiste der Web-App ist #14181c (Tinte, 93 % der Pixel), die Symbole hell; `meta theme-color` #14181c. Das Startbild beim Kaltstart (`am force-stop`, dann Launcher) ist ein weißer Grund mit dem Symbol auf Tinte in der Mitte, wie Ticket 61 es vorsieht. Belege: `android-belege/webapp-startbild.png`, `android-belege/webapp-statusleiste-rechts.png` (nur der rechte Teil der Leiste), `android-belege/webapp-uebersicht-ohne-statusleiste.png`. | 61 |
| Android, nur Mobilnetz: Adresse der Instanz öffnen. | Die App lädt per HTTPS ohne Netzsperre. | nicht geprüft — skipped: WLAN abschalten ist eine Systemeinstellung, und der Flugmodus ließ das WLAN an. Über WLAN lädt die Seite per HTTPS (`isSecureContext`, Service Worker aktiv). | 22, 50 |
| Windows, Chrome und Edge: App installieren, Web-App öffnen, Netz trennen, Web-App neu starten. | Die Web-App startet in eigenem Fenster, auch ohne Netz. Ob der Hinweis zum Speicher nach der Installation verschwindet, steht im Befund. | nicht geprüft — skipped: Den Installationsdialog des Browsers kann die Automatisierung nicht bedienen. Die DevTools-Domain `PWA` fehlt in Chrome 158 und Edge 159 (`'PWA.install' wasn't found`). Befund aus dem Tab: Der Knopf „Installieren“ ist da, der Satz „Der Browser kann Reports bei Platzmangel löschen …“ erscheint im frischen Profil nicht, `persisted()` false. Ersatz: Der Tab startet nach einem Browserneustart ohne Netz aus dem Vorrat (Chrome 59 ms, Edge 48 ms bis „Offline bereit“). | 12, 22, 09 |
| Android und Windows: echte Kameradateien (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam, je auch hochkant) je in einen Report laden, abspielen, springen, Einzelbildschritt. | Jede Datei zeigt ein Bild und spielt, hochkant steht aufrecht; der Einzelbildschritt trifft bei festem Takt fast jedes Bild. Was nicht spielt, meldet die App. | nicht geprüft — skipped: keine echte Kameradatei. Ersatz mit synthetischen Dateien, Android Chrome, Windows Chrome und Edge gleich: H.264 30 und 60 fps, H.264 in `.mov`, wechselnde Bildrate, Hochkant mit Rotation, HEVC Main, HEVC Main10 HLG (`.mov`) und VP9 zeigen Bild und spielen (nach 1,5 s bei rund 1,5 s). Sprung in die Mitte gelingt. Hochkant meldet 720x1280 und steht aufrecht (Android 198x352 px, Windows 341x606 px). Der Einzelbildschritt trifft bei 30 fps 6 von 6 Bildern in je 33,3 ms und bei 60 fps in 16,7 ms; bei wechselnder Bildrate 18 bis 42 ms. `camcorder.mts` wird nicht übernommen: „Dieses Video spielt hier nicht ab … Eine Camcorder-Datei wandelst du am PC in MP4 um, etwa mit HandBrake.“ Am Handy fehlte zweimal das Video-Element, wenn die Bewertungsseite sofort nach der Wahl einer `.mov` geöffnet wurde; einzeln wiederholt lief es (nicht zuverlässig nachgestellt). Belege: `windows-belege/*-kamera-*.png`. | 26, 11 |
| Android und Windows: Standbild aus der HDR-Datei übernehmen, neben dem laufenden Video ansehen. | Abweichung der Farben im Befund beschreiben (bekannte Grenze: blasser). | nicht geprüft — skipped: echte HDR-Datei und Vergleich mit eigenen Augen fehlen. Ersatz mit synthetischem HEVC Main10 HLG bei 2 s: Windows (Chrome und Edge) Bild mittlere Helligkeit 127,7 und RGB 124/130/124, Standbild 127,3 und RGB 124/130/123 (960x540). Android: Bild 127,8, Standbild 127,4. Rechnerisch kein Unterschied; das synthetische Testbild sagt über HDR-Farben nichts. Beleg: `windows-belege/*-hdr-standbild-neben-video.png`. | 26 |
| Android und Windows: ein echtes Video von rund 500 MB in einen Report laden, App schließen und neu öffnen, abspielen, in die Mitte springen, Einzelbilder. | Speichern ohne Fehler, das Video ist nach dem Neustart da und spielt flüssig. | nicht geprüft — skipped: keine echte Kameradatei. Ersatz Windows mit synthetischem H.264 1080p 30 fps, 491,7 MB, 120 s: Speichern ohne Fehler (Speicherbelegung +492 MB in 3,2 s bei Chrome, 2,1 s bei Edge). Nach dem Schließen und Neustart des ganzen Browsers ist das Video da, 1920x1080. Es spielt 4 s mit 0 von 125 Bildern verworfen, der Sprung auf 60 s gelingt, der Einzelbildschritt liegt bei 33,3 ms (6 von 6 Bildern verschieden). Android: nicht ausgeführt, siehe Methode. Beleg: `windows-belege/*-gross-nach-neustart.png`. | 47, 26 |
| Windows ohne HEVC-Erweiterung oder mit älterer Grafikkarte: HEVC-Datei laden. | Die App meldet, dass das Video hier nicht abspielt, statt nur Ton oder Schwarz zu zeigen. Ohne solchen PC: `skipped: Grund`. | nicht geprüft — skipped: nur dieser PC mit installierter HEVC-Erweiterung und RTX 3060 Ti; Deinstallieren ohne Auftrag ist nicht erlaubt. | 26, 11 |
| Windows: mit gesetzter Speichergrenze (DevTools › Application › Storage › „Simulate custom storage quota“) ein Video laden, bis der Speicher voll ist; dann „Video entfernen“ und „Report löschen“. | Die App meldet den vollen Speicher; Entfernen und Löschen gelingen. | passt (Chrome und Edge; Grenze per `Storage.overrideQuotaForOrigin` auf Belegung plus 20 MB = 518,7 MB): Report „Klein“ hat ein 4,6-MB-Video, danach bekommt Report „Voll“ das 492-MB-Video. Die App meldet „Das Video (492 MB) passt nicht mehr auf dieses Gerät. Der Report bleibt vorerst ohne Video.“ mit „Speicher freigeben“. „Video entfernen“ in „Klein“ fragt „Video entfernen? … Eingaben und Standbilder bleiben.“ und gelingt („Video fehlt“). „Report löschen“ für „Voll“ gelingt, der Report ist aus der Übersicht weg. Beleg: `windows-belege/*-speicher-voll.png`. | 79, 09 |
| Report-Datei vom Handy per Mail, WhatsApp und Signal an sich selbst schicken und am PC laden. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Der Report lädt auf jedem Weg. | nicht geprüft — skipped: Handarbeit des Prüfers (verschickt etwas). | 23, 10 |

### 2.3 Android mit Samsung Internet

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Adresse der Instanz öffnen, warten, bis im Fuß „Offline bereit“ steht. | Die Übersicht erscheint mit der Zeile zum Offline-Stand. | nicht geprüft — skipped: Samsung Internet ist nicht installiert (`pm list packages` ohne `sbrowser`), Installieren ist nicht erlaubt. | 22, 12 |
| „Neuer Report“ mit eigenem Video, ein Merkmal bewerten, ein Standbild übernehmen. | Video spielt, Ampel und Standbild wie in Chrome. | nicht geprüft — skipped: Samsung Internet nicht installiert. | 47, 26 |
| PDF und Report-Datei weitergeben. | Teilen-Menü erscheint, die Dateien kommen mit richtigem Namen an. | nicht geprüft — skipped: Samsung Internet nicht installiert. | 23 |
| Flugmodus, App neu öffnen, Report anlegen. | Die App startet ohne Netz. Fehlt das, ist es auf Samsung Internet eine bekannte Grenze. | nicht geprüft — skipped: Samsung Internet nicht installiert. | 82 |

## Nebenbefunde

- Manifest nach Seitenwechsel: Die Seite verweist mit `./manifest.webmanifest` auf das Manifest, die Bewertungsseite ab Server mit `../manifest.webmanifest`. Nach einem Seitenwechsel innerhalb der App (`/` zu `/report/angaben`) holt Chrome am Handy `https://test.coachreport.3k-digital.de/report/manifest.webmanifest` und bekommt 404 (Konsole: „Manifest fetch … failed, code 404“). Folge offen: etwa kein Installationsangebot im Chrome-Menü auf Report-Seiten.
- Flugmodus am Samsung: `cmd connectivity airplane-mode enable` ließ das WLAN an. Wer am Gerät den Flugmodus für die Offline-Zeilen nutzt, muss das WLAN zusätzlich ausschalten.

## Für Kilian von Hand

1. Am Handy in Chrome „Neuer Report“ tippen, mit „Video wählen“ ein eigenes Video aus der Android-Fotoauswahl wählen und prüfen, dass es Bild zeigt und spielt.
2. Am Handy Flugmodus an und WLAN aus, Chrome aus „Letzte Apps“ wegwischen, die Adresse neu öffnen, einen Report mit Video, Standbild und PDF anlegen, danach Flugmodus aus und WLAN an.
3. Am Handy im Schritt „Weitergeben“ PDF und Report-Datei weitergeben, im Teilen-Menü „Mehr“ öffnen und nachsehen, ob ein Mail-Programm als Ziel dasteht. Nichts antippen, das sendet.
4. Am Handy in Tab und Web-App einen Hinweis antippen und mit eigenen Augen prüfen, ob das Video bei offener Tastatur sichtbar bleibt (automatisch gemessen: nein, siehe 2.1).
5. Das Handy auf einer Bewertungsseite wirklich quer drehen, in Tab und Web-App, und den Querformat-Hinweis ansehen.
6. Am Handy die Web-App „Coachreport Test“ in der App-Übersicht suchen und das Symbol vor hellem und vor dunklem Hintergrundbild ansehen; ob die dünnen oberen Enden des C in der Maske sichtbar bleiben.
7. Am Handy in Chrome den Tab der Testinstanz im Tab-Umschalter ansehen, im hellen und im dunklen Schema, ob das Favicon-„C“ lesbar ist.
8. Am Handy WLAN aus, nur Mobilnetz, die Adresse der Testinstanz öffnen, ob sie ohne Netzsperre lädt.
9. In Chrome und in Edge am PC über „Installieren“ die Web-App installieren, sie öffnen und ein eigenes Fenster prüfen. Taskleisten- und Startmenü-Symbol ansehen. Prüfen, ob der Speicherhinweis verschwindet. Das Netz trennen und die Web-App neu starten.
10. Am PC im Explorer ein Video und ein PDF zusammen auf die Übersicht ziehen und die Meldung ansehen (automatisch per DevTools: „Bitte nur eine Datei ablegen.“).
11. Am PC „Report-Datei laden“ antippen und im Windows-Dialog ansehen, ob die `.coachreport.txt` wählbar ist und was ausgegraut ist.
12. Am PC das Favicon im echten Tabstreifen von Chrome und Edge ansehen, hell und dunkel.
13. Echte Kameradateien aufnehmen (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam, je auch hochkant) und je am Handy und am PC laden, abspielen, springen, Einzelbilder schalten.
14. Aus der echten HDR-Datei ein Standbild übernehmen und mit dem laufenden Video vergleichen; die Farbabweichung beschreiben.
15. Ein echtes Video von rund 500 MB am Handy und am PC laden, die App schließen und neu öffnen, abspielen, in die Mitte springen, Einzelbilder.
16. Die Report-Datei vom Handy per Mail, WhatsApp und Signal an dich selbst schicken und am PC laden.
17. Sobald die echte Instanz läuft: beide Instanzen nebeneinander installieren, je einen Report anlegen; Symbole, Statusleiste und Startbild beider vergleichen.
18. Für 2.3: Samsung Internet installieren (oder ein Gerät mit Samsung Internet nehmen) und die vier Zeilen ausführen.
19. Den Befund „zwei Fenster“ (2.1) entscheiden: Fenster 2 bleibt nach dem Speichern und nach dem Verlassen durch Fenster 1 bei „Nur lesen“, bis es neu geladen wird.

## Nachtrag 2026-12-18: Handpunkte Android

Galaxy S21 FE, Android 16, Chrome 159, Testinstanz ab `0.1.0+e16a171`, ab Zeile 2 `0.1.0+19497a6`. Methode: echte Tipps per `adb shell input`, Lesen per DevTools-Protokoll; Videos aus der Fotoauswahl und aus „Dateien“ hat Kilian am Handy gewählt.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| „Jetzt aktualisieren“ im Tab antippen | passt: der Tab wechselt von `281c26e` auf `e16a171` und später von `e16a171` auf `19497a6`. | 26 |
| Eigenes Video wählen (Punkt 1) | weicht ab, behoben: Aus der Android-Fotoauswahl war die Datei in Chrome nicht verlässlich lesbar (`NotReadableError`, mal sofort, mal nach der Prüfung, mal gar nicht; ein lokaler H.264-Clip, 1080p60, 52 MB, wurde nie übernommen). Die App meldete dafür „passt nicht mehr auf dieses Gerät“, obwohl 10,7 GB frei waren. Über „Dateien“ ließ sich derselbe Clip lesen. Fix `19497a6`: Unter Android trägt das Video-Feld zusätzlich `application/octet-stream`, damit öffnet Android die Auswahl mit „Dateien“ statt der Fotoauswahl. Danach wurde derselbe Clip vollständig gespeichert (52 427 094 Bytes) und spielt. | 26, 11 |
| Offline: Flugmodus an, WLAN aus, Chrome beenden, Adresse öffnen, Report mit Video, Standbild und PDF (Punkt 2) | passt: Die App startet aus dem Vorrat („Offline bereit“, `navigator.onLine` false); Video über „Dateien“ übernommen, Standbild und Ampel gesetzt, PDF erzeugt und das Teilen-Menü geöffnet. | 12, 22 |
| Teilen-Menü unter „Mehr“ (Punkt 3) | passt: Gmail und Outlook stehen als Ziel bereit, dazu Drive, OneDrive und WhatsApp. Nichts gesendet. | 23, 10 |
| Hinweis antippen, Tastatur offen, in Tab und Web-App (Punkt 4) | passt: Das Video bleibt voll sichtbar (216 von 216 px), das Hinweisfeld steht darunter, die Videoleiste ist beim Tippen ausgeblendet. | 91 |
| Videoleiste in einer Reihe (Ticket 92) | passt bei 384 px Breite (5 Knöpfe, eine Reihe); 320 px nur per E2E. | 92 |
| Echt quer drehen (Punkt 5) | passt in der Web-App: „Bitte halte das Handy hochkant.“ Im Tab nicht echt gedreht (Links öffnen sich in der installierten Web-App); dort gilt die Emulation aus 2.1. | 51 |
| Favicon im Tab-Umschalter, hell und dunkel (Punkt 7) | passt: weißes „C“ auf dunkler Kachel, in beiden Schemata lesbar; im dunklen Schema hebt sich die Kachel nur schwach vom Grund ab. | 34, 60 |
| Nur Mobilnetz (Punkt 8) | passt: WLAN aus, über LTE lädt die Seite per HTTPS, `release.json` frisch mit 200. | 22, 50 |
| Symbol der Web-App vor hellem und dunklem Hintergrundbild (Punkt 6) | passt (Kilian, mit eigenen Augen). | 50, 34, 60 |

Offen aus Kilians Eindruck beim Laden des Videos (gesammelt, kein Ticket): keine eindeutige Bestätigung nach dem Laden, die Reihenfolge von Angaben und Video ist nicht selbsterklärend, Schritt 1 wirkt ausbaufähig. Bekannte Grenze: Ein Lesefehler wird weiter als „passt nicht mehr auf dieses Gerät“ gemeldet.

## Nachtrag 2026-12-18: Handpunkte PC (Kilian)

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| Web-App über „Installieren“ installieren und öffnen (Chrome) | passt: installiert, ein Report bis zum PDF durchgeklickt, PDF erzeugt und heruntergeladen; nach Trennen des Netzes startet die Web-App neu. Edge nicht geprüft. | 12, 22 |
| Favicon im echten Tabstreifen | passt (Kilian). | 34, 60 |
| Echte Kameradateien, Report-Datei per Mail, WhatsApp und Signal | offen, folgt später. | 26, 23 |

Weiterer Eindruck (gesammelt, kein Ticket): Unter „Weitergeben“ steht „1 Merkmal ist noch offen“, aber von dort führt kein Weg direkt zu diesem Merkmal. Man muss Schritt für Schritt zurück und danach wieder vor.

## Nachtrag 2026-12-19: iOS-Ersatz mit WebKit unter Windows

Playwright WebKit 2405 mit dem Profil „iPhone 15“ (iOS 17.5 im User-Agent) gegen die Testinstanz `0.1.0+19497a6`. Das ist kein iPhone (siehe Ticket 31); der Lauf ersetzt die Zeilen des iPhone-Teils nicht. Skript und Bilder: `ios-ersatz-belege/`.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| Adresse im Tab öffnen | passt: Die Installationsseite erscheint mit den Schritten für Safari, dem Band der Testinstanz und dem Titel „Test · Coachreport“; keine Fehler in der Konsole. | 05, 12 |
| Pflichtseiten von der Installationsseite aus | passt: Impressum, Datenschutz, Über, Drittlizenzen und Zusatzerlaubnis antworten mit 200 und zeigen ihre Überschrift. | 14 |
| Offline neu laden | passt: Der Service Worker ist angemeldet, die Installationsseite lädt ohne Netz aus dem Vorrat. | 12, 82 |
| Als installierte Web-App starten (`navigator.standalone` gesetzt) | nicht prüfbar: WebKit unter Windows hat kein nutzbares OPFS, die App zeigt „Coachreport kann hier nicht starten … Es fehlt: Speichern von Dateien im Browser (OPFS)“ mit Version und Pflichtseiten. Die Hinweisseite selbst passt. | 09, 21 |
| Report, Video, Standbild, PDF, Teilen | nicht geprüft — skipped: nur mit echtem iPhone (Leihgerät oder `docs/pruefblatt-kurz.md` bei Freunden). | 32 |

## Nachtrag 2026-12-19: großes Video am Handy, Testlauf am HEAD

Galaxy S21 FE, Android 16, Web-App der Testinstanz `0.1.0+19497a6`. Methode wie am 2026-12-18: echte Tipps per `adb shell input`, Lesen per DevTools-Protokoll nur in der Seite der Testinstanz. Das Video ist synthetisch (H.264 1080p 30 fps, 120 s, 480 347 947 Bytes), per `adb push` in den Download-Ordner gelegt und nach dem Lauf gelöscht.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| „Video wählen“ antippen | passt: Android zeigt „Aktion auswählen“ mit Kamera, Videokamera und Dateien, nicht die Fotoauswahl (Fix `19497a6`). | 26, 11 |
| Video von 480 MB über „Dateien“ wählen | passt (Ersatz, synthetisch): rund 7 s nach dem Tipp steht „cr-gross-500mb.mp4 · 2:00 · 480 MB“ im Schritt; in OPFS liegt die Datei mit 480 347 947 Bytes, also vollständig. | 47, 26 |
| Seite neu laden, abspielen, in die Mitte springen, Einzelbilder | passt: Nach dem Neuladen ist das Video da (1920x1080, 120 s, readyState 4). Es spielt 4 s mit 0 von 131 Bildern verworfen, der Sprung auf 60 s gelingt, „Bild vor“ schaltet sechsmal um je 33,3 ms mit sechs verschiedenen Bildern. Die Web-App wurde nicht beendet, nur die Seite neu geladen. Beleg: `android-belege/app-gross-480mb-bewerten.png`. | 47, 26 |
| „Video entfernen“ mit Rückfrage | passt: Der Ordner des Reports in OPFS ist leer, der Schritt zeigt „Video fehlt: cr-gross-500mb.mp4, 2:00“. | 09, 89 |

Beobachtung ohne Folge: Nach einem Neustart der Web-App meldet `navigator.storage.estimate()` in Chrome 159 für OPFS nur 218 Bytes, obwohl 14 Videodateien mit zusammen rund 89 MB dort liegen und lesbar sind. Die Speicheranzeige der App rechnet mit eigenen Byte-Zahlen (Ticket 09) und zeigt richtig „89 MB belegt“.

Am Stand `67bf1f4` (Code wie `19497a6`) am selben Tag: `bun run check` ohne Fehler, 609 Unit-Tests und 211 E2E-Tests bestanden.

## Nachtrag 2026-12-19: neue Stellen am Handy und Samsung Internet (2.3)

Galaxy S21 FE, Android 16, Testinstanz `0.1.0+9b92365` (Release 20261219-095753, `pruef-live.sh --test` mit 13 OK).

### Chrome 159, Web-App

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| „Jetzt aktualisieren“ antippen | passt: die Web-App wechselt von `19497a6` auf `9b92365`. | 26 |
| Report mit gespeichertem Video, Schritt „Angaben und Video“ | passt: unter Name und Größe steht „Auf diesem Gerät gespeichert.“ mit Haken. | — |
| Schritt „Weitergeben“ mit offenen Merkmalen | passt: in der Warnung steht „Zum ersten offenen Merkmal“, der Tipp führt auf „Merkmale bewerten“. | — |

### Samsung Internet 31.0.0.81 (Chromium 148), Tab

Über den Play Store installiert, die Bedingungen hat Kilian am Handy bestätigt. Methode: Lesen per DevTools-Protokoll (`Terrace_devtools_remote`) nur in der Seite der Testinstanz. Tipps in der Seite liefen für Zeile 1, 2 und 4 als Berührung über das Protokoll, weil Samsung Internet den Seiteninhalt nicht an `uiautomator` gibt; für das Weitergeben als echte Tipps per `adb shell input tap`, weil das Teilen eine Nutzergeste braucht. Das Video ist das synthetische `h264-30fps.mp4` aus Runde A, über „Dateien“ gewählt.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| Adresse öffnen, „Offline bereit“ abwarten | passt: Übersicht mit „Offline bereit · Version 0.1.0+9b92365“, Service Worker aktiv. | 22, 12 |
| „Neuer Report“ mit Video, ein Merkmal bewerten, ein Standbild übernehmen | passt in der Funktion: „Video wählen“ öffnet „Aktion auswählen“ mit Kamera, Videokamera und Dateien; davor fragt Android einmal, ob Samsung Internet Bilder und Videos aufnehmen darf. Das Video liegt mit 3 609 039 Bytes in OPFS, der Schritt zeigt „Auf diesem Gerät gespeichert.“. Es spielt (1280x720, nach 3 s bei 3,2 s), „gelb“ ist gesetzt, das Standbild steht bei 0:03,7 („1 von 2“). Weicht ab in der Darstellung: Bei dunklem Schema des Handys dunkelt Samsung Internet die App ab, die Ampel wird trüb. Beleg: `android-belege/samsung-internet-bewerten-abgedunkelt.png`. | 47, 26, 95 |
| PDF und Report-Datei weitergeben | weicht ab: Das PDF lässt sich nicht teilen (`NotAllowedError: Permission denied` trotz geltender Geste); nach zwei Tipps bietet die App „Speichern“ an, und `Report-Samsung-2026-12-19.pdf` liegt im Download-Ordner. Bei der Report-Datei erscheint das Teilen-Menü, als Name steht dort `share….txt`. Gesendet wurde nichts. Beleg: `android-belege/samsung-internet-weitergeben-abgedunkelt.png`. | 23, 96 |
| Flugmodus, App neu öffnen, Report anlegen | passt: Flugmodus an und WLAN aus, Samsung Internet beendet und neu gestartet; die App lädt aus dem Vorrat (`navigator.onLine` falsch, „Offline bereit“), der Report „Offline“ steht danach in der Übersicht. | 82 |

Aufgeräumt: Flugmodus aus, WLAN an, Testdateien aus dem Download-Ordner gelöscht, keine adb-Weiterleitung, „wach bleiben per USB“ wieder aus. Samsung Internet bleibt installiert, mit zwei Reports der Testinstanz. Die Kamera-Berechtigung von Samsung Internet steht auf erlaubt, die für Benachrichtigungen auf abgelehnt.

### Samsung Internet nach dem Fix zu Ticket 96

Testinstanz `0.1.0+e8ae43a` (Release 20261219-102055, `pruef-live.sh --test` mit 13 OK), echte Tipps per `adb shell input tap`.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| „Jetzt aktualisieren“ | passt: der Tab wechselt von `9b92365` auf `e8ae43a`. | 26 |
| „PDF weitergeben“ einmal antippen | passt: sofort „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ mit „Speichern“, ohne „PDF ist fertig, jetzt teilen“. | 96 |
| „Speichern“ antippen | passt: „Download gestartet: Report-Samsung-2026-12-19.pdf“, die Datei liegt mit 77 489 Bytes im Download-Ordner. | 96 |

Aufgeräumt wie oben: Testdatei gelöscht, keine adb-Weiterleitung, „wach bleiben per USB“ aus.

## Nachtrag 2026-12-20: Handpunkte PC in Edge (Punkte 9 bis 11)

Windows 11, Edge 159.0.4402.55, Web-App der Testinstanz `0.1.0+58ca656` (mit dem Fix aus Ticket 97). Kilian bediente, Claude las per Bildschirmfoto ab; die Offline-Zeile hat Kilian allein geprüft, weil Claude ohne Netz nicht arbeitet. Testdateien: `h264-30fps.mp4` aus Runde A, ein PDF der Probeseite, `format-1.coachreport.txt` als `Beispiel.coachreport.txt`.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| Web-App in Edge installieren und öffnen (Punkt 9) | passt: über „App installieren“ im Edge-Menü eigenes Fenster „Coachreport Test“, Windows legt Startmenü-Eintrag an und bietet das Anheften an; Edge installiert als MSIX-Paket. Der Knopf „Installieren“ der App tat vor dem Fix nichts (Ticket 97), danach öffnet er den Dialog (Kilian). | 12, 22, 97 |
| Taskleisten- und Startmenü-Symbol (Punkt 9) | passt: Spur-C in Weiß auf Tinte (Ticket 60). Vor der dunklen Taskleiste geht das Tinte-Feld im Hintergrund auf. | 34, 60 |
| Speicherhinweis in der Web-App (Punkt 9) | passt: Nach dem ersten gespeicherten Report steht in der Übersicht kein Satz „Der Browser kann Reports bei Platzmangel löschen …“ und kein Knopf „Installieren“. Ein Entwurf ohne Eingabe wird verworfen und fragt `persist()` noch nicht. | 09, 12 |
| Netz trennen, Web-App neu starten (Punkt 9) | passt (Kilian): Die Web-App startet im eigenen Fenster mit dem Report in der Übersicht und „Offline bereit“. | 12, 22 |
| Video und PDF zusammen aus dem Explorer auf die Übersicht ziehen (Punkt 10) | passt (Kilian): „Bitte nur eine Datei ablegen.“ Die Meldung war beim Bildschirmfoto kurz danach schon wieder weg. | 19 |
| „Report-Datei laden“, Windows-Dialog (Punkt 11) | passt: Der Dialog filtert mit „Benutzerdefinierte Dateien (*.txt…)“ (`accept=".txt,text/plain"`). `Beispiel.coachreport.txt` steht als „Textdokument“ da und ist wählbar; Video und PDF im selben Ordner blendet Windows aus, statt sie auszugrauen. | 23, 10 |

Punkt 19 („zwei Fenster“) ist mit Ticket 93 am 2026-12-18 entschieden.

## Nachtrag 2026-12-20: echte Kameradateien und großes Video (Punkte 13 und 15)

Testinstanz `0.1.0+58ca656`. PC: Windows 11, Edge 159.0.4402.72 und Chrome 159.0.8154.107, Playwright mit sichtbarem Fenster und frischem Profil je Browser; je Datei ein neuer Report, Video über den Dateiwähler, dann Bewerten: 4 s abspielen ab 1 s, Sprung in die Mitte, fünfmal „Bild vor“ mit `requestVideoFrameCallback`. Handy: Galaxy S21 FE, Android 16, Chrome 159, Web-App; Kilian wählte das Video über „Dateien“, Claude beendete Chrome und die Web-App per `am force-stop`, startete sie neu und las per DevTools-Protokoll. Die Dateien sind echte Aufnahmen aus Kilians Archiv und vom Handy; sie liegen nicht im Repo, Bildschirmfotos auch nicht (Personen im Bild). Werte gleich in Edge und Chrome, wo nicht anders genannt.

| Datei | Ergebnis | Ticket |
|---|---|---|
| Galaxy S21 FE, H.264 1080p60, hochkant (Drehangabe −90°), 17 MB | passt: 1080x1920, steht aufrecht (Feld 394x701 px), spielt (1 bis 2 von 236 Bildern verworfen), Sprung 11 bis 15 ms, „Bild vor“ je 16,7 ms. | 26, 11 |
| Galaxy S21 FE, H.264 1080p60, quer, 5 MB | passt: 1920x1080, spielt, Sprung bis 100 ms, „Bild vor“ je 16,7 ms. | 26, 11 |
| Fujifilm, H.264 High 4K 50 fps, `.MOV`, 224 MB | passt: 3840x2160, spielt (0 bis 1 von 199 verworfen), Sprung rund 100 ms, „Bild vor“ je 20 ms. Übernahme in Edge 1,3 s. | 26, 11 |
| DJI, HEVC Main 10, 4K 29,97 fps, `.MOV`, 68 MB | passt: 3840x2160, spielt (0 bis 2 von 123 verworfen), „Bild vor“ je 33,4 ms. | 26, 11 |
| GoPro (Actioncam), H.264 2,7K 59,94 fps, 2,2 GB, 5 min 9 s, mit Spuren `tmcd`, `gpmd`, `fdsc` | passt: Die App fragt vorher „Das Video ist 2,3 GB groß. Eine Fahrt reicht, kürzere Videos laden schneller.“; nach „Trotzdem nehmen“ gespeichert in 8,2 s (Edge) und 9,1 s (Chrome). 2704x1520, spielt (2 bis 4 von 241 verworfen), Sprung unter 50 ms, „Bild vor“ je 16,7 ms. | 26, 47 |
| DJI, HEVC Main 10, 4K 59,94 fps, 469 MB, am PC (Punkt 15) | passt: Übernahme in Edge 1,3 s. Nach dem Schließen und Neustart des ganzen Browsers ist das Video da, 3840x2160, spielt (1 von 243 verworfen in Edge, 11 von 241 in Chrome), Sprung rund 100 ms, „Bild vor“ je 16,7 ms. | 47, 26 |
| Dieselbe Datei am Handy, Web-App hart beendet und neu gestartet (Punkt 15) | passt: Das Video ist nach dem Neustart da (3840x2160, readyState 4) und zeigt Bild. 4 s abspielen mit 5 von 234 Bildern verworfen, Sprung in die Mitte 370 ms, „Bild vor“ fünfmal je 16,7 ms. Testdatei danach vom Handy gelöscht. | 47, 26 |

Nicht abgedeckt: iPhone-Dateien (H.264, HEVC, HDR) gibt es im Archiv nicht. Echtes HDR fehlt ebenso, alle Dateien sind SDR (bt709), auch die 10-Bit-HEVC der Drohne. Android-HEVC fehlt, die Handy-Videos sind H.264. Punkt 14 (HDR-Standbild) wartet deshalb auf einen HDR10+-Clip vom Galaxy.

iPhone und Mac: nicht geprüft, skipped: Entscheidung Kilian am 2026-12-20, beide gehen nicht mehr in Runde B; dafür ist die Testinstanz da, auf der Nutzer mit iPhone und Mac die App ausprobieren können.

## Nachtrag 2026-12-20: HDR, Android-HEVC und WhatsApp (Punkte 14 und 16)

Testinstanz `0.1.0+58ca656`. Datei: neu am Galaxy S21 FE aufgenommen, HEVC Main 10, PQ (`smpte2084`), BT.2020, 720x1280 hochkant, 120 fps, 10,6 s, 19 MB. Ob die dynamischen HDR10+-Metadaten darin stecken, zeigt ffprobe nicht; geprüft ist HDR10.

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| HDR-Datei am Handy in die Web-App laden, Standbild übernehmen, mit dem angehaltenen Video vergleichen (Punkte 13 und 14) | passt (Kilian, mit eigenen Augen am HDR-Display des Galaxy): keine Fehler oder Mängel, das Standbild weicht nicht sichtbar ab. Damit ist auch Android-HEVC am Handy geprüft. | 26, 11 |
| Dieselbe Datei am PC, Edge 159 und Chrome 159, Standbild bei 2 s (Punkte 13 und 14) | passt: 720x1280, steht aufrecht, Standbild 540x960. Mittlere Farbe von Video (über Canvas) und Standbild gleich, RGB 110/114/112; auf dem Bildschirmfoto kein Unterschied. Grenze: Der Monitor ist kein HDR-Bildschirm (`dynamic-range: high` falsch), der Browser bildet Video und Standbild gleich auf SDR ab. | 26 |
| Report-Datei vom Handy per WhatsApp an sich selbst schicken und am PC laden (Punkt 16) | passt (Kilian). Mail und Signal: nicht geprüft, skipped: Kilian hat nur WhatsApp ausgeführt. | 23, 10 |

Damit sind alle Handpunkte von Runde B für Android und Windows erledigt; iPhone und Mac sind nach Kilians Entscheidung skipped (siehe oben). Punkt 17 (beide Instanzen nebeneinander) folgt nach der Inbetriebnahme der echten Instanz.

## Nachtrag 2026-12-20: beide Instanzen nebeneinander, PC (Punkt 17)

Windows 11, Edge 159. Echte Instanz `1.0.0+bb1f0b0`, Testinstanz `0.1.0+58ca656`. Kilian hat beide als Web-App installiert; die Reports legte Claude mit Playwright in Edge an, ein Profil für beide Adressen (dieselbe Trennung nach Herkunft, die auch die installierten Apps nutzen).

| Handgriff | Ergebnis | Ticket |
|---|---|---|
| Beide Instanzen in Edge installieren | passt: zwei MSIX-Pakete (`coachreport.3k-digital.de-…`, `test.coachreport.3k-digital.de-…`), im Startmenü „Coachreport“ und „Coachreport Test“. | 50 |
| Je einen Report anlegen, Übersichten vergleichen | passt: Die echte Instanz zeigt nur „Punkt 17 Echt“, die Testinstanz nur „Punkt 17 Test“; kein gemeinsamer Speicher. | 50 |
| Symbole, Namen und Kennzeichnung vergleichen | passt: Startmenü und Taskleiste zeigen das Spur-C auf Kupfer (echt) und auf Tinte (Test) nebeneinander, gut unterscheidbar. Titel „Coachreport“ gegen „Test · Coachreport“, Band nur in der Testinstanz, Manifest „Coachreport“ (`theme_color` #ffffff) gegen „Coachreport Test / CR Test“ (#14181c). | 50, 60, 61 |
| Dasselbe am Handy: Symbole, Statusleiste, Startbild | passt (Galaxy S21 FE, Android 16, Chrome 159; beide WebAPKs von Kilian installiert, Kaltstart per `am force-stop` und Launcher, Bildschirmfotos per adb): Auf dem Startbildschirm stehen beide Symbole, das Spur-C auf Kupfer (echt) und auf Tinte (Test); vor dem dunklen Hintergrundbild geht das Tinte-Feld auf, das weiße C bleibt erkennbar, wie in Ticket 60 hingenommen. Die Start-Animation zeigt das jeweilige Symbol; das Startbild mit weißem Grund steht bei beiden kürzer als 0,4 s und ist auf keinem Foto. Statusleiste der echten Instanz weiß mit dunklen Symbolen, der Testinstanz Tinte mit hellen Symbolen. Die echte Instanz zeigt „Noch kein Report“ und „Version 1.0.0“, die Testinstanz ihre 22 Reports mit Band: kein gemeinsamer Speicher. Einen eigenen Report hat Claude am Handy nicht angelegt, die leere Übersicht neben den 22 Reports belegt die Trennung schon. | 50, 60, 61 |
