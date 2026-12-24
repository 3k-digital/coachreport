# Welche Pflichtangaben braucht die Instanz, und wo stehen sie?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 13
Part of: ../map.md

## Question

Die Instanz unter `coachreport.3k-digital.de` ist öffentlich erreichbar und wird unter der 3K-Marke betrieben.

- Impressum und Datenschutzerklärung: eigene Seiten in der App (auch offline lesbar) oder Verweise auf die Seiten von 3K?
- Was steht in der Datenschutzerklärung: Auslieferung über Vercel, Speicherung nur auf dem Gerät, der Feedback-Knopf mit dem, was er sendet? Gibt es sonst eine Verbindung nach außen (Schriften, Statistik)?
- Standbilder und PDF zeigen Personen. Braucht die App einen Hinweis, dass die Weitergabe des PDF in der Verantwortung der Nutzer\*innen liegt, und wo steht er?
- Eine Seite „Über“: Urheber, Lizenzen von Code und Katalog, Zusatzerlaubnis, Verweis auf den Quelltext, Lizenzen der verwendeten Bibliotheken und Schriften. Was davon muss in die App, was reicht im Repo?
- Befund aus `25-lizenzen-bibliotheken.md`: MIT und OFL verlangen Urheberhinweis und Lizenztext bei jeder Kopie, MPL-2.0 einen Verweis auf den Quelltext, PolyForm die eigenen Bedingungen oder deren Adresse, auch in der ausgelieferten App. Welche Bibliotheken wirklich im Bündel landen, zeigt erst der fertige Build. Entsteht die Liste der Drittlizenzen deshalb beim Bauen von selbst?
- Was gilt für fremde Instanzen: Dürfen Impressum und Datenschutz von 3K im öffentlichen Code stehen, oder sind sie Konfiguration?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-15. Keine Rechtsberatung: Die Rechtsgrundlagen sind in diesem Ticket nicht nachgeschlagen, die Texte gehen ins rechtliche Gegenlesen.

**Ausgangslage, nachgeschlagen:** Die Workshop-App hat eigene Seiten für Impressum und Datenschutz in der App. Die Angaben zum Betreiber kommen dort aus der Konfiguration, und der Datenschutztext deckt Gerätespeicher, Auslieferung und Feedback-Knopf schon ab. Er dient als Vorlage. Schon entschieden war: Das Feedback-Fenster verweist auf die Datenschutzerklärung (`13-feedback-knopf.md`), die Seite „Über“ trägt den vollen Hinweis zum Katalog (`08-katalog-als-datei.md`) und verweist auf die Zusatzerlaubnis (`15-zusatzerlaubnis-und-marke.md`), im Fuß steht „Coachreport · ein Projekt von 3K“ (`17-design-richtung.md`).

### Seiten

Fünf Seiten gehören zur App und sind damit auch offline lesbar: Impressum, Datenschutz, „Über“, Drittlizenzen und die Zusatzerlaubnis im deutschen Wortlaut. PolyForm Noncommercial und CC BY-NC-SA bleiben Links nach außen.

Erreichbarkeit: Impressum, Datenschutz und „Über“ stehen im Fuß der Übersicht. Von jeder anderen Seite sind sie mit höchstens zwei Tipps erreichbar. Auf den Bewertungsseiten gibt es keinen eigenen Link.

### Impressum

Betreiber der Instanz von 3K ist Kilian allein, mit denselben Angaben wie auf der Seite von 3K. Der Autor des Katalogs erscheint nur auf der Seite „Über“. Eine Kontaktadresse von 3K gilt für Impressum, Datenschutz und Lizenzanfragen.

### Datenschutzerklärung

Aufbau: Feste Bausteine im Code beschreiben, was die App tut. Die Teile zum Betreiber kommen aus der Konfiguration. Der Abschnitt zum Feedback erscheint nur, wenn der Feedback-Knopf eingerichtet ist.

Inhalt:

