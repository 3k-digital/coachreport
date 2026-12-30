# Coachreport

Coachreport ist eine quelloffene Web-App für Schneesportlehrer\*innen (Ski alpin und Snowboard). Ein Coach lädt das Video einer Fahrt, bewertet Merkmale mit der Ampel, übernimmt Standbilder, hält Fehler und Korrekturmaßnahmen fest und gibt das Ergebnis als PDF weiter.

Am Handy genügt je Merkmal ein Tipp auf die Ampel, danach folgt von selbst das nächste. Am PC lässt sich ein Report auch ganz mit der Tastatur bewerten. Die App läuft hell und dunkel und folgt dem Gerät, wenn man nichts anderes einstellt.

<img src="docs/bilder/bewerten-am-handy.png" width="300" alt="Coachreport am Handy, Station „Bewerten“: links das Video einer gezeichneten Skifahrt, rechts daneben die vier Felder der Ampel mit gewähltem Gelb, darunter Zeitleiste, Kurztitel des Merkmals und Werkzeuge.">

Die Instanz von 3K: https://coachreport.3k-digital.de

## In English

Coachreport is a web app for snow sports instructors (alpine skiing and snowboarding): rate a run on video, take stills and share the result as a PDF. It runs on phones and computers without a server or an account, and videos never leave the device. The app speaks German only. The source code is open to read, but Coachreport is not open source: commercial use is only permitted within limits. See `LICENSE.md`.

## Was darf ich damit?

Coachreport ist quelloffen, aber nicht Open Source im Sinn der Open Source Initiative.

| Fall | Erlaubt? |
|---|---|
| Privat, an der Hochschule, in der Schule, im Verein | Ja. |
| Im Unterricht einer gewerblichen Skischule, ohne eigenen Preis für den Report | Ja, durch die Zusatzerlaubnis. |
| Reports oder Videoanalysen mit eigenem Preis verkaufen | Nur mit Lizenz auf Anfrage. |
| Coachreport Dritten gegen Entgelt bereitstellen | Nur mit Lizenz auf Anfrage. |

Maßgeblich ist der Wortlaut der Lizenzen und der Zusatzerlaubnis. Siehe `LICENSE.md` und `ZUSATZERLAUBNIS.md`.

Anfragen: 3K, https://3k-digital.de/impressum

Die Namen „Coachreport“ und „3K“, Logos und alle Symbole der App sind nicht mitlizenziert (`LICENSE.md`, „Namen und Zeichen“).

## Eigene Instanz

Eine eigene Instanz ist eine Installation von Coachreport unter einer eigenen Adresse mit eigenem Betreiber. Eine fremde Instanz darf nicht den Eindruck erwecken, von den Rechteinhabern oder von 3K betrieben zu werden.

1. **Eigener Name und eigene Symbole (Pflicht).** `.env.instanz.beispiel` nach `.env.instanz` kopieren und `PUBLIC_INSTANZ_NAME` setzen, bei Bedarf `PUBLIC_INSTANZ_KURZNAME` und `PUBLIC_INSTANZ_ZUSATZ`. Die Symbole in `symbole/instanz/` durch eigene mit denselben Dateinamen ersetzen, für eine Testinstanz auch die in `symbole/test/`. Einen Vorgabewert für den Namen gibt es nicht.
2. **Adresse der Instanz und Angaben des Betreibers (Pflicht).** In `.env.instanz`: `PUBLIC_INSTANZ_ADRESSE` mit `https://`, etwa `https://coachreport.example.org` (höchstens 300 Zeichen; das PDF zeigt sie ohne `https://`), und die fünf Werte `PUBLIC_BETREIBER_*` (Name, Anschrift, Kontakt, Hoster, Aufsichtsbehörde). Sie erscheinen in Impressum und Datenschutzerklärung. Ein Produktions-Build ohne einen Pflichtwert oder mit einer Adresse ohne `https://` bricht ab.
3. **Datenschutztext für die eigene Instanz prüfen (Pflicht).** Der Text steht in `src/routes/datenschutz/+page.svelte`.
4. **Ausliefern über HTTPS als statischer Ordner (Pflicht).** `bun run build` legt die App in `dist/`. Startseite und Service Worker dürfen nicht zwischengespeichert werden. `deploy/site.conf` zeigt die Einstellungen der Instanz von 3K.
5. **Feedback-Knopf (freiwillig).** Mit einem eigenen Dienst, der dieselben Felder annimmt (`message`, `name`, `hp`, `source`, `section`, siehe `src/lib/feedback.ts`). In `.env.instanz` gehören dann alle drei Werte `PUBLIC_FEEDBACK_URL`, `PUBLIC_FEEDBACK_KEY` und `PUBLIC_FEEDBACK_ZIEL`; fehlt einer, gibt es keinen Knopf.
6. **Deploy-Skript von 3K (nur ein Beispiel).** `scripts/deploy.sh` mit der Vorlage `.env.deploy.beispiel`, siehe „Entwickeln“.

