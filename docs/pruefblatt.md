# Prüfblatt

Das dauerhafte Prüfblatt von Coachreport (Spec 17.3). Es läuft vor jeder Veröffentlichung auf Android (Chrome) und Windows (Chrome und Edge). iPhone (Safari und Chrome) und Mac (Safari) prüft es vollständig vor Version 1.0.0 und danach nur, wenn eine Version Speicher, Video, Installation, Teilen oder die Formatnummer anfasst. Jeder Block sagt in seiner Überschrift, wann er läuft: „jede Veröffentlichung“, „vor 1.0.0 (Runde B)“ oder „einmal mit 1.1.0“. „Spec“ ist der Spec der ersten Fassung, „Spec 2“ der Spec der neuen Oberfläche (`docs/superpowers/specs/2026-12-23-bedienung-neu.md`).

- Gerät:
- Version des Betriebssystems:
- Browser und Version:
- Version der App (im Menü ganz oben):
- Instanz (Testinstanz oder echte Instanz):
- Datum:

So wird das Blatt benutzt: von oben nach unten abarbeiten, je Gerät die eigene Tabelle. In die Spalte „Ergebnis“ kommt „passt“, „weicht ab“ (mit dem Befund in einem Satz) oder „nicht geprüft“ (mit `skipped: Grund`). Ob eine Abweichung die Veröffentlichung aufhält oder eine bekannte Grenze ist, entscheidet der Betreiber (Spec 17.4): Aufhaltend ist, wenn das Erfolgskriterium auf einem geprüften Gerät scheitert oder Daten verloren gehen; der Offline-Betrieb gehört auf allen Geräten dieses Blatts zum Erfolgskriterium. Bekannte Grenzen kommen ins README. Im Vermerk zur Veröffentlichung stehen Gerät, Version des Betriebssystems und Ergebnis, ohne Namen.

**Kurztitel antippen:** Am hochkant gehaltenen Handy sind in „Bewerten“ bei hoch gefilmtem Video Hinweis und Standbilder zuerst verborgen. Ein Tipp auf den Kurztitel des Merkmals, unter der Zeitleiste, zeigt sie, ein zweiter verbirgt sie wieder. Solange sie zu sehen sind, folgt nach einer Bewertung nicht von selbst das nächste Merkmal. Bei quer gefilmtem Video und ohne Video stehen sie immer da, der Schritt entfällt.

Für Handgriffe mit quer gehaltenem Handy muss das automatische Drehen am Gerät eingeschaltet sein.

Echte Kameradateien nimmt der Betreiber selbst auf, ohne Personen im Bild; sie bleiben außerhalb des Repos.

## 1. Erfolgskriterium

Ein Report mit Video, Standbildern und PDF entsteht auf dem iPhone (Safari), auf Android (Chrome) und am PC (Chrome oder Edge), auch offline. Ein am Handy weitergegebener Report lässt sich am PC laden.

### Android (Chrome) · jede Veröffentlichung

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz im Chrome-Tab öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Die Startseite erscheint, die Zeile im Menü nennt die Version, die veröffentlicht werden soll. | | 21, 12 |
| „Neuer Report“, Disziplin setzen, „Video wählen“ und ein eigenes Video einer Fahrt nehmen. | „Bewerten“ öffnet sich beim ersten Merkmal, das Video zeigt ein Bild und spielt von selbst; der Report steht auf der Startseite. | | 21 |
| In „Fahrt“ Name und Fahraufgabe eintragen, zur Startseite gehen und den Report wieder öffnen. | Beides steht auf der Startseite; der Report öffnet sich beim ersten offenen Merkmal. | | Spec 2, 5.1 |
| Ein Merkmal mit der Ampel bewerten. | Die gewählte Stufe trägt Rahmen und Haken, nach einer halben Sekunde folgt das nächste offene Merkmal. | | 21 |
| Mit dem Pfeil links unten zum bewerteten Merkmal zurückgehen und dort ein Standbild übernehmen (hoch gefilmt: danach den Kurztitel antippen). | „Standbild 1/2“ steht am Knopf, das Bild erscheint beim Hinweis des Merkmals. | | 21 |
| An einer anderen Stelle des Videos „Standbild“ tippen, im Editor mit zwei Fingern näher herangehen, „Pfeil“ wählen, einen Pfeil auf die Fahrer\*in ziehen, „Übernehmen“. Danach den Stift neben dem Bild antippen, das Ende des Pfeils mit „Bewegen“ verschieben, „Übernehmen“. | Der Ausschnitt folgt den Fingern, der Pfeil sitzt, wo man ihn zieht, und das Bild am Merkmal und im PDF zeigt beides. Der Stift öffnet Ausschnitt und Pfeil wieder. | | Spec 3 |
| Eines der beiden Standbilder entfernen und an seinem Platz „Rückgängig“ antippen. | Das Bild steht mit seinem Pfeil wieder da. Beim Bewerten und bei „Rückgängig“ vibriert das Handy kurz, nach „Vibration: Aus“ im Menü nicht mehr. | | Spec 2, 6.3 und 7.6 |
| Die Schriftgröße des Handys auf die größte Stufe stellen, die App neu öffnen, ein Merkmal bewerten, „Fazit“ und „Teilen“ öffnen. Danach zurückstellen. | Die Schrift der App wächst mit, nichts ist abgeschnitten, nichts rollt zur Seite. Das Video gibt nach. | | DESIGN.md, Lesegröße |
| Mit mehr als neun Reports in der Liste nach unten rollen, einen öffnen und mit der Zurück-Taste zurückgehen. | Die Liste steht, wo sie stand. | | Spec 2, 14 |
| Im Menü „Speicher“ öffnen und den Bogen mit einem kurzen, schnellen Zug am Kopf schließen. Danach in einem Report oben auf „Bewerten“ tippen, „Merkmale wählen“ öffnen und zweimal die Zurück-Taste drücken. | Der kurze Zug schließt den Bogen. Jedes Zurück schließt genau einen Bogen. | | Spec 2, 7.4 und 8.3 |
| In „Teilen“ mit „Ansehen“ alle Seiten der Vorschau öffnen, den Bogen schließen, dann „PDF weitergeben“. | Die Vorschau zeigt dieselben Seiten wie das PDF. Das Teilen-Menü erscheint. Das PDF zeigt das Merkmal mit Ampel und Standbild. | | 21 |
| In „Teilen“ die Report-Datei weitergeben und an den Windows-PC bringen. | Das Teilen-Menü erscheint, die Datei endet auf `.coachreport.txt`. | | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, App ganz schließen und neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

