# Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?

Type: prototype
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 06, 09, 17
Part of: ../map.md

## Question

Wie sehen die Seiten am Handy aus (nur hochkant), und wie kommt man von einer zur nächsten? Das Ticket läuft über `design-hub:impeccable`.

- Übersicht der Reports: Was zeigt ein Eintrag (Person, Datum, Disziplin, Fortschritt, Speicher), wie legt man einen neuen an, wie löscht man?
- Weg durch einen Report: Die Workshop-App führt über eine Schrittliste (Angaben und Video, Merkmale wählen, Bewerten, Fehler, Gesamtbild, Übungen, PDF). Bleibt diese Folge, und wie wechselt man zwischen Report und Übersicht?
- Bewerten: Video immer sichtbar, Ampelwahl, Hinweis, Standbild übernehmen. Wie passt das bei hoch und bei quer gefilmtem Video auf einen Bildschirm?
- Vorgabe aus „Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?“ (`11-video-am-pc.md`): Die Videoleiste trägt Abspielen, Zeitleiste, Zeitlupe und neu zwei Knöpfe „Bild zurück“ und „Bild vor“. Das Video ist immer ganz sichtbar, nie beschnitten. Wie sehen die Leiste und die Meldung bei einem nicht abspielbaren Video aus?
- Speicheranzeige und die Meldungen bei vollem Speicher.
- Export, Import und PDF: Wo stehen diese Aktionen?
- Wo stehen Installationshinweis und Feedback-Knopf? Für diese Stellen reicht hier ein Platz, ihr Inhalt kommt aus den eigenen Tickets.
- Vorgabe aus „Welche Pflichtangaben braucht die Instanz, und wo stehen sie?“ (`14-pflichtangaben.md`): Impressum, Datenschutz und „Über“ stehen im Fuß der Übersicht und sind von jeder anderen Seite mit höchstens zwei Tipps erreichbar, auf den Bewertungsseiten gibt es keinen eigenen Link. Dort, wo man das Video lädt, steht ein ruhiger Satz zu gefilmten Personen. Wie sieht beides aus?

## Answer

Von Kilian am 2026-12-16 abgenommen. Entwurf: `../prototype/handy-oberflaeche/index.html` (lokal im Browser öffnen, er lädt die Schriften aus `../prototype/design-richtung/fonts/`). Die dunkle Leiste über dem Entwurf gehört nicht zur App. Sie schaltet Gerät, Videoformat, Lagen (erster Start, neue Version, Speicher voll), die offene Tastatur und die zwei verworfenen Varianten um. Inhalte sind Beispieldaten, das Video ist eine Attrappe ohne Personen. Farben, Schriften und Bausteine stammen unverändert aus „Wie sieht Coachreport aus: Farben, Schrift, Bausteine?“ (`17-design-richtung.md`).

### Übersicht

- Kopfzeile nur mit „Coachreport“. Darunter der Titel „Reports“ und rechts die Speicheranzeige, etwa „3 · 1,4 GB belegt“.
- Ein Eintrag ist eine Zeile über die volle Breite und zeigt Fahrer\*in (stark), Fahraufgabe, eine Metazeile mit Disziplin, Datum und belegtem Speicher sowie den Ampelstreifen der gewählten Merkmale als Fortschritt. Ohne Video steht statt der Größe „kein Video“, nach dem Laden einer Report-Datei „Video fehlt“. Ein Tipp auf die Zeile öffnet den Report.
- „Neuer Report“ steht fest am unteren Rand in Kupfer. Er führt ohne Zwischenschritt zu „Angaben und Video“.
- „Report-Datei laden“ steht als leiser Knopf unter der Liste, mit dem Satz „Übernimmt einen Report von einem anderen Gerät, ohne Video.“
- Gelöscht wird nicht in der Übersicht. „Report löschen“ steht am Ende der Report-Seite, „Video entfernen“ bei „Angaben und Video“ und im Bogen „Speicher“. Wischen und langes Drücken gibt es nicht.
- Erster Start: Statt der Liste stehen der Titel „Noch kein Report“, drei Sätze, was ein Report ist und dass Videos auf dem Gerät bleiben, und dieselben zwei Knöpfe.

