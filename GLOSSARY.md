# Coachreport

Coachreport ist eine Web-App, mit der Schneesportlehrer\*innen eine Fahrt auf Video anhand eines Merkmalskatalogs bewerten und das Ergebnis als PDF weitergeben.

## Report und Personen

**Coachreport**:
Der Name der App. Er bezeichnet nie ein einzelnes Erzeugnis.

**Report**:
Die Bewertung einer Fahrt einer Fahrer\*in durch einen Coach. Er bleibt immer bearbeitbar und kennt keinen Zustand „abgeschlossen“.
_Avoid_: Coaching-Report, Coaching, Bericht

**PDF**:
Ein Abzug des Reports zum Zeitpunkt seiner Erstellung. Spätere Änderungen am Report ändern ein schon erstelltes PDF nicht.

**Fahrer\*in**:
Die Person, deren Fahrt im Video zu sehen ist und bewertet wird.
_Avoid_: Partner\*in, Schüler\*in, gecoachte Person

**Coach**:
Die Person, die den Report erstellt. Das Wort bleibt grammatisch maskulin (der Coach) und meint jede Person in dieser Rolle.
_Avoid_: Lehrer\*in, Trainer\*in

**Fahraufgabe**:
Die Aufgabe, die die Fahrer\*in im Video fährt, als freier Text je Report.

**Disziplin**:
Das Sportgerät der Fahrer\*in in einem Report. Welche Disziplinen es gibt, legt der Katalog fest, der mitgelieferte kennt „Ski alpin“ und „Snowboard“. Sie bestimmt, welche Fassung jedes Merkmals gilt.
_Avoid_: Sportart, Gerät

**Startseite**:
Die erste Seite der App mit allen Reports, die in einem Browser unter der Adresse der Instanz gespeichert sind. Auf dem iPhone hat die installierte Web-App ihre eigene Startseite.
_Avoid_: Übersicht, Dashboard

**Web-App**:
Coachreport, auf einem Gerät installiert und ohne Browserleiste aus eigenem Symbol gestartet. Das Gegenstück ist der Tab im Browser.
_Avoid_: PWA, App (für die installierte Form allein)

**Installationsseite**:
Die Seite, die auf iPhone und iPad im Tab an die Stelle der Startseite tritt und zur Web-App führt.
_Avoid_: Installationshinweis, Banner

**Report-Datei**:
Ein Report als Datei mit seinen Eingaben und Standbildern, aber ohne Video, zum Weitergeben an ein anderes Gerät.
_Avoid_: Backup, Export (als Hauptwort)

**Feedback**:
Eine Rückmeldung an die Betreiber der Instanz, abgeschickt über den Feedback-Knopf.

**Instanz**:
Eine Installation von Coachreport unter einer eigenen Adresse mit eigenem Betreiber, öffentlich oder nur intern erreichbar. Die Instanz von 3K läuft unter coachreport.3k-digital.de. Eine lokal gestartete Version zum Entwickeln ist keine Instanz.
_Avoid_: Deployment, Server, Kopie

**Testinstanz**:
Eine Instanz zum Prüfen neuer Stände vor der Freigabe, mit eigener Adresse und eigenem Gerätespeicher. Sie gibt sich überall als Testinstanz zu erkennen, und Reports, die dort entstehen, gelten nicht als echte. Die Instanz von 3K hat genau eine.
_Avoid_: Testadresse (für die Instanz selbst), Vorschau, Staging

**Betreiber**:
Wer eine Instanz betreibt und in deren Impressum steht.
_Avoid_: Anbieter, Hoster

**Rechteinhaber**:
Wer die Rechte an Code und Katalog hält und Lizenzen vergibt. Nicht dasselbe wie der Betreiber einer Instanz.

## Oberfläche

**Station**:
Einer der vier Bereiche eines Reports: „Fahrt“, „Bewerten“, „Fazit“ und „Teilen“. Man wechselt frei zwischen ihnen, keine setzt eine andere voraus.
_Avoid_: Schritt, Seite, Reiter

**„Fahrt“**:
Die Station mit den Angaben zu Fahrer\*in und Video und dem Gesamtbild. Ohne Anführungszeichen meint „Fahrt“ das, was die Fahrer\*in fährt.

**„Bewerten“**:
Die Station, in der jedes gewählte Merkmal seine Ampel, seinen Hinweis und seine Standbilder bekommt.

**„Fazit“**:
Die Station mit der Rangfolge der Fehler und den Korrekturmaßnahmen.

**„Teilen“**:
Die Station mit der Vorschau, aus der das PDF und die Report-Datei die App verlassen.
_Avoid_: Weitergeben (als Name der Station), Export

