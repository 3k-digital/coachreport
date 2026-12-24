# Welche Geräte- und Browserversionen trägt die erste Fassung mindestens?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 04, 05
Part of: ../map.md

## Question

Mehrere Entscheidungen hängen daran, ab welcher Version von iOS, Android und den Browsern Coachreport laufen muss. Aufgetaucht in „Wie viel Speicher bekommt die App, und wann verliert sie ihn?“ (`02-speichergrenzen.md`).

- iOS: ab welcher Version? Daran hängen der Schreibweg für große Videos (OPFS mit `createWritable()` erst ab Safari 26, `createSyncAccessHandle()` im Worker ab 15.2, Blob in IndexedDB überall, aber mit Fehlergeschichte), die Installation aus Chrome (ab 16.4), die Speicherpolitik mit 60 % und `estimate()` (ab 17) und „Als Web-App öffnen“ als Standard (ab 26).
- Android und PC: ab welcher Version von Chrome und Edge? Der eigene Installationsknopf (`<install>`, `navigator.install()`) kam erst mit Version 158, Teilen von Dateien am PC mit Chrome 89 und Edge 81.
- Video: `requestVideoFrameCallback` gibt es ab Chrome 83 und Safari 15.4, WebCodecs ab Chrome 94 und Safari 16.4, HEVC in Chrome und Edge ab 107.
- Was tut die App auf einem Gerät unter der Mindestversion: Hinweis und Schluss, oder läuft sie eingeschränkt weiter?
- Safari am Mac, Firefox, Tablets: unterstützt, geduldet oder ausdrücklich nicht?
- Welche Geräte stehen für Tests wirklich zur Verfügung? Eine Mindestversion, die niemand prüfen kann, ist nur eine Behauptung.

## Answer

Entschieden im Grilling am 2026-12-15. Die Fakten zu den Versionen stammen aus den Befunden [02](../research/02-speichergrenzen.md), [03](../research/03-dateien-teilen-und-laden.md), [04](../research/04-videoformate.md) und [05](../research/05-ios-installation.md), Stand der Quellen bis Dezember 2026.

### Drei Stufen

Eine Version bekommt eine von drei Stufen. Das README nennt „geprüft auf …“ und „sollte laufen ab …“ getrennt, damit niemand eine Zusage liest, die keiner gedeckt hat.

- **Geprüft:** Das Erfolgskriterium wird dort vor jeder Veröffentlichung durchgespielt.
  - Laufend: Android-Handy (Chrome) und Windows-PC (Chrome und Edge), jeweils in der Version des Testgeräts.
  - Schlussrunde mit echten Geräten: iPhone (Safari und Chrome) und ein Mac (Safari). Diese Geräte stehen nicht dauerhaft zur Verfügung und werden für die Runde beschafft.
- **Unterstützt ab:** Mindestversionen, die sich aus den benötigten Browserfunktionen ableiten. Fehler dort werden behoben, aber nicht jede Version wird getestet.
  - **iOS 17**, für Safari und Chrome. Ab 17 gilt die heutige Speicherpolitik (bis etwa 60 % je Adresse ohne Nachfrage), dazu kommen `navigator.storage.estimate()` und „Zum Home-Bildschirm“ aus Safari View Controller. Installation aus Chrome geht ab 16.4, `requestVideoFrameCallback` ab 15.4, WebCodecs ab 16.4.
  - **Chrome und Edge 109**, auf Android und am PC. 109 ist die Version, ab der Chrome auf Android OPFS kann, das Neueste, was die App sicher braucht. Alles andere liegt darunter: HEVC ab 107, WebCodecs ab 94, Teilen von Dateien am PC ab Chrome 89 und Edge 81, `requestVideoFrameCallback` ab 83, `estimate()` ab 61. Eine eigene Android-Mindestversion gibt es nicht, sie ergibt sich aus der Mindestversion von Chrome.
- **Geduldet:** Die App sperrt nichts und verspricht nichts. Das gilt für Safari am Mac, Firefox (auch auf iOS), Edge auf iOS, Samsung Internet, iPad und Android-Tablets. Safari am Mac und Samsung Internet sieht die Schlussrunde einmal an, ohne Zusage. Welches Layout ein Tablet bekommt, entscheiden die Tickets zur Handy- und PC-Oberfläche.

Verworfen wurde iOS 26 als Mindestversion. Es hätte einen Schreibweg (`createWritable()`) und eine Installationsanleitung bedeutet, aber jedes iPhone ausgeschlossen, das iOS 26 nicht mehr bekommt. Verworfen wurde auch iOS 16.4, weil es kaum mehr Geräte bringt und die ältere Speicherpolitik (1 GB, dann Nachfrage) ohne `estimate()` hat.

### Unter der Mindestversion

Die App prüft beim Start Funktionen, keine Versionsnummern aus dem User-Agent. Fehlt eine harte Voraussetzung, erscheint eine Hinweisseite und die App endet dort. So kann Speichern nicht still scheitern und Eingaben verlieren. Weiche Funktionen fallen weg oder bekommen einen Hinweis an der Stelle, etwa der eigene Installationsknopf (erst ab Chrome und Edge 158, sonst `beforeinstallprompt`) oder HEVC am PC. Welche Funktionen hart sind, legt „Wie speichert die App mehrere Reports mit je eigenem Video?“ fest.

### iOS ohne iPhone

Bis zur Schlussrunde wird iOS nur zum Teil nachgebildet: die WebKit-Engine über Playwright unter Windows und, sobald ein Mac da ist, der iOS-Simulator. Was sich damit prüfen lässt, klärt [Womit lässt sich iOS ohne iPhone nachbilden?](31-ios-ersatztests.md). Installation, getrennter Speicher von Tab und Web-App, die Sieben-Tage-Regel, das Teilen-Menü und die Download-Sackgasse hängen am iOS-System und brauchen ein echtes Gerät. Ein Cloud-Gerätelabor kommt vorerst nicht zum Einsatz.

### Folgen für andere Tickets

- **Speichermodell** („Wie speichert die App mehrere Reports mit je eigenem Video?“): Videos werden auf iOS nicht über `createWritable()` geschrieben (erst ab Safari 26), sondern über IndexedDB oder OPFS mit `createSyncAccessHandle()` im Worker (ab 15.2). Das Ticket legt die harten Startvoraussetzungen fest.
- **Installation** („Wann und wie fordert die App zur Installation auf, und was gilt offline?“): Die Anleitung braucht für iOS 17 und 18 eine Variante ohne den Schalter „Als Web-App öffnen“, für iOS 26 und neuer eine mit ihm.
- **Reihenfolge der Gerätetests:** Der iOS-Gerätetest [Was zeigt das iPhone bei Speicher und Installation?](32-geraetetest-ios.md) soll mit geliehenem iPhone und Mac laufen, bevor Speichermodell und Installation entschieden werden. Ein Fund wie der Blob-Fehler in WebKit ändert das Speichermodell, und das ist nach der Umsetzung teuer. Wann die Geräte verfügbar sind, ist offen. Kommen sie nicht rechtzeitig, kann Kilian die Sperre dieser beiden Tickets aufheben. Dann planen beide vorsichtig, etwa mit gestückelt gespeichertem Video und Arbeit auf iOS nur in der installierten App, und die Schlussrunde bestätigt oder kippt das.
