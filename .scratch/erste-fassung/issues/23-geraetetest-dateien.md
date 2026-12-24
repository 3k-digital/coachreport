# Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?

Type: task
Mode: HITL (die Probeseite baut die Session, die Geräte bedient Kilian)
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 59
Part of: ../map.md

## Question

Mehrere Kernaussagen aus „Wie kommt eine Report-Datei aus der App heraus und wieder hinein?“ (`03-dateien-teilen-und-laden.md`) stützen sich auf Fehlerberichte ohne Antwort des Herstellers. Dieses Ticket prüft sie am Gerät, mit einer kleinen Probeseite (Wegwerf-Code unter `.scratch/erste-fassung/prototype/geraetetest/`, dieselbe wie in `22-geraetetest.md`).

Geprüft werden die zehn Handgriffe der Liste „Am Gerät zu prüfen“ in [research/03-dateien-teilen-und-laden.md](../research/03-dateien-teilen-und-laden.md). Die wichtigsten:

- iPhone, installierte Web-App: ein PDF per `<a download>` speichern. Gibt es einen Rückweg in die App, oder endet es in der Sackgasse aus WebKit-Fehler 290847?
- iPhone, installierte Web-App: dasselbe PDF mit `navigator.share({ files })`. Erscheint „In Dateien sichern“, und kehrt die App danach normal zurück?
- iPhone, Safari und Web-App: eine Datei mit eigener Endung und eine `.json` teilen und speichern. Wie heißt die Datei danach in „Dateien“, hängt iOS eine Endung an?
- iPhone, Safari und Chrome: `<input type="file">` mit den vier `accept`-Varianten aus der Liste. Was ist ausgegraut?
- Chrome auf Android: `share()` mit `.json` und mit eigener Endung (erwartet: `canShare` sagt ja, `share()` lehnt ab), dazu Speichern beider Dateien.
- Laufzeit von jsPDF für einen vollen Report auf einem Android-Handy und einem älteren iPhone, gemessen gegen die Fünf-Sekunden-Frist der Nutzergeste.
- Windows, Chrome und Edge: installierte App mit `file_handlers` für eine eigene Endung, Doppelklick auf die Datei.

Die Antwort hält je Punkt Gerät, Version des Betriebssystems, Browser und Ergebnis fest.

Seit dem 2026-12-15 sperrt dieses Ticket keine Entscheidung mehr. Auf seine Befunde stützen sich als Annahmen „Wie verlässt das PDF die App?“ (`24-pdf-weg.md`) und „Wie sieht die Report-Datei aus, und was passiert beim Import?“ (`10-export-und-import.md`). Weicht ein Befund ab, wird das betroffene Ticket wieder aufgemacht.

Die Annahmen zum PDF, die dieser Test bestätigen oder kippen soll, stehen in der Antwort von `24-pdf-weg.md` unter „Annahmen für den Gerätetest“.

### Prüfpunkte aus „Wie sieht die Report-Datei aus, und was passiert beim Import?“ (`10-export-und-import.md`)

Das Ticket hat am 2026-12-16 auf Annahmen entschieden. Die Report-Datei ist JSON in einer Textdatei mit der Endung `.coachreport.txt`. Über die Liste oben hinaus ist zu prüfen:

- Chrome auf Android: `share()` mit einer solchen Datei von rund 7 MB, als `text/plain` ausgewiesen. Geht sie in Mail, Messenger und Quick Share?
- iPhone, installierte Web-App: dieselbe Datei teilen. Wie heißt sie danach in „Dateien“?
- iPhone und Android: `<input type="file">` mit `accept` für Text. Ist die Datei wählbar?
- Kommt die Datei nach dem Weg über Mail, WhatsApp und Signal bytegleich am PC an?
- Wie lange dauert das Erzeugen der Datei mit allen Standbildern am Handy, gemessen gegen die Frist der Nutzergeste?

### Adresse der Probeseite (aus `50-vorschau-adressen.md`, entschieden am 2026-12-16)