**Bogen**:
Eine Fläche, die sich für eine einzelne Frage oder Auswahl über die Seite legt und wieder geschlossen wird, am Handy von unten, am PC in der Mitte. Es ist nie mehr als einer offen.
_Avoid_: Dialog, Popup, Fenster

**Blatt**:
Die Fläche einer Station neben oder unter dem Video, auf der ihre Eingaben stehen. Am Handy hat es beim Bewerten eines hoch gefilmten Videos zwei Größen. Es gehört zur Seite und lässt sich nicht schließen, anders als ein Bogen.
_Avoid_: Panel, Karte

**Band**:
Eine Meldung unter dem Kopf, die so lange steht wie der Zustand, von dem sie spricht, etwa ein voller Speicher. Es gibt höchstens eines.
_Avoid_: Streifen, Banner

**Schema**:
Die helle oder die dunkle Farbgebung der Oberfläche. Ohne eigene Wahl folgt sie dem Gerät. Das PDF ist immer hell. Die „Schema-Version“ der Datenbank ist etwas anderes.
_Avoid_: Theme, Modus, Dark Mode

## Katalog

**Katalog**:
Die austauschbare Sammlung der Merkmale mit ihren Fassungen je Disziplin. Er hat einen Namen und eine Version, und jedes Merkmal behält seine Kennung, solange es dasselbe meint.
_Avoid_: Merkmalsliste, Kriterienkatalog

**Merkmal**:
Ein Eintrag des Katalogs, der ein Kennzeichen guten Fahrens beschreibt. Es hat eine positive Fassung für die Ampel und eine Fehlerfassung für die Rangfolge.
_Avoid_: Kriterium, Item

**Fassung**:
Die Formulierung eines Merkmals für eine Disziplin, positiv für die Ampel. Für den Stand der App, eines Katalogs oder eines Browsers gilt „Version“. Daneben steht das Wort nur in „erste Fassung“, dem festen Namen für den Umfang der ersten Veröffentlichung.

**Version**:
Der Stand der App, eines Katalogs, eines Browsers oder eines Betriebssystems, meist mit Nummer.
_Avoid_: Fassung (für einen Stand), Release

**Fehlerfassung**:
Die negative Formulierung eines Merkmals, mit der es als Fehler im Report erscheint.
_Avoid_: Fehlerbeschreibung

**Kurztitel**:
Die knappe Fassung eines Merkmals je Disziplin für die Station „Bewerten“ und alle Listen.

**Merkmalsgruppe**:
Eine thematische Gruppe von Merkmalen im Katalog.
_Avoid_: Gruppe (ohne Zusatz), Kategorie

## Bewertung

**Auswahl**:
Die Merkmale, die in einem Report bewertet werden sollen. Ein gewähltes, aber unbewertetes Merkmal erscheint nicht im PDF.

**Ampel**:
Die vierstufige grobe Einschätzung eines Merkmals mit den Stufen grün, gelb, orange und rot. Die Stufen haben keine eigenen Bedeutungswörter.
_Avoid_: Note, Skala

**Hinweis**:
Freitext zu einem Merkmal, der die Einschätzung der Ampel konkretisiert. Er bleibt am Merkmal, auch wenn die Ampel aufgehoben wird, erscheint aber nur mit Ampel im PDF.
_Avoid_: Kommentar, Anmerkung

**Standbild**:
Ein aus dem Video übernommenes Einzelbild, das zu genau einem Merkmal eines Reports gehört und seinen Zeitpunkt im Video kennt.
_Avoid_: Bild, Screenshot, Frame

**Ausschnitt**:
Der Teil des Videobilds, den ein Standbild zeigt. Er hat immer die Form des Videos.
_Avoid_: Zuschnitt, Crop

**Markierung**:
Eine Linie, ein Pfeil oder ein Kreis auf einem Standbild, der eine Stelle am Körper oder am Gerät zeigt.
_Avoid_: Zeichnung, Annotation

**Gesamtbild**:
Freitext je Report mit einer kurzen Einschätzung der ganzen Fahrt. Nicht zu verwechseln mit der gleichnamigen Merkmalsgruppe des Katalogs.

**Fehler**:
Ein Merkmal, das der Coach in die Rangfolge gewählt hat. Es erscheint im Wortlaut seiner Fehlerfassung. In die Rangfolge kann nur ein gewähltes Merkmal mit Ampel, das nicht grün ist.

**Rangfolge**:
Die geordnete Liste von höchstens drei Fehlern eines Reports, der wichtigste zuerst.

**Hauptfehler**:
Der Fehler auf Rang 1 der Rangfolge.

**Korrekturmaßnahme**:
Freitext, der beschreibt, was die Fahrer\*in tun soll, um die Fehler zu beheben.
_Avoid_: Übung, Korrekturhinweis
