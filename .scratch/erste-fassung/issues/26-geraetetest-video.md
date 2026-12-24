# Was zeigen die Geräte bei Video, Standbild und Einzelbildschritt?

Type: task
Mode: HITL (die Probeseite baut die Session, Geräte und Beispielvideos stellt Kilian)
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 59
Part of: ../map.md

## Question

Mehrere Punkte aus „Welche Videos spielen die Browser ab, und wie genau geht der Einzelbildschritt?“ (`04-videoformate.md`) lassen sich nur am Gerät klären. Dieses Ticket prüft sie mit einer kleinen Probeseite (Wegwerf-Code unter `.scratch/erste-fassung/prototype/geraetetest/`) und echten Dateien.

Gebraucht werden je eine Datei, möglichst auch hochkant: iPhone H.264, iPhone HEVC, iPhone HDR, iPhone 4K mit 60 Bildern, Android HEVC, Actioncam HEVC, Camcorder `.mts`. Dazu ein Windows-PC mit älterer und einer mit aktueller Grafikkarte.

Geprüft werden die neun Punkte der Liste „Am Gerät zu prüfen“ in [research/04-videoformate.md](../research/04-videoformate.md). Die wichtigsten:

- Windows, Chrome und Edge, mit und ohne HEVC-Erweiterung: Spielt das Video, oder kommt nur Ton? Liefern `canPlayType`, `decodingInfo` und eine Probe mit echtem Bild dasselbe Ergebnis wie die Wiedergabe?
- Standbild von einem HDR-Video am PC, am iPhone und auf Android: Wie stark weicht es vom angezeigten Video ab?
- Standbild von Hochkant-Videos in allen Zielbrowsern: richtig gedreht, richtige Maße?
- Einzelbildschritt über `currentTime` bei 30, 60 und wechselnder Bildrate: Trifft jeder Schritt genau ein neues Bild, geprüft über `mediaTime`?
- iPhone: erstes Standbild ohne vorheriges Abspielen.
- Speicherverbrauch beim Laden eines Videos von 500 MB am Handy.
- Umpacken einer `.mts`-Datei in MP4 mit einem Demuxer: Dauer, Speicher, spielt das Ergebnis?

Die Antwort hält je Punkt Gerät, Betriebssystem, Browser, Datei und Ergebnis fest.

Seit dem 2026-12-15 sperrt dieses Ticket keine Entscheidung mehr. Auf seine Befunde stützt sich als Annahme „Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?“ (`11-video-am-pc.md`). Weicht ein Befund ab, wird das Ticket wieder aufgemacht.

Die Annahmen, die dieser Test bestätigen oder kippen soll, stehen in der Antwort von `11-video-am-pc.md` unter „Annahmen für den Gerätetest“.

### Adresse der Probeseite (aus `50-vorschau-adressen.md`, entschieden am 2026-12-16)

Die Probeseite liegt auf der Testinstanz, die „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) bereitstellt. Vor jedem Wechsel zwischen Probeseite und App werden die Websitedaten der Testinstanz auf dem Gerät gelöscht. Danach ist zu prüfen, dass kein Service Worker und kein Speicher der vorigen Seite übrig ist.

## Comments

**2026-12-16, Vorabbefund aus `47-opfs-video-pruefen.md`** (Samsung Galaxy S21 FE, Android 16, Chrome 158, Testvideo H.264 mit 60 Bildern je Sekunde, abgespielt aus OPFS). Das Ticket ist damit nicht bearbeitet, die Werte sind nur festgehalten:

- Bildprobe: Bild direkt nach `seeked` vorhanden. Ohne vorherigen Sprung ist bei `readyState` 1 noch nichts gezeichnet, nach einem Sprung auf 0,5 s schon. Ein Standbild ohne `play()` braucht also den Sprung.
- Bild nach `seeked` gegen Bild nach `requestVideoFrameCallback`: bei fünf Sprüngen dreimal gleich, zweimal verschieden (bei 1,0 s und 2,5 s). Direkt nach `seeked` kann also noch das vorige Bild auf der Fläche stehen. Ein Standbild sollte erst nach dem nächsten `requestVideoFrameCallback` genommen werden.
- Einzelbildschritt über die gemessene Bilddauer: 150 von 150 Bildern getroffen.

**2026-12-16, Befunde am Android-Handy.** Gerät: Samsung Galaxy S21 FE (SM-G990B), Android 16, Chrome 158.0.8127.107, installierte Probeseite im Vordergrund, über USB ferngesteuert. Dateien: die neun synthetischen Testvideos der Probeseite (1280 × 720, 6 bis 10 s), keine echten Kameradateien. Das Ticket bleibt beansprucht, siehe „Offen“.

