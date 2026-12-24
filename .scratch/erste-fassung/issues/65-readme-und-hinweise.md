# Was steht im README und in den Hinweisen für Dritte?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Das Repo wird mit der ersten Fassung öffentlich. Wer es findet, soll verstehen, was Coachreport ist, was er damit tun darf und wie er eine eigene Instanz oder einen eigenen Katalog einsetzt. Die Bausteine sind entschieden, der Text und sein Zuschnitt nicht.

- **Für wen schreibt das README zuerst:** für Schneesportlehrer\*innen, die die App nutzen wollen, oder für Leute, die das Repo betreiben oder verändern? Was steht oben, was weiter unten oder in eigenen Dateien?
- **„Quelloffen“:** Wie erklärt das README, dass der Quelltext offen liegt, das Projekt aber nicht „Open Source“ im strengen Sinn ist? Was sagt es zu Lizenzen und Zusatzerlaubnis in eigenen Worten, ohne den Wortlaut zu ersetzen (`15-zusatzerlaubnis-und-marke.md`, `16-zusage-mitinhaber.md`)?
- **Eigener Katalog:** Wie beschreibt es, die Katalogdatei vor dem Bauen zu ersetzen, und welche Pflichten folgen daraus (Kopfblock, Prüfung beim Bauen, Lizenz des eigenen Katalogs, Nennung von Urheber und Quelle)? Siehe `08-katalog-als-datei.md` und `46-katalogquelle-vorbereiten.md`.
- **Eigene Instanz:** Welche Schritte nennt es (Angaben des Betreibers, Werte des Feedback-Knopfs oder keine, Bauen, Ausliefern als statischer Ordner), und was davon ist Pflicht? Siehe `13-feedback-knopf.md`, `14-pflichtangaben.md`, `49-auslieferung.md`.
- **Namen und Zeichen:** Was sagt es dazu, dass Name, Logo und Symbol nicht mitlizenziert sind, und was eine fremde Instanz deshalb ändern muss?
- **Beiträge:** Pull Requests werden vorerst nicht angenommen. Wie steht das im README, und wohin gehen Fehlermeldungen und Wünsche?
- **Sprache:** nur Deutsch wie die App, oder ein kurzer englischer Abschnitt für Besucher von außen?
- **Dateien:** Welche Dateien liegen im Repo-Root (README, LICENSE, Zusatzerlaubnis, CONTRIBUTING, Hinweise zu Drittlizenzen), und was davon entsteht beim Bauen?

Die Antwort legt Gliederung und Kernaussagen fest. Den Wortlaut schreibt die Umsetzung, das rechtliche Gegenlesen steht außerhalb der Karte.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in zwei Runden. Die Antwort legt Gliederung und Kernaussagen fest, den Wortlaut schreibt die Umsetzung. Keine Rechtsberatung.

**Ausgangslage, nachgeschlagen:** Unter `../prototype/lizenz/` liegen Entwürfe für `LICENSE.md` (Lizenzvermerk, zweisprachig, mit dem Satz „quelloffen, aber nicht Open Source im Sinn der Open Source Initiative“), `ZUSATZERLAUBNIS.md` und `CONTRIBUTING.md`. `13-feedback-knopf.md` und `14-pflichtangaben.md` verlangen je einen Hinweis im README für Betreiber fremder Instanzen. `15-zusatzerlaubnis-und-marke.md` legt fest, dass eine fremde Instanz einen eigenen Namen trägt. Wie sie ihn ändert, war nicht entschieden.

### Gliederung des README

Eine Datei, oben für alle, darunter für Betreiber. Eine eigene Betreiber-Doku unter `docs/` gibt es nicht.

1. Zwei Sätze, was Coachreport ist, ein Bild vom Handy, der Link zur Instanz von 3K. Wer nur nutzen will, ist hier fertig.
2. Ein englischer Absatz (siehe „Sprache“).
3. „Was darf ich damit?“
4. „Eigene Instanz“
5. „Eigener Katalog“
6. „Entwickeln“: Bauen und Testen lokal, unterstützte Browser in einer Zeile.
7. „Mitmachen“
8. „Aufbau des Repos“

### „Was darf ich damit?“

Zuerst der Satz aus dem Entwurf des Lizenzvermerks: Coachreport ist quelloffen, aber nicht Open Source im Sinn der Open Source Initiative. Danach vier Fälle:

- Privat, an Hochschule, Schule, im Verein: erlaubt.
- Im Unterricht einer gewerblichen Skischule, ohne eigenen Preis für den Report: erlaubt durch die Zusatzerlaubnis.
- Reports oder Videoanalysen mit eigenem Preis verkaufen: Lizenz auf Anfrage.
- Coachreport oder eine angepasste Fassung Dritten gegen Entgelt bereitstellen: Lizenz auf Anfrage.

Darunter: „Maßgeblich ist der Wortlaut der Lizenzen und der Zusatzerlaubnis.“, mit Verweis auf `LICENSE.md` und `ZUSATZERLAUBNIS.md` und der Kontaktangabe von 3K für Anfragen. Der Abschnitt geht mit ins rechtliche Gegenlesen, weil eine Zusammenfassung vom Wortlaut abweichen kann.

### „Eigene Instanz“

| Schritt | Pflicht? |
|---|---|
| Eigener Name und eigene Symbole | ja |
| Angaben des Betreibers | ja |
| Datenschutztext für die eigene Instanz prüfen | ja |
| Ausliefern über HTTPS als statischer Ordner, Startseite und Service Worker ohne Zwischenspeicherung | ja |
| Feedback-Knopf mit eigenem Dienst mit denselben Feldern | nein |
| Deploy-Skript von 3K | nein, nur ein Beispiel |

