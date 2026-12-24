# Wie sieht die App am PC aus?

Type: prototype
Status: resolved
Assignee: Subagent, Abnahme Kilian (Session 2026-12-16)
Blocked by: 11, 18
Part of: ../map.md

## Question

Der PC bekommt ein breites Layout mit Video links und Bewertung rechts, Video per Ziehen ablegen und Tastatursteuerung. Wie sieht das aus, und ab welcher Breite gilt es? Das Ticket läuft über `design-hub:impeccable` und baut auf den Bausteinen und Seiten des Handys auf.

- Aufteilung: Wie breit ist das Video, was steht rechts (ein Merkmal oder die ganze Liste), was passiert bei hochkant gefilmtem Video?
- Welche Schritte des Reports nutzen die zwei Spalten, welche bleiben einspaltig (Angaben, Gesamtbild, Korrekturmaßnahmen)?
- Übersicht der Reports am breiten Bildschirm.
- Ziehen und Ablegen: Wo ist die Ablagefläche für Video und für eine Report-Datei, und wie sieht sie beim Ziehen aus?
- Tastatur: Wie zeigt die Oberfläche, welche Tasten gelten, und wie sieht der Fokus aus? Festgelegt in `11-video-am-pc.md`: Leertaste, Pfeil links und rechts für ein Bild, Umschalt mit Pfeil für eine Sekunde, S für Standbild, Z für Zeitlupe.
- Vorgabe aus `11-video-am-pc.md`: Das Video ist immer ganz sichtbar, nie beschnitten und nie verzerrt, die freie Fläche bleibt dunkel. Wie breit ist die Videospalte bei hochkant gefilmtem Video?
- Umbruch: Ab welcher Breite wechselt das Layout, und was sieht ein Tablet oder ein schmales Fenster?

## Answer

Von Kilian am 2026-12-16 abgenommen. Entwurf: `../prototype/pc-oberflaeche/index.html` (lokal im Browser öffnen, er lädt die Schriften aus `../prototype/design-richtung/fonts/`). Die App füllt das Fenster, die dunkle Leiste darüber gehört nicht zur App. Sie schaltet Seite, Videoformat, die Varianten, die Zustände beim Ziehen, den Fokus und die Grenze um. Inhalte sind Beispieldaten, das Video ist eine Attrappe ohne Personen. Farben, Schriften und Bausteine stammen unverändert aus `17-design-richtung.md` und `18-handy-oberflaeche.md`. Screenshots liegen unter `../prototype/pc-oberflaeche/screenshots/`.

### Aufteilung beim Bewerten

- Die Kopfzeile läuft über die volle Breite: Zurück, „Bewerten“, daneben gedämpft Fahrer\*in und Fahraufgabe, rechts der Zähler „4 / 17“.
- Darunter stehen zwei Spalten. Links die dunkle Videospalte mit dem Video und der Videoleiste am unteren Rand. Rechts die Bewertung in einer festen Spalte von einem Drittel der Fensterbreite, mindestens 400 und höchstens 520 px.
- Das Video bekommt den Rest. Es wird in seine Fläche eingepasst, nie beschnitten und nie verzerrt, die freie Fläche bleibt dunkel.
- Rechts steht ein Merkmal, wie am Handy. Von oben nach unten: Ampelstreifen mit „11 von 17 bewertet“, Merkmalsgruppe, Kurztitel, Fassung, Ampel in einer Reihe (64 px hoch), Hinweis, Standbilder, fest unten „voriges Merkmal“ und „Weiter“. Bei 1440 × 810 px ist das ohne Rollen sichtbar, bei kleineren Fenstern rollt nur diese Spalte.
- Der Ampelstreifen ist ein Knopf. Er klappt die Liste aller gewählten Merkmale über der rechten Spalte auf, das Video bleibt dabei sichtbar.
- Ohne Video zeigt die Videospalte „Kein Video“ oder „Video fehlt: ‹Dateiname›, ‹Dauer›“, den Satz „Zieh das Video in dieses Fenster.“ und den Knopf „Video wählen“. Ampel und Hinweis gehen weiter.

Verworfen: rechts die ganze Liste mit einer kleinen Ampel je Zeile, weil die Stufen auf 54 × 44 px schrumpfen, die Fassung nur beim aktiven Merkmal zu lesen ist und der Grundsatz „ein Merkmal je Bildschirm“ fällt. Verworfen für quer gefilmtes Video: Merkmal und Liste dauerhaft nebeneinander, weil das Video bei 1440 px von 965 auf 648 px Breite schrumpft.

### Hochkant gefilmtes Video

