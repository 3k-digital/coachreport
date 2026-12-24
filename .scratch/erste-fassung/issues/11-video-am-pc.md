# Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 04, 25
Sperre aufgehoben: 26 (Kilian, 2026-12-15). Die Gerätebefunde gehen als Annahmen ein, ein abweichender Befund macht das Ticket wieder auf.
Part of: ../map.md

## Question

Am PC kommen Videos von fremden Geräten an, und der PC bekommt eine Tastatursteuerung (Leertaste, Pfeiltasten für Einzelbilder). Der übernommene Code prüft nur, ob das Video Metadaten lädt, und rät sonst zu MP4.

- Nicht abspielbares Video: nur eine Meldung mit Rat, oder wandelt die App selbst um? Wenn nur eine Meldung: Welchen Rat gibt sie je Fall (HEVC unter Windows: am Handy öffnen oder das iPhone auf „Maximale Kompatibilität“ stellen, MTS vom Camcorder)?
- Befund aus `04-videoformate.md`: Die heutige Probe besteht auch, wenn nur der Ton spielt. Woran erkennt die App ein Video ohne Bild, bevor sie es speichert?
- Liefert die App einen Demuxer mit (etwa Mediabunny unter MPL-2.0)? Er würde die Prüfung, die Drehung, die Zeitstempel der Bilder und das Umpacken von Camcorder-Dateien bedienen, kostet aber Ladegröße. Laut `25-lizenzen-bibliotheken.md` geht MPL-2.0 mit PolyForm zusammen, verlangt ist nur ein Verweis auf den Quelltext.
- Ein Umwandeln von HEVC ginge nur mit ffmpeg.wasm, dessen Kern unter GPL steht. Befund aus `25-lizenzen-bibliotheken.md`: Als Teil der App verträgt er sich nicht mit PolyForm, als getrenntes Programm wäre er zulässig, und ob ein WebAssembly-Modul im Worker das ist, lassen die Quellen offen. Verzichtet die erste Fassung deshalb auf das Umwandeln?
- Einzelbildschritt: Welche Schrittweite gilt, wenn die Bildrate unbekannt ist oder im Video wechselt (das iPhone senkt sie bei wenig Licht)? Reicht `currentTime` mit Kontrolle über `requestVideoFrameCallback`, oder braucht es die Zeitstempel aus der Datei?
- Tasten: Leertaste und Pfeiltasten sind gesetzt. Kommen größere Sprünge, Zeitlupe oder eine Taste für das Standbild dazu? Was gilt, solange ein Textfeld den Fokus hat?
- Gibt es den Einzelbildschritt auch am Handy, als Knöpfe?
- HDR-Videos: Was tut die App, wenn das Standbild sichtbar anders aussieht als das Video?
- Größe und Länge: Gibt es eine Grenze oder eine Warnung, ab der die App vom Speichern abrät?
- Hoch und quer gefilmte Videos im Layout „Video links, Bewertung rechts“: Was ist die Vorgabe an das Design?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-15. Der Gerätetest „Was zeigen die Geräte bei Video, Standbild und Einzelbildschritt?“ (`26-geraetetest-video.md`) lag nicht vor, seine Befunde gehen als Annahmen ein.

**Ausgangslage, nachgeschlagen:** Die Workshop-App hat eine eigene Videoleiste mit Abspielen und Anhalten, Zeitleiste in Schritten von 0,05 s und einem Knopf „Zeitlupe“ für halbes Tempo. Das Video läuft stumm und in Endlosschleife, ein Tipp aufs Video hält an. Einzelbildschritt und Tasten gibt es nicht. Geprüft wird nur, ob Metadaten laden.

### Annehmen und Ablehnen