Dazu sagt der Abschnitt, dass Name, Logo und Symbol von Coachreport und 3K nicht mitlizenziert sind und eine fremde Instanz nicht den Eindruck erwecken darf, von den Rechteinhabern oder 3K betrieben zu werden.

### Der Name der Instanz ist Konfiguration

Neu entschieden, weil eine fremde Instanz sonst Text an vielen Stellen suchen müsste und Reste von „Coachreport“ blieben.

- **Drei Werte beim Bauen:** der Name der Instanz (Pflicht), ein freiwilliger Kurzname für den Startbildschirm und ein freiwilliger Zusatz für den Fuß. Sie liegen wie die Angaben des Betreibers in der nicht eingecheckten Datei.
- **Kein Vorgabewert im Repo.** Ein Produktions-Build ohne Namen bricht ab, lokal steht ein Platzhalter. Mit Vorgabe hieße jede unachtsam gebaute fremde Instanz „Coachreport“.
- **Symbole** liegen in einem Ordner zum Ersetzen.
- **Fuß:** nur der Name der Instanz, dahinter der Zusatz, falls gesetzt. Die Instanz von 3K setzt „Coachreport“ und „ein Projekt von 3K“.
- **„Über“:** Dort steht fest „Beruht auf Coachreport“ mit Link und die Copyright-Zeile der Rechteinhaber, die PolyForm ohnehin verlangt.
- **Report-Datei:** Das Format behält überall seinen Namen und die Endung `.coachreport.txt`, damit Dateien zwischen Instanzen wandern können. „Coachreport“ bezeichnet dort das Format, nicht die Instanz. Die Meldung „Das ist keine Report-Datei von Coachreport.“ bleibt deshalb überall gleich. Der lesbare erste Satz in der Datei nennt das Format und die Adresse der Instanz, die sie erzeugt hat.
- **Sätze, die die App meinen,** nehmen den Namen der Instanz, etwa „Aktualisiere [Name]“ und der Satz zum Entfernen vom Home-Bildschirm.
- **Feedback-Kennung:** `source` und das Präfix des Abschnitts bleiben fest `coachreport`. Eine fremde Instanz schreibt in ihren eigenen Dienst, dort stört die Kennung nicht.

### „Eigener Katalog“

Drei Schritte: Katalogdatei ersetzen, Kopfblock ausfüllen, bauen. Der Build bricht bei fehlenden Pflichtfeldern, doppelten IDs oder unvollständigem Kopfblock ab (`08-katalog-als-datei.md`). Zwei Fälle:

- **Ganz eigener Katalog:** Urheber und Lizenz bestimmt man selbst im Kopfblock, die App zeigt sie auf „Über“ und im PDF.
- **Bearbeitung des mitgelieferten Katalogs:** Sie bleibt unter CC BY-NC-SA 4.0, nennt Urheber und Quelle des Originals und sagt, dass sie verändert wurde. Sie bekommt einen eigenen Namen im Kopfblock, damit sie nicht als „Merkmale hochwertiger Kurven“ auftritt. Prüfen kann der Build das nicht, es ist eine Pflicht aus dem README.

### „Mitmachen“

- Pull Requests werden derzeit nicht angenommen, mit dem Grund aus `CONTRIBUTING.md`: Die Lizenz auf Anfrage setzt volle Rechte an jedem Teil voraus.
- Fehler und Wünsche gehen als Issue auf GitHub, auf Deutsch oder Englisch. Eine Antwortzeit ist nicht zugesagt.
- Wer die App nur nutzt, hat den Feedback-Knopf.
- Issue-Vorlagen, einen Verhaltenskodex und eine `SECURITY.md` gibt es in der ersten Fassung nicht.

### Sprache

Deutsch. Direkt unter der Einleitung steht ein englischer Absatz: was Coachreport ist, dass die App nur Deutsch spricht, dass der Quelltext offen liegt, aber nicht Open Source ist, und der Verweis auf `LICENSE.md`. Mehr Englisch gibt es nicht, weil App, Katalog und Glossar deutsch sind.

### Dateien im Repo-Root

- Von Hand gepflegt: `README.md`, `LICENSE.md` (Lizenzvermerk), `ZUSATZERLAUBNIS.md`, `CONTRIBUTING.md`, `GLOSSARY.md`.
- Ein Ordner `LICENSES/` mit den Volltexten von PolyForm Noncommercial 1.0.0, CC BY-NC-SA 4.0 und SIL OFL 1.1.
- Die Liste der Drittlizenzen entsteht nur beim Bauen als Seite der App (`14-pflichtangaben.md`) und liegt nicht im Repo.
- „Aufbau des Repos“ sagt in einem Satz, dass unter `.scratch/` und `docs/` die Planungsnotizen und Entscheidungen liegen und `CLAUDE.md` für die Arbeit mit einem KI-Assistenten da ist.

### Folgen für andere Tickets

Der Spec übernimmt diese Punkte, die älteren Antworten bleiben unverändert stehen:

- `17-design-richtung.md`: Der Fuß „Coachreport · ein Projekt von 3K“ setzt sich aus Name und Zusatz der Konfiguration zusammen.
- `10-export-und-import.md` und `12-installation-und-offline.md`: Sätze, die die App meinen, nehmen den Namen der Instanz. Der Name des Formats bleibt.
- `14-pflichtangaben.md`: Zum Abbruch des Produktions-Builds ohne Angaben des Betreibers kommt der Abbruch ohne Namen. „Über“ trägt „Beruht auf Coachreport“.
- `49-auslieferung.md`: Die nicht eingecheckte Datei auf dem bauenden Rechner bekommt die drei Werte zum Namen.
- Das rechtliche Gegenlesen (außerhalb der Karte) bekommt den Abschnitt „Was darf ich damit?“ dazu.

Neue Tickets sind keine entstanden.