| Datei | Bild da | Einzelbildschritt (150 Schritte) | Bemerkung |
|---|---|---|---|
| H.264, 30 Bilder, MP4 | ja | 150 getroffen | |
| H.264, 30 Bilder, MOV | ja | 149 getroffen, 1 wiederholt | `canPlayType("video/quicktime")` sagt „nein“, die Datei spielt trotzdem |
| H.264, 60 Bilder | ja | 150 getroffen | Bilddauer 16,67 ms gemessen |
| H.264, wechselnde Bildrate | ja | 147 getroffen, 2 wiederholt, 1 übersprungen | wie in `04-videoformate.md` erwartet |
| H.264, hochkant über Drehangabe | ja | 135 von 135 getroffen | Video 720 × 1280, Standbild 540 × 960, also richtig gedreht und richtige Maße |
| HEVC Main | ja | 149 getroffen | |
| HEVC Main10 mit HLG, MOV | ja | 149 getroffen, 1 wiederholt | Farbtreue des Standbilds nicht beurteilt |
| VP9, WebM | ja | 149 getroffen | |
| Camcorder `.mts` | nein | entfällt | `MediaError 4`, der Demuxer öffnet die Datei nicht |

- **`canPlayType` und `decodingInfo` gegen die Wiedergabe:** `canPlayType` verneint QuickTime und `video/mp2t`. Für `.mts` stimmt das, für `.mov` nicht. `decodingInfo` meldet H.264, HEVC Main, HEVC Main10 4K60 HLG, VP9 und AV1 als unterstützt. Verlässlich ist nur die Bildprobe, wie `11-video-am-pc.md` annimmt (Annahme 1).
- **Erstes Standbild ohne `play()`:** Nach den Metadaten (`readyState` 1) ist nichts gezeichnet. Nach einem Sprung auf 0,5 s steht das Bild bei H.264-MP4 und HLG sofort da, bei H.264-MOV, HEVC Main und VP9 erst rund 300 ms nach `seeked`. Ohne Sprung und ohne Warten gibt es kein erstes Standbild.
- **Bild nach `seeked` gegen Bild nach `requestVideoFrameCallback`:** bei H.264 in ein bis drei von fünf Sprüngen verschieden, bei HEVC und VP9 in drei bis vier von fünf. Direkt nach `seeked` steht oft noch das vorige Bild auf der Fläche. Ein Standbild und jede Anzeige „dieses Bild“ sollten auf den nächsten `requestVideoFrameCallback` warten.
- **Einzelbildschritt über die gemessene Bilddauer:** trifft bei fester Bildrate fast jedes Bild (höchstens eine Wiederholung in 150 Schritten), bei wechselnder Bildrate drei Fehlschritte in 150. Das stützt Annahme 2 aus `11-video-am-pc.md`.
- **Speicher beim Laden:** Der JS-Heap der Seite blieb bei allen Dateien bei rund 3 MB. Aussagekraft gering, weil die Dateien klein sind und der Decoder außerhalb des Heaps arbeitet.

### Offen

- Echte Dateien: iPhone H.264, HEVC, HDR und 4K60, Android HEVC, Actioncam, jeweils möglichst auch hochkant. Am Handy braucht das den Dateiwähler, also eine Hand am Gerät.
- Standbild von einem HDR-Video: Abweichung der Farben vom angezeigten Video, mit dem Auge.
- Speicherverbrauch bei einem Video von 500 MB.
- Windows mit Chrome und Edge, mit und ohne HEVC-Erweiterung, ältere und aktuelle Grafikkarte. iPhone in der Schlussrunde.
- Umpacken von `.mts` entfällt, seit `11-video-am-pc.md` das Umwandeln aus der Karte genommen hat.

**2026-12-16, Befunde am Windows-PC.** Windows 11, Chrome 158.0.8127.108 und Edge 159.0.4402.55, je mit sichtbarem Fenster, Grafikkarte NVIDIA GeForce RTX 3060 Ti, die HEVC-Erweiterung von Microsoft ist installiert (Version 2.4.170.0). Gesteuert über Playwright, Abläufe unter `../prototype/geraetetest/ergebnisse/chrome-sichtbar-ablauf.txt` und `msedge-sichtbar-ablauf.txt`. Die Videos sind die synthetischen Testvideos in 1280 × 720. Beide Browser verhielten sich gleich.

| Testvideo | Bild | Bemerkung |
|---|---|---|
| H.264, 30 und 60 Bilder, `.mp4` | ja | Einzelbildschritt 150 von 150 |
| H.264 in `.mov` | ja | `canPlayType("video/quicktime")` ist leer, es spielt trotzdem |
| H.264 mit wechselnder Bildrate | ja | Einzelbildschritt 147 Treffer, 2 wiederholt, 1 übersprungen, wie am Handy |
| H.264 hochkant über Drehangabe | ja | 720 × 1280, Standbild 540 × 960 |
| HEVC Main `.mp4` | ja | |
| HEVC Main10 mit HLG `.mov` | ja | |
| VP9 `.webm` | ja | |
| Camcorder `.mts` | nein | `MediaError 4`, `DEMUXER_ERROR_COULD_NOT_OPEN` |

