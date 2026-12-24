# Videoformate, Standbild und Einzelbildschritt im Browser

Befunde zum Ticket [04-videoformate](../issues/04-videoformate.md). Stand der Recherche: 15.12.2026. Jede Aussage nennt ihre Quelle und eine Sicherheit:

- **hoch:** steht so in einer Erstquelle (Spezifikation, Herstellerdoku, Browser-Quellcode, MDN-Kompatibilitätsdaten).
- **mittel:** stammt aus einer fachlich guten, aber nicht amtlichen Quelle (z. B. einem gepflegten Begleit-Repository zur HEVC-Unterstützung in Chromium) oder ist aus Erstquellen geschlossen, aber nicht wörtlich belegt.
- **niedrig / nicht belegt:** nur aus Sekundärquellen oder gar nicht belegbar. Solche Punkte stehen zusätzlich in der Liste „Am Gerät zu prüfen“.

Mit „Chrome“ ist Google Chrome gemeint, mit „Edge“ der Chromium-basierte Microsoft Edge.

## Quelle des Videos gegen Browser

Legende: **spielt** = ohne Zutun, **Bedingung** = spielt nur unter der genannten Bedingung, **spielt nicht** = kein Abspielen im `<video>`-Element, **?** = nicht belegt.

| Quelle des Videos | Chrome Windows 10/11 | Edge Windows 10/11 | Safari macOS | Safari iOS | Chrome Android |
|---|---|---|---|---|---|
| iPhone, „Maximale Kompatibilität“: H.264 in MOV, SDR | spielt (MOV läuft über den MP4-Demuxer) | spielt | spielt | spielt | spielt |
| iPhone, „High Efficiency“: HEVC 8 Bit in MOV, SDR | Bedingung: Hardware-Decoder in der GPU, ab Chrome 107 | Bedingung: Hardware-Decoder **und** gültige HEVC-Erweiterung aus dem Microsoft Store | spielt (ab macOS 10.13) | spielt | Bedingung: Decoder im Gerät (praktisch alle aktuellen Geräte), ab Chrome 107 |
| iPhone, HDR: HEVC Main10, Dolby Vision 8.4 (HLG-Basis) in MOV | Bedingung: Hardware-Decoder mit Main10; Wiedergabe als HLG mit Tonwertabbildung | Bedingung: wie oben, zusätzlich Erweiterung | spielt | spielt | Bedingung: Main10-Decoder im Gerät |
| iPhone, 4K mit 60 Bildern (HEVC) | Bedingung: GPU muss 4K-Main/Main10 dekodieren; Ruckeln bei schwacher GPU möglich | Bedingung: wie Chrome plus Erweiterung; Media Foundation fällt bei fehlendem Profil auf Software zurück | spielt | spielt | Bedingung: Leistung des Geräts |
| Android: H.264 in MP4 | spielt | spielt | spielt | spielt | spielt |
| Android: HEVC in MP4 (auch HDR10+/HLG) | Bedingung: wie iPhone-HEVC | Bedingung: wie iPhone-HEVC | spielt | spielt | Bedingung: Decoder im Gerät |
| Actioncam: HEVC in MP4 | Bedingung: wie iPhone-HEVC | Bedingung: wie iPhone-HEVC | spielt | spielt | Bedingung: Decoder im Gerät |
| Actioncam: H.264 in MP4 | spielt | spielt | spielt | spielt | spielt |
| Camcorder: AVCHD (H.264 in MPEG-TS, `.mts`/`.m2ts`, Ton meist AC-3) | spielt nicht (MPEG-TS ist als Datei-Container nicht gelistet) | spielt nicht (wie Chrome; nicht eigens belegt) | ? | ? | ? (Android-Plattform kennt TS nur mit AAC-Ton; Chrome nutzt eigene Demuxer) |

Belege zur Tabelle stehen in den Abschnitten 1.1 bis 1.6.

## 1. Welche Formate spielen die Browser ab?

### 1.1 H.264 (AVC)

H.264 spielt in allen genannten Browsern ohne Bedingung. MDN führt H.264 als von allen Versionen von Chrome, Edge und Safari unterstützt (Stand der Seite: 05.11.2026). Microsoft führt H.264 in Edge als „Supported“ und beschreibt eine Software-Rückfallebene (FFmpeg), wenn die Hardwarebeschleunigung aus ist (Stand: 06.04.2026). **Sicherheit: hoch.**

- https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs
- https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/development/video-playback-issues

### 1.2 Container MOV

Chromium nennt den Container in seiner offiziellen Liste als „MP4 (QuickTime/ MOV / ISO-BMFF / CMAF)“; MOV-Dateien laufen also über denselben Demuxer wie MP4. **Sicherheit: hoch.** MDN schreibt dagegen, QuickTime sei praktisch nur auf Apple-Geräten verfügbar (Stand: 08.11.2026). Das betrifft den Container als Typangabe, nicht die Wiedergabe einer MOV-Datei mit H.264 oder HEVC in Chrome. Der Widerspruch löst sich im Quellcode: Chromium registriert in `mime_util_internal.cc` keinen MIME-Typ `video/quicktime`, wohl aber `video/mp4` (Stand: Hauptzweig am 15.12.2026). Folge: `canPlayType('video/quicktime')` liefert in Chrome eine leere Zeichenkette, obwohl die Datei abspielt (siehe Abschnitt 5). **Sicherheit: hoch für den Quellcode, mittel für die Folgerung zur Wiedergabe.**

