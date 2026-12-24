# Spec der ersten Fassung schreiben

Type: task
Status: resolved
Assignee: —
Blocked by: 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82
Part of: ../map.md

## Question

Das Ziel der Karte ist ein Spec unter `docs/superpowers/specs/2026-12-16-erste-fassung.md`, aus dem sich der Umsetzungsplan ohne offene Frage schreiben lässt. Alle Entscheidungen dafür liegen in den gelösten Tickets vor.

- Der Spec steht für sich: Wer ihn liest, braucht die Tickets nicht. Er nennt je Abschnitt die Tickets, aus denen er stammt.
- Wo eine spätere Antwort eine frühere überholt hat, gilt die spätere, und der Spec sagt das an einer Stelle gesammelt (etwa `67` gegenüber `21`, `65` gegenüber den festen Nennungen von „Coachreport“, `62` und `64` gegenüber dem Entwurf der PC-Oberfläche).
- Er trennt Entschiedenes von Annahmen, die erst die Gerätetests bestätigen.
- Er schlägt die drei Aussagen über IndexedDB aus `66-neue-versionen-alte-reports.md` nach, bevor er sich darauf stützt.
- Das Design steht nicht im Spec, sondern in `DESIGN.md` (siehe `69-design-md-schreiben.md`). Der Spec verweist darauf und auf die abgenommenen Entwürfe.

Fertig ist das Ticket, wenn Kilian den Spec abgenommen hat.

## Answer

Der Spec liegt unter `docs/superpowers/specs/2026-12-16-erste-fassung.md`. Kilian hat ihn am 2026-12-16 im Stand des vierten Entwurfs abgenommen, darin ausdrücklich die Rangfolge (ohne Rückfrage bei Arno Krombholz) und die Feldtabelle von Format 1. Ein weiteres Audit des Specs gibt es nicht; Kilian hat die Pflicht-Prüfung vor dem Umsetzungsplan damit als erfüllt gesetzt. Ein Audit folgt wieder am ersten Diff der Speicherschicht.

Offen bleibt außerhalb dieses Tickets der Kontrast der Kante auf getönten Flächen (`69-design-md-schreiben.md`).

Als Nächstes entsteht der Umsetzungsplan aus dem Spec.

## Comments

**2026-12-16:** Der Entwurf liegt unter `docs/superpowers/specs/2026-12-16-erste-fassung.md`. Ein unabhängiges Audit durch Codex (`../research/68-codex-audit-spec.md`) hält ihn für noch nicht abnahmefähig: 8 schwere, 13 mittlere und 4 geringe Befunde. Die Befunde ohne neue Entscheidung sind im Entwurf nachgetragen. Die übrigen brauchen Entscheidungen und stehen in vier neuen Tickets, die dieses Ticket sperren: `70-video-und-report-konsistent.md`, `71-zustaende-im-report.md`, `72-format-der-report-datei.md`, `73-zurueckrollen-und-aktualisieren.md`. Danach entsteht die zweite Fassung des Entwurfs.

**2026-12-16, zweite Fassung:** Die Antworten der Tickets 70 bis 73 sind eingearbeitet, die Marken „Offen“ sind entfernt. Nachgeschlagen und im Spec belegt sind jetzt auch die Freigabe von Web-Lock-Sperren, das Fragment in der Adresse und der Lebenszyklus des Service Workers. Vor der Abnahme steht laut Abschnitt 23 noch aus: die Rangfolge mit Arno Krombholz abstimmen, die Feldtabelle in 8.6 abnehmen, ein zweites Audit.

**2026-12-16, zweites Audit:** Codex hat die zweite Fassung im Stand `0891203` geprüft (`../research/68-codex-audit-spec-2.md`) und hält sie für noch nicht abnahmefähig: 6 hohe, 10 mittlere und 3 geringe Befunde, dazu 4 Restrisiken. Vom ersten Audit gelten 9 Befunde als behoben und 16 als teilweise behoben. Die sechs hohen Befunde brauchen Entscheidungen und stehen in vier neuen Tickets, die dieses Ticket sperren: `74-standbild-zeit-nach-videowechsel.md`, `75-kopierabschluss-aufraeumen-kennungen.md`, `76-groesse-der-report-datei.md` und `77-merkmal-hoeher-als-eine-seite.md`. Die mittleren Befunde M1, M6, M7 und M9 sind ohne neue Entscheidung in der dritten Fassung nachzutragen. M2, M4, M5, die geringen Befunde und die Restrisiken hat die Session noch nicht gegengelesen.

**2026-12-16, Tickets 74 bis 77 gelöst:** Alle vier sind im Grilling mit Kilian entschieden, das Ticket ist nicht mehr gesperrt. Als Nächstes entsteht die dritte Fassung des Specs: die Antworten aus 74 bis 77 einarbeiten, M1, M6, M7 und M9 nachtragen, die Zusatzfälle zum vollen Speicher aus M3 und den Satz zu M10 klären, und M2, M4, M5, G1 bis G3 und R1 bis R4 gegenlesen. Taucht dabei eine neue Frage auf, wird sie ein eigenes Ticket.

**2026-12-16, dritter Entwurf:** Die Antworten der Tickets 74 bis 77 sind eingearbeitet, dazu aus dem zweiten Audit M1 (UTF-8 ohne BOM, gemeinsame Prüffunktion), M6 (iPhone-Bedingung für jeden Weg, der speichert), M7 (Rahmen nennt, was das Feedback sendet), M9 (Installation als möglicher, nicht zugesagter Schutz), M10 (vierte Bedingung der Rangfolge), G1 (Abschnitt 20 ergänzt) und G3 („dritter Entwurf“, `DESIGN.md` als ausstehend, „Versionen“ statt „Releases“). Beim Gegenlesen der übrigen Befunde sind fünf neue Tickets entstanden, die dieses Ticket wieder sperren: `78-anfangszustand-eines-reports.md` (M2), `79-voller-speicher-zusatzfaelle.md` (M3), `80-uebergaenge-beim-aktualisieren.md` (M5, R2), `81-format-1-restliche-luecken.md` (Rest von M1, M4, R1, Leerzustand aus M10) und `82-offline-und-bereich-des-aufraeumens.md` (R3, R4). G2 bleibt bei Ticket 69, M8 ist durch Ticket 67 entschieden. Der Bezeichner „Release-Ordner“ steht weiter im Spec, obwohl das Glossar „Release“ meidet; er ist ein Ordnername des Deploy-Skripts aus Ticket 49.

**2026-12-16, vierter Entwurf:** Die Tickets 78 bis 82 sind im Grilling mit Kilian entschieden und eingearbeitet, das Ticket ist nicht mehr gesperrt. Vor der Abnahme steht laut Abschnitt 23 noch aus: drei Aussagen zur Technik nachschlagen (`JSON.parse` bei doppelten Schlüsseln, Zählweise von `maxlength`, `close()` bei laufender Transaktion), die Rangfolge mit Arno Krombholz abstimmen, die Feldtabelle in 8.6 abnehmen, und Kilians Entscheidung über ein weiteres Audit.

**2026-12-16, Belege:** Die drei Aussagen zur Technik sind nachgeschlagen und treffen zu; der Spec nennt die Quellen in 8.3, 8.6 und 10.4, der Punkt ist aus Abschnitt 23 gestrichen.