## Eigener Katalog

Den Katalog in `katalog/merkmale.md` ersetzen, den Kopfblock ausfüllen, bauen.

- **Ganz eigener Katalog:** Urheber und Lizenz bestimmst du selbst.
- **Bearbeitung des mitgelieferten Katalogs:** Sie bleibt unter CC BY-NC-SA 4.0, nennt Urheber und Quelle des Originals, sagt, dass sie verändert wurde, und trägt einen eigenen Namen.

## Entwickeln

Voraussetzung ist [Bun](https://bun.sh).

```sh
bun install
bun run dev          # Entwicklungsversion mit Platzhaltern für die Pflichtwerte
bun run test         # Unit-Tests (bun test)
bun run check        # svelte-check und TypeScript
bunx playwright test # Browser-Tests (auch: bun run test:e2e)
bun run build:test   # Build mit den Platzhaltern aus .env.test
bun run build        # Produktions-Build, liest .env.instanz
```

Ausliefern der Instanz von 3K (Git Bash oder bash unter Linux, Ziel und Zugang in `.env.deploy` nach der Vorlage `.env.deploy.beispiel`):

```sh
bash scripts/deploy.sh --trocken           # baut und zeigt, was geladen würde, ohne Server
bash scripts/deploy.sh --test              # Testinstanz, jeder saubere, committete Stand
bash scripts/deploy.sh                     # echte Instanz, nur sauberer, getaggter Stand von master
bash scripts/deploy.sh --zurueck ORDNER    # setzt current auf einen früheren Release-Ordner
bash scripts/pruef-live.sh [--test] https://ADRESSE [ERWARTETER_COMMIT]
```

Browser:

- **Vor jeder Veröffentlichung geprüft:** Android (Chrome) und Windows (Chrome und Edge), in der Version des Testgeräts.
- **Noch nicht vollständig geprüft:** iPhone mit iOS 26 oder neuer (Safari und Chrome), Mac (Safari). Auf einem iPhone lief vor Version 1.0.0 nur ein kurzer Test von Speicher und Video in Safari, am Mac noch keiner.
- **Sollte laufen:** iOS 17 und 18; Chrome und Edge ab 109 auf Android und am PC.

Die Oberfläche ist seit Version 1.1.0 neu und mit 1.4.0 noch einmal geändert. Auf dem iPhone und am Mac ist sie noch nicht geprüft.

Die Prüfblätter liegen unter `docs/pruefblatt.md` (vor jeder Veröffentlichung) und `docs/pruefblatt-kurz.md` (zum Durchklicken auf dem iPhone).

## Mitmachen

Pull Requests nehmen wir derzeit nicht an. Der Grund: Coachreport bietet neben den Lizenzen eine Lizenz auf Anfrage an, dafür müssen die Rechteinhaber an jedem Teil des Codes und des Katalogs die vollen Rechte haben.

Fehler und Wünsche gern als Issue auf GitHub, auf Deutsch oder Englisch. Eine Antwortzeit sagen wir nicht zu.

## Aufbau des Repos

Unter `.scratch/` und `docs/` liegen Planungsnotizen und Entscheidungen, `CLAUDE.md` ist für die Arbeit mit einem KI-Assistenten da.

### Bedienung

Coachreport folgt der 3K Interaction Grammar 1.4, den Regeln von 3K dafür, wie sich eine App bedient und ihre Inhalte ordnet. Das Aussehen steht in `DESIGN.md`. Die Ampel als Schiene neben dem Video ist die eine Bedienung, die es nur hier gibt.

Bewusste Abweichungen:

- **Video neben dem Blatt am PC (LAY-1):** Ab 900 × 500 px stehen Video und Eingaben nebeneinander statt in einer Spalte, weil man beim Bewerten beides zugleich braucht.
- **Keine Zeitgruppen am PC (LAY-10):** Die Tafel der Reports hat dort eine Spalte mit dem Datum.
- **„Installieren“ steht nur im Menü (ABL-8):** Auf der Startseite liegen am Daumen schon „Weiter bei …“ und „Neuer Report“.
- **Rangfolge der Fehler (LAY-9):** Eine Zeile hat dort Griff, „nach oben“ und Minus, weil sich die Reihenfolge auch ohne Ziehen ändern lassen muss. Die Grammatik kennt den Fall noch nicht.
- **Wörter in der Werkzeugleiste (LAY-16):** Sie haben 11 px und wachsen nicht mit, wie Namen in einer Leiste. Fünf Felder passen sonst nicht nebeneinander. Aus demselben Grund wachsen die Namen auf der Ampel nur, bis ihr Feld voll ist.
- **Feedback ohne Antwort (RUECK-13):** Die App sagt, dass die Ankunft unklar ist. „Nachsehen“ kann sie nicht anbieten, weil der Dienst einen Text nicht wiedererkennt.

Querformat und Videobühne regelt die Grammatik nicht.

### Bekannte Grenzen

- Der Einzelbildschritt trifft nicht jedes Bild: Im Test gab es bei fester Bildrate höchstens eine Wiederholung in 150 Schritten, bei wechselnder Bildrate drei Fehlschritte.
- Ein Standbild von einem HDR-Video kann blasser wirken als das Video.
- Ausschnitt und Markierungen eines Standbilds bleiben nur auf dem Gerät änderbar, auf dem es entstanden ist. Die Report-Datei enthält das fertige Bild.
- Camcorder-Dateien (`.mts`) spielen nicht ab.
- Die Tasten 1 bis 4, H, S und Z lassen sich nicht abschalten oder umlegen. In einem Textfeld ruhen sie.
- Am quer gehaltenen Handy lässt sich nur bewerten. Hinweise schreiben und alle anderen Seiten brauchen das Hochformat.
- Das Startbild der installierten App ist immer dunkel, auch im hellen Schema, weil ein Manifest nur eine Hintergrundfarbe kennt.
- Wer auf dem iPhone nicht installiert, kann die App dort nicht nutzen.
- Auf dem iPhone gibt es „Stattdessen speichern“ vorerst nicht, Report-Datei und PDF gehen dort nur über „Teilen“.
- Auf Android war im Teilen-Menü kein Mail-Programm als Ziel zu finden, nur Messenger und Quick Share. Mit dem Auge geprüft ist das noch nicht.
- Samsung Internet dunkelt die App selbst ab, wenn das Handy im dunklen Schema läuft. Der Browser meldet der App dann ein helles Gerät, deshalb zeigt sie ihr eigenes dunkles Schema nicht, und auch die Wahl „Dunkel“ im Menü hilft nicht. Die Farben der Ampel werden trüb und sind schlechter zu unterscheiden; Video, Standbilder und PDF bleiben, wie sie sind. Abhilfe: in den Einstellungen von Samsung Internet den dunklen Modus für Websites abstellen oder Chrome nehmen.
- Ob Samsung Internet und der Browser auf dem iPhone die eingestellte Schriftgröße an die App weitergeben, ist nicht geprüft.
- Samsung Internet teilt kein PDF. Die App bietet dort gleich „Speichern“ an. Die Report-Datei lässt sich teilen, das Teilen-Menü zeigt aber einen anderen Dateinamen.
- Am PC gewähren Chrome und Edge im Tab den dauerhaften Speicher zunächst nicht.
- Eine App liest keine Report-Datei mit höherer Formatnummer als ihrer eigenen.
- Zurückrollen über eine höhere Schema-Version hinweg sperrt Geräte aus, die schon angehoben haben, bis eine berichtigte Version kommt.
- Beim Ersetzen eines Videos braucht es während der Kopie Platz für das alte und das neue.
- Die Rangfolge nimmt nur gewählte Merkmale mit Ampel, die nicht grün sind.
- Ein Report hat höchstens 50 Standbilder, verborgene mitgezählt. Mit dem mitgelieferten Katalog sind es höchstens 34.
- Während ein Fenster ein Video speichert, lässt sich der Report in anderen Fenstern nur lesen. Wer in einem anderen Fenster „Jetzt aktualisieren“ tippt, bricht das Speichern ab.
- Nach einem Videowechsel kann ein Standbild auf eine Stelle zeigen, die es im jetzigen Video nicht gibt. Die App weiß nicht, aus welchem Video ein Standbild stammt.
- Im PDF kann ein Merkmal mit sehr langem Hinweis und zwei Standbildern über zwei Seiten gehen: Text auf der einen, Standbilder auf der nächsten.
- Offline ist nur auf den geprüften Geräten (Android, Windows) zugesagt, auf allen anderen kann es fehlen.