- **`canPlayType` und `decodingInfo`:** HEVC (`hvc1`, `hev1`, Main10) meldet „probably“, `decodingInfo` für HEVC Main10 4K60 HLG „supported, smooth, powerEfficient“. Das gilt für diesen PC mit Erweiterung und aktueller Grafikkarte.
- **Bild nach `seeked`:** Am PC stimmten das Bild direkt nach `seeked` und das nach `requestVideoFrameCallback` in allen 30 Vergleichen je Browser überein. Am Handy war das nicht so. Die App wartet deshalb überall auf `requestVideoFrameCallback`.
- **Erstes Standbild ohne `play()`:** Nach den Metadaten ist `readyState` 1 und das Bild schwarz. Nach einem Sprung auf 0,5 s ist es da. Wie am Handy.
- **Standbild:** 960 px an der langen Kante, JPEG rund 30 KB.
- **Arbeitsspeicher:** Der JS-Heap blieb beim Laden der kleinen Testvideos bei rund 15 MB.

### Offen (ersetzt die Liste oben)

- Echte Dateien: iPhone H.264, HEVC, HDR und 4K60, Android HEVC, Actioncam, jeweils möglichst auch hochkant.
- Standbild von einem HDR-Video: Abweichung der Farben vom angezeigten Video, mit dem Auge.
- Speicherverbrauch bei einem Video von 500 MB.
- Windows ohne HEVC-Erweiterung und mit älterer Grafikkarte. An diesem PC lässt sich das nicht prüfen, ohne die Erweiterung zu entfernen.
- iPhone in Runde A.

**2026-12-17, Runde A, Android:** Samsung SM-G990B, Android 16, Chrome 159.0.8154.81. Das synthetische Camcorder-`.mts` (`camcorder.mts`) lässt sich in Chrome für Android nicht öffnen: `MediaError 4 DEMUXER_ERROR_COULD_NOT_OPEN`, `canPlayType(video/mp2t)` leer, Bildprobe und Einzelbildschritt scheitern. Alle übrigen synthetischen Dateien (H.264 30 und 60 Bilder/s, `.mov`, wechselnde Bildrate, Hochkant mit Drehangabe, HEVC Main, HEVC Main10 HLG, VP9) zeigen ein Bild und spielen. Echte Kameradateien lagen nicht vor (skipped). Beleg: `runde-a/pruefblatt-android.md`.

**2026-12-17, Runde A, iPhone (Kurzlauf, Ticket 85):** iOS 26, Safari 26.6.1, nur `h264-30fps.mp4`. Abspielen aus OPFS und Standbild gelingen im Tab und in der Web-App. Der Einzelbildschritt des Kurzlaufs scheitert im Safari-Tab (`KeinNeuesBild`, kein rVFC-Aufruf binnen 5 s) und gelingt in der Web-App, dort aber mit rVFC bei mediaTime 1.000, also eher dem Bild des ersten Sprungs. Der Schritt im Kurzlauf misst damit unscharf und sagt über den Einzelbildschritt am iPhone wenig. Für die App zählt auf dem iPhone nur die Web-App; die Karte „Einzelbildschritt über gemessene Bilddauer“ in Runde B entscheidet. Beleg: `runde-a/pruefblatt-iphone.md`, `runde-a/iphone-belege/`.

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

Auf Android zeigen H.264 und alle synthetischen Dateien (30 und 60 Bilder/s, `.mov`, wechselnde Bildrate, Hochkant, HEVC Main und Main10 HLG, VP9) ein Bild und spielen; nur das Camcorder-`.mts` öffnet Chrome für Android nicht. Windows ist mit synthetischen Ersatzdateien geprüft (`runde-a/pruefblatt-windows.md`). Am iPhone spielen Video aus OPFS und Standbild im Tab und in der Web-App. Der Einzelbildschritt des Kurzlaufs scheiterte im Safari-Tab; das ist eine Schwäche der Probe, und die App läuft am iPhone nur in der Web-App.

Offen und in `runde-a/fuer-das-dauerhafte-pruefblatt.md` für Runde B: echte Kameradateien, HDR-Standbild mit dem Auge, Speicherverbrauch bei 500 MB, Windows ohne HEVC-Erweiterung und der Einzelbildschritt am iPhone mit der Karte „Einzelbildschritt über gemessene Bilddauer“.
