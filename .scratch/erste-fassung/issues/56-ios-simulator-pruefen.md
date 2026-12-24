# Was zeigt der iOS-Simulator aus Xcode, was Playwright-WebKit unter Windows nicht zeigt?

Type: task
Mode: HITL (Kilian bedient den Simulator, sobald ein Mac verfügbar ist)
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: 31
Part of: ../map.md

## Question

„Womit lässt sich iOS ohne iPhone nachbilden?“ (`31-ios-ersatztests.md`) hat Playwright mit WebKit unter Windows geprüft. Dort fehlen die Teile, auf die es bei iOS ankommt: kein Home-Bildschirm, kein Teilen-Menü, kein `navigator.standalone`, kein `createSyncAccessHandle()` in OPFS, kein `requestVideoFrameCallback`, und Videos laufen über die Medienschicht von Windows statt über die von Apple. Ein Mac stand nicht zur Verfügung, deshalb ist offen, wie viel davon der iOS-Simulator aus Xcode zeigt.

Mit der Probeseite unter `.scratch/erste-fassung/prototype/geraetetest/` (Start siehe dortige `README.md`, auf dem Mac genügt `http://localhost:8787/` im Simulator, weil der Simulator den Rechner unter `localhost` erreicht; das ist nicht geprüft) ist je Punkt festzuhalten: geht im Simulator, geht nicht, oder weicht vom echten Gerät erkennbar ab.

- Safari im Simulator: „Zu Home-Bildschirm hinzufügen“ mit dem Schalter „Als Web-App öffnen“. Startet die Web-App eigenständig, und melden `display-mode` und `navigator.standalone` „installiert“?
- Getrennter Speicher: „Marke setzen“ im Safari-Tab, in der Web-App „Marken lesen“, und umgekehrt.
- Symbol vom Home-Bildschirm entfernen und neu hinzufügen: Sind die Marken weg?
- Websitedaten von Safari löschen (Einstellungen › Apps › Safari): Bleiben die Daten der Web-App?
- OPFS: „Nach OPFS schreiben“ mit künstlichen 500 MB und mit einem Video, danach „Aus OPFS laden“ und abspielen, springen, Einzelbild. Dazu „Schreiben und abbrechen“ und „Speicher voll“.
- Blob in IndexedDB mit 500 MB über einen Neustart der Web-App, „Error preparing Blob/File“?
- Video: Bildprobe, Standbild ohne `play()`, Einzelbildschritt mit `requestVideoFrameCallback`, Hochkant-Video, HEVC und HDR aus `testvideos/`.
- Teilen: Erscheint das Teilen-Menü mit „In Dateien sichern“ für PDF und `.coachreport.txt`, aus Tab und Web-App? Kehrt die Web-App danach zurück? Wie heißt die Datei in „Dateien“?
- `<a download>` in der Web-App: Sackgasse wie in WebKit-Fehler 290847 oder Rückweg?
- Dateiwähler mit den fünf `accept`-Varianten: Was ist ausgegraut?
- Offline-Start der Web-App, nachdem der Mac das Netz trennt.
- Chrome für iOS lässt sich im Simulator nicht aus dem App Store installieren. Ob es einen anderen Weg gibt, ist offen; ohne ihn bleiben die Chrome-Punkte am echten Gerät.
- Welche iOS-Versionen bietet die installierte Xcode-Version als Simulator an (Mindestfassung iOS 17 aus `21-mindestfassungen.md`)?

Die Antwort hält je Punkt Xcode-Version, iOS-Version des Simulators, Ergebnis und die Einschätzung fest, ob der Simulator den Punkt für die Schlussrunde ersetzt oder nur vorprüft. Was nur das echte Gerät zeigt (Speicherdruck, Arbeitsspeicher, Messenger, Kamera-Videos des Geräts), bleibt in `32-geraetetest-ios.md`.

Dass der Simulator das Hinzufügen zum Home-Bildschirm überhaupt kann, ist nicht belegt. Apples archivierter „Simulator User Guide“ nennt nur das Testen von Web-Apps in Safari im Simulator (https://developer.apple.com/library/archive/documentation/IDEs/Conceptual/iOS_Simulator_Guide/GettingStartedwithiOSSimulator/GettingStartedwithiOSSimulator.html).

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

Entfällt mit Ticket 85 (Kilian, 2026-12-17): Runde A prüft iPhone und Mac nur im Kurzlauf am echten Gerät, Runde B mit einem geliehenen iPhone. Der Simulator ersetzt beides nicht.

Die Punkte dieses Tickets stehen als Tabelle „iOS-Simulator“ unter „Mac“ in `runde-a/fuer-das-dauerhafte-pruefblatt.md`, zu prüfen nur, wenn Xcode zur Hand ist, sonst `skipped: kein Xcode`.