Die Probeseite liegt auf der Testinstanz, die „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) bereitstellt. Vor jedem Wechsel zwischen Probeseite und App werden die Websitedaten der Testinstanz auf dem Gerät gelöscht. Danach ist zu prüfen, dass kein Service Worker und kein Speicher der vorigen Seite übrig ist.

## Comments

**2026-12-16, Befunde am Android-Handy.** Gerät: Samsung Galaxy S21 FE (SM-G990B), Android 16, Chrome 158.0.8127.107, installierte Probeseite, über USB ferngesteuert. Geprüft ist, was ohne Blick auf Teilen-Menü und Dateiwähler geht. Das Ticket bleibt beansprucht, siehe „Offen“.

- **`canShare({ files })`:** `true` für alle sieben Varianten, auch für `test.json` und `test.coachreport` in jedem der drei Typen.
- **`share()` mit `.json` und eigener Endung:** abgelehnt mit `NotAllowedError: Permission denied` nach 2 bis 79 ms, ohne dass ein Menü erscheint. Das gilt für `test.json` (`application/json`) und für `test.coachreport` als `application/octet-stream`, `application/vnd.coachreport+json` und `application/json`. Die Erwartung aus `03-dateien-teilen-und-laden.md` stimmt: `canShare` sagt ja, `share()` lehnt ab.
- **`share()` mit `.coachreport.txt` (`text/plain`) und mit PDF:** Das Teilen-Menü von Android erscheint. Schließt man es mit „Zurück“, endet `share()` mit `AbortError: Share canceled`. Die Entscheidung aus `10-export-und-import.md` für die Textdatei trägt also, und `24-pdf-weg.md` liegt richtig damit, einen Abbruch nicht als Fehler zu zeigen. Welche Ziele das Menü anbietet, ist nicht angesehen.
- **Laufzeiten:** Die Report-Datei mit 34 Standbildern (7,8 MB) entsteht in 75 bis 83 ms, das volle PDF mit 17 Seiten und 34 Standbildern (5,8 MB) in 66 bis 86 ms, vom Tipp bis zum Blob höchstens 111 ms. Beides liegt weit unter der Fünf-Sekunden-Frist der Nutzergeste. Die Standbilder lagen dabei schon vor.
- **Speichern per `<a download>`:** Die erste Datei (`test.json`) landete ohne Dialog unter ihrem Namen im Ordner „Download“. Beim zweiten Download in Folge fragte Chrome „… möchte mehrere Dateien herunterladen“ mit „Blockieren“ und „Zulassen“. Die Proben liefen hier ohne Tipp dazwischen, das hat die Frage ausgelöst. Die Frage steht noch offen auf dem Gerät, die übrigen fünf Dateien sind deshalb nicht angekommen.

### Offen

- Speichern der übrigen Varianten und ihre Namen im Ordner „Download“, besonders `test.coachreport` und `….coachreport.txt`.
- Ob die Frage nach mehreren Dateien auch kommt, wenn zwischen zwei Downloads ein echter Tipp liegt (PDF und Report-Datei nacheinander im Schritt „Weitergeben“).
- Ziele im Teilen-Menü für die Textdatei von 7 MB: Mail, Messenger, Quick Share. Ankunft am PC bytegleich nach Mail, WhatsApp und Signal.
- Dateiwähler mit den fünf `accept`-Varianten: Was ist wählbar, was ausgegraut?
- Windows mit `file_handlers`, alle iPhone-Punkte.

**2026-12-16, zweiter Durchgang am selben Gerät**, nachdem Kilian die Frage nach mehreren Downloads mit „Zulassen“ beantwortet und Bildschirmfotos der Menüs freigegeben hat.