- Die Videospalte ist so breit, wie das Video bei voller Höhe braucht, und trägt die Videoleiste. Bei 1280 × 720 px ist das Video 307 × 546 px groß in einer Spalte von rund 560 px, bei 1920 × 950 px 453 × 806 px.
- Den frei gewordenen Platz nutzt die rechte Seite. Ab 1200 px Fensterbreite steht neben dem Merkmal (höchstens 560 px) die Liste aller Merkmale mit ihrer Stufe als dritte Spalte (höchstens 380 px), das aktuelle ist umrandet, ein Klick springt.
- Unter 1200 px bleibt es bei zwei Spalten und dem Ampelstreifen als Knopf.
- Was auf sehr breiten Bildschirmen übrig bleibt, geht als dunkle Fläche an die Videospalte.

Hingenommen ist, dass die Ampel je nach Videoformat an anderer Stelle steht. Verworfen: dieselbe Aufteilung wie bei quer, weil das Video bei 1440 px mit rund 300 px dunklem Rand je Seite stünde und die Liste hinter einem Klick bliebe, obwohl Platz ist.

### Welche Schritte zwei Spalten nutzen

- Zwei Spalten hat nur „Merkmale bewerten“.
- Alle anderen Seiten behalten die Spalte des Handys, mittig und höchstens 640 px breit: Report-Seite, Angaben und Video, Merkmale wählen, Fehler in Rangfolge, Gesamtbild, Korrekturmaßnahmen, Weitergeben und die Pflichtangaben. Die Kopfzeile läuft über die volle Breite.
- Der Fuß steht in derselben Spalte, links der Knopf zurück, rechts „Weiter: ‹nächster Schritt›“ in Tinte mit mindestens 280 px.
- Navigation und Reihenfolge sind dieselben wie am Handy. Eine dauerhafte Schrittliste am Rand gibt es nicht.
- Rückfragen und Bögen („Report löschen?“, „Speicher“, „Diesen Report gibt es schon“, Feedback) erscheinen am PC mittig mit höchstens 520 px Breite statt von unten, mit denselben Eckwinkeln. Das weicht für das breite Layout von „Bogen von unten“ aus `17-design-richtung.md` ab.
- Am PC wird gespeichert statt geteilt. Die Knöpfe heißen weiter „PDF weitergeben“ und „Report-Datei weitergeben“ und tragen das Symbol für Speichern. Danach steht dort eine Bestätigung: „PDF gespeichert. ‹Dateiname› liegt bei den Downloads des Browsers.“ Die Bestätigung ergänzt `24-pdf-weg.md`.
- Die Meldung zum nicht abspielbaren Video nennt am PC die Auswege aus `11-video-am-pc.md`.

### Übersicht

- Die Übersicht ist eine Tafel von höchstens 1040 px Breite.
- In der Titelzeile stehen „Reports“, die Speicheranzeige als Knopf und rechts „Neuer Report“ in Kupfer. Einen fest stehenden Fuß gibt es am breiten Bildschirm nicht.
- Je Report eine Zeile mit Spalten und Spaltenköpfen: Fahrer\*in mit Fahraufgabe, Disziplin, Datum, Speicher, Stand (Ampelstreifen und „11 von 17 bewertet“). Die ganze Zeile öffnet den Report.
- Unter der Tafel steht „Report-Datei laden“ mit dem Satz „Übernimmt einen Report von einem anderen Gerät, ohne Video. Du kannst die Datei auch in dieses Fenster ziehen.“
- Der Fuß steht in einer Zeile: Satz zum Speicher mit „Installieren“, „Offline bereit · Version“, Impressum, Datenschutz, „Über“, „Feedback geben“, „Coachreport · ein Projekt von 3K“.
- Gelöscht wird wie am Handy nicht in der Übersicht.

### Ziehen und Ablegen

- Ablagefläche ist immer das ganze Fenster, nicht nur ein Feld.
- Report-Datei: nur in der Übersicht. Im Ruhezustand weist allein der Satz neben „Report-Datei laden“ darauf hin.
- Video: in „Angaben und Video“, und in „Merkmale bewerten“, solange der Report kein Video hat. Im Ruhezustand zeigt „Angaben und Video“ ohne Video ein gestricheltes Feld „Video hierher ziehen“ mit dem Knopf „Video wählen“ in Kupfer. Mit Video steht dort der Satz „Ein anderes Video kannst du auch in dieses Fenster ziehen. Es ersetzt das jetzige.“
- Beim Ziehen legt sich ein heller Schleier über das Fenster, mit vier Eckwinkeln in Stahlblau und einer Tafel in der Mitte: „Report-Datei hier ablegen“ oder „Video hier ablegen“, darunter ein Satz, was passiert. Beim Ersetzen nennt er den Namen des jetzigen Videos.
- Passt die Datei nicht zur Seite, sind die Eckwinkel grau, und die Tafel sagt es: „Das ist ein Video, keine Report-Datei. Ein Video lädst du im Report unter ‚Angaben und Video‘.“ und umgekehrt.
- Nach dem Ablegen gilt derselbe Weg wie nach der Dateiauswahl, mit denselben Meldungen.
- Auf allen anderen Seiten zeigt die App nichts, nimmt die Datei aber an sich, damit der Browser sie nicht öffnet.

