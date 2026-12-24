# Wie kommt eine Report-Datei aus der App heraus und wieder hinein?

Type: research
Mode: AFK
Status: resolved
Assignee: Research-Subagent (2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Ein Report soll sich am Handy als Datei exportieren und am PC importieren lassen (Eingaben und Standbilder, ohne Video, also einige hundert Kilobyte bis wenige Megabyte). Welche Wege tragen in iOS Safari, Chrome auf iOS, der installierten Web-App auf iOS, Chrome auf Android und Chrome oder Edge am PC?

- Teilen: Web Share API mit Dateien (`navigator.canShare({ files })`). Welche Dateitypen und Endungen sind je Browser zugelassen, was passiert mit einer eigenen Endung oder einem eigenen MIME-Typ?
- Speichern: Download über `<a download>` mit Blob-Adresse. Wo landet die Datei auf iOS, funktioniert das in der installierten Web-App, gibt es Fallen bei Dateiname und Typ?
- Öffnen: `<input type="file">` mit `accept` für eine eigene Endung auf iOS und Android (Dateien-App, ausgegraute Einträge), Ziehen und Ablegen am PC, File Handling API für installierte Web-Apps am PC.
- Folgerung für das Format: Was spricht aus Sicht der Browser für eine einzelne JSON-Datei mit eingebetteten Bildern, für ein ZIP oder für eine eigene Endung?
- Dasselbe für das fertige PDF: Welcher Weg (Teilen oder Speichern) ist in der installierten Web-App auf iOS verlässlich?

Jede Aussage mit Quelle und Stand. Erstquellen: MDN, web.dev und Chrome-Doku, WebKit-Blog und WebKit-Fehlerdatenbank, die W3C-Spezifikationen.

## Answer

Befunde: [research/03-dateien-teilen-und-laden.md](../research/03-dateien-teilen-und-laden.md)

- Chromium (Android, Windows) teilt nur Dateien auf einer festen Liste (PDF, Bilder, Audio, Video, Text). `.json`, `.zip` und eigene Endungen scheitern in `share()` mit `NotAllowedError`, obwohl `canShare` `true` liefert.
- WebKit (Safari, Chrome auf iOS, installierte Web-App) filtert beim Teilen nicht nach Typ; unbekannte Endungen gelten als generische Daten.
- `<a download>` mit Blob geht in iOS Safari (ab iOS 13), auf Android und am PC. In der installierten Web-App auf iOS führt ein Download laut offenem WebKit-Fehler 290847 in eine Sackgasse ohne Rückweg; seit iOS 26 öffnet jede Home-Bildschirm-Seite als Web-App.
- `accept` mit eigener Endung greift auf iOS nicht wie gedacht (unbekannte Endungen werden ignoriert oder ausgegraut); Umweg `application/octet-stream`. Android lässt bei unbekannter Endung alle Dateien wählen.
- Am PC tragen Ziehen und Ablegen sowie die File Handling API (Chrome/Edge ab 102, nur installiert, eigene Endung ausdrücklich vorgesehen).
- Kein Format lässt sich auf Android und am PC teilen; der Export braucht je Umfeld einen anderen Weg (Teilen auf iOS, Speichern auf Android und PC).
- PDF in der installierten Web-App auf iOS: Teilen ist der verlässlichere Weg, sofern das PDF binnen fünf Sekunden nach dem Tipp an `share()` geht.
- Mehrere Kernaussagen stützen sich auf Fehlerberichte ohne Herstellerantwort; die Befunddatei listet zehn Prüfungen am Gerät.

Folgetickets aus den Befunden:

- [Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?](23-geraetetest-dateien.md)
- [Wie verlässt das PDF die App?](24-pdf-weg.md)
- Die Fragen zum Weg je Umfeld, zur Tarnung als zugelassener Typ und zu `file_handlers` stehen jetzt in [Wie sieht die Report-Datei aus, und was passiert beim Import?](10-export-und-import.md).
