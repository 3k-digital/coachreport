# DESIGN.md aus den abgenommenen Entwürfen schreiben

Type: task
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Das Ziel der Karte nennt neben dem Spec ein abgenommenes Design: `DESIGN.md` mit Entwürfen für Handy, PC und PDF. `17-design-richtung.md` hat die Datei auf die Zeit nach den Tickets 18 bis 20 verschoben, `19-pc-oberflaeche.md` vermerkt, dass sie jetzt folgen kann. Ein eigenes Ticket gab es bisher nicht, die Datei fehlt.

- `DESIGN.md` im Repo-Root hält fest, was die abgenommenen Entwürfe zeigen: Farben mit Kontrastwerten, Schriften und Größen, Bausteine mit ihren Zuständen, die Regeln für Kupfer, Tinte und Ampel, die Layouts für Handy und PC samt Umbruch, das PDF.
- Quelle sind die Antworten der Tickets 17, 18, 19, 20, 34, 51, 60 und 61 und die Entwürfe unter `../prototype/`. Wo eine spätere Antwort einen Entwurf überholt hat (`62-leertaste-und-fokus.md`, `64-ziehen-im-einzelnen.md`, der Umbruch bei 1024 px statt rund 960 px), gilt die Antwort, und `DESIGN.md` sagt es.
- Wohin die Entwürfe gehören, damit `DESIGN.md` auf sie verweisen kann, wenn `.scratch/` nur noch Historie ist.
- Das Ticket läuft über `design-hub:impeccable`.

Fertig ist das Ticket, wenn Kilian `DESIGN.md` abgenommen hat.

## Comments

**2026-12-16, aus dem Audit des Specs (`../research/68-codex-audit-spec.md`, Befund G2):** Die Kante `#939393` erreicht 3,07:1 nur auf Weiß. Auf den getönten Flächen `#faf6f2` und `#f3ebe4` sind es rechnerisch rund 2,86:1 und 2,61:1, unter der Vorgabe von 3:1 für Kanten von Bedienelementen aus `17-design-richtung.md`. Nachgerechnet ist das hier noch nicht. `DESIGN.md` muss festlegen, auf welchen Flächen Bedienelemente mit dieser Kante stehen dürfen oder welche Kante dort gilt. Dazu gehört die Frage, ob die Knöpfe der Videoleiste (44 px) eine benannte Ausnahme von den 48 px sind.

## Answer

Abgenommen von Kilian am 2026-12-17, mit allen Vorschlägen. `DESIGN.md` im Repo-Root und die Seitendatei `.impeccable/design.json` gelten.

- **Kante auf getönten Flächen:** Bedienelemente mit der Kante `#939393` stehen auf Weiß (3,07:1). Wo eines auf einer Tönung steht, nimmt es die Kante `#878787` (3,59:1 auf Weiß, 3,34:1 auf `#faf6f2`, 3,05:1 auf `#f3ebe4`). Die Textfarben `#56606b` und `#626c77` halten auf allen drei Gründen mindestens 4,5:1. Die Werte sind nachgerechnet.
- **Videoleiste:** Ihre Knöpfe sind mit mindestens 44 × 44 px die einzige benannte Ausnahme von 48 px, weil die Leiste bei 320 px Breite fünf Knöpfe und die Zeit in einer Zeile trägt.
- **Kleine Knöpfe:** In Meldungen, an der Speicheranzeige und „Entfernen“ an Standbildern sind sie 48 px hoch statt 44 px wie in den Entwürfen (Spec 6.5). Links im Fuß bleiben 44 px.
- **Ampel:** In der App tragen alle vier Stufen eine Kante (grün `#0b4f24`, gelb `#a88600`, orange `#a35500`, rot `#861810`), im PDF nur Gelb und Orange.
- **Ablage der Entwürfe:** `docs/design/entwuerfe/` mit den Ordnern `design-richtung`, `handy-oberflaeche`, `pc-oberflaeche`, `pdf-optik`, `app-symbol` und `symbol-testinstanz`. Abweichend vom Vorschlag zieht `pdf-optik/` vollständig um, mit den gezeichneten Platzhalter-Standbildern, weil `muster.ts` sie zum Neuerzeugen braucht. Gerätetest und Lizenzentwürfe bleiben unter `.scratch/erste-fassung/prototype/`. Spec und Plan zeigen auf den neuen Ort.
- **Leitbild:** „Das Wertungsblatt“.
- Spec Abschnitt 14 verweist jetzt auf `DESIGN.md`; wo `DESIGN.md` genauer ist, gilt sie.