- **Speichern per `<a download>`:** Alle Varianten landen ohne weiteren Dialog im Ordner „Download“ und behalten ihren Namen: `test.json`, `test.coachreport` (ohne angehängte Endung), `Report-Test-2026-12-16.pdf` und `Report-Test-2026-12-16.coachreport.txt` mit der doppelten Endung. Die Report-Datei von 7,8 MB kam bytegleich an (SHA-256 auf dem Gerät gleich dem in der Seite).
- **Gleicher Name noch einmal:** Liegt eine Datei mit demselben Namen schon im Ordner, fragt Chrome „Datei noch einmal herunterladen?“ mit „Noch einmal herunterladen“ und „Abbrechen“. Das trifft, wer denselben Report am selben Tag zweimal als PDF oder Report-Datei speichert. Am Handy ist Teilen der Hauptweg (`24-pdf-weg.md`), Speichern nur der Ausweg, deshalb bleibt es eine Randerscheinung. Nach dem Löschen der Datei kam die Frage nicht mehr.
- **Mehrere Downloads:** Die Frage „… möchte mehrere Dateien herunterladen“ kam, als zwei Downloads ohne Tipp dazwischen folgten. Ob sie auch nach zwei echten Tipps kommt, ist nicht geprüft.
- **Teilen-Menü für die Report-Datei von 7,8 MB (`text/plain`):** Android zeigt die Datei als Textdokument mit ihrem Namen, darunter Direktziele aus WhatsApp und Messenger, Quick Share und weitere Apps über „Mehr“. Gesendet wurde nichts.
- **Dateiwähler:**
  - `accept=".txt,text/plain"`: Der Wähler zeigt nur Textdateien, die Report-Datei steht allein in der Liste. Das ist die Variante aus `10-export-und-import.md`.
  - `accept=".coachreport"`, `".coachreport,.json"` und `".coachreport,application/octet-stream"`: nichts ist ausgegraut oder ausgeblendet, auch PDF und Fotos sind wählbar. Die eigene Endung filtert auf Android also nicht.
  - ohne `accept`: Vor dem Wähler erscheint ein Blatt „Aktion auswählen“, ein Schritt mehr.
  - In allen vier Varianten mit `accept` kam die gewählte Report-Datei mit Namen, Typ `text/plain`, 8 131 880 Bytes und gleichem SHA-256 in der Seite an, das JSON war lesbar.

Damit sind die Android-Punkte dieses Tickets und die Prüfpunkte aus `10-export-und-import.md` für Android beantwortet, bis auf die unten.

### Offen (ersetzt die Liste oben)

- Ankunft der Report-Datei am PC bytegleich nach dem Weg über Mail, WhatsApp und Signal. Das verschickt etwas und braucht Kilian.
- Mehrere Downloads nach zwei echten Tipps.
- Windows mit `file_handlers` und Doppelklick, alle iPhone-Punkte.

Die Testdateien im Ordner „Download“ sind wieder gelöscht.

**2026-12-16, Befunde am Windows-PC.** Windows 11, Chrome 158.0.8127.108 und Edge 159.0.4402.55, je mit sichtbarem Fenster und frischem Profil, gesteuert über Playwright. Abläufe unter `../prototype/geraetetest/ergebnisse/chrome-sichtbar-ablauf.txt` und `msedge-sichtbar-ablauf.txt`. Beide Browser verhielten sich gleich.

- **Speichern per `<a download>`:** Alle sechs Varianten kamen mit dem vorgeschlagenen Namen an, auch `Report-Test-2026-12-16.coachreport.txt` mit 7,7 MB. Die Prüfsummen der empfangenen Dateien stimmen mit denen der Seite überein.
- **Erzeugen:** Report-Datei mit 34 Standbildern (7,7 MB) in rund 50 ms, Voll-PDF (5,8 MB) in rund 45 ms.
- **Import:** Die heruntergeladene Report-Datei kam über den Dateiwähler mit Typ `text/plain` und voller Größe zurück und ließ sich als JSON lesen. Eine Datei `.coachreport` meldet der Browser als `application/octet-stream`.
- **Zwischenablage:** `clipboard.writeText` ging.