- **Kein Umwandeln:** Die App wandelt nicht um und packt nicht um. Sie nimmt, was der Browser abspielt.
- **Prüfung:** Ein Video gilt erst als angenommen, wenn der Browser wirklich ein Bild daraus zeigt, nicht schon bei lesbaren Metadaten. Die Prüfung liegt vor der Kopie in den Speicher.
- **Meldung:** in einfachen Worten, mit Auswegen je Fall.
  - Camcorder-Datei (`.mts`, `.m2ts`): am PC in MP4 umwandeln, etwa mit HandBrake.
  - Sonst am PC: im anderen Browser versuchen (Chrome oder Edge), den Report am Handy öffnen, und für künftige Videos am iPhone „Maximale Kompatibilität“ einstellen.
  - Die HEVC-Erweiterung aus dem Microsoft Store nennt die Meldung nicht.

### Steuerung

- **Wie bisher:** Zeitlupe als ein Knopf für halbes Tempo, stumm ohne Ton-Knopf, Endlosschleife, Tipp aufs Video hält an.
- **Einzelbildschritt:** ohne weitere Bibliothek. Die App misst beim Abspielen die Dauer eines Bildes über die Zeitstempel der gezeigten Bilder und schreitet um genau diese Dauer. Bis zur Messung gilt 1/30 s. Bei wechselnder Bildrate kann ein Schritt ein Bild überspringen oder wiederholen, das ist eine bekannte Grenze.
- **Am Handy:** zwei Knöpfe „Bild zurück“ und „Bild vor“ in der Videoleiste, dieselbe Logik wie am PC.
- **Tasten am PC:** Leertaste für Abspielen und Anhalten, Pfeil links und rechts für ein Bild, Umschalt mit Pfeil für eine Sekunde, S für Standbild übernehmen, Z für Zeitlupe. Solange ein Textfeld den Fokus hat, wirken die Tasten nicht, Esc verlässt das Feld.

### Grenzen

- **HDR:** nichts Besonderes. Ein Standbild kann blasser wirken als das Video, ohne Hinweis in der App.
- **Große Videos:** keine harte Grenze. Ab 1 GB erscheint vor dem Speichern ein Hinweis („Eine Fahrt reicht, kürzere Videos laden schneller“), mit dem man trotzdem weitermachen kann.
- **Layout:** Das Video ist immer ganz sichtbar, nie beschnitten und nie verzerrt, die freie Fläche bleibt dunkel.

### Annahmen für den Gerätetest

Weicht ein Befund ab, wird dieses Ticket wieder aufgemacht.

- Die Prüfung mit echtem Bild erkennt „nur Ton, kein Bild“ auf PCs ohne HEVC verlässlich.
- Handyvideos bei Tageslicht haben eine feste Bildrate, der gemessene Schritt trifft dort jedes Bild.
- Standbilder von Hochkant-Videos sind in allen Zielbrowsern richtig gedreht.
- Standbilder von HDR-Videos weichen nur so weit ab, dass sie brauchbar bleiben.

### Folgen für andere Tickets

- Die Videoleiste mit den zwei neuen Knöpfen und die Meldung gestaltet „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`).
- Tasten und Videospalte gestaltet „Wie sieht die App am PC aus?“ (`19-pc-oberflaeche.md`).
- „Umwandeln von Videos im Browser“ steht in der Karte jetzt unter „Out of scope“.

Neue Tickets sind keine entstanden.

## Comments

**2026-12-17, Runde A, Android:** Samsung SM-G990B, Android 16, Chrome 159.0.8154.81. Das synthetische Camcorder-`.mts` (`camcorder.mts`) lässt sich in Chrome für Android nicht öffnen: `MediaError 4 DEMUXER_ERROR_COULD_NOT_OPEN`, `canPlayType(video/mp2t)` leer, Bildprobe und Einzelbildschritt scheitern. Alle übrigen synthetischen Dateien (H.264 30 und 60 Bilder/s, `.mov`, wechselnde Bildrate, Hochkant mit Drehangabe, HEVC Main, HEVC Main10 HLG, VP9) zeigen ein Bild und spielen. Echte Kameradateien lagen nicht vor (skipped). Beleg: `runde-a/pruefblatt-android.md`.
