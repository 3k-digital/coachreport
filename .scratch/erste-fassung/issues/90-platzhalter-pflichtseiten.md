# Wer füllt die zwei Platzhalter auf den Pflichtseiten, und was hält eine Veröffentlichung mit ihnen auf?

Type: grilling
Status: resolved
Assignee: Kilian
Blocked by: —
Part of: ../map.md

## Question

Entstanden bei Task 24 des Plans (Pflichtangaben und Feedback).

Zwei Stellen der Pflichtseiten stehen noch als Platzhalter in der App, weil Spec 11.1 ihren Wortlaut nicht nennt und der Implementer weder Rechtsgrundlagen noch Kontaktdaten erfinden durfte:

- Datenschutz: „[Rechtsgrundlagen …]“
- Zusatzerlaubnis: „[Kontaktangabe von 3K]“

Auf der Testinstanz stören sie nicht. Vor der echten Instanz (Task 34, Step 2) müssen sie gefüllt sein. Heute hält nichts einen Build für die echte Instanz mit Platzhaltern auf.

Zu entscheiden:

- **Vorschlag:** Kilian liefert beide Texte vor Task 34. Zusätzlich bricht `scripts/deploy.sh` ohne `--test` ab, solange im Bündel eine eckige Platzhalter-Klammer dieser Seiten steht.
- **Alternative:** nur die Texte liefern, ohne Sperre im Deploy. Preis: Ein vergessener Platzhalter ginge unbemerkt live.

Nebenbefund aus dem Review: Auf „Über“ ist die Copyright-Zeile des Katalogs fest auf die Rechteinhaber des mitgelieferten Katalogs gesetzt, weil der Katalogkopf kein Feld dafür hat. Für eine Instanz mit eigenem Katalog (Spec 16.3) wäre sie falsch. Das betrifft die erste Fassung nicht.

## Antwort

Kilian, 2026-12-17: wie vorgeschlagen. Kilian liefert beide Texte vor Task 34; `scripts/deploy.sh` ohne `--test` bricht ab, solange im Bündel ein Platzhalter der Pflichtseiten steht. Die Sperre kommt mit der Fix-Welle des Gesamt-Reviews.
