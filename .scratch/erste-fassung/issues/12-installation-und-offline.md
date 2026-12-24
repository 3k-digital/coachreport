# Wann und wie fordert die App zur Installation auf, und was gilt offline?

Type: grilling
Status: resolved
Assignee: —
Blocked by: 02, 05, 21
Sperre aufgehoben: 22 und 32 (Kilian, 2026-12-15). Die Gerätebefunde gehen als Annahmen ein, ein abweichender Befund macht das Ticket wieder auf.
Part of: ../map.md

## Question

Die App soll auf iOS eindeutig zur Installation auffordern, in Safari und in Chrome, und offline laufen. Der übernommene Service Worker hält die ganze App vor und übernimmt neue Versionen sofort.

- Zeitpunkt: Erscheint der Hinweis vor dem ersten Report, oder darf man ohne Installation anfangen? Befund aus `02-speichergrenzen.md`: Auf iOS haben Tab und installierte App getrennten Speicher, und im Tab löscht Safari nach sieben Nutzungstagen ohne Interaktion.
- Was tut die App, wenn auf iOS schon Reports im Tab liegen und dann installiert wird: Reports erst nach der Installation zulassen, den Wechsel über Export und Import begleiten oder nur erklären?
- Form: eigene Seite, Banner oder Schritt beim ersten Start? Je Browser der passende Menüweg, mit Bildern oder nur Text?
- Lässt sich der Hinweis wegklicken, und kommt er wieder?
- Android und PC: derselbe Hinweis, ein eigener Installationsknopf (`<install>` und `navigator.install()` ab Chrome und Edge 158, `beforeinstallprompt` als Rückfall) oder gar nichts?
- iOS seit Version 26: Beim Hinzufügen entscheidet der Schalter „Als Web-App öffnen“, ob eine Web-App oder ein Lesezeichen entsteht. Wie führt der Hinweis daran vorbei, und erkennt die App ein Lesezeichen?
- In-App-Browser (Link aus einem Messenger geöffnet) lassen sich nicht sicher erkennen. Verweist die App dort auf „In Safari öffnen“, oder behandelt sie den Fall nicht eigens?
- Was tut die App in einem Browser, der sie nicht installieren kann, oder im privaten Modus?
- Offline: Was genau liegt im Vorrat, und woran sieht man, dass die App bereit für den Hang ist?
- Neue Version der App: sofort übernehmen wie bisher, oder mit Hinweis? Was passiert mit einem Report, der gerade bearbeitet wird?
- Der Feedback-Knopf braucht Netz. Was zeigt er offline?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16. Die Gerätetests „Wie geht Android mit dem Speicher der App um?“ (`22-geraetetest.md`) und „Was zeigt das iPhone bei Speicher und Installation?“ (`32-geraetetest-ios.md`) lagen nicht vor. Was sie prüfen sollten, geht als Annahme ein, die Liste steht am Ende.

### iPhone und iPad: nur installiert

- Reports gibt es auf iPhone und iPad nur in der installierten Web-App. Im Tab zeigt die App ausschließlich die Installationsseite, ohne Übersicht und ohne Report. Einen Weg daran vorbei gibt es in einer Instanz nicht, nur in der Entwicklungsversion.
- Damit entsteht im Tab nie ein Report, und die Frage nach dem Umzug in die installierte Web-App entfällt.
- „Installiert“ erkennt die App an `display-mode: standalone` oder `navigator.standalone`. Das iPad meldet sich als Mac und wird über Berührungspunkte unterschieden.
- Ein Lesezeichen (Schalter „Als Web-App öffnen“ aus) öffnet im Tab und landet wieder auf der Installationsseite. Die App erkennt es nicht eigens.
- Verworfen: die Installationsseite überspringbar machen („Erst ausprobieren“) oder im Tab voll arbeiten lassen. Beides bräuchte einen begleiteten Umzug über Report-Dateien, und im Tab löscht Safari nach sieben Nutzungstagen ohne Interaktion.
- Preis: Wer auf dem iPhone nicht installieren kann oder will, nutzt Coachreport dort nicht.

### Die Installationsseite

- Oben zwei Sätze, was Coachreport ist und warum es installiert werden muss: Reports bleiben nur so erhalten, und die App läuft dann offline. Dazu der Satz, dass der erste Start der installierten Web-App Netz braucht, weil sie ihren Vorrat erst dann anlegt.
- Darunter nummerierte Schritte als Text, mit dem Teilen-Symbol als kleine Zeichnung im Satz. Keine Bildschirmfotos, sie veralten mit jedem iOS und müssten je Browser, Tablayout und Version vorliegen.
- Der Browser wird am User-Agent erkannt. Chrome (`CriOS`) bekommt den Chrome-Weg, alles andere den Safari-Weg.
- Die iOS-Version wird nicht erkannt. Safari schreibt sie im User-Agent seit 26 nicht mehr fort (aus dem Gedächtnis, in den Befunden nicht belegt), und die Entscheidung hängt daran nicht: Eine Fassung der Schritte deckt iOS 17 bis 27 mit bedingten Sätzen: „Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an.“ und „Teilen, bei kompakter Leiste vorher ‚…‘“.
- Unter den Schritten steht immer: „Kein ‚Zum Home-Bildschirm‘ im Menü? Dann läuft die Seite in einer anderen App. Öffne sie in Safari.“ Daneben ein Knopf „Adresse kopieren“. In-App-Browser werden nicht erkannt, der Satz schadet in Safari nicht.
- Im Fuß stehen Impressum, Datenschutz, „Über“, Drittlizenzen und Zusatzerlaubnis, weil sie ohne Installation lesbar sein müssen.
- Der Feedback-Knopf ist auch hier da, sofern die Instanz einen hat.
- Der genaue Wortlaut der Schritte folgt den Beschriftungen am Gerät und wird in der Schlussrunde geprüft.

