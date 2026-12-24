# Wie kommt eine neue Version der App auf `coachreport.3k-digital.de`?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 07, 13
Part of: ../map.md

## Question

Name und Adresse stehen fest (Ticket 07). Ausgeliefert wird die App als statischer Ordner vom eigenen Server von 3K, nicht mehr über Vercel (Kilian, 2026-12-15, siehe Rahmen der Karte). Der Spec soll festhalten, wie eine Version aus dem Repo auf die Adresse kommt. Die Einrichtung selbst (Dienst anlegen, DNS-Eintrag setzen) gehört zur Inbetriebnahme und liegt außerhalb der Karte. Hier wird nur entschieden, was sie umsetzen soll.

Offen:

- Nach welchem Muster liefert der Server die App aus, und folgt es dem der statischen 3K-Seite?
- Wie wird eine Version freigegeben? Der Service Worker übernimmt neue Versionen heute sofort, ein Fehler erreicht also schnell alle Geräte.
- Wie rollt man zurück?
- Wie kommt die Subdomain zum Server (Art des DNS-Eintrags), und wer pflegt ihn?
- Wo liegen die drei Werte des Feedback-Knopfs (Ticket 13) und die Angaben des Betreibers für Impressum und Datenschutz (Ticket 14), wenn sie nicht im Repo stehen?
- Welche Vorgaben gelten für Zwischenspeicherung und Zugriffsprotokolle? Die Datenschutzerklärung beschreibt beides (Ticket 14).
- Wie trägt die App ihre Version (Ticket 13 sendet sie mit dem Feedback), und woher kommt sie beim Bauen?

Die Seite der Geräte (alte Reports und Exportdateien nach einer neuen Version) ist eigener Nebel der Karte und gehört nicht hierher.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-15.

**Ausgangslage, nachgeschlagen:** Der Server von 3K liefert schon drei statische Seiten nach einem Muster aus, darunter die Seite von 3K selbst: je Seite ein eigener kleiner Container, der nur Dateien ausliefert, davor der Haupt-Proxy. Ein Deploy-Skript im Projekt lädt einen gebauten Stand in einen neuen Release-Ordner und setzt den Verweis `current` um, die letzten drei Releases bleiben. Ein Zugriffsprotokoll wird für diese Seiten nicht geschrieben.

- **Hoster:** der eigene Server von 3K statt Vercel. Konto, Tarif und ein zweiter Vertrag zur Auftragsverarbeitung entfallen, die Datenschutzerklärung nennt nur einen Hoster.
- **Muster:** wie die Seite von 3K. Eigener Container für die Dateien, Release-Ordner mit `current`, ein Deploy-Skript im Coachreport-Repo.
- **Freigabe:** von Hand über das Deploy-Skript. Es baut und lädt nur aus einem sauberen, getaggten Stand von `master` und bricht sonst ab. Ein Push allein bringt nichts live.
- **Version:** aus `package.json` als dreistellige Nummer, beim Freigeben erhöht und als Tag gesetzt. Der Build setzt sie samt kurzem Commit-Stand in die App ein. Sie steht auf der Seite „Über“ und geht mit dem Feedback mit.
- **Zurückrollen:** `current` auf das vorige Release setzen. Ob ein älterer Stand neuere Reports lesen kann, bleibt Thema des Nebels „Neue Versionen der App auf Geräten mit gespeicherten Reports“.
- **Werte außerhalb des Repos:** Die drei Werte des Feedback-Knopfs und die Angaben des Betreibers liegen in einer nicht eingecheckten Datei auf dem Rechner, der baut. Im Repo liegt eine Vorlage ohne Werte. Der Server bekommt nur fertige Dateien.
- **Zwischenspeicherung:** Dateien mit Prüfsumme im Namen dürfen dauerhaft zwischengespeichert werden, die Startseite und der Service Worker nie.
- **Protokolle:** kein Zugriffsprotokoll für die Seite. Die Datenschutzerklärung sagt genau das.
- **DNS:** ein Eintrag für die Subdomain auf den Server, gepflegt vom Betreiber.
- **Testadresse:** eine feste zweite Adresse nach demselben Muster, mit eigenem Gerätespeicher und ohne Feedback-Knopf. Automatische Vorschauen je Zweig gibt es nicht.

### Für die Inbetriebnahme

- Container, Proxy-Eintrag und DNS für die echte und die Testadresse anlegen.
- Nachweisen, dass für den Server ein Vertrag zur Auftragsverarbeitung besteht und für die Seite kein Zugriffsprotokoll läuft.

### Folgen für andere Tickets

- „Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`) ist neu gefasst und regelt nur noch die eine Testadresse.
- Die Geräte-Tickets nutzen die Testadresse als HTTPS-Adresse für die Probeseite.
- Im Rahmen der Karte steht der eigene Server statt Vercel.

Neue Tickets sind keine entstanden.
