# Was heißt „Instanz“ im Glossar?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

`GLOSSARY.md` verwendet „Instanz“ beim Feedback („Rückmeldung an die Betreiber der Instanz“), legt das Wort aber nicht fest. Die Zusatzerlaubnis und der Lizenzvermerk („Wie lautet die Zusatzerlaubnis, und was gilt für Marke und Logo im öffentlichen Repo?“, `15-zusatzerlaubnis-und-marke.md`) sprechen von der eigenen Instanz einer Einrichtung und von fremden Instanzen, die einen eigenen Namen tragen.

Vorschlag aus Ticket 15, von Kilian dort gebilligt:

> **Instanz**: Eine öffentlich erreichbare Installation von Coachreport unter einer eigenen Adresse mit eigenem Betreiber. Die Instanz von 3K läuft unter coachreport.3k-digital.de.

- Passt der Eintrag so, oder braucht es eine Abgrenzung (etwa zu einer nur intern erreichbaren Installation einer Skischule, die die Zusatzerlaubnis als „eigene Instanz“ zulässt, und zu einer lokal gestarteten Entwicklungsfassung)?
- Braucht es ein _Avoid_ (etwa „Deployment“, „Server“, „Seite“)?

Erledigt, wenn der Eintrag in `GLOSSARY.md` steht.

## Answer

Von Kilian am 2026-12-15 entschieden, wie vorgeschlagen. Der Eintrag steht in `GLOSSARY.md` unter „Report und Personen“, direkt nach „Feedback“, das den Begriff benutzt:

> **Instanz**: Eine Installation von Coachreport unter einer eigenen Adresse mit eigenem Betreiber, öffentlich oder nur intern erreichbar. Die Instanz von 3K läuft unter coachreport.3k-digital.de. Eine lokal gestartete Fassung zum Entwickeln ist keine Instanz.
> _Avoid_: Deployment, Server, Kopie

- **Gegenüber dem Vorschlag aus Ticket 15 fällt „öffentlich“ weg.** Die Zusatzerlaubnis erlaubt einer Einrichtung eine eigene Instanz für den eigenen Unterricht, und die kann nur intern erreichbar sein. Was eine Instanz für Nutzer\*innen ausmacht, ist die eigene Adresse mit eigenem Gerätespeicher.
- **Eine lokal gestartete Fassung zum Entwickeln ist keine Instanz.**
- **Vermieden werden** „Server“, weil die App ohne Server arbeitet, und „Kopie“, weil die Lizenzen damit die Kopie der Software meinen. „Deployment“ fällt als Technikwort weg.
