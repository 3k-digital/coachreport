# Bekommt die Testinstanz eigene Farben im Manifest?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Aufgetaucht in „Wie sieht das Symbol der Testinstanz aus?“ (`60-symbol-testinstanz.md`): Das Symbol der Testinstanz steht auf Tinte statt auf Kupfer. „Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`) nennt für die installierte Testversion nur Name und Symbol.

- Bekommt die Testinstanz ein eigenes `theme_color` und `background_color` im Manifest und ein eigenes `<meta name="theme-color">`, damit Startbildschirm beim Öffnen und Statusleiste zum Symbol passen?
- Oder bleiben die Farben der echten Instanz, weil das Band „Testinstanz“ auf jeder Seite schon kennzeichnet?
- Folge für den Umsetzungsplan: Welche Werte schaltet der Konfigurationswert der Testinstanz zusätzlich um?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16. Beim Nachschlagen zeigte sich, dass auch für die echte Instanz noch kein Ticket die Farben im Manifest festgelegt hatte. Die Antwort regelt deshalb beide.

**Echte Instanz**

- `theme_color` ist Weiß (`#ffffff`), der Grund der App. Die Statusleiste verschmilzt mit der Kopfzeile. Kupfer scheidet aus, weil die Leiste auch über den Bewertungsseiten stünde und Kupfer dort nach `17-design-richtung.md` nichts zu suchen hat.
- `background_color` ist ebenfalls Weiß. Das Startbild beim Öffnen zeigt das Symbol in Kupfer auf Weiß, der Übergang zur ersten Seite bleibt ohne Farbsprung.
- Der Wert gilt fest für alle Seiten, im Manifest und als `<meta name="theme-color">`.

**Testinstanz**

- `theme_color` und `<meta name="theme-color">` sind Tinte (`#14181c`). Die Statusleiste bildet mit dem dunkelneutralen Band „Testinstanz“ eine Kante, und die Testinstanz ist in der Übersicht der offenen Apps zu erkennen.
- `background_color` bleibt Weiß wie bei der echten Instanz. Auf dem Startbild unterscheidet das Symbol auf Tinte (`60-symbol-testinstanz.md`).

**Verworfen:** Kupfer als Statusleiste (wie die Probeseite heute), Tinte als Statusleiste der echten Instanz, ein Startbild in Tinte für die Testinstanz, und gleiche Farben für beide Instanzen.

### Annahmen für die Gerätetests

- Android färbt Statusleiste und Startbild der installierten App nach diesen Werten und wählt zur weißen Leiste dunkle Symbole.
- Auf dem iPhone bestimmt in der installierten Web-App `apple-mobile-web-app-status-bar-style` die Statusleiste. Welcher Wert dort der weißen und welcher der dunklen Leiste entspricht, prüft `32-geraetetest-ios.md`.

### Für den Umsetzungsplan

- Der Konfigurationswert der Testinstanz schaltet zusätzlich `theme_color` und das Meta-Tag `theme-color` um (Ergänzung zur Liste in `50-vorschau-adressen.md` und `60-symbol-testinstanz.md`).
- Die Probeseite der Gerätetests trägt noch Kupfer als `theme_color`. Sie ist Wegwerf-Code und bleibt so.
