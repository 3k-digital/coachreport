# Worauf bezieht sich der Zeitpunkt eines Standbilds, wenn das Video wechselt?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund H1) zeigt einen Widerspruch zwischen zwei Entscheidungen, die jede für sich stehen bleiben sollen. Die Zeilenangaben gelten für den Spec im Stand `0891203`.

- `70-video-und-report-konsistent.md` und der Spec (5.3, Zeilen 223 bis 226) behalten Standbilder, wenn das Video entfernt oder ersetzt wird. Weicht die Dauer ab, warnt die App nur.
- `72-format-der-report-datei.md` und der Spec (8.6, Zeile 487) verlangen für `zeit` einen Wert von 0 bis zur Dauer des Videos mit einer halben Sekunde Spielraum.

Ein zulässiger Ablauf führt damit zu einer Datei, die dieselbe App abweist: Video mit 60 Sekunden, Standbild bei Sekunde 45, Ersetzen durch ein Video mit 20 Sekunden, Report weitergeben, Report-Datei laden. Dasselbe entsteht beim Ersetzen durch eine Report-Datei, wenn das Video auf dem Gerät kürzer ist (8.4, Zeile 431), und nach einer gescheiterten Kopie, während der schon Standbilder vom neuen Video übernommen wurden (Zeile 224).

Zu entscheiden:

- **Bezug der Zeit:** Gilt `zeit` gegenüber dem Video, aus dem das Standbild stammt, oder gegenüber dem Video, das der Report gerade hat? Braucht ein Standbild dafür eine eigene Angabe zu seinem Ursprungsvideo?
- **Prüfung beim Laden:** Bleibt die Obergrenze, fällt sie weg, oder gilt nur „nicht negativ“ wie ohne Angaben zum Video?
- **Sprung zum Standbild** (Spec 5.5, Zeile 241): Was geschieht beim Tipp auf ein Standbild, dessen Zeit hinter dem Ende des jetzigen Videos liegt oder das aus einem anderen Video stammt?
- **Test:** Ein Durchlauf Weitergeben und Laden nach einem Videowechsel gehört in die Tests des Formats.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

- **Bezug der Zeit:** `zeit` ist die Stelle im Video, aus dem das Standbild stammt, nicht eine Stelle im jetzigen Video des Reports. Ein Feld für das Ursprungsvideo gibt es nicht.
- **Prüfung beim Laden:** Die Obergrenze gegen die Dauer des Videos entfällt. `zeit` ist eine Zahl und nicht negativ, mit und ohne Angaben zum Video. Format 1 ist noch nicht veröffentlicht, die Formatnummer bleibt.
- **Sprung zum Standbild:** Liegt die Zeit innerhalb des jetzigen Videos, springt der Tipp wie bisher. Liegt sie hinter seinem Ende (mit der halben Sekunde Spielraum), springt er nicht und meldet kurz: „Diese Stelle gibt es im jetzigen Video nicht.“ Ohne Video bleibt der Tipp ohne Sprung wie bisher.
- **Warnung bei abweichender Dauer** (`70-video-und-report-konsistent.md`) bleibt, wie sie ist. Sie sagt, dass Standbilder aus einem anderen Video stammen können; mehr weiß die App nicht.

### Für den Umsetzungsplan

- Ein Test gibt einen Report nach einem Wechsel auf ein kürzeres Video weiter und lädt die Datei wieder.
- Ein Test tippt ein Standbild an, dessen Zeit hinter dem Ende des Videos liegt.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `72-format-der-report-datei.md`: In der Feldtabelle heißt es für `zeit` nur noch „Sekunden, nicht negativ“.

## Comments
