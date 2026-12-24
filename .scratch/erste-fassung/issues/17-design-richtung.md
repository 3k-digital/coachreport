# Wie sieht Coachreport aus: Farben, Schrift, Bausteine?

Type: prototype
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Welche Gestaltungsrichtung trägt die App, festgehalten als Farbtoken, Schrift und Bausteine? Das Ticket läuft über `design-hub:impeccable` und liefert Entwürfe zum Reagieren, noch keine fertigen Seiten.

Gesetzt:

- Basis ist das helle Schema der 3K-Marke (Schriften, eckige Formen, Fase). Nur helle Darstellung.
- Kupfer steht nur für Marke und Hauptaktion außerhalb der Bewertung, weil es im hellen Schema zwischen Ampel-Orange und Ampel-Rot liegt.
- Auf den Bewertungsseiten gibt es nur Neutrale und die Ampel (grün, gelb, orange, rot). Sie bleibt die lauteste Farbe.

Offen:

- Die Farbtoken im Einzelnen: Neutrale, die vier Ampelfarben mit ausreichendem Kontrast, Kupfer und seine erlaubten Stellen.
- Schrift: die drei Schriften der Marke oder eine Auswahl davon, Größen für Handy im Freien.
- Bausteine: Knopf (Hauptaktion, leise, zerstörend), Ampelwahl, Textfeld, Liste, Meldung, Kopfzeile.
- Gelten die Vorgaben der Workshop-App weiter: Schaltflächen ab etwa 44 px, hoher Kontrast, mit Handschuhen bedienbar, Video beim Bewerten immer sichtbar?
- Wie viel Marke zeigt eine App, die auch Dritte nutzen (Logo, Wortmarke, Fußzeile)?

## Answer

Von Kilian am 2026-12-15 abgenommen. Entwurf: `../prototype/design-richtung/index.html` (lokal im Browser öffnen, die Leiste oben zeigt die verworfenen Varianten zum Vergleich). Arbeitsgrundlage für die Designrunde: `../prototype/design-richtung/PRODUCT.md`, Richtungsblatt `../prototype/design-richtung/brief.md`.

**Szene.** Gefilmt wird am Hang, bewertet überwiegend drinnen am Handy oder PC.

**Farben.**

- Neutrale wie im hellen Schema der 3K-Marke: Grund `#ffffff`, Flächen `#faf6f2` und `#f3ebe4`, Kante `#939393` (3,07:1 auf Weiß), Zeilentrenner `#efe6de`, Text `#2a3138`, stark `#14181c`, gedämpft `#56606b`, leise `#626c77` (5,3:1 auf Weiß).
- Ampel aus der Workshop-App übernommen: grün `#157f3b` und rot `#d0281c` mit weißer Schrift (5,1:1 und 5,3:1), gelb `#ffcc00` und orange `#f5820a` mit Tinte (11,8:1 und 6,9:1). Gelb und orange tragen eine dunklere Kante (`#a88600`, `#a35500`), weil sie sich zu wenig von Weiß abheben. Jede Stufe trägt ihren Namen. Unbewertet im Streifen: `#ddd3c9`.
- Kupfer `#b65c25` mit weißer Schrift (4,62:1) und Fase nur an der Hauptaktion außerhalb der Bewertung (Neuer Report, PDF erstellen) und an der Marke. Als Schrift `#a65422`. Kupfer liegt im Farbton mit 23° zwischen Ampel-Rot (4°) und Ampel-Orange (31°), das bestätigt die gesetzte Trennung.
- Auf Bewertungsseiten trägt Tinte `#14181c` die Hauptaktion, ohne Fase.
- Stahlblau für Fokus (`#527fa5`) und Links (`#3e678a`). Status: Erfolg `#2f7048`, Warnung `#7d5d10`, Fehler `#b3323f`, nur als Schrift, Kante und zarte Tönung, nie als Fläche.
- Videoflächen bleiben dunkel (`#0d1013`), die eine erlaubte Mischung der Marke.

**Schrift.** Das Markentrio: Bricolage Grotesque für Titel und Knöpfe, Hanken Grotesk für Text, Merkmale und Freitext, JetBrains Mono für Labels, Zahlen, Datum und Zeitcode. Größen nach den Stufen der Marke: Titel 25 px, Merkmal 16 bis 18 px, Text 16 px, Label und Meta 12 px, Knopf 15 px. Freitext steht in Hanken, nicht in Mono wie im Eingabefeld der Marke.

**Bausteine.**

- Knöpfe mindestens 48 px hoch: Kupfer (außerhalb der Bewertung), Tinte (Bewertung), leise (Kante), zerstörend (rote Schrift und Kante, nie gefüllt, damit es nicht wie Ampel-Rot aussieht). Zustände Fokus, gesperrt und arbeitet sind im Entwurf.
- Ampelwahl flach mit Rahmen: vier Stufen in einer Reihe, mindestens 64 px hoch, volle Farbe, die gewählte mit dickem Tinte-Rahmen und Haken, ohne Schatten. Erneutes Tippen hebt die Wahl auf. Die Taste mit Unterkante aus der Workshop-App entfällt.
- Ampelstreifen als Stand aller Merkmale, aktuelles umrandet, in Bewerten, Übersicht und Report.
- Textfeld mit Kante, Fokus mit Stahlblau-Kante und Halo, Fehlermeldung darunter.
- Liste als Zeilen mit Haarlinien, ganze Zeile tippbar, mindestens 72 px.
- Meldung mit voller Kante und zarter Tönung, ohne Balken an der Seite.
- Kopfzeile außerhalb der Bewertung mit Marke, auf Bewertungsseiten ohne Marke: Zurück, Titel, Zähler.
- Rückfrage vor dem Löschen als Bogen von unten mit den Eckwinkeln der Marke.

**Vorgaben der Workshop-App.** Schaltflächen ab 44 px bleiben und steigen auf 48 px (Ampel 64 px). Hoher Kontrast bleibt: Text mindestens 4,5:1, Kanten von Bedienelementen mindestens 3:1. Handschuhe sind kein Maßstab mehr. Das Video bleibt beim Bewerten immer sichtbar, am Handy oben über die volle Breite.

**Marke.** Leise: In der Kopfzeile steht nur „Coachreport“ in Bricolage, im Fuß der Übersicht „Coachreport · ein Projekt von 3K“. Kein 3K-Logo in der App.

**DESIGN.md** entsteht nach Kilians Entscheid erst nach den Tickets 18 bis 20 aus den fertigen Seiten-Entwürfen.

Neu aufgetaucht: das App-Symbol für Startbildschirm und Browser-Tab, siehe [34](34-app-symbol.md).