- https://www.chromium.org/audio-video/
- https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Containers
- https://chromium.googlesource.com/chromium/src/+/main/media/base/mime_util_internal.cc

### 1.3 HEVC (H.265): wovon es unter Windows abhängt

**Chrome.** Chrome 107 hat HEVC-Dekodierung standardmäßig eingeschaltet, „on platforms where hardware … for decoding HEVC is available (Android 5.0+, macOS 11+, with supported hardware on Windows 8+ and ChromeOS)“ (Chrome Platform Status, Eintrag 5186511939567616, Meilenstein 107 für Desktop, Android und WebView). Chromium beschreibt HEVC als „limited to Google Chrome, requires hardware support“. Unter Windows gibt es in Chrome keine Software-Rückfallebene für HEVC. **Sicherheit: hoch.**

- https://chromestatus.com/feature/5186511939567616
- https://www.chromium.org/audio-video/

**Edge.** Edge geht unter Windows einen anderen Weg als Chrome: Es nutzt den Media-Foundation-Decoder von Windows und braucht dafür eine gültige „HEVC Video Extension“ aus dem Microsoft Store. Microsoft schreibt, bei ungültiger Lizenz der Erweiterung könne Edge HEVC nicht dekodieren, „even though Chrome plays the same content by using a different decoder path“; `edge://gpu` zeigt dann „License check for app failed (0xC00DB3B3)“. Microsoft verweist auf die Store-Seite `9n4wgh0z6vhq` (Stand: 06.04.2026). **Sicherheit: hoch.** MDN fasst Edge als „Hardware-supported devices on Windows 10 1709+, if the HEVC video extensions … are installed. Otherwise the same as Chrome“ zusammen und verlinkt die kostenpflichtige Store-Seite `9nmzlz57r3t7` (Stand: 05.11.2026). Ob Edge ohne Erweiterung wirklich auf den Chrome-Weg zurückfällt, widerspricht der Microsoft-Darstellung und ist **nicht belegt**.

- https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/development/video-playback-issues
- https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Video_codecs

**Technischer Unterschied Chrome gegen Edge.** Das Repository „enable-chromium-hevc-hardware-decoding“ (gepflegte Begleitdoku zur HEVC-Unterstützung in Chromium, letzter Eintrag 21.07.2026) beschreibt: Chrome ruft über `D3D11VideoDecoder` direkt D3D11VA auf, „no need to install anything“. Edge ruft über `VDAVideoDecoder` eine Media Foundation Transform auf, die die HEVC-Erweiterung braucht. Fehlt der Hardware ein Profil (etwa Main10) oder eine Auflösung, schaltet die Media Foundation Transform auf Software um; Edge kann dann also mehr abspielen als Chrome, sofern die Erweiterung installiert ist. **Sicherheit: mittel.**

- https://github.com/StaZhu/enable-chromium-hevc-hardware-decoding

**Hardware.** Laut demselben Repository reicht für HEVC-Hardwaredekodierung: Intel HD 4400/HD 515 und neuer, AMD Radeon R7/Vega M und neuer, NVIDIA GT 635/GTX 645 und neuer, AMD RX 460 und neuer, Qualcomm Adreno 618 und neuer; Windows 8 oder neuer, weil `D3D11VideoDecoder` Windows 7 nicht unterstützt. Einige GPU-Treiber stehen auf Chromiums Sperrliste (`gpu_driver_bug_list.json`); dann fällt HEVC in Chrome ganz aus. Ob die GPU 10 Bit (Main10) und 4K kann, hängt vom Modell ab; ältere GPUs schaffen teils nur 1080p oder 4096×2048. **Sicherheit: mittel.** Prüfen lässt sich das am Gerät unter `chrome://gpu` bzw. `edge://gpu` im Abschnitt „Video Acceleration Information“ (Einträge „Decode hevc main“ und „Decode hevc main 10“) und während der Wiedergabe unter `chrome://media-internals` (`kVideoDecoderName`: `D3D11VideoDecoder` = Hardware, `FFmpegVideoDecoder` = Software). **Sicherheit: hoch** (Microsoft-Doku nennt dieselben Diagnoseseiten).

**Browser-Version.** Chrome und Edge ab 107 (Oktober 2022). HDR-Korrekturen kamen bis Chrome 110 (statische Metadaten) und 123 (Helligkeit bei eingeschaltetem Windows-HDR); Edge 125 hat die Tonwertabbildung für HEVC Main10 an Chrome angeglichen. Chrome 110 bis 121 spielte unverschlüsseltes Dolby Vision unter Windows wegen eines Fehlers gar nicht ab; ab Chrome 122 läuft Dolby Vision Profil 8 als HEVC mit HLG/HDR10/SDR-Basis. **Sicherheit: mittel** (Repository oben).

