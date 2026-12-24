# Wie installiert man eine Web-App unter iOS, und woran erkennt die App das?

Type: research
Mode: AFK
Status: resolved
Assignee: Research-Subagent (2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Im Workshop hatten iOS-Nutzer\*innen ohne vorher installierte App Mühe, eines der Geräte lief mit Chrome auf iOS. Coachreport soll deshalb eindeutig zur Installation auffordern.

- Wie fügt man eine Web-App auf aktuellen iOS-Versionen zum Home-Bildschirm hinzu: in Safari, in Chrome, in anderen Browsern (Firefox, Edge)? Genaue Menüwege, seit welcher iOS-Version, Besonderheiten in der EU.
- Woran erkennt die Seite, ob sie installiert läuft (`display-mode: standalone`, `navigator.standalone`), und in welchem Browser sie gerade läuft, damit der Hinweis den richtigen Menüweg zeigt?
- Was gilt auf Android und am PC: `beforeinstallprompt`, Installieren aus dem Browser-Menü, Verhalten in Edge?
- Offline: Was gilt für Service Worker und Cache in jeder Variante (Safari-Tab, installierte Web-App, Chrome auf iOS), und gibt es Grenzen für die Größe des Vorrats?
- Was passiert mit einer installierten Web-App bei einem iOS-Update oder wenn man sie vom Home-Bildschirm entfernt (Daten weg oder nicht)?

Die Frage, ob sich Safari-Tab und installierte App den Gerätespeicher teilen, klärt „Wie viel Speicher bekommt die App, und wann verliert sie ihn?“ (`02-speichergrenzen.md`).

Jede Aussage mit Quelle und Stand. Erstquellen: WebKit-Blog, Apple-Dokumentation, MDN, web.dev und Chrome-Doku.

## Answer

Befunde: [research/05-ios-installation.md](../research/05-ios-installation.md)

- Safari (iOS 27, Apple-Hilfe): „Seitenmenü“ › „Teilen“ (bei Tablayout „Unten“/„Oben“ direkt „Teilen“) › „Zu Home-Bildschirm hinzufügen“ › „Als Web-App öffnen“ an › „Hinzufügen“. Seit iOS 26 öffnet jede hinzugefügte Seite standardmäßig als Web-App; wer den Schalter ausschaltet, bekommt ein Lesezeichen.
- Chrome auf iOS (Google-Hilfe): „Teilen“ rechts in der Adressleiste › „Zum Startbildschirm hinzufügen“ › „Hinzufügen“. Drittbrowser können das seit iOS 16.4. Für Firefox gibt es nur eine englische Mozilla-Anleitung, für Edge nur Sekundärquellen. Die Beschriftungen unter iOS 27 sind am Gerät zu prüfen.
- Erkennung: `display-mode: standalone` (iOS ab 12.2) und `navigator.standalone`; Browser per User-Agent `CriOS`, `FxiOS` (fehlt auf dem iPad), `EdgiOS`. In-App-Browser lassen sich nicht zuverlässig erkennen; seit iOS 17 kann der Safari View Controller „Zum Home-Bildschirm“, eigene Webviews können es nicht.
- Offline: Im Safari-Tab löscht WebKit nach 7 Tagen ohne Nutzung auch Service-Worker-Registrierung und Cache. Die installierte Web-App ist davon ausgenommen und hat von Safari getrennten Speicher. Kontingent seit iOS 17: bis 60 % des Geräts je Ursprung, gleich für Tab und Web-App. Für Chrome-Tabs auf iOS ist die Frist nicht belegt.
- Android/PC: `beforeinstallprompt` nur in Chromium; seit Chrome und Edge 158 (November 2026) zusätzlich `<install>` und `navigator.install()`. Menüwege in Chrome und Edge sind auf Deutsch belegt; Edge installiert auch Seiten ohne PWA.
- EU: Apple wollte Home-Bildschirm-Web-Apps mit iOS 17.4 abschalten und hat das am 01.03.2024 zurückgenommen; auf der heutigen Apple-Seite steht der Abschnitt nicht mehr.
- Nicht belegt: was ein iOS-Update, das Entfernen vom Home-Bildschirm und das Löschen der Safari-Websitedaten mit den Daten der Web-App machen. Nur Sekundärquellen sagen, dass das Entfernen die Daten löscht. Liste „Am Gerät zu prüfen“ in der Befunddatei.

Folgetickets aus den Befunden:

- Die Prüfungen am Gerät stehen in [Was zeigt das iPhone bei Speicher und Installation?](32-geraetetest-ios.md).
- Die Fragen zu Reports im Tab, zu In-App-Browsern, zum Schalter „Als Web-App öffnen“ und zum eigenen Installationsknopf stehen jetzt in [Wann und wie fordert die App zur Installation auf, und was gilt offline?](12-installation-und-offline.md).
- Die Mindestfassung klärt [Welche Geräte- und Browser-Fassungen trägt die erste Fassung mindestens?](21-mindestfassungen.md).