### Windows (Chrome) · jede Veröffentlichung

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Die Startseite erscheint, die Zeile im Menü nennt die Version, die veröffentlicht werden soll. | | 21, 12 |
| „Neuer Report“, Disziplin setzen, „Video wählen“ und ein eigenes Video einer Fahrt nehmen; ein zweites Mal das Video auf der Startseite ins Fenster ziehen. | „Bewerten“ öffnet sich beim ersten Merkmal, das Video zeigt ein Bild und spielt von selbst; der Report steht auf der Startseite. | | 21 |
| In „Fahrt“ Name und Fahraufgabe eintragen, zur Startseite gehen und den Report wieder öffnen. | Beides steht auf der Startseite; der Report öffnet sich beim ersten offenen Merkmal. | | Spec 2, 5.1 |
| Ein Merkmal mit der Ampel bewerten, einmal mit der Maus und einmal mit den Tasten 1 bis 4. | Die gewählte Stufe trägt Rahmen und Haken, das Merkmal bleibt stehen. | | 21 |
| Ein Standbild übernehmen. | „Standbild 1/2“ steht am Knopf, das Bild erscheint beim Hinweis des Merkmals. | | 21 |
| An einer anderen Stelle des Videos noch ein Standbild: im Editor mit dem Mausrad näher herangehen, „Pfeil“ wählen, einen Pfeil auf die Fahrer\*in ziehen, „Übernehmen“. Danach den Stift neben dem Bild klicken, das Ende des Pfeils mit „Bewegen“ verschieben, „Übernehmen“. | Der Ausschnitt folgt der Maus, der Pfeil sitzt, wo man ihn zieht, und das Bild am Merkmal und im PDF zeigt beides. Der Stift öffnet Ausschnitt und Pfeil wieder. | | Spec 3 |
| In „Teilen“ die Vorschau ansehen, dann „PDF herunterladen“. | Die Vorschau zeigt dieselben Seiten wie das PDF. Das PDF kommt mit richtigem Namen an und zeigt das Merkmal mit Ampel und Standbild. | | 21 |
| In „Teilen“ „Report-Datei herunterladen“. | Die Datei kommt an und endet auf `.coachreport.txt`. | | 21, 10 |
| Im Bogen „Neuer Report“ „Report-Datei laden“ mit der Report-Datei vom Android-Handy (in Runde B auch der vom iPhone). | Der Report erscheint mit seinen Eingaben und Standbildern, ohne Video. | | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Browser ganz schließen und die Adresse neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

