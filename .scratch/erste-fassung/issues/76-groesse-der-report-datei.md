# Was gilt, wenn ein zulässiger Report größer wird als die Grenze der Report-Datei?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`72-format-der-report-datei.md` hat die Grenzen einzeln entschieden: höchstens 60 Merkmale im Katalog, 2 Standbilder je Merkmal, 300 KB je Standbild, 25 MB für die Datei. Das zweite Audit des Specs (`../research/68-codex-audit-spec-2.md`, Befund H4) rechnet sie zusammen. Die Zeilenangaben gelten für den Spec im Stand `0891203`.

- 60 Merkmale mit je 2 Standbildern zu 300 KB sind 36 MB JPEG, als Base64 rund 48 MB.
- Die Grenze von 25 MB ist ab 63 Standbildern zu je 300 KB überschritten, also ab einem Katalog mit 32 Merkmalen.
- Mit dem mitgelieferten Katalog (17 Merkmale, 34 Standbilder) bleibt es bei rechnerisch rund 14 MB (Spec 8.1, Zeile 404). Betroffen sind nur Instanzen mit eigenem, größerem Katalog.
- Verborgene Standbilder abgewählter Merkmale reisen mit (Spec 8.3, Zeile 422) und zählen zur Größe.

Der Spec sagt nicht, was beim Weitergeben geschieht, wenn die Datei über 25 MB käme. Die App könnte dann eine Datei erzeugen, die sie selbst nicht wieder lädt.

Zu entscheiden:

- **Welche Grenze weicht:** die Größe der Datei, die Zahl der Merkmale im Katalog, die Größe eines Standbilds, oder eine neue Obergrenze für alle Standbilder eines Reports?
- **Wo die Grenze greift:** schon beim Übernehmen eines Standbilds, damit ein Report immer weitergegeben werden kann, oder erst beim Weitergeben mit einer Meldung?
- **Prüfung beim Bauen:** Bricht der Build bei einem Katalog ab, dessen größtmöglicher Report nicht in die Datei passt?
- Still weggelassen wird nichts.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in einer Runde.

- **Neue Grenze:** Ein Report hat höchstens 50 Standbilder, verborgene mitgezählt. Die übrigen Grenzen bleiben: 2 je Merkmal, 300 KB je Standbild, 25 MB für die Datei, 60 Merkmale im Katalog.
- **Rechnung:** 50 Standbilder zu 300 KB sind 15 MB, als Base64 rund 20 MB. Katalogkopie und Texte bleiben unter 1 MB. Die Datei bleibt so unter 25 MB, auch wenn KB und MB binär gezählt werden.
- **Wo sie greift:** beim Übernehmen. Sind 50 erreicht, ist der Knopf „Standbild“ gesperrt, mit dem Hinweis, dass der Report voll ist und ein anderes Standbild zuerst gelöscht werden muss. Dazu zählen auch Standbilder abgewählter Merkmale; der Hinweis sagt das, wenn es solche gibt.
- **Beim Laden:** Eine Report-Datei mit mehr als 50 Standbildern wird abgewiesen.
- **Katalog:** Der Build prüft dafür nichts Neues. Der mitgelieferte Katalog kommt mit 17 Merkmalen auf höchstens 34 Standbilder und erreicht die Grenze nie.
- Weggelassen wird beim Weitergeben nichts. Ein Report, der sich speichern ließ, lässt sich immer weitergeben und wieder laden.

### Für den Umsetzungsplan

- Ein Test baut mit einem Katalog aus 60 Merkmalen einen Report mit 50 Standbildern zu je 300 KB, gibt ihn weiter und lädt ihn; die Datei liegt unter 25 MB.
- Ein Test für das 51. Standbild bei der Eingabe und einer für eine Datei mit 51 Standbildern.

### Folgen für andere Tickets

Die älteren Antworten bleiben stehen, der Spec übernimmt diese Fassung.

- `72-format-der-report-datei.md`: Die Grenzen bekommen die Zeile „höchstens 50 Standbilder je Report“.
## Comments