### Weg durch den Report

- Die Folge bleibt bei sieben Schritten: Angaben und Video, Merkmale wählen, Merkmale bewerten, Fehler in Rangfolge, Gesamtbild, Korrekturmaßnahmen, Weitergeben. Der letzte Schritt heißt „Weitergeben“ statt „PDF“, weil er PDF und Report-Datei trägt.
- Die Report-Seite ist die Drehscheibe. Sie zeigt Fahrer\*in, Fahraufgabe und Metazeile, darunter die sieben Schritte als Liste mit ihrem Stand („11 von 17 bewertet“, „2 von 3“, „noch offen“). Fest unten steht in Tinte „Weiter bewerten“ (springt zum ersten offenen Merkmal), ist alles bewertet „Zum Weitergeben“.
- In jedem Schritt zeigt die Kopfzeile den Pfeil zurück zur Report-Seite, den Namen des Schritts und „2 / 7“. Der Fuß trägt links einen Knopf zum vorigen Schritt und rechts in Tinte „Weiter: ‹nächster Schritt›“.
- Von der Report-Seite führt der Pfeil in der Kopfzeile zur Übersicht. Ein Menü gibt es nirgends.
- Kupfer trägt je Seite höchstens einen Knopf: „Neuer Report“, „Video wählen“ (solange keines da ist) und „PDF weitergeben“. Jedes „Weiter“ ist Tinte.
- Merkmale wählen: Liste nach Merkmalsgruppen mit Ankreuzfeld und Kurztitel, darüber „Alle“ und „Keines“. Schon bewertete Merkmale zeigen ihre Stufe.
- Fehler in Rangfolge: oben die drei Plätze mit der Fehlerfassung im Wortlaut, Rang 1 trägt „Hauptfehler“, je Platz „einen Rang nach oben“ und „herausnehmen“. Darunter die bewerteten Merkmale, die schlechteste Stufe zuerst, mit einem Tipp in die Rangfolge.
- Korrekturmaßnahmen: bis zu sechs einzeilige Felder, je mit Entfernen, darunter „Korrekturmaßnahme hinzufügen“.

### Bewerten

- Aufbau von oben nach unten: Kopfzeile (Zurück, „Bewerten“, Zähler „4 / 17“), Ampelstreifen, Video, Videoleiste, darunter der rollende Teil mit Merkmalsgruppe, Kurztitel, Fassung, Ampel, Hinweis und Standbildern, fest unten „voriges Merkmal“ und „Weiter“. Es rollt nur der Teil unter der Videoleiste, das Video bleibt stehen.
- Der Ampelstreifen ist ein Knopf: Er öffnet die Liste aller gewählten Merkmale mit ihrer Stufe zum Springen.
- **Quer gefilmtes Video:** volle Breite im Seitenverhältnis des Videos. Bei 360 × 680 px bleiben Kurztitel, Fassung und Ampel ohne Rollen sichtbar.
- **Hoch gefilmtes Video:** Video links in voller Höhe des oberen Blocks (rund 47 % der Bildschirmhöhe, mindestens 300 und höchstens 384 px), rechts daneben der Kurztitel und die vier Ampelstufen untereinander, je mindestens 48 px hoch. Gruppe und Fassung stehen im rollenden Teil. So sind Video, Ampel und Videoleiste auch auf kleinen Bildschirmen zugleich sichtbar.
- Verworfen für hoch gefilmtes Video: dieselbe Bühne wie bei quer mit dunklen Rändern. Die Ampel stünde immer an derselben Stelle, rutschte auf kleinen Bildschirmen aber unter den Fuß, und die Ränder blieben ungenutzt. Die Variante bleibt im Entwurf umschaltbar.
- Offene Tastatur: Die Videoleiste und der Fuß verschwinden, das hoch gefilmte Video schrumpft auf rund 27 % der Höhe, das Feld bleibt über der Tastatur sichtbar.
- Standbilder stehen unter dem Hinweis als kleine Bilder mit Zeitpunkt und Entfernen, dazu „1 von 2“. Ein Tipp auf ein Standbild springt im Video an seine Stelle, in der Zeitleiste trägt jedes eine Marke.
- Ohne Video tritt an die Stelle des Videos eine niedrige dunkle Fläche mit „Kein Video“ oder „Video fehlt: ‹Dateiname›, ‹Dauer›“ und dem Knopf „Video wählen“. Ampel und Hinweis gehen weiter, vorhandene Standbilder bleiben sichtbar.