### Windows (Edge) · jede Veröffentlichung

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Die Startseite erscheint, die Zeile im Menü nennt die Version, die veröffentlicht werden soll. | | 21, 12 |
| „Neuer Report“, Disziplin setzen, „Video wählen“ und ein eigenes Video einer Fahrt nehmen; ein zweites Mal das Video auf der Startseite ins Fenster ziehen. | „Bewerten“ öffnet sich beim ersten Merkmal, das Video zeigt ein Bild und spielt von selbst; der Report steht auf der Startseite. | | 21 |
| In „Fahrt“ Name und Fahraufgabe eintragen, zur Startseite gehen und den Report wieder öffnen. | Beides steht auf der Startseite; der Report öffnet sich beim ersten offenen Merkmal. | | Spec 2, 5.1 |
| Ein Merkmal mit der Ampel bewerten, einmal mit der Maus und einmal mit den Tasten 1 bis 4. | Die gewählte Stufe trägt Rahmen und Haken, das Merkmal bleibt stehen. | | 21 |
| Ein Standbild übernehmen. | „Standbild 1/2“ steht am Knopf, das Bild erscheint beim Hinweis des Merkmals. | | 21 |
| An einer anderen Stelle des Videos noch ein Standbild: im Editor mit dem Mausrad näher herangehen, „Pfeil“ wählen, einen Pfeil auf die Fahrer\*in ziehen, „Übernehmen“. Danach den Stift neben dem Bild klicken, das Ende des Pfeils mit „Bewegen“ verschieben, „Übernehmen“. | Der Ausschnitt folgt der Maus, der Pfeil sitzt, wo man ihn zieht, und das Bild am Merkmal und im PDF zeigt beides. Der Stift öffnet Ausschnitt und Pfeil wieder. | | Spec 3 |
| In „Teilen“ die Vorschau ansehen, dann „PDF herunterladen“. | Die Vorschau zeigt dieselben Seiten wie das PDF. Das PDF kommt mit richtigem Namen an und zeigt das Merkmal mit Ampel und Standbild. | | 21 |
| In „Teilen“ „Report-Datei herunterladen“. | Die Datei kommt an und endet auf `.coachreport.txt`. | | 21, 10 |
| Im Bogen „Neuer Report“ „Report-Datei laden“ mit der Report-Datei vom Android-Handy. | Der Report erscheint mit seinen Eingaben und Standbildern, ohne Video. | | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Browser ganz schließen und die Adresse neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach Flugmodus aus. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

### iPhone (Safari) · vor 1.0.0 (Runde B), danach wie 2.4

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz im Safari-Tab öffnen, den Schritten der Installationsseite folgen, die Web-App vom Home-Bildschirm öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Der Tab zeigt nur die Installationsseite, ihre Schritte passen zum Gerät. Die Web-App startet ohne Browserleiste mit der Startseite. | | 21, 12 |
| „Neuer Report“, Disziplin setzen, „Video wählen“ und ein eigenes Video einer Fahrt nehmen. | „Bewerten“ öffnet sich beim ersten Merkmal, das Video zeigt ein Bild und spielt von selbst; der Report steht auf der Startseite. | | 21 |
| In „Fahrt“ Name und Fahraufgabe eintragen, zur Startseite gehen und den Report wieder öffnen. | Beides steht auf der Startseite; der Report öffnet sich beim ersten offenen Merkmal. | | Spec 2, 5.1 |
| Ein Merkmal mit der Ampel bewerten. | Die gewählte Stufe trägt Rahmen und Haken, nach einer halben Sekunde folgt das nächste offene Merkmal. | | 21 |
| Mit dem Pfeil links unten zum bewerteten Merkmal zurückgehen und dort ein Standbild übernehmen (hoch gefilmt: danach den Kurztitel antippen). | „Standbild 1/2“ steht am Knopf, das Bild erscheint beim Hinweis des Merkmals. | | 21 |
| An einer anderen Stelle des Videos „Standbild“ tippen, im Editor mit zwei Fingern näher herangehen, „Pfeil“ wählen, einen Pfeil auf die Fahrer\*in ziehen, „Übernehmen“. Danach den Stift neben dem Bild antippen, das Ende des Pfeils mit „Bewegen“ verschieben, „Übernehmen“. | Der Ausschnitt folgt den Fingern, der Pfeil sitzt, wo man ihn zieht, und das Bild am Merkmal und im PDF zeigt beides. Der Stift öffnet Ausschnitt und Pfeil wieder. | | Spec 3 |
| In „Teilen“ mit „Ansehen“ alle Seiten der Vorschau öffnen, den Bogen schließen, dann „PDF weitergeben“. | Die Vorschau zeigt dieselben Seiten wie das PDF. Das Teilen-Menü erscheint, die Web-App kehrt danach zurück. Das PDF zeigt das Merkmal mit Ampel und Standbild. | | 21 |
| In „Teilen“ die Report-Datei weitergeben und an den Windows-PC bringen. | Das Teilen-Menü erscheint, die Datei endet auf `.coachreport.txt`. | | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Web-App wegwischen und vom Home-Bildschirm neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach Flugmodus aus. | Die Web-App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

