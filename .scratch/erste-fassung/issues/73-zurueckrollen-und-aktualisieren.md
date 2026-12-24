# Wann darf der Betreiber zurückrollen, und wie kommt eine neue Version in mehrere offene Fenster?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`66-neue-versionen-alte-reports.md` regelt Anheben, Weichen und Weigerung. Das Audit des Specs (`../research/68-codex-audit-spec.md`, Befunde H6, H7) hat zwei Stellen gefunden, an denen die Antwort sich widerspricht oder eine Lücke lässt.

- **Zurückrollen (H6):** Ticket 66 erlaubt es nach einem gescheiterten Anheben („die Datenbank bleibt auf dem alten Stand“) und verbietet es nach einem Release mit Formatänderung, „das auf Geräten schon angehoben hat“. Der Betreiber einer App ohne Server und ohne Statistik weiß nicht, auf welchen Geräten das Anheben gelang. Was ist die Regel? Welche Folge hat ein Zurückrollen für die Geräte, die schon angehoben haben (sie sehen die Weigerungsseite, bis ein berichtigtes Release kommt), und ist das hinnehmbar?
- **Worauf die Warnung im Deploy-Skript hört:** auf die Formatnummer oder auf die Schema-Version? Eine erhöhte Schema-Version ohne neue Formatnummer führt in älterem Code ebenso zu `VersionError`.
- **„Solange ein Report offen ist, passiert nichts“ (H7):** So steht es in `12-installation-und-offline.md`. Ticket 66 lässt ein altes Fenster aber sofort weichen, auch mit offenem Report. Gilt der Satz nur für das eigene Fenster?
- **Service Worker bei mehreren Fenstern (H7):** Eine neue Version wartet, solange ein altes Fenster offen ist. „Greift beim nächsten Start“ stimmt nur, wenn alle Fenster geschlossen waren. Was tut „Jetzt aktualisieren“ mit den anderen offenen Fenstern?
- **Weichen, wenn das Sichern scheitert (H7):** Das alte Fenster sichert die letzte Eingabe, bevor es seine Datenbankverbindung schließt. Was, wenn das Speichern scheitert, ein Freitext noch nicht gesichert ist oder eine Videokopie läuft?
- **Der Umbau bleibt blockiert (H7):** Das alte Fenster reagiert nicht, etwa weil es eingefroren im Hintergrund liegt. Was zeigt das neue Fenster, und wie lange wartet es?
- **Wechsel des ausgelieferten Ordners:** Beim Umsetzen von `current` kann ein Gerät alte und neue Dateien gemischt laden. Was sichert zu, dass der Offline-Vorrat immer aus einer Version stammt?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Nachgeschlagen** (web.dev, „The service worker lifecycle“, https://web.dev/articles/service-worker-lifecycle, abgerufen am 2026-12-16):

- Ein neuer Service Worker wartet, bis der alte kein einziges Fenster mehr steuert. Neuladen eines Fensters reicht nicht, alle müssen geschlossen sein.
- `skipWaiting()` lässt ihn sofort übernehmen. Schon offene Fenster laufen dann mit altem Code unter dem neuen Service Worker weiter.
- Scheitert die Installation eines Updates, wird der neue Service Worker verworfen, und der alte bleibt aktiv.

Daraus folgt: „Greift beim nächsten Start“ aus `12-installation-und-offline.md` stimmt nur, wenn vorher alle Fenster geschlossen waren.

### Zurückrollen

- Zurückrollen über eine Änderung der Datenform hinweg ist erlaubt, aber als Notausgang: nur, wenn die neue Version unbrauchbar ist. Der Normalfall ist die berichtigte Version.
- Das Deploy-Skript verlangt dafür eine ausdrückliche Bestätigung und nennt die Folge.
- **Die Folge:** Geräte, deren Anheben schon gelang, sehen danach die Weigerungsseite aus `66-neue-versionen-alte-reports.md`, bis eine berichtigte Version kommt. Verloren geht nichts. Geräte, bei denen das Anheben scheiterte, arbeiten mit der alten Version sofort weiter. Welche Gruppe größer ist, weiß der Betreiber nicht.
- **Eine einmal veröffentlichte Formatnummer wird nie neu belegt.** Die Berichtigung bekommt immer die nächste Nummer und hebt auch die Reports an, die die fehlerhafte Version schon angehoben hat. Dasselbe gilt für die Schema-Version.
- Damit ist der Widerspruch in Ticket 66 aufgelöst: „Nicht zurückrollen“ ist die Regel für den Normalfall, „der Betreiber kann zurückrollen“ beschreibt den Notausgang.

### Worauf die Warnung im Deploy-Skript hört

- Auf die Schema-Version. Jede Formatänderung erhöht sie ohnehin, und auch eine Schema-Erhöhung ohne neue Formatnummer sperrt älteren Code aus.
- Der Build schreibt App-Version, Schema-Version und Formatnummer in eine kleine Datei im Release-Ordner. Das Skript vergleicht Ziel und laufenden Stand.

### „Solange ein Report offen ist, passiert nichts“

Der Satz gilt für das eigene Fenster: Die App lädt sich mit offenem Report nie von selbst neu. Das Weichen ist die eine Ausnahme, und sie setzt voraus, dass jemand in einem anderen Fenster die neue Version gestartet hat.

### Mehrere offene Fenster

- Die neue Version greift, wenn alle Fenster geschlossen waren oder jemand „Jetzt aktualisieren“ tippt.
- „Neue Version bereit“ steht in der Übersicht jedes Fensters, solange eine wartet.
- Jedes alte Fenster weicht, sobald eine neue Version übernimmt, mit oder ohne Änderung der Datenform. Es zeigt dieselbe Seite wie in Ticket 66: „In einem anderen Fenster läuft eine neuere Version.“ mit „Neu laden“.
- So gibt es nur einen Fall, und kein Fenster arbeitet mit altem Code und neuem Vorrat.

### Weichen, wenn etwas nicht fertig ist

- Das alte Fenster sichert zuerst, wartet darauf höchstens zwei Sekunden und weicht dann in jedem Fall, damit es das neue nicht aufhält.
- Ließ sich ein Text nicht sichern, zeigt die Seite ihn an: „Diese Eingabe wurde nicht mehr gespeichert:“ mit dem Text und dem Knopf „Kopieren“.
- Eine laufende Videokopie bricht ab. Der Rest wird aufgeräumt, und beim Ersetzen bleibt das alte Video am Report (`70-video-und-report-konsistent.md`).

### Der Umbau bleibt blockiert

- Das neue Fenster wartet und zeigt nach drei Sekunden: „‹Name der Instanz› ist noch in einem anderen Fenster geöffnet. Schließe es oder lade es dort neu.“
- Es geht von selbst weiter, sobald der Weg frei ist. Einen Abbruch nach Zeit gibt es nicht, weil die App ohne Umbau nicht arbeiten kann.

### Wechsel des ausgelieferten Ordners

- Der Service Worker legt den Vorrat je Version in einem eigenen Cache an, ganz oder gar nicht. Scheitert eine Datei, bleibt die alte Version aktiv, und die neue wird später erneut versucht.
- Für den ersten Besuch ohne Service Worker: Scheitert das Laden eines Programmteils, lädt die Startseite einmal neu, statt halb zu laufen.
- Der Release-Ordner hält alle Dateien seiner Version vollständig vor.

### Für den Umsetzungsplan

- Ein Test öffnet zwei Fenster, aktualisiert eines und belegt, dass das andere weicht, auch ohne Änderung der Datenform.
- Ein Test belegt, dass ein nicht gesicherter Text auf der Seite des weichenden Fensters steht.
- Das Deploy-Skript liest die Datei mit den drei Nummern und verlangt beim Zurückrollen über eine niedrigere Schema-Version die Bestätigung.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `12-installation-und-offline.md`: „greift beim nächsten Start“ wird genauer, und der Satz zum offenen Report gilt nur für das eigene Fenster.
- `66-neue-versionen-alte-reports.md`: die Regel zum Zurückrollen, das Weichen auch ohne Änderung der Datenform, die Warnung auf die Schema-Version.
- `49-auslieferung.md`: die Datei mit den drei Nummern im Release-Ordner und die Bestätigung im Deploy-Skript.

Neue Tickets sind keine entstanden.