### 1.4 HDR, Dolby Vision und 4K mit 60 Bildern vom iPhone

Apple dokumentiert, dass das iPhone 12 HDR-Video als Dolby Vision Profil 8.4 mit HLG-Basis in 10-Bit-HEVC aufnimmt; Dolby beschreibt das Format als HEVC Main10 in QuickTime (`.mov`). Die Apple-Entwicklerseite dazu war am 15.12.2026 nicht mehr erreichbar; der Inhalt ist nur über die Suchmaschine und Dolbys Support-Artikel belegt. **Sicherheit: mittel.** Android verlangt von HDR-fähigen Geräten HLG10 für eigene Aufnahmen und nennt Dolby Vision 8.4 als HLG-basiert, sodass „bitstream will behave as HLG hence no tone mapping required“. **Sicherheit: hoch.**

- https://developer.android.com/media/platform/supported-formats
- https://professionalsupport.dolby.com/s/article/Using-an-Apple-iPhone-12-captured-Dolby-Vision-content-as-a-source-in-a-Dolby-Vision-production (Zertifikatsfehler beim Abruf, Inhalt nur aus dem Suchergebnis)

Wiedergabe: Chrome und Edge unter Windows unterstützen laut der Tabelle im HEVC-Repository PQ, HDR10, HLG sowie Dolby Vision 8.1 und 8.4, nicht aber Profil 5; Safari unterstützt alle. HDR10+-Metadaten ignoriert Chrome unter Windows und spielt als HDR10. Bei SDR-Bildschirm bildet Chrome die Tonwerte automatisch ab. **Sicherheit: mittel.**

Apple bestätigt, dass „Maximale Kompatibilität“ alle neuen Videos als H.264 aufnimmt und dass 1080p mit höchstens 60 Bildern breiter kompatibel ist (Stand: 05.12.2025). Dass 4K mit 60 Bildern und HDR nur mit „High Efficiency“ (HEVC) gehen, steht nicht in Apples Text. **Nicht belegt** (nur Sekundärquellen).

- https://support.apple.com/en-us/116944

Für die Einzelbild-Frage wichtig: Apple beschreibt „Auto FPS“: Das iPhone senkt bei wenig Licht die Bildrate automatisch auf 24 Bilder, einstellbar für 30er- oder 30er- und 60er-Video (iPhone-Benutzerhandbuch, iOS 27). Videos vom iPhone können also innerhalb einer Datei die Bildrate wechseln. **Sicherheit: hoch.**

- https://support.apple.com/guide/iphone/change-video-recording-settings-iphc1827d32f/ios

### 1.5 Safari (macOS, iOS) und Chrome auf Android

Safari spielt HEVC seit Safari 11 auf allen Geräten ab macOS High Sierra (MDN, Stand 05.11.2026); unter macOS nutzt Safari VideoToolbox mit Software-Rückfall. **Sicherheit: hoch** für macOS. Für iOS führt MDN keine eigene Bedingung; dass iOS-Safari die eigenen HEVC-Aufnahmen abspielt, ist naheliegend, aber in den gelesenen Erstquellen nicht wörtlich belegt. **Sicherheit: mittel.**

Chrome auf Android spielt HEVC seit Chrome 107 über den Gerätedecoder; die Android-Plattform verlangt einen HEVC-Decoder seit Android 5.0, aber nur „Main Profile Level 3 for mobile devices“ als Mindestmaß. 4K, 60 Bilder und Main10 hängen deshalb vom Gerät ab. Seit Chrome 112 meldet Chrome die Fähigkeiten je Gerät genau. **Sicherheit: hoch** für die Plattformvorgabe, **mittel** für Chrome 112.

- https://developer.android.com/media/platform/supported-formats
- https://chromestatus.com/feature/5186511939567616

### 1.6 Camcorder (AVCHD, MTS)

AVCHD legt H.264 in einen MPEG-Transport-Stream (`.mts`/`.m2ts`), der Ton ist meist AC-3. Chromiums offizielle Containerliste nennt MP4, Ogg, WebM, WAV, Matroska und HLS, aber keinen MPEG-TS als Datei; im Quellcode taucht `video/mp2t` nur beim Parsen von Codec-Kennungen auf, nicht als registrierter Container. AC-3 ist in Chromium an das Build-Flag `ENABLE_PLATFORM_AC3_EAC3_AUDIO` gebunden. **Sicherheit: hoch** für die Liste, **mittel** für „spielt nicht“ in Chrome und Edge. Ob Safari `.mts`-Dateien abspielt, ist **nicht belegt**. Microsoft nennt außerdem XAVC/XAVC HS (Sony-Camcorder) als „Not supported by the built-in Windows playback stack“. **Sicherheit: hoch.**

