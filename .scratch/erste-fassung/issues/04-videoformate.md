# Welche Videos spielen die Browser ab, und wie genau geht der Einzelbildschritt?

Type: research
Mode: AFK
Status: resolved
Assignee: Research-Subagent (2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Am Handy spielt der Browser, was das Handy selbst gefilmt hat. Am PC kommen Videos von fremden Geräten an. Was spielt ein `<video>`-Element ab, und was lässt sich daraus gewinnen?

- Welche Formate spielen Chrome und Edge unter Windows 10 und 11, Safari auf macOS und iOS und Chrome auf Android ab: iPhone (H.264 und HEVC in MOV, HDR und Dolby Vision, 4K mit 60 Bildern), Android (H.264 und HEVC in MP4), Actioncams (HEVC), Camcorder (AVCHD, MTS)? Wovon hängt HEVC unter Windows ab (Hardware, Erweiterung aus dem Store, Browser-Version)?
- Standbild: Wie verlässlich liefert `drawImage` vom Video auf ein Canvas das angezeigte Bild, auch bei HDR-Material (Farben, Helligkeit) und bei gedrehten Videos?
- Einzelbildschritt: Wie ermittelt man die Bildrate, wie genau trifft `currentTime` ein Bild, was leistet `requestVideoFrameCallback`, was WebCodecs? Unterstützung je Browser.
- Umwandeln im Browser: Welche Wege gibt es für ein nicht abspielbares Video (WebCodecs, ffmpeg.wasm), mit Kosten an Ladegröße, Laufzeit und Speicher bei 100 bis 500 MB?
- Wie erkennt die App vor dem Speichern verlässlich, ob ein Video abspielbar ist (`canPlayType`, Probe-Element, `MediaCapabilities`)?

Jede Aussage mit Quelle und Stand. Erstquellen: MDN, Chrome- und Edge-Doku, WebKit-Blog, Chrome Platform Status, die Spezifikationen.

## Answer

Befunde mit Quellen: [research/04-videoformate.md](../research/04-videoformate.md)

- H.264 (auch in MOV) spielt überall. HEVC spielt in Safari (macOS, iOS) immer und in Chrome auf Android über den Gerätedecoder. Unter Windows braucht Chrome (ab 107) eine HEVC-fähige GPU, Edge zusätzlich die HEVC-Erweiterung aus dem Microsoft Store. Dafür weicht Edge bei fehlendem Profil auf Software aus.
- iPhone-HDR (Dolby Vision 8.4 mit HLG-Basis, 10 Bit) spielt in Chrome und Edge ab 122, wenn die GPU Main10 kann. Camcorder-Dateien (AVCHD/MTS) spielen in Chrome und Edge nicht, weil MPEG-TS als Datei-Container fehlt.
- Täuschungen: Die heutige Metadaten-Probe besteht auch, wenn nur der Ton spielt (Microsoft nennt das Symptom ausdrücklich). `canPlayType(file.type)` lehnt MOV in Chrome ab, obwohl die Datei spielt. Verlässlicher ist eine Probe, die ein echtes Bild dekodiert und zeichnet, ergänzt um `MediaCapabilities.decodingInfo`.
- `drawImage` zeichnet laut Spezifikation das Bild an `currentTime`. Ob dabei die Drehung angewendet wird, legt die Spezifikation nicht fest, und für HDR-Material regelt sie die Tonwertabbildung nicht (WHATWG-Issue 11165 offen). Beides ist am Gerät zu prüfen.
- Bildrate und bildgenaues Springen gibt das `<video>`-Element nicht her. `requestVideoFrameCallback` (Chrome/Edge 83, Safari 15.4) liefert mit `mediaTime` den echten Zeitstempel des angezeigten Bildes. Bei variabler Bildrate (iPhone „Auto FPS“) helfen nur die Zeitstempel aus einem Demuxer oder aus WebCodecs.
- WebCodecs nutzt dieselben Systemdecoder und hilft bei fehlendem HEVC-Decoder nicht. Ein Demuxer wie Mediabunny kann AVCHD aber ohne Neukodieren in MP4 umpacken.
- ffmpeg.wasm dekodiert HEVC in Software. Kosten: rund 10 MB komprimierte Ladegröße, 12- bis 25-mal langsamer als natives FFmpeg, Speichergrenze 2 GB, Cross-Origin-Isolation für Threads und GPL-Lizenz.

Folgetickets aus den Befunden:

- [Vertragen sich die Lizenzen mitgelieferter Bibliotheken mit PolyForm Noncommercial?](25-lizenzen-bibliotheken.md)
- [Was zeigen die Geräte bei Video, Standbild und Einzelbildschritt?](26-geraetetest-video.md)
- Die Fragen zum Demuxer, zur Erkennung von Videos ohne Bild und zum Hinweis bei nicht abspielbarem Video stehen jetzt in [Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?](11-video-am-pc.md).