### iPhone (Chrome) · vor 1.0.0 (Runde B), danach wie 2.4

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz im Chrome-Tab öffnen, den Schritten der Installationsseite folgen, die Web-App vom Home-Bildschirm öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Der Tab zeigt nur die Installationsseite mit dem Chrome-Weg. Die Web-App startet ohne Browserleiste mit der Startseite. | | 21, 12 |
| „Neuer Report“ mit eigenem Video, ein Merkmal bewerten, dort ein Standbild übernehmen, das PDF weitergeben, mit denselben Schritten wie in Safari. | Video, Ampel, Standbild und Teilen-Menü wie in Safari. | | 21 |
| Flugmodus, App neu öffnen, Report anlegen: Flugmodus an, Web-App wegwischen und vom Home-Bildschirm neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach Flugmodus aus. | Die Web-App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

### Mac (Safari) · vor 1.0.0 (Runde B), danach wie 2.4

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Mit Netz die Adresse der Instanz öffnen und warten, bis im Menü ganz oben „Offline bereit“ mit der Version steht. | Die Startseite erscheint, die Zeile im Menü nennt die Version, die veröffentlicht werden soll. | | 21, 12 |
| „Neuer Report“, Disziplin setzen, „Video wählen“ und ein eigenes Video einer Fahrt nehmen; ein zweites Mal das Video auf der Startseite ins Fenster ziehen. | „Bewerten“ öffnet sich beim ersten Merkmal, das Video zeigt ein Bild und spielt von selbst; der Report steht auf der Startseite. | | 21 |
| In „Fahrt“ Name und Fahraufgabe eintragen, zur Startseite gehen und den Report wieder öffnen. | Beides steht auf der Startseite; der Report öffnet sich beim ersten offenen Merkmal. | | Spec 2, 5.1 |
| Ein Merkmal mit der Ampel bewerten, ein Standbild übernehmen, das PDF und die Report-Datei herunterladen. | Ampel und Standbild wie oben; beide Dateien kommen mit richtigem Namen an. | | 21, 10 |
| Flugmodus, App neu öffnen, Report anlegen: WLAN aus und kein Kabel, Safari ganz beenden und die Adresse neu öffnen, einen neuen Report mit Video, Bewertung, Standbild und PDF anlegen, mit denselben Schritten wie oben. Danach das Netz wieder an. | Die App startet ohne Netz; Report, Standbild und PDF entstehen wie oben. | | 82, 21 |

## 2. Was erst die App zeigt

Aus den Punkten, die Runde A der fertigen App überlassen hat (`.scratch/erste-fassung/runde-a/fuer-das-dauerhafte-pruefblatt.md`; die Blätter von Runde A selbst bleiben unter `.scratch/erste-fassung/runde-a/`). Das Ticket der letzten Spalte führt den Befund zurück.

