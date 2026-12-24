# Zwei Restrisiken aus dem zweiten Audit: Offline als Erfolgskriterium und der Bereich des Aufräumens

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Restrisiken R3 und R4) nennt zwei Stellen, an denen der Spec auslegbar ist. Die Session hat beide am dritten Entwurf gegengelesen.

**Offline (R3).** Das Erfolgskriterium verlangt, dass ein Report „auch offline“ entsteht (Spec, Abschnitt 1). Der Service Worker ist dagegen eine weiche Voraussetzung (Spec 4.10): Fehlt er, entfällt nur die Hilfe, und die Zeile im Fuß sagt „Offline in diesem Browser nicht verfügbar“ (Spec 9.4).

- Auf welchen Geräten ist fehlender Offline-Betrieb ein Befund, der die Veröffentlichung aufhält (Spec 17.4), und wo eine bekannte Grenze? Naheliegend: aufhaltend auf den Geräten der ersten beiden Stufen aus 17.1, geduldet auf den übrigen.

**Bereich des Aufräumens (R4).** Ein Rest ist jede Datei und jeder Ordner in OPFS, auf den kein Report zeigt (Spec 4.9). Das Aufräumen löscht damit alles, was sonst in OPFS liegt. Auf der Testinstanz lag vorher die Probeseite der Gerätetests; der Spec verlangt dort vor jedem Wechsel das Löschen der Websitedaten (12.2).

- Legt die App ihre Ordner unter einem eigenen Ordner in OPFS an, etwa `videos/`, und räumt nur dort auf? Der Spec sagt, die Ablage der Videos in OPFS ändere sich nie (10.2); der Ordner müsste also von der ersten Version an feststehen.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

- **Offline:** Auf den Geräten der ersten beiden Stufen aus 17.1 des Specs (Android mit Chrome, Windows mit Chrome und Edge, iPhone mit iOS 26 oder neuer, Mac mit Safari) gehört der Offline-Betrieb zum Erfolgskriterium. Fehlt er dort, hält das die Veröffentlichung auf. Auf allen anderen Geräten ist er eine bekannte Grenze. Der Service Worker bleibt eine weiche Voraussetzung beim Start: Die App läuft auch ohne ihn.
- **Bereich des Aufräumens:** Alle Ordner der Reports liegen in OPFS unter dem festen Ordner `reports/`, also `reports/‹Kennung›/‹Dateiname›`. Ein Rest ist jede Datei und jeder Ordner darin, auf den kein Report zeigt. Was sonst in OPFS liegt, fasst die App nicht an. Der Name steht ab der ersten Version fest, weil sich die Ablage der Videos nie ändert.

### Für den Umsetzungsplan

- Ein Test legt eine Datei außerhalb von `reports/` in OPFS ab; sie übersteht das Aufräumen.
- Das dauerhafte Prüfblatt bekommt die Zeile „Flugmodus, App neu öffnen, Report anlegen“ für jedes Gerät der ersten beiden Stufen.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `70-video-und-report-konsistent.md`: Der Ordner eines Reports liegt unter `reports/`.
- `21-mindestfassungen.md` und `67-ablauf-der-schlussrunde.md`: Offline zählt auf den ersten beiden Stufen zum Erfolgskriterium.

## Comments
