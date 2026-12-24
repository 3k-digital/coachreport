# Wie laufen die Übergänge ab, wenn eine andere Version übernimmt, während Fenster offen sind?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`73-zurueckrollen-und-aktualisieren.md` hat entschieden, wann eine neue Version greift und dass jedes alte Fenster weicht. Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund M5 und Restrisiko R2) nennt Übergänge, die dabei offen bleiben. Die Session hat sie am dritten Entwurf gegengelesen (Abschnitte 9.5, 10.4, 12.2 und 15).

- **Woran ein altes Fenster die Übernahme erkennt.** Ändert sich die Datenform, kommt `versionchange`. Ohne Änderung der Datenform gibt es kein Ereignis der Datenbank. Der Spec verlangt das Weichen trotzdem, nennt aber kein Signal. Naheliegend ist das Ereignis des Service Workers beim Wechsel der steuernden Version; das ist nachzuschlagen, bevor es im Spec steht.
- **Wortlaut beim Weichen.** „In einem anderen Fenster läuft eine neuere Version.“ passt nicht, wenn man selbst „Jetzt aktualisieren“ getippt hat, und nicht nach einem Zurückrollen, bei dem die übernehmende Version älter ist. Ein Satz für alle Fälle oder mehrere?
- **Was das weichende Fenster freigibt.** Geregelt ist das Schließen der Datenbank und der Abbruch der Kopie. Gibt es auch die Sperre des Reports frei, obwohl es offen bleibt und seine Seite zeigt?
- **Mehr als ein ungesicherter Text, und die Frist von zwei Sekunden (R2).** Die Seite zeigt einen nicht gesicherten Text. Was gilt bei mehreren Feldern, und was, wenn eine Transaktion nach Ablauf der Frist noch läuft?
- **Vorrat je Version auf der Testinstanz.** Die Testinstanz liefert beliebige Stände mit derselben App-Version aus (Spec 15), der Service Worker legt den Vorrat „je Version“ an (Spec 9.5). Woran hängt der Name des Vorrats: an der App-Version mit Commit-Stand, wie sie die Testinstanz schon anzeigt (Spec 12.2)?
- **Wechsel von `current` während eines Besuchs.** Ein Fenster hat die Startseite der alten Version geladen und fordert nach dem Umsetzen von `current` einen Programmteil an. Der Spec regelt das nur für den ersten Besuch ohne Service Worker (Abschnitt 15). Reicht das, weil danach der Vorrat des Service Workers trägt?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

**Nachgeschlagen am 2026-12-16:** `controllerchange` an `navigator.serviceWorker` feuert, wenn die Registrierung des Dokuments einen neuen aktiven Service Worker bekommt (MDN, „ServiceWorkerContainer: controllerchange event“, https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/controllerchange_event). Nicht nachgeschlagen, sondern aus dem Gedächtnis der Session: `close()` einer Verbindung zu IndexedDB wartet auf laufende Transaktionen. Das ist vor der Umsetzung an der Spezifikation zu prüfen.

- **Signal:** Ein Fenster weicht bei `versionchange` der Datenbank und bei `controllerchange` des Service Workers. Das zweite deckt die Übernahme ohne Änderung der Datenform und das Zurückrollen.
- **Wortlaut:** ein Satz für alle Fälle: „Hier läuft jetzt eine andere Version von ‹Name der Instanz›. Lade neu, um weiterzuarbeiten.“ mit „Neu laden“. Er ersetzt „In einem anderen Fenster läuft eine neuere Version.“ Der Wortlaut ist ein Vorschlag der Session, den Kilian übernommen hat.
- **Freigabe:** Das weichende Fenster gibt alle Sperren frei, auch die des Reports, und bricht eine laufende Kopie ab. Seine Seite bleibt stehen und nimmt keine Eingabe mehr an.
- **Ungesicherte Eingaben:** Die Seite zeigt jedes nicht gesicherte Feld mit seinem Namen und einem eigenen „Kopieren“.
- **Frist:** Die zwei Sekunden gelten für den Versuch zu sichern. Eine Transaktion, die dann schon läuft, wird nicht abgebrochen; die Verbindung schließt nach ihrem Ende.
- **Name des Vorrats:** App-Version mit Commit-Stand, in jeder Instanz. Zwei Stände mit derselben App-Version teilen so nie einen Vorrat.
- **Wechsel von `current` während eines Besuchs:** Scheitert das Laden eines Programmteils, lädt die Seite einmal neu. Das gilt immer, nicht nur beim ersten Besuch ohne Service Worker.

### Für den Umsetzungsplan

- Ein Test mit zwei Fenstern und einer Übernahme ohne Änderung der Datenform: Das alte Fenster weicht auf `controllerchange`, gibt die Sperre des Reports frei und zeigt zwei ungesicherte Felder einzeln.
- Ein Test baut zwei Stände mit derselben App-Version und prüft, dass jeder seinen eigenen Vorrat hat.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `73-zurueckrollen-und-aktualisieren.md`: Signal, Wortlaut und Freigabe der Sperren beim Weichen.
- `12-installation-und-offline.md`: Der Vorrat hängt an Version und Commit-Stand.
- `49-auslieferung.md`: Das einmalige Neuladen gilt bei jedem gescheiterten Programmteil.

## Comments

**2026-12-16, nachgeschlagen:** Die Aussage zu `close()` trifft zu. Die Methode kehrt sofort zurück, die Verbindung schließt erst, wenn alle über sie angelegten Transaktionen beendet sind, und neue Transaktionen lassen sich danach nicht mehr anlegen (MDN, „IDBDatabase: close() method“, https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/close). Die Antwort oben bleibt unverändert, der Spec nennt den Beleg in 10.4.