### 2.1 Android und Windows · jede Veröffentlichung

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android, Tab und Web-App: in „Bewerten“ in das Feld „Hinweis“ tippen (hoch gefilmt: zuerst den Kurztitel antippen), danach in „Fahrt“ in „Fahrer\*in“ und auf der Hälfte „Gesamtbild“ in das große Feld. | Das Eingabefeld bleibt über der Tastatur sichtbar, beim Bewerten und beim Gesamtbild auch das Video. | | 18 |
| Android: die Zeitleiste des Videos mit dem Finger ziehen. | Die Seite rollt nicht, der Browser löst keine Wischgeste aus. | | 18 |
| Android, geteilter Bildschirm oder größte Anzeigegröße: „Bewerten“ ansehen. | Nichts ist abgeschnitten, jedes Feld der Ampel und jedes Werkzeug lässt sich treffen. | | Spec 2, 3.2 |
| Android, Tab und Web-App: in „Bewerten“ bei laufendem Video das Handy quer halten, zwei Merkmale bewerten, zurückdrehen. | Das Video hält an und steht groß in der Mitte, die Ampel rechts, die Werkzeuge links. Merkmal, Stelle im Video und Bewertungen bleiben. | | Spec 2, 6.4 |
| Android: auf der Startseite und in „Fazit“ das Handy quer halten. | „Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.“ erscheint, in „Fazit“ mit „Zurück zum Bewerten“. | | Spec 2, 6.4 |
| Android: im Hochformat die Tastatur öffnen, etwa in „Fahrt“ mit einem Tipp in „Fahrer\*in“. | Die App bleibt im Layout für das Handy, der Hinweis zum Querformat erscheint nicht. | | 51 |
| Android: im Video waagerecht spulen, in der Titelzeile zum nächsten Merkmal wischen, bei hoch gefilmtem Video das Blatt an der Titelzeile hochziehen, dann „Merkmal im Wortlaut“ öffnen und rollen. | Jede Geste tut nur das Ihre: Spulen wechselt kein Merkmal, Wischen spult nicht, Rollen zieht das Blatt nicht zu. | | Spec 2, 7.4 |
| Android: vom linken und vom rechten Rand die Zurück-Geste machen, in „Bewerten“ und bei offenem Bogen. | Sie schließt den Bogen oder führt eine Seite zurück; Merkmal und Stelle im Video ändern sich nicht. | | Spec 2, 18 |
| Android: auf der Startseite doppelt auf „Weiter bei …“ tippen. Danach in einem Report das letzte offene Merkmal bewerten und doppelt auf „Zum Fazit“ tippen; es erscheint erst dann in der Titelzeile, bei hoch gefilmtem Video nur, solange Hinweis und Standbilder verborgen sind. | Der zweite Tipp bewirkt nichts auf der Seite, die sich geöffnet hat. | | Spec 2, 7.4 |
| Android: die Zeitleiste ziehen, loslassen und sofort „Standbild“ tippen (hoch gefilmt: danach den Kurztitel antippen). | Das Standbild zeigt das Bild zu der Zeit, die daneben steht. | | 88 |
| Android und Windows: im Menü „Dunkel“, „Hell“ und „Gerät“ wählen, bei „Gerät“ das Schema des Geräts umstellen. | Die Seite folgt sofort, in der Web-App der echten Instanz auch die Statusleiste; in der Testinstanz bleibt sie dunkel. Nach dem Neuladen gilt die Wahl weiter. | | Spec 2, 4.2 |
| Windows: einen Report mit allen Merkmalen nur mit den Tasten bewerten (1 bis 4, Pfeil runter), dazu ein Hinweis (H, Esc) und ein Standbild (S). | Es geht ohne Maus bis „Fazit“, die Kappen an den Knöpfen nennen die Tasten. | | Spec 2, 7.5 |
| Windows: Dateien aus dem Explorer auf die Startseite ziehen, auch eine Mischung aus Video und anderen Dateien. | Die App nimmt ein Video oder eine Report-Datei an und weist Unpassendes mit einer Meldung ab. | | 19 |
| Windows: PDF und Report-Datei desselben Reports zweimal hintereinander herunterladen. | Beide Dateien kommen mit richtigem Namen an; was der Browser beim zweiten gleichen Namen tut, steht im Befund. | | 23 |
| Windows: „Report-Datei laden“ und im Dateiwähler die Report-Datei suchen. | Die Datei `….coachreport.txt` ist wählbar und lädt. | | 23, 10 |
| Windows: denselben Report in zwei Fenstern öffnen, im ersten ein Video wählen, dann im ersten zur Startseite gehen. | Im zweiten Fenster lässt sich der Report nur lesen („In einem anderen Fenster geöffnet.“). Sobald das erste auf der Startseite steht und das Video gespeichert ist, wird er dort ohne Neuladen bearbeitbar. | | 70, 93 |
| Android: Report-Datei und PDF weitergeben, das Teilen-Menü auch unter „Mehr“ mit eigenen Augen ansehen. | Ein Mail-Programm steht als Ziel bereit. Fehlt es, bleibt es eine bekannte Grenze. | | 23, 10 |

### 2.2 Android und Windows · nur vor 1.0.0 (Runde B)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android und Windows: Testinstanz und echte Instanz nebeneinander installieren, in beiden einen Report anlegen. | Beide lassen sich nebeneinander installieren; der Report der einen erscheint nicht auf der Startseite der anderen. | | 50 |
| Android: beide Symbole auf dem Startbildschirm ansehen, mit hellem und dunklem Hintergrundbild. Windows: Taskleiste und Startmenü. | Sie unterscheiden sich durch Name und Symbol; das Spur-C sitzt in der Maske des Launchers, die dünnen oberen Enden bleiben sichtbar. | | 50, 34, 60 |
| Android und Windows: Favicon der App im Tab ansehen, im hellen und im dunklen Schema des Browsers. | Das „C“ ist lesbar, das der Testinstanz unterscheidet sich. | | 34, 60 |
| Android: Statusleiste und Startbild der Web-App beider Instanzen ansehen. | Seit 1.1.0 nach 2.6. | | 61 |
| Android, nur Mobilnetz: Adresse der Instanz öffnen. | Die App lädt per HTTPS ohne Netzsperre. | | 22, 50 |
| Windows, Chrome und Edge: App installieren, Web-App öffnen, Netz trennen, Web-App neu starten. | Die Web-App startet in eigenem Fenster, auch ohne Netz. Ob der Hinweis zum Speicher nach der Installation verschwindet, steht im Befund. | | 12, 22, 09 |
| Android und Windows: echte Kameradateien (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam, je auch hochkant) je in einen Report laden, abspielen, springen, Einzelbildschritt. | Jede Datei zeigt ein Bild und spielt, hochkant steht aufrecht; der Einzelbildschritt trifft bei festem Takt fast jedes Bild. Was nicht spielt, meldet die App. | | 26, 11 |
| Android und Windows: Standbild aus der HDR-Datei übernehmen, neben dem laufenden Video ansehen (am Handy, hoch gefilmt: dazu den Kurztitel antippen). | Abweichung der Farben im Befund beschreiben (bekannte Grenze: blasser). | | 26 |
| Android und Windows: ein echtes Video von rund 500 MB in einen Report laden, warten, bis in „Fahrt“ beim Video „auf diesem Gerät gespeichert“ steht, App schließen und neu öffnen, abspielen, in die Mitte springen, Einzelbilder. | Speichern ohne Fehler, das Video ist nach dem Neustart da und spielt flüssig. | | 47, 26 |
| Windows ohne HEVC-Erweiterung oder mit älterer Grafikkarte: HEVC-Datei laden. | Die App meldet, dass das Video hier nicht abspielt, statt nur Ton oder Schwarz zu zeigen. Ohne solchen PC: `skipped: Grund`. | | 26, 11 |
| Windows: mit gesetzter Speichergrenze (DevTools › Application › Storage › „Simulate custom storage quota“) ein Video laden, bis der Speicher voll ist; dann „Video entfernen“ und „Report löschen“. | Die App meldet den vollen Speicher; Entfernen und Löschen gelingen. | | 79, 09 |
| Report-Datei vom Handy per Mail, WhatsApp und Signal an sich selbst schicken und am PC laden. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Der Report lädt auf jedem Weg. | | 23, 10 |

