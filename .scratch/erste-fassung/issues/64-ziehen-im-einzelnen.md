# Was passiert beim Ablegen im Einzelnen?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Aufgetaucht in „Wie sieht die App am PC aus?“ (`19-pc-oberflaeche.md`). Dort steht, wo die Ablagefläche ist und wie sie aussieht. Zwei Fälle hat der Entwurf ohne Entscheidung so gebaut:

- Ein Video auf der Übersicht: Der Entwurf weist es ab („Das ist ein Video, keine Report-Datei …“). Legt die App stattdessen einen neuen Report mit diesem Video an und öffnet „Angaben und Video“?
- Ein Video auf „Angaben und Video“, wenn der Report schon eines hat: Der Entwurf ersetzt es ohne Rückfrage, wie „Anderes Video wählen“ über die Dateiauswahl. Der Schleier nennt das jetzige Video beim Namen. Fragt die App vor dem Ersetzen nach, weil ein Fehlwurf beim Ziehen leichter passiert und das alte Video danach vom Gerät gelöscht ist?
- Ein Video auf „Merkmale bewerten“, wenn der Report schon eines hat: Der Entwurf reagiert nicht. Bleibt das so?
- Mehrere Dateien auf einmal und Ordner: nimmt die App die erste passende, oder weist sie alles ab?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16.

1. **Video auf der Übersicht:** Die App legt einen neuen Report an und öffnet „Angaben und Video“ mit diesem Video. Die Felder sind wie bei „Neuer Report“ vorbelegt. Es ist derselbe Weg wie „Neuer Report“ und dann „Video wählen“, in einem Griff. Spielt der Browser das Video nicht ab, entsteht kein Report, und es erscheint die Meldung aus `11-video-am-pc.md`. Der Schleier beim Ziehen sagt auf der Übersicht deshalb „Video hier ablegen“ mit dem Satz, dass ein neuer Report entsteht. Der Entwurf, der das Video dort abweist, wird darin nicht übernommen.
2. **Rückfrage vor dem Ersetzen:** Hat der Report schon ein Video, fragt die App vor dem Ersetzen nach. Das gilt für beide Wege, Ablegen und „Anderes Video wählen“, am PC wie am Handy. Die Rückfrage nennt das jetzige Video beim Namen und sagt, dass es vom Gerät verschwindet und die Standbilder bleiben. Es ist derselbe Bogen wie bei „Video entfernen“, mit „Ersetzen“ und „Abbrechen“. Hat der Report kein Video, gibt es keine Rückfrage. Weicht die Dauer des neuen Videos ab, folgt danach die Warnung aus `09-speichermodell.md`.
3. **Video auf „Merkmale bewerten“ bei vorhandenem Video:** Die App zeigt den grauen Schleier mit dem Satz „Dieser Report hat schon ein Video. Ersetzen kannst du es unter ‚Angaben und Video‘.“ Mitten im Bewerten wird nichts ersetzt.
4. **Mehrere Dateien oder ein Ordner:** Die App nimmt genau eine Datei. Sonst heißt es „Bitte nur eine Datei ablegen.“, im Schleier, soweit der Browser es beim Ziehen verrät, und sonst als Meldung nach dem Ablegen. Übernommen wird nichts, auch nicht die erste passende Datei.

### Verworfene Alternativen

- Das Video auf der Übersicht abweisen: Am PC ist das Ziehen ins Fenster der naheliegende Einstieg, und die Übersicht ist die erste Seite.
- Ersetzen ohne Rückfrage: Das alte Video ist danach vom Gerät gelöscht, und ein Fehlwurf beim Ziehen passiert leicht.
- Keine Reaktion auf „Merkmale bewerten“: Wer dort ablegt, erfährt sonst nicht, warum nichts passiert.
- Bei mehreren Dateien die erste passende nehmen: Welche das ist, sieht man nicht.

### Folgen für andere Tickets

- `19-pc-oberflaeche.md`: Der Entwurf weicht in zwei Punkten ab (Video auf der Übersicht, Ersetzen ohne Rückfrage). Maßgeblich ist diese Antwort.
- `18-handy-oberflaeche.md`: „Anderes Video wählen“ bekommt am Handy dieselbe Rückfrage.

### Annahme für die Gerätetests

- Der Browser nennt beim Ziehen Anzahl und Art der Dateien. Wo nicht, prüft die App nach dem Ablegen. Geprüft wird das mit den Windows-Punkten der Gerätetests.