### Videoleiste und nicht abspielbares Video

- Die Leiste ist dunkel wie die Videofläche und hat zwei Zeilen. Oben die Zeitleiste über die Breite mit der Zeit rechts („0:07,4 / 0:21,0“). Unten von links: Bild zurück, Abspielen oder Anhalten, Bild vor, „Zeitlupe“ als Umschalter, rechts „Standbild“ mit Kamera und Rahmen. Jeder Knopf ist mindestens 44 px groß.
- „Standbild“ sitzt in der Leiste und nicht unter dem Hinweis, weil es das gerade gezeigte Bild übernimmt und so immer sichtbar ist. Sind zwei Standbilder da, ist der Knopf gesperrt.
- Ein Tipp aufs Video hält an oder spielt ab.
- Die Meldung zum nicht abspielbaren Video steht bei „Angaben und Video“ über dem Knopf „Video wählen“: „Dieses Video spielt hier nicht ab. Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.“ Darunter die Auswege als Liste (am Handy: den Report auf dem Handy öffnen, mit dem gefilmt wurde; Kamera-Datei am PC in MP4 umwandeln) und der Knopf „Anderes Video wählen“.
- Am selben Ort stehen der Hinweis ab 1 GB mit „Trotzdem nehmen“, die Warnung bei abweichender Dauer und der Fortschritt der Kopie („Wird auf diesem Gerät gespeichert, 64 %. Du kannst schon bewerten.“).

### Speicheranzeige und Meldungen

- Die Speicheranzeige der Übersicht ist ein Knopf und öffnet den Bogen „Speicher“: die Gesamtzahl, ein Satz, dass fast alles Videos sind und was beim Entfernen bleibt, und die Reports mit Video nach Größe, je mit „Video entfernen“. Die Nachfrage steht in derselben Zeile („Entfernen“, „Behalten“).
- Video passt nicht: Meldung bei „Angaben und Video“ mit der Größe des Videos und dem Knopf „Speicher freigeben“, der diesen Bogen öffnet.
- Standbild passt nicht: Meldung im rollenden Teil von „Bewerten“ mit demselben Knopf.
- Eingaben lassen sich nicht speichern: ein bleibender Streifen über der Kopfzeile jeder Seite, „Änderungen werden nicht gespeichert. Der Speicher ist voll.“, mit dem Knopf „Freigeben“.
- „Report löschen“ und „Video entfernen“ fragen in einem Bogen von unten nach und nennen, was verloren geht und was bleibt.

### Report-Datei, PDF

- Wortlaut: „Report-Datei weitergeben“ und „Report-Datei laden“, dazu „PDF weitergeben“. „Weitergeben“ ist das Wort des Glossars und stimmt für Teilen am Handy wie für Speichern am PC. Verworfen: „teilen“ und „öffnen“, weil am PC gespeichert wird.
- Beides verlässt die App im Schritt „Weitergeben“. Er zeigt „Report für ‹Fahrer\*in›“, eine Warnung zu offenen Merkmalen („6 Merkmale sind noch offen. Das PDF lässt sie weg.“), eine Liste, was im PDF steht, und den Satz „Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.“ „PDF weitergeben“ steht fest unten in Kupfer und zeigt beim Erstellen „PDF wird erstellt“.
- Darunter der Abschnitt „Auf einem anderen Gerät weiterarbeiten“ mit dem Satz „Die Datei enthält Namen, Texte und Standbilder dieses Reports, aber kein Video.“ und dem leisen Knopf „Report-Datei weitergeben“.
- Scheitert das Teilen, steht dort „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ mit dem Knopf „Speichern“.
- Laden in der Übersicht. Bei gleicher Kennung fragt ein Bogen „Diesen Report gibt es schon“ mit beiden Änderungsdaten, bei älterer Datei mit Warnung, und den Knöpfen „Als Kopie anlegen“, „Ersetzen“ (mit roter Kante) und „Abbrechen“. Fehler beim Laden stehen als Meldung über der Liste.