### 2.3 Android mit Samsung Internet · nur vor 1.0.0 (Runde B)

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Adresse der Instanz öffnen, warten, bis im Menü ganz oben „Offline bereit“ steht. | Die Startseite erscheint, das Menü nennt den Offline-Stand. | | 22, 12 |
| „Neuer Report“ mit eigenem Video, ein Merkmal bewerten, dort ein Standbild übernehmen, mit denselben Schritten wie in Abschnitt 1. | Video spielt, Ampel und Standbild wie in Chrome. Bei dunklem Schema des Handys dunkelt Samsung Internet die helle App selbst ab, auch mit der Wahl „Dunkel“ im Menü; das ist eine bekannte Grenze. | | 47, 26, 95 |
| PDF und Report-Datei weitergeben. | Für die Report-Datei erscheint das Teilen-Menü. Für das PDF meldet die App nach dem ersten Tipp „Teilen ging nicht“ und bietet „Speichern“ an; das PDF liegt danach mit richtigem Namen bei den Downloads. Dass Samsung Internet kein PDF teilt und der Report-Datei im Teilen-Menü einen anderen Namen gibt, sind bekannte Grenzen. | | 23, 96 |
| Flugmodus, App neu öffnen, Report anlegen, mit denselben Schritten wie in Abschnitt 1. | Die App startet ohne Netz. Fehlt das, ist es auf Samsung Internet eine bekannte Grenze. | | 82 |