### In der installierten Web-App auf iPhone und iPad

Neben der Speicheranzeige der Übersicht steht ein Satz: „Wer Coachreport vom Home-Bildschirm entfernt, löscht alle Reports.“ Belegt ist das nur durch Sekundärquellen. Die App warnt vorsichtshalber, bei abweichendem Befund fällt der Satz.

### Android und PC

- Der Tab arbeitet voll, weil Tab und installierte App dort nach heutiger Annahme denselben Speicher nutzen.
- Die Übersicht zeigt einen leisen Knopf „Installieren“, wo der Browser es anbietet: `<install>` und `navigator.install()` ab Chrome und Edge 158, sonst `beforeinstallprompt`. Der Knopf lässt sich nicht wegklicken und verschwindet, sobald die App installiert läuft. Ein Banner gibt es nicht.
- Browser ohne diese Möglichkeit sehen nichts, auch keine Anleitung mit Menüweg. Sie sind nur geduldet.
- Der leise Hinweis aus „Wie speichert die App mehrere Reports mit je eigenem Video?“ (`09-speichermodell.md`), dass der Browser Reports bei Platzmangel löschen kann, verweist auf denselben Knopf.
- Safari am Mac arbeitet im Tab. Der Hinweis nennt dort in einem Satz, dass Safari nach sieben Tagen ohne Nutzung löscht und „Zum Dock hinzufügen“ davor schützt, ohne Anleitung.

### Offline

- Der Service Worker hält beim ersten Laden die ganze App vor: alle Seiten samt Pflichtangaben, die Schriften für Oberfläche und PDF, den Worker für das Video und die Symbole. Der Katalog ist eingebaut.
- Im Fuß der Übersicht steht eine Zeile mit drei möglichen Zuständen: „Wird für offline vorbereitet …“, danach „Offline bereit · Version x.y.z“, und ohne Service Worker „Offline in diesem Browser nicht verfügbar“.
- Der Service Worker ist eine weiche Voraussetzung, die App läuft ohne ihn nur mit Netz. Der private Modus endet schon nach dem Speichermodell auf der Hinweisseite.

### Neue Version der App

- Eine neue Version lädt im Hintergrund und wartet. Sie greift beim nächsten Start der App, nicht mehr sofort wie in der Workshop-App.
- Zusätzlich zeigt die Übersicht „Neue Version bereit“ mit dem Knopf „Jetzt aktualisieren“, weil eine installierte Web-App auf dem iPhone selten wirklich beendet wird.
- Solange ein Report offen ist, passiert nichts. Weil jede Eingabe sofort gespeichert wird, ist das Neuladen von der Übersicht aus gefahrlos, und die Datenbank wird nie umgebaut, während ein altes Fenster noch schreibt.

### Feedback-Knopf ohne Netz

Der Knopf bleibt, das Formular öffnet. Die App prüft die Verbindung nicht vorab, weil `navigator.onLine` in beide Richtungen irrt, sondern versucht zu senden. Scheitert es, steht dort „Senden ging nicht. Bist du offline?“, und der Text bleibt im Feld, solange die App offen ist. Eine Warteschlange gibt es nicht, sie widerspräche dem Satz über dem Sende-Knopf.

### Annahmen bis zu den Gerätetests

Kippt eine davon, wird dieses Ticket wieder aufgemacht. Die Prüfpunkte stehen in `32-geraetetest-ios.md` und `22-geraetetest.md`.

- Eine aus Safari oder aus Chrome hinzugefügte Web-App meldet sich über `display-mode: standalone` oder `navigator.standalone`, ein Lesezeichen nicht.
- Die bedingten Sätze der Installationsseite passen zu den Beschriftungen unter iOS 17, 18, 26 und 27, in Safari bei jedem Tablayout und in Chrome.
- Das iPad lässt sich über Berührungspunkte vom Mac unterscheiden.
- Das Entfernen vom Home-Bildschirm löscht die Reports der Web-App.
- Die installierte Web-App startet nach dem ersten Laden im Flugmodus.
- Auf Android teilen sich Chrome-Tab und installierte App den Speicher.

### Glossar

Neu in `GLOSSARY.md`: „Web-App“ und „Installationsseite“.

## Comments

2026-12-20: Runde A, Windows, Nachtrag (Prüfblatt-Zeile Installation): Edge 159, von Hand. Geprüft wurde die App, die die Testinstanz inzwischen ausliefert, nicht die Probeseite. Der Knopf „Installieren“ der App tat nichts; Ursache und Fix in `97-installieren-knopf-ohne-wirkung.md` (Manifest ohne `id`, `navigator.install()` lehnt mit `DataError` ab, behoben in `58ca656`, danach öffnet der Knopf den Dialog in Edge und Chrome). Über „App installieren“ im Edge-Menü ging die Installation: eigenes Fenster, Windows bot Startmenü-Eintrag und Anheften an. Edge legt die App als MSIX-Paket an, nicht als Verknüpfung wie Chrome. Beleg: `runde-a/pruefblatt-windows.md`.