Ob ein Video auf der Übersicht einen neuen Report anlegt und ob die App vor dem Ersetzen nachfragt, klärt `64-ziehen-im-einzelnen.md`. Der Entwurf weist das Video auf der Übersicht ab und ersetzt ohne Rückfrage.

### Tastatur und Fokus

- Jeder Knopf der Videoleiste trägt seine Taste als kleine Kappe: Pfeil links an „Bild zurück“, „Leertaste“ an Abspielen, Pfeil rechts an „Bild vor“, „Z“ an „Zeitlupe“, „S“ an „Standbild“.
- Umschalt mit Pfeil hat keinen Knopf und steht als Legende in der Leiste: „Umschalt ← → eine Sekunde“.
- In einer schmalen Videospalte heißt die Kappe „Leer“, und die Legende rutscht in eine zweite Zeile.
- Jeder Knopf nennt seine Taste zusätzlich im Tooltip.
- Die Tasten gelten nur in „Merkmale bewerten“. Solange ein Textfeld den Fokus hat, sind die Kappen blass, und unter dem Feld steht „Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.“
- Der Fokus ist ein Ring in Stahlblau, 2 px stark mit 2 px Abstand, nur bei Bedienung mit der Tastatur. Auf der dunklen Videofläche ist er heller. Um eine gewählte Ampelstufe liegt er außen um den Tinte-Rahmen. Textfelder zeigen Stahlblau-Kante und Halo wie am Handy.

Verworfen: die Tasten als eigene Zeile unter der Leiste, weil sie dem Video Höhe nimmt und nicht dort steht, wo man hinschaut. Wem die Leertaste gehört, wenn ein Knopf den Fokus hat, klärt `62-leertaste-und-fokus.md`. Der Entwurf gibt sie dem Video. Weitere Tasten klärt `63-weitere-tasten.md`.

### Umbruch

- Das breite Layout gilt ab 1024 px Breite und mindestens 500 px Höhe der Fensterfläche. Darunter gilt das Handy-Layout als mittige Spalte von höchstens 640 px auf getöntem Grund. Das ersetzt „rund 960 px“ aus `18-handy-oberflaeche.md`.
- 1024 statt 960 px: Ein halbes Fenster auf einem Full-HD-Bildschirm ist rund 960 px breit. Dort zeigt das Handy-Layout das Video mit 640 px Breite, das breite Layout nur mit 560 px. Bei 960 px läge die Grenze genau auf dieser Fenstergröße und würde kippen.
- Quer gehaltene Tablets ab 1024 px Breite bekommen das breite Layout, ein Tablet hochkant das Handy-Layout.
- Die Mindesthöhe hält quer gehaltene Handys beim Handy-Layout, auch die, die breiter als 1024 px sind. Was sie dort sehen, entscheidet `51-handy-quer-gehalten.md`.
- Die Tasten und das Ablegen gelten unabhängig vom Layout, die Kappen zeigt nur das breite Layout.
- Knöpfe bleiben auch am PC mindestens 48 px hoch, weil das breite Layout auch auf Tablets und Laptops mit Touch läuft.

### Annahmen für die Gerätetests

Geprüft ist der Entwurf nur in Chromium am PC, das Ablegen nur mit nachgebildeten Ereignissen. Kippt eine Annahme, wird dieses Ticket wieder aufgemacht.

- Der Browser nennt beim Ziehen schon die Art der Datei, sodass der Schleier vor dem Loslassen zwischen Video und Report-Datei unterscheidet. Wo nicht, zeigt er einen neutralen Text, und die Prüfung folgt nach dem Ablegen.
- Die Fensterfläche eines halben Full-HD-Fensters liegt in Chrome und Edge unter 1024 px.
- Ein quer gehaltenes Handy bleibt in jedem Zielbrowser unter 500 px Höhe. Der Wert stützt sich auf übliche Handy-Maße, nicht auf eine Recherche.
- Die App erfährt nicht, in welchem Ordner der Browser speichert. Die Bestätigung nennt deshalb nur den Dateinamen und „Downloads des Browsers“.
- Nicht nachgerechnet sind die Kontraste der Kappen und der Legende auf der dunklen Videoleiste.

### Folgen für andere Tickets

- `51-handy-quer-gehalten.md` ist nicht mehr gesperrt. Die Erkennung über die Mindesthöhe steht, offen bleibt, was das quer gehaltene Handy zeigt.
- Neu: „Wem gehört die Leertaste, wenn ein Knopf den Fokus hat?“ (`62-leertaste-und-fokus.md`), „Bekommt der PC weitere Tasten?“ (`63-weitere-tasten.md`) und „Was passiert beim Ablegen im Einzelnen?“ (`64-ziehen-im-einzelnen.md`).
- `DESIGN.md` kann nach `17-design-richtung.md` jetzt folgen, die Tickets 18 bis 20 sind gelöst.