Was der Lauf nicht zeigt, weil Playwright Downloads und Dateiwahl selbst übernimmt: ob Chrome bei mehreren Downloads nachfragt, wo die Datei landet, und was der Dateiwähler je `accept` ausgraut. Teilen wurde am PC nicht geprüft, dort speichert die App laut `24-pdf-weg.md`.

### Offen (ersetzt die Liste oben)

- Ankunft der Report-Datei am PC bytegleich nach dem Weg über Mail, WhatsApp und Signal. Das Absenden bleibt bei Kilian.
- ~~Mehrere Downloads nach zwei echten Tipps am Handy.~~ Erledigt, siehe den Kommentar „Zwei Downloads nach echten Tipps“ unten.
- Am PC die Nachfrage von Chrome und Edge bei mehreren Downloads, von Hand.
- Dateiwähler am PC von Hand: Was ist je `accept` ausgegraut?
- Alle iPhone-Punkte in Runde A.
- Windows mit `file_handlers` und Doppelklick entfällt: `10-export-und-import.md` hat beides aus der ersten Fassung genommen.

**2026-12-16, Zwei Downloads nach echten Tipps am Android-Handy.** Samsung Galaxy S21 FE, Android 16, Chrome 158, installierte Probeseite. Die Tipps kamen über `adb shell input tap` und trafen den Knopf als echte Eingabe (`isTrusted`), drei Sekunden auseinander.

- Erster Tipp: `Report-Test-2026-12-16.coachreport.txt` (4 009 Bytes). Zweiter Tipp: `Report-Test-2026-12-16.pdf` (3 291 Bytes). Beide lagen danach mit unverändertem Namen im Ordner „Download“, die Größen gleichen denen am PC.
- Eine Nachfrage kam nicht. Die Erlaubnis für mehrere Downloads hatte Kilian der Testinstanz allerdings schon früher am Tag erteilt. Ob eine frische Installation beim zweiten Download fragt, zeigt dieser Lauf nicht.

Die beiden Testdateien sind wieder gelöscht.

**2026-12-17, Runde A, Android:** Samsung SM-G990B, Android 16, Chrome 159.0.8154.81. Karte „Datei teilen“ mit der Report-Datei (7,8 MB) und dem PDF: `canShare` true, das System-Teilen-Menü öffnet sich. Per Oberflächen-Auslese (kein Bildschirmfoto, es zeigt Kontakte) erscheinen WhatsApp (App und 12 Direktziel-Einträge) und Quick Share, aber weder Gmail noch Outlook noch Telegram als Ziel mit Namen, obwohl alle drei installiert sind; Signal ist nicht installiert. Die Erwartung „Direktziele für Mail, Messenger und Quick Share“ ist damit für Mail nicht belegt. Nicht mit dem Auge geprüft, bitte beim Handtest ansehen. Beleg: `runde-a/pruefblatt-android.md`.

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

Teilen geht auf Android für Report-Datei und PDF (`canShare` true, Menü des Systems). Ob Mail dort als Ziel erscheint, ist nur per Auslese der Oberfläche geprüft: gefunden wurden WhatsApp und Quick Share, kein Mail-Programm mit Namen. Speichern per `<a download>` liefert auf Android und am PC den vorgeschlagenen Namen, die Prüfsummen stimmen, Report-Datei und Voll-PDF entstehen in unter 100 ms. Über den Dateiwähler kommt die Report-Datei als `text/plain` unverändert zurück. Am iPhone bleibt `IPHONE_SAVE_ALLOWED` bis Runde B `false` (Ticket 85).

Offen und in `runde-a/fuer-das-dauerhafte-pruefblatt.md` für Runde B: Ankunft per Mail und Messenger bytegleich, Mail-Ziel im Teilen-Menü mit dem Auge, Nachfrage bei mehreren Downloads und Dateiwähler je `accept` am PC, alle Punkte für iPhone und Mac. Windows mit `file_handlers` entfällt (`10-export-und-import.md`).