### Installation, neue Version, Feedback

- Fuß der Übersicht, im rollenden Teil unter der Liste, in dieser Folge: auf Android und am PC der Satz zum Speicher mit dem leisen Knopf „Installieren“, die Zeile „Offline bereit · Version 1.0.0“, die Links Impressum, Datenschutz und „Über“, der Link „Feedback geben“, zuletzt „Coachreport · ein Projekt von 3K“.
- In der Web-App auf dem iPhone steht statt „Installieren“ unter dem Titel „Reports“ der Satz „Wer Coachreport vom Home-Bildschirm entfernt, löscht alle Reports.“
- „Neue Version bereit“ steht als Meldung über der Liste der Übersicht, mit dem Knopf „Jetzt aktualisieren“.
- „Feedback geben“ steht im Fuß der Übersicht, der Report-Seite und der Installationsseite, nicht in den Schritten. Es öffnet einen Bogen mit Textfeld, freiwilligem Namen, dem Satz über das Gesendete und „Senden“.
- Die Installationsseite ist als Platz angelegt: Kopfzeile, Titel, zwei Absätze, nummerierte Schritte, der Satz zur anderen App mit „Adresse kopieren“, im Fuß alle fünf Seiten und „Feedback geben“. Ihr Wortlaut bleibt bei „Wann und wie fordert die App zur Installation auf, und was gilt offline?“ (`12-installation-und-offline.md`).

### Pflichtangaben

- Impressum, Datenschutz und „Über“ stehen als Links im Fuß der Übersicht und der Report-Seite. Aus jedem Schritt sind es damit zwei Tipps: Pfeil zurück, dann der Link. Auf den Bewertungsseiten steht kein Link. Drittlizenzen und Zusatzerlaubnis hängen an „Über“.
- Die Seiten selbst sind Fließtext in einer Spalte mit Zurück-Pfeil.
- Der Satz zu gefilmten Personen steht bei „Angaben und Video“ unter dem Videoteil, gedämpft und ohne Rahmen: „Filme nur, wer einverstanden ist. Das Video bleibt auf diesem Gerät, wem du das PDF gibst, entscheidest du.“

### Tablet

Das Layout hängt an der Breite, nicht am Gerät. Unter rund 960 px gilt das Handy-Layout, auf einem Tablet hochkant als mittige Spalte von höchstens 640 px. Ab rund 960 px gilt das breite Layout aus „Wie sieht die App am PC aus?“ (`19-pc-oberflaeche.md`), also auch auf einem quer gehaltenen Tablet. Das ist beschrieben, im Entwurf nicht gebaut. Den genauen Umschaltpunkt legt Ticket 19 fest.

### Annahmen für den Gerätetest

Geprüft ist der Entwurf nur im Browser am PC bei 360 × 680 und 390 × 800 px. Weicht ein Befund ab, wird dieses Ticket wieder aufgemacht.

- Bei offener Tastatur meldet der Browser die verkleinerte sichtbare Höhe, sodass Video und Feld zugleich sichtbar bleiben, auch in der Web-App auf dem iPhone.
- Die Zeitleiste lässt sich mit dem Finger ziehen, ohne dass die Seite rollt oder der Browser eine Wischgeste auslöst.
- Die Videoleiste passt bei 320 px Breite in eine Zeile.

### Neue Tickets

- „Was zeigt die App, wenn das Handy quer gehalten wird?“ (`51-handy-quer-gehalten.md`).