### 2.4 iPhone · vor 1.0.0 (Runde B), danach nur, wenn eine Version Speicher, Video, Installation, Teilen oder die Formatnummer anfasst

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Safari: den Schritten der Installationsseite folgen, bei jedem Tablayout (unten, oben, Seitenmenü). | Die Schritte und ihre Beschriftungen passen zum Gezeigten, der Schalter „Als Web-App öffnen“ erscheint und ist an. | | 12, 32 |
| Safari: Seite mit „Als Web-App öffnen“ aus hinzufügen und vom Home-Bildschirm öffnen. | Das Lesezeichen öffnet im Tab und zeigt wieder die Installationsseite. Danach das Symbol entfernen. | | 12, 32 |
| Chrome: Adresse öffnen, den Schritten der Installationsseite folgen. | Die Seite zeigt den Chrome-Weg, die Web-App startet eigenständig. | | 12, 32 |
| Link zur Instanz in einem Messenger an sich selbst schicken und darin antippen. | Die Installationsseite zeigt „Kein ‚Zum Home-Bildschirm‘ im Menü? …“; „Adresse kopieren“ legt die Adresse in die Zwischenablage. | | 12, 32 |
| Web-App aus Safari und aus Chrome: je einen Report anlegen. | Jede Web-App hat ihre eigene Startseite. | | 32 |
| Home-Bildschirm: Symbol der Web-App ansehen, auch dunkel, getönt und durchsichtig und vor dunklem Hintergrundbild; daneben die Testinstanz. | Das Spur-C sitzt wie im Entwurf, mit Kupfer bis in die Ecken; das Symbol der Testinstanz fällt als das andere auf, auch wenn iOS den Namen kürzt. | | 34, 50, 60 |
| Web-App öffnen: Statusleiste und Startbild ansehen, bei beiden Instanzen, hell und dunkel. | Die Statusleiste ist in beiden Schemata lesbar. | | 61 |
| Web-App: in „Bewerten“ das Handy quer halten, zwei Merkmale bewerten; in „Fazit“ quer halten; im Hochformat die Tastatur öffnen, etwa in „Fahrt“ mit einem Tipp in „Fahrer\*in“. | Quer lässt sich bewerten, in „Fazit“ erscheint der Hinweis der App. Die offene Tastatur löst ihn nicht aus. | | 51 |
| Web-App: einen Hinweis schreiben (hoch gefilmt: zuerst den Kurztitel antippen), die Tastatur mit „Fertig“ schließen und die Zeitleiste mit dem Finger ziehen. | Beim Schreiben bleiben Video und Eingabefeld sichtbar; die Seite rollt beim Ziehen nicht. | | 18 |
| Web-App: echte Kameradateien vom iPhone (H.264 „Maximale Kompatibilität“, HEVC, HDR, 4K60, je hochkant) je in einen Report laden, abspielen, springen, Einzelbildschritt, Standbild (hoch gefilmt: zum Ansehen den Kurztitel antippen). | Jede Datei spielt und steht aufrecht; das erste Standbild nach dem Laden zeigt ein Bild; der Einzelbildschritt trifft bei festem Takt fast jedes Bild. HDR-Abweichung im Befund beschreiben. | | 26 |
| Web-App: ein echtes Video von rund 500 MB laden, warten, bis in „Fahrt“ beim Video „auf diesem Gerät gespeichert“ steht, Web-App wegwischen, neu öffnen, abspielen, springen. | Speichern ohne Fehler, das Video ist da und spielt flüssig, die Seite lädt nicht neu. | | 47, 26 |
| Web-App: PDF und Report-Datei weitergeben, im Teilen-Menü „In Dateien sichern“. | Die Web-App kehrt zurück; der Dateiname in „Dateien“ steht im Befund. | | 23, 24, 10 |
| Web-App: „Report-Datei laden“ und die gesicherte Datei aus „Dateien“ wählen. | Die Datei ist wählbar und lädt. | | 23, 10 |
| Web-App: Report-Datei per Mail und Messenger an sich selbst schicken und am PC laden. Das verschickt etwas und bleibt Handarbeit des Prüfers. | Der Report lädt auf jedem Weg. | | 23, 10 |
| Safari-Websitedaten löschen (Einstellungen › Apps › Safari), danach die Web-App öffnen. | Im Befund festhalten, ob die Reports der Web-App bleiben. | | 32, 05 |
| Symbol der Web-App vom Home-Bildschirm entfernen, neu hinzufügen, öffnen. | Die Reports sind weg, wie der Satz auf der Startseite sagt. Bleiben sie, fällt der Satz. | | 12, 32 |
| Nachrangig: Web-App mit einem Passwort vor der Adresse (Basic Auth) öffnen. | Im Befund festhalten, ob sie damit zurechtkommt. | | 50 |
| iPad, falls zur Hand: Adresse in Safari öffnen. | Das iPad bekommt die Installationsseite, nicht die Startseite wie ein Mac. Sonst `skipped: kein iPad`. | | 12 |

### 2.5 Mac (Safari) · vor 1.0.0 (Runde B), danach wie 2.4

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Menü öffnen, „Installieren“ ansehen. | Der Hinweis zum Speicher nennt die sieben Tage und „Zum Dock hinzufügen“. | | 09 |
| Zum Dock hinzufügen (falls Safari es anbietet), Web-App öffnen. | Die Web-App startet eigenständig; ob ihre Startseite die Reports des Tabs zeigt, steht im Befund. Sonst `skipped: Grund`. | | 09, 22 |
| Dateien aus dem Finder auf die Startseite ziehen, auch eine Mischung aus Video und anderen Dateien. | Die App nimmt ein Video oder eine Report-Datei an und weist Unpassendes ab. | | 19 |
| Echte Kameradateien (H.264, HEVC, HDR, 4K60, hochkant) je in einen Report laden, abspielen, springen, Einzelbildschritt, Standbild. | Jede Datei spielt, HEVC auch; hochkant steht aufrecht. HDR-Abweichung im Befund. | | 26, 11 |
| Ein echtes Video von rund 500 MB laden, warten, bis in „Fahrt“ beim Video „auf diesem Gerät gespeichert“ steht, Seite neu laden, abspielen, springen. | Speichern ohne Fehler, flüssiges Abspielen. | | 47 |
| Denselben Report in zwei Fenstern öffnen, im ersten ein Video wählen, im ersten zur Startseite gehen und es dann minimieren. | Im zweiten Fenster lässt sich der Report nur lesen, solange das erste ihn offen hat oder das Video noch speichert; danach wird er dort ohne Neuladen bearbeitbar. | | 70, 93 |
| Favicon im Tab ansehen, hell und dunkel. | Das „C“ ist lesbar. | | 34 |
| Report-Datei vom iPhone laden. | Der Report erscheint mit Eingaben und Standbildern, ohne Video. | | 10 |

### 2.6 Neue Oberfläche · einmal mit 1.1.0

Was Spec 2, Abschnitt 18 am Gerät offen lässt. Die Zeilen zum iPhone warten, bis eines zur Hand ist; bis dahin steht es als bekannte Grenze im README.

