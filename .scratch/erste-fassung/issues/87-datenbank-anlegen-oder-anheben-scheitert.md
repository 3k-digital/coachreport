# Welche Seite zeigt die App, wenn Anlegen oder Anheben der Datenbank scheitert?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Entstanden beim Codex-Audit der Speicherschicht (Plan, Task 12; Bericht `research/codex-audit-speicherschicht.md`, Befund 4).

Der Spec hat zwei Seiten für einen Start, der nicht weitergeht:

- **Hinweisseite (Spec 4.10):** Eine harte Voraussetzung fehlt, etwa weil sich die IndexedDB nicht öffnen oder beschreiben lässt. Sie nennt den privaten Modus als häufigste Ursache. Voller Speicher führt nicht dorthin, sondern startet normal mit dem Streifen aus 4.5.
- **Fehlerseite (Spec 10.2):** Das Anheben auf eine neue Schema-Version scheitert. „‹Name der Instanz› konnte deine Reports nicht auf die neue Version umstellen. Sie sind unverändert gespeichert.“ mit „Erneut versuchen“.

Zwei Fälle passen auf keine Seite genau:

1. **Allererster Start:** Die Datenbank wird angelegt (von Version 0 auf 1), und das scheitert. Es gibt noch keine Reports; der Satz „konnte deine Reports nicht umstellen“ stimmt dann nicht.
2. **Anheben scheitert an vollem Speicher:** `QuotaExceededError` im Umbau. Nach 4.10 wäre voller Speicher ein normaler Start mit Streifen; aber die Datenbank bleibt auf der alten Version, und die neue App kann mit ihr nicht arbeiten. „Freigeben“ in der App geht nicht, weil die App nicht startet.

Vorläufig (Ruling R23 im Ledger): Ein Fehler beim Öffnen ohne Umbau ist eine fehlende IndexedDB (Hinweisseite). Jeder Fehler im Umbau, auch beim ersten Anlegen und auch `QuotaExceededError`, ist ein gescheitertes Anheben (Fehlerseite).

Zu entscheiden:

- **Vorschlag:** Fall 1 führt auf die Hinweisseite: Ohne Reports gibt es nichts umzustellen, und eine IndexedDB, in der sich nicht einmal die Speicher anlegen lassen, ist praktisch eine fehlende Voraussetzung. Fall 2 bleibt auf der Fehlerseite und bekommt bei `QuotaExceededError` einen zweiten Satz, etwa „Auf dem Gerät ist zu wenig Platz frei. Gib Speicher frei und versuche es dann erneut.“ (Wortlaut offen).
- **Alternative:** Beides bleibt wie vorläufig auf der Fehlerseite, ohne eigenen Satz. Preis: Der erste Start nennt Reports, die es nicht gibt; bei vollem Speicher fehlt der Hinweis, was hilft.

Betroffen: Spec 4.10 und 10.2, `src/lib/storage/startup.ts`, `src/lib/storage/db.ts`, der Startablauf und seine Seiten (Plan, Tasks 18 und 26).

## Answer

Entschieden von Kilian am 2026-12-17: wie vorgeschlagen.

- **Allererster Start:** Scheitert das Anlegen der Datenbank, führt das auf die Hinweisseite aus 4.10. Ohne Reports gibt es nichts umzustellen.
- **Anheben scheitert an vollem Speicher:** Die Fehlerseite aus 10.2 bleibt. Bei `QuotaExceededError` sagt sie in einem zweiten Satz, dass auf dem Gerät zu wenig Platz frei ist und man Speicher freigeben und es dann erneut versuchen soll. Der Wortlaut entsteht mit der Seite (Plan, Task 26).
- Im Code (Task 12): `openDb` verwirft das Promise, wenn das Öffnen ohne Umbau oder der allererste Umbau scheitert. Die Startprobe meldet dann `fehlt/indexeddb`. Jeder andere Fehler im Umbau bleibt `anheben-gescheitert` und behält den Fehler, auch `QuotaExceededError`.
- Im Spec stehen beide Fälle in 4.10 und 10.2.