1. Kurzfassung: keine Anmeldung, keine Cookies, keine Statistik.
2. Wer verarbeitet: der Betreiber.
3. Was auf dem Gerät bleibt: Reports, Videos und Standbilder. Das PDF entsteht auf dem Gerät. Dazu, wie man löscht (Report löschen, Websitedaten löschen, App entfernen).
4. Gefilmte Personen: Wer filmt und das PDF weitergibt, verantwortet das selbst.
5. Beim Aufruf: der Hoster, seine Zugriffsprotokolle, der Vertrag zur Auftragsverarbeitung.
6. Feedback: was gesendet wird (wie in `13-feedback-knopf.md`), wo es liegt, wer es liest und wann es gelöscht wird.
7. Rechtsgrundlagen, Rechte der Betroffenen, zuständige Aufsichtsbehörde.

Festlegungen dazu:

- Keine Statistik. Die Analyse-Werkzeuge des Hosters bleiben aus, die Schriften liegen in der App. Nach außen gehen nur der Feedback-Knopf und Links, die man selbst antippt.
- Rückmeldungen werden zwölf Monate nach Eingang gelöscht.
- Rückmeldungen liest nur der Betreiber. Inhalte gibt er bei Bedarf ohne Namen an den Autor des Katalogs weiter.

### Hinweis zu gefilmten Personen

Dort, wo man das Video lädt, steht ein ruhiger Satz, etwa: „Filme nur, wer einverstanden ist. Das Video bleibt auf diesem Gerät, wem du das PDF gibst, entscheidest du.“ Dazu kommt der Absatz in der Datenschutzerklärung. Eine Rückfrage, die man bestätigen muss, gibt es nicht.

### Seite „Über“

Was die App ist, ihre Version, die Rechteinhaber, die drei Lizenzen (Code, Katalog, Zusatzerlaubnis) je mit Verweis auf den Volltext, der Hinweis zum Katalog laut `08-katalog-als-datei.md`, der Link zum Quelltext, die Kontaktadresse und ein Verweis auf die Seite „Drittlizenzen“.

### Drittlizenzen

Die Liste entsteht beim Bauen aus dem, was wirklich im Bündel landet, als Seite in der App, je Bibliothek und Schrift mit Urheberhinweis und Lizenztext. Der Build bricht ab, wenn eine Bibliothek eine Lizenz außerhalb der Erlaubt-Liste hat: MIT, ISC, BSD, Apache-2.0, MPL-2.0, SIL OFL.

### Fremde Instanzen

Name, Anschrift, Kontakt, Hoster und Aufsichtsbehörde des Betreibers sind Konfiguration beim Bauen, ohne Vorgabewerte im Repo. Ein Produktions-Build ohne sie bricht ab, lokal stehen Platzhalter. Das README sagt, dass jeder Betreiber den Datenschutztext für seine Instanz prüfen muss.

### Glossar

„Betreiber“ und „Rechteinhaber“ stehen jetzt in `GLOSSARY.md`. Bei einer fremden Instanz sind das verschiedene Personen.

### Gegenlesen

Impressum und Datenschutzerklärung gehen zusammen mit der Zusatzerlaubnis in einem Durchgang ins rechtliche Gegenlesen, vor der Veröffentlichung und außerhalb der Karte.

### Für den Umsetzungsplan

- Der Wortlaut der Seiten entsteht aus der Vorlage der Workshop-App, in den Begriffen des Glossars.
- Die Angaben des Betreibers beim Hoster als Konfiguration setzen.
- Build-Schritt für die Drittlizenzen mit Erlaubt-Liste.
- Analyse-Werkzeuge des Hosters ausgeschaltet lassen.
- Löschen der Rückmeldungen nach zwölf Monaten im Feedback-Dienst einrichten.
- Hinweis im README für Betreiber fremder Instanzen.

### Folgen für andere Tickets

- „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`) bekommt die Vorgabe zur Erreichbarkeit und den Satz beim Video.
- „Wie kommt eine neue Version der App auf `coachreport.3k-digital.de`?“ (`49-auslieferung.md`) klärt, wo die Angaben des Betreibers liegen und ob der Vertrag zur Auftragsverarbeitung mit dem Hoster besteht.

Neue Tickets sind keine entstanden.