| Handgriff | erwartetes Ergebnis | Ergebnis | Ticket |
|---|---|---|---|
| Android, Web-App mit 1.0.1 und mindestens einem Report mit Video und Standbildern: „Jetzt aktualisieren“, danach jeden Report öffnen (hoch gefilmt: für die Standbilder den Kurztitel antippen). | Alle Reports sind mit Video, Bewertungen und Standbildern da und öffnen sich in den neuen Stationen. | | Spec 2, 2 |
| Android, echte Instanz, Handy im hellen Schema: Web-App starten, auf Startbild und Navigationsleiste achten. | Das Startbild ist kurz dunkel mit dem weißen Zeichen. Bleibt die Navigationsleiste danach dunkel, steht im Befund, ob sie stört. | | Spec 2, 4.3 |
| Android, echte Instanz, Handy im dunklen Schema: Web-App starten. | Nichts blitzt weiß auf. | | Spec 2, 4.3 |
| Android, echte Instanz: im Menü „Dunkel“ und „Hell“ wählen. | Die Statusleiste nimmt die Farbe des Blatts an und bleibt lesbar. | | Spec 2, 4.3 |
| Android, Samsung Internet, Handy im dunklen Schema: Startseite und „Bewerten“ ansehen. | Die Farben sind verändert, alles bleibt lesbar (bekannte Grenze). | | 95 |
| Android, einhändig: die fünf Aufgaben aus Spec 2, Abschnitt 17. | Sie gelingen ohne Erklärung. | | Spec 2, 17 |
| iPhone, Web-App: einen Hinweis schreiben (hoch gefilmt: zuerst den Kurztitel antippen), in „Fahrt“ das Gesamtbild, in „Fazit“ eine Korrekturmaßnahme. | Das Feld bleibt über der Tastatur sichtbar, die Seite vergrößert sich beim Antippen nicht, „Fertig“ schließt die Tastatur. | | Spec 2, 6.3 |
| iPhone, Web-App, hoch gefilmtes Video: im Video spulen, in der Titelzeile zum nächsten Merkmal wischen, das Blatt an der Titelzeile hoch- und herunterziehen. In „Fazit“ zwei Fehler in die Rangfolge nehmen (dafür zwei Merkmale nicht grün bewerten) und einen am Griff ziehen. Vom linken Rand zurück wischen. | Jede Geste tut nur das Ihre. | | Spec 2, 7.4 |
| iPhone, Web-App: Schema im Menü wechseln. | Die Statusleiste folgt oder bleibt lesbar. | | Spec 2, 4.3 |
| iPhone, Web-App: „Video wählen“ und „Report-Datei laden“ aus dem Bogen „Neuer Report“. | Die Dateiauswahl öffnet sich, danach steht der Bogen wie vorher da. | | Spec 2, 5.3 |
| iPhone, Web-App: die Zeitleiste ziehen, loslassen und sofort „Standbild“ tippen (hoch gefilmt: danach den Kurztitel antippen). | Das Standbild zeigt das Bild zu der Zeit, die daneben steht. | | 88 |
| iPhone, Web-App: in „Bewerten“ das Video ein Stück abspielen und anhalten, dann zehn Minuten lang andere Apps benutzen, darunter eine mit Video. Zurückkommen und abspielen. Danach dasselbe mit gesperrtem iPhone. | Das Video steht an derselben Stelle und spielt. Steht dort „Video lässt sich nicht abspielen“, sagt der Befund, wie lange die App weg war und ob es hilft, den Report von der Startseite aus neu zu öffnen. | | Spec 2, 18 |
| iPhone, Web-App: ein Merkmal bewerten und einen Hinweis schreiben (hoch gefilmt: zuerst den Kurztitel antippen), dann mindestens 30 Minuten lang andere Apps benutzen, ohne Coachreport zu schließen. Zurückkommen, noch ein Merkmal bewerten, zur Startseite gehen, die Web-App wegwischen und neu öffnen, im Report beides ansehen. | Kein Band bleibt stehen, die Startseite zeigt alle Reports, und alle Eingaben sind da. Bleibt „Änderungen werden nicht gespeichert.“ oder „Die Reports lassen sich gerade nicht lesen.“ stehen, hilft „Neu laden“ ohne Verlust; der Befund nennt den Fall. Startet die App beim Zurückkommen von vorn, hat iOS sie beendet, dann mit kürzerer Pause wiederholen. | | Spec 2, 18 |
| iPhone mit iOS 17.0 bis 17.3, falls eines zur Hand ist, Web-App: in „Bewerten“ den Inhaltsbogen über das Zeichen links in der Titelzeile öffnen, das iPhone quer halten, zurückdrehen, den Bogen schließen. | Der Bogen schließt, „Bewerten“ steht da wie vorher, keine Fehlerseite erscheint. Sonst `skipped: kein iPhone mit so altem iOS`. | | Spec 2, 18 |