- https://www.chromium.org/audio-video/
- https://chromium.googlesource.com/chromium/src/+/main/media/base/mime_util_internal.cc
- https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/development/video-playback-issues

## 2. Standbild per `drawImage`

### 2.1 Welches Bild landet auf dem Canvas?

Die HTML-Spezifikation schreibt vor: Bei einem `HTMLVideoElement` als Quelle „the frame at the current playback position when the method … is invoked must be used“, mit den natürlichen Maßen „after any aspect-ratio correction“ (WHATWG HTML, Stand 15.12.2026). Gezeichnet wird also das Bild an `currentTime`, nicht zwingend das Bild, das der Bildschirm in diesem Moment zeigt. **Sicherheit: hoch.**

- https://html.spec.whatwg.org/multipage/canvas.html#drawing-images

### 2.2 Nach einem Sprung

Nach dem Setzen von `currentTime` läuft der Seek-Algorithmus asynchron; erst mit `seeked` ist die neue Position erreicht (WHATWG HTML, Medien-Abschnitt). Vor `seeked` kann `drawImage` noch das alte Bild liefern. **Sicherheit: hoch** für die Spezifikation. Ob `seeked` auch garantiert, dass das dekodierte Bild bereits bereitsteht, sagt die Spezifikation nicht ausdrücklich. Die Spezifikation von `requestVideoFrameCallback` feuert den Rückruf, sobald ein neues Bild zur Darstellung übergeben wurde (`presentedFrames` ändert sich); das ist der verlässlichere Zeitpunkt zum Zeichnen. Ob der Rückruf bei angehaltenem Video nach einem Sprung immer feuert, lässt die Spezifikation offen. **Sicherheit: mittel; am Gerät zu prüfen.**

- https://html.spec.whatwg.org/multipage/media.html
- https://wicg.github.io/video-rvfc/ (Entwurf vom 02.08.2024)

### 2.3 Gedrehte Videos

Handys speichern Hochkant-Videos meist quer und vermerken eine Drehung in den Metadaten. Die HTML-Spezifikation regelt nicht, ob `drawImage` diese Drehung anwendet; ein Firefox-Entwickler hielt das in Bugzilla 1320017 ausdrücklich fest („doesn't define what Gecko should do if the degree of VideoElement are not zero“). Der Fehler ist in Firefox inzwischen behoben (Duplikat von 1423850, Stand: geschlossen vor rund drei Jahren). **Sicherheit: hoch.** Chromium hat die Drehung im Hardware-Pfad von `drawImage(video)` schon früh nachgezogen (Code-Review 445013002); Probleme bestehen noch bei WebGL `texImage2D` (Chromium-Fehler 40052712). Seit Chrome 138 hat `VideoFrame` eine Eigenschaft `rotation`; Safari und Firefox führen sie laut MDN-Kompatibilitätsdaten nicht. **Sicherheit: hoch** für die Fundstellen, **mittel** für die Aussage, dass `drawImage` heute in allen Zielbrowsern richtig dreht. Praxisregel aus einer Sekundärquelle: Canvas auf `videoWidth`/`videoHeight` setzen (die die Drehung schon enthalten) und `drawImage(video)` nutzen, nicht `createImageBitmap(video)`. **Sicherheit: niedrig; am Gerät zu prüfen.**

- https://bugzilla.mozilla.org/show_bug.cgi?id=1320017
- https://codereview.chromium.org/445013002
- https://issues.chromium.org/issues/40052712
- https://github.com/mdn/browser-compat-data/blob/main/api/VideoFrame.json

### 2.4 HDR-Material

Die Spezifikation legt nicht fest, welche Tonwertabbildung `drawImage` beim Zeichnen von HDR-Inhalt auf ein 2D-Canvas anwendet. Das hat ein Chromium-Entwickler am 26.03.2025 als WHATWG-Issue 11165 eingebracht („There is no way to indicate what tone mapping, if any, is done when calling functions such as drawImage“); Issue und zugehöriger Pull-Request 11597 sind offen. Die Spezifikation kennt inzwischen die Kontext-Einstellung `toneMapping` (Modi `standard` und `extended`), die aber die Ausgabe des Canvas auf den Bildschirm betrifft, nicht das Hineinzeichnen. **Sicherheit: hoch.**

- https://github.com/whatwg/html/issues/11165
- https://html.spec.whatwg.org/multipage/canvas.html

Ein Standard-Canvas ist 8 Bit sRGB. HLG- oder PQ-Material muss also beim Zeichnen auf SDR abgebildet werden. Chrome tut das; die Ergebnisqualität hing in der Vergangenheit stark von der Version ab (zu dunkle PQ-Abbildung: Chromium-Fehler 40259188; 8-Bit-Abbildung mit zu wenig Kontrast bis Chrome 108, behoben in 109). Ohne Hardwarebeschleunigung berichten Nutzer ausgewaschene HLG-Farben. **Sicherheit: mittel bis niedrig.** Für iPhone-HDR (HLG-Basis) ist zu erwarten, dass das Standbild etwas flauer oder anders wirkt als das Video auf einem HDR-Bildschirm; wie stark, lässt sich nur am Gerät klären.

- https://issues.chromium.org/issues/40259188
- https://github.com/StaZhu/enable-chromium-hevc-hardware-decoding

## 3. Einzelbildschritt

### 3.1 Bildrate ermitteln

Das `<video>`-Element liefert keine Bildrate; die HTML-Spezifikation kennt nur Zeiten in Sekunden. Die W3C-Diskussion „Frame-accurate seeking of HTML5 media elements“ (media-and-entertainment Issue 4, seit 11.06.2018 offen, letzte Aktivität Mai 2024) beschreibt genau das: Die Bildrate ist nicht verfügbar und kann sich im Lauf des Videos ändern. **Sicherheit: hoch.**

- https://github.com/w3c/media-and-entertainment/issues/4

Wege zur Bildrate:

- **Aus der Datei lesen** (Demuxer in JavaScript): Mediabunny liest MP4, MOV und MPEG-TS teilweise von einem `File`, ohne die Datei ganz zu laden, und liefert die durchschnittliche Paketrate („For video tracks, this will equal the average frame rate“). Die Zeitstempel jedes einzelnen Bildes lassen sich ebenfalls lesen. **Sicherheit: hoch** (Mediabunny-Doku, Version 1.66.8 vom 15.12.2026).
- **Beim Abspielen messen** mit `requestVideoFrameCallback`: Die Abstände von `mediaTime` zwischen aufeinanderfolgenden Rückrufen ergeben die Bilddauer. Der Rückruf läuft aber höchstens mit der Bildwiederholrate des Bildschirms („the lesser rate between the video's rate and the browser's rate“, web.dev); bei 60-Bilder-Video auf einem 60-Hz-Bildschirm gehen Bilder verloren, `presentedFrames` zeigt das an. **Sicherheit: hoch.**

- https://mediabunny.dev/guide/reading-media-files
- https://web.dev/articles/requestvideoframecallback-rvfc

### 3.2 Wie genau trifft `currentTime` ein Bild?

Nicht garantiert. web.dev schreibt: „the video element does not guarantee frame-accurate seeking“. Im W3C-Issue sind Rundungsfehler belegt, bei denen ein Sprung am Ende des vorigen Bildes landet. `fastSeek()` ist absichtlich ungenau und fehlt in Chrome und Edge ohnehin. Übliche Abhilfe: auf die Mitte eines Bildes springen (`(n + 0,5) / fps`) und mit `mediaTime` aus `requestVideoFrameCallback` prüfen, welches Bild tatsächlich angezeigt wird. **Sicherheit: hoch** für „nicht garantiert“, **mittel** für die Abhilfe.

- https://web.dev/articles/requestvideoframecallback-rvfc
- https://html.spec.whatwg.org/multipage/media.html

### 3.3 `requestVideoFrameCallback` und `mediaTime`

Die Metadaten des Rückrufs enthalten `mediaTime` („The media presentation timestamp (PTS) in seconds of the frame presented“), `presentedFrames`, `width`/`height` und weitere Zeiten (WICG-Entwurf vom 02.08.2024). web.dev: „The mediaTime is what you should use if you want to exactly identify frames in a reproducible way.“ Der Rückruf kann einen V-Sync zu spät kommen. **Sicherheit: hoch.**

Unterstützung laut MDN-Kompatibilitätsdaten (Stand 15.12.2026): Chrome 83, Edge 83, Chrome Android 83, Safari und Safari iOS 15.4, Firefox 132. „Baseline 2024“. **Sicherheit: hoch.**

- https://wicg.github.io/video-rvfc/
- https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback

### 3.4 WebCodecs

WebCodecs dekodiert jedes Bild einzeln mit Zeitstempel und erlaubt damit bildgenaue Arbeit („The WebCodecs API allows for frame accurate applications“, web.dev). WebCodecs enthält aber keinen Demuxer: „It does not provide a built-in way to read EncodedVideoChunk objects from a video file“ (MDN, Stand 12.08.2026). Man braucht also eine Bibliothek wie Mediabunny oder web-demuxer. WebCodecs ist auf sichere Kontexte beschränkt und läuft in Dedicated Workers. **Sicherheit: hoch.**

Unterstützung (MDN-Kompatibilitätsdaten, 15.12.2026): `VideoDecoder` und `VideoFrame` ab Chrome/Edge/Chrome Android 94, Safari und Safari iOS 16.4, Firefox 130. `AudioDecoder` in Safari erst ab 26. **Sicherheit: hoch.**

- https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API
- https://github.com/mdn/browser-compat-data/blob/main/api/VideoDecoder.json

### 3.5 Variable Bildrate

Handys filmen teils mit wechselnder Bildrate (iPhone „Auto FPS“, siehe 1.4); Android verlangt von Geräten ausdrücklich „dynamic video resolution and frame rate switching … within the same stream“. Bei variabler Bildrate gibt es keine feste Formel zwischen Bildnummer und Zeit. „Ein Bild vor“ heißt dann: zum Zeitstempel des nächsten Bildes springen. Diese Zeitstempel liefert nur ein Demuxer (Mediabunny) oder WebCodecs; mit `currentTime` plus fester Schrittweite überspringt oder wiederholt man Bilder. **Sicherheit: hoch** für die Ursachen, **mittel** für die Folgerung.

- https://developer.android.com/media/platform/supported-formats
- https://support.apple.com/guide/iphone/change-video-recording-settings-iphc1827d32f/ios

## 4. Umwandeln im Browser

### 4.1 Hilft WebCodecs, wenn dem System der HEVC-Decoder fehlt?

Nein. WebCodecs nutzt dieselben Decoder wie das `<video>`-Element. Chromium listet HEVC-Dekodierung über WebCodecs als Teil derselben Hardware-Unterstützung (8 Bit ab Chrome 107, 10 Bit ab 108); `VideoDecoder.isConfigSupported` berücksichtigt Hardwarebeschleunigung, GPU-Sperrliste und Betriebssystem. Mediabunny bestätigt: Ob WebCodecs einen Codec dekodieren kann, hängt vom Browser ab. **Sicherheit: hoch** für Mediabunny, **mittel** für die HEVC-Details (Repository).

- https://github.com/StaZhu/enable-chromium-hevc-hardware-decoding
- https://mediabunny.dev/guide/supported-formats-and-codecs

WebCodecs plus Demuxer hilft aber bei **Containerproblemen**: Mediabunny liest MPEG-TS, MOV, MKV und kann in MP4 schreiben. Ein AVCHD-Video (H.264 in TS) ließe sich so ohne Neukodieren in MP4 umpacken; für AC-3-Ton gibt es ein Zusatzpaket (`@mediabunny/ac3`), oder man verwirft den Ton. Mediabunny ist MPL-2.0-lizenziert, das npm-Paket ist ausgepackt rund 12 MB groß (Ladegröße im Bundle hängt von den genutzten Teilen ab). **Sicherheit: hoch** für die Formatliste, **mittel** für den Umpack-Weg (nicht an einer Camcorder-Datei geprüft).

- https://mediabunny.dev/guide/supported-formats-and-codecs

### 4.2 ffmpeg.wasm

ffmpeg.wasm (aktuell `@ffmpeg/core` und `@ffmpeg/core-mt` 0.12.10 vom 07.01.2025, FFmpeg n5.1.4) enthält FFmpegs eigenen Software-Decoder für HEVC, weil der Build keine Decoder abschaltet, und libx264 zum Neukodieren. Damit kann es auch HEVC ohne Systemdecoder in H.264 umwandeln. **Sicherheit: hoch** (Build-Skripte im Repository).

- https://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/Dockerfile
- https://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/build/ffmpeg-wasm.sh

Kosten:

- **Ladegröße:** `ffmpeg-core.wasm` misst 32,2 MB (einfädig) bzw. 32,7 MB (mehrfädig), gzip-komprimiert rund 10,3 MB (eigene Messung am 15.12.2026 über jsDelivr). **Sicherheit: hoch.**
- **Laufzeit:** Der offizielle Vergleich (Chrome 116, Intel i5-1135G7) misst für ein 10-Sekunden-Video in 720p (WebM nach MP4) 5,2 s nativ, 128,8 s einfädig (0,04-fach) und 60,4 s mehrfädig (0,08-fach). Der Build läuft ohne Assembler-Optimierungen (`--disable-asm`). Hochgerechnet bräuchte eine Minute 4K-HEVC am Laptop eher Stunden als Minuten. **Sicherheit: hoch** für die Messung, **niedrig** für die Hochrechnung.
- **Arbeitsspeicher:** WebAssembly hat eine harte Grenze von 2 GB („a hard limit in WebAssembly“, FAQ). Der mehrfädige Build reserviert von Anfang an 1024 MB, der einfädige startet mit 32 MB und wächst. Dateien liegen standardmäßig im Speicher (MEMFS); `WORKERFS` ist eingebunden und erlaubt, ein `File` ohne Kopie einzubinden. Eingabe von 100 bis 500 MB plus Ausgabe plus Decoder-Puffer für 4K liegen damit nahe an der Grenze. **Sicherheit: hoch** für die Grenze und die Speichereinstellungen, **mittel** für die Einschätzung.
- **Voraussetzung für Threads:** Der mehrfädige Build braucht `SharedArrayBuffer`, also einen sicheren Kontext mit Cross-Origin-Isolation (`Cross-Origin-Opener-Policy` und `Cross-Origin-Embedder-Policy`; MDN, Stand 28.10.2026). Das ist für eine statische Seite per Header machbar, schränkt aber das Einbinden fremder Ressourcen ein. **Sicherheit: hoch.**
- **Lizenz:** `@ffmpeg/core` steht unter GPL-2.0-or-later (wegen libx264/libx265, `--enable-gpl`). **Sicherheit: hoch.**

- https://ffmpegwasm.netlify.app/docs/performance
- https://ffmpegwasm.netlify.app/docs/faq
- https://ffmpegwasm.netlify.app/docs/overview
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer

## 5. Abspielbarkeit vor dem Speichern erkennen

### 5.1 Die Prüfungen

- **`canPlayType(mime)`:** prüft nur den Typ-String, nicht die Datei. Mit `File.type` als Eingabe scheitert die Prüfung bei MOV, weil Chrome `video/quicktime` nicht registriert (siehe 1.2), obwohl die Datei spielt. Mit vollständiger Codec-Kennung (z. B. `video/mp4; codecs="hvc1.2.4.L153.B0"`) berücksichtigt Chrome ab 107 bzw. 109 Hardwarebeschleunigung und GPU-Sperrliste. Den Codec-String muss man dafür aber erst aus der Datei lesen (Demuxer). **Sicherheit: hoch** für den Quellcode, **mittel** für das Verhalten ab Chrome 109.
- **`MediaCapabilities.decodingInfo`** mit `type: "file"`: berücksichtigt zusätzlich Auflösung, Bildrate (`smooth`), Energieeffizienz und HDR-Angaben (`transferFunction: "hlg"`, `colorGamut: "rec2020"`). Das HEVC-Repository empfiehlt sie ausdrücklich, weil manche GPUs nur bis 4096×2048 oder 1080p dekodieren. Unterstützt seit Chrome 66, Safari 13 (MDN-Kompatibilitätsdaten). **Sicherheit: hoch** für Spezifikation und Unterstützung, **mittel** für die Empfehlung.
- **Probe-`<video>`, das Metadaten lädt** (heutiger Stand im Code): beweist nur, dass der Container gelesen wurde. `loadedmetadata` sagt nichts darüber, ob der Videodecoder läuft.
- **Probe mit echtem Bild:** erst `loadeddata` (readyState ≥ `HAVE_CURRENT_DATA`) abwarten, dann ein Bild per `drawImage` auf ein kleines Canvas zeichnen und prüfen, ob `videoWidth > 0` und die Pixel nicht durchgehend schwarz sind; alternativ `requestVideoFrameCallback` als Beleg, dass ein Bild dekodiert und dargestellt wurde. **Sicherheit: mittel** (aus Spezifikation geschlossen, nicht als Methode dokumentiert).

- https://w3c.github.io/media-capabilities/ (Entwurf vom 09.11.2026)
- https://github.com/StaZhu/enable-chromium-hevc-hardware-decoding
- https://chromium.googlesource.com/chromium/src/+/main/media/base/mime_util_internal.cc

### 5.2 Wo die Prüfungen täuschen

- **Ton spielt, Bild bleibt schwarz:** Microsoft nennt genau das als Symptom: „If the media format isn't supported, Edge might play audio without video“, und listet „A video plays audio but shows no image“. Eine Metadaten-Probe besteht in diesem Fall. **Sicherheit: hoch.**
- **Lizenzfehler der HEVC-Erweiterung in Edge:** `edge://gpu` meldet den Fehler, die Wiedergabe scheitert, obwohl die Erweiterung installiert ist. **Sicherheit: hoch.**
- **GPU meldet Fähigkeit, Decoder startet trotzdem nicht:** In Chrome bis 108 konnten Abfragen „unterstützt“ melden, obwohl eine Treiberregel den Decoder abgeschaltet hatte (behoben in 109). Für Edge mit Intel-Grafik gibt es einen Forumsbericht mit demselben Muster (Sekundärquelle). **Sicherheit: mittel.**
- **Dolby Vision:** Abfragen mit `dvh1`-Kennung melden in Chrome „nicht unterstützt“, während dieselbe Datei als HEVC mit HLG-Basis abspielt. Eine Prüfung mit dem aus der Datei gelesenen Codec-String kann also fälschlich ablehnen. **Sicherheit: mittel.**
- **Abspielbar, aber nicht flüssig:** `supported: true` mit `smooth: false` bei 4K/60 auf schwacher Hardware. Für Einzelbildschritt und Standbilder reicht das unter Umständen trotzdem. **Sicherheit: hoch** (Spezifikation).

- https://learn.microsoft.com/en-us/troubleshoot/microsoft-edge/development/video-playback-issues
- https://techcommunity.microsoft.com/discussions/edgeinsiderdiscussions/hevch265-hardware-decoding-fails-in-edge-on-intel-graphics/4553940 (Sekundärquelle)

## Nicht belegt

- Ob Edge ohne HEVC-Erweiterung auf Chromes D3D11-Weg zurückfällt (MDN deutet es an, Microsoft beschreibt nur den Weg mit Erweiterung).
- Ob die HEVC-Erweiterung auf aktuellen Windows-11-Rechnern vorinstalliert ist (die kostenlose Variante „vom Gerätehersteller“ liegt bei manchen Rechnern bei).
- Dass das iPhone 4K mit 60 Bildern und HDR nur mit „High Efficiency“ aufnimmt (nur Sekundärquellen).
- Ob Safari (macOS, iOS) `.mts`-Dateien abspielt; ob Chrome auf Android MPEG-TS als Datei abspielt.
- Ob Chrome oder Edge unter Windows AC-3-Ton dekodieren und ob ein Video mit nicht unterstütztem Ton trotzdem mit Bild spielt.
- Ob `seeked` in allen Zielbrowsern garantiert, dass `drawImage` danach das neue Bild liefert.
- Ob `requestVideoFrameCallback` bei angehaltenem Video nach jedem Sprung feuert.
- Ob iOS-Safari bei `drawImage` vor dem ersten `play()` ein schwarzes Bild liefert.
- Wie Safari HDR-Video beim `drawImage` auf ein sRGB-Canvas abbildet.
- Ob iPhone-Dolby-Vision-Dateien als Sample-Eintrag `hvc1` oder `dvh1` tragen (entscheidet, ob Chrome-Abfragen sie ablehnen).

## Am Gerät zu prüfen

Mit je einer echten Datei: iPhone H.264 SDR, iPhone HEVC SDR, iPhone HEVC HDR (Dolby Vision), iPhone 4K/60, Android HEVC, Actioncam HEVC, Camcorder `.mts`, jeweils auch hochkant.

1. Windows-PC mit älterer GPU (ohne Main10) und mit aktueller GPU, je Chrome und Edge, je mit und ohne HEVC-Erweiterung: spielt es, welcher Decoder steht in `media-internals`, kommt nur Ton?
2. Liefern `canPlayType`, `decodingInfo` und die Probe mit echtem Bild in diesen Fällen dasselbe Ergebnis wie die tatsächliche Wiedergabe?
3. Standbild von iPhone-HDR auf PC (SDR- und HDR-Bildschirm), iPhone und Android: wie stark weicht es vom angezeigten Video ab?
4. Standbild von Hochkant-Videos in allen Zielbrowsern: richtig gedreht, richtige Maße?
5. Nach `seeked` gezeichnetes Bild gegen Bild nach `requestVideoFrameCallback`: identisch, in jedem Zielbrowser?
6. Einzelbildschritt per `currentTime` bei 30, 60 und variabler Bildrate (iPhone mit Auto FPS bei wenig Licht): trifft jeder Schritt genau ein neues Bild (geprüft über `mediaTime`)?
7. iOS-Safari: erstes Standbild ohne vorheriges `play()`.
8. Umpacken einer `.mts`-Datei mit Mediabunny in MP4: Dauer, Speicher, spielt das Ergebnis?
9. Speicherverbrauch beim Laden eines 500-MB-Videos in `<video>` per Objekt-URL am Handy (iPhone, Android).

## Was das für die Entscheidung heißt

Die Befunde ordnen die Lage, ohne den Weg vorzugeben.

- Am Handy ist das Risiko klein: Safari auf iOS und Chrome auf Android spielen die eigenen Aufnahmen des Geräts. Offen bleiben dort Drehung, HDR-Standbild und Einzelbildschritt bei variabler Bildrate.
- Am PC entscheidet sich HEVC am Rechner, nicht an der App. Chrome braucht eine HEVC-fähige GPU, Edge zusätzlich die Erweiterung aus dem Store, kann dafür aber auf Software ausweichen. Die App kann das vorab erkennen, aber nicht beheben, ohne einen eigenen Decoder mitzuliefern.
- Ein eigener Decoder heißt praktisch ffmpeg.wasm: rund 10 MB komprimierte Ladegröße, langsame Umwandlung (Faktor 12 bis 25 gegenüber nativem FFmpeg), Grenze von 2 GB Speicher, Cross-Origin-Isolation für Threads und GPL-Lizenz neben der eigenen Lizenz des Projekts. WebCodecs hilft bei fehlendem Decoder nicht.
- Für Containerfälle wie AVCHD gibt es einen leichteren Weg (Demuxer plus Umpacken ohne Neukodieren). Ob sich das für den Anteil an Camcorder-Videos lohnt, ist eine Abwägung.
- Eine Alternative ohne Umwandeln ist ein klarer Hinweis an die Person (z. B. „am Handy öffnen“ oder „iPhone auf ‚Maximale Kompatibilität‘ stellen“), gestützt auf eine Prüfung, die wirklich ein Bild dekodiert und nicht nur Metadaten lädt.
- Für den Einzelbildschritt gibt es zwei Stufen: `currentTime` mit Bildmitte plus `requestVideoFrameCallback` als Kontrolle (geringer Aufwand, für feste Bildraten meist ausreichend), oder Zeitstempel aus einem Demuxer bzw. WebCodecs (bildgenau auch bei variabler Bildrate, mehr Aufwand und Code).
- Ein Demuxer wie Mediabunny würde mehrere Fragen zugleich bedienen: Codec-String für die Prüfung, Drehung, HDR-Erkennung, Bildzeitstempel und Umpacken. Ob die App eine solche Bibliothek tragen soll, ist offen.
