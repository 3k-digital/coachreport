# Befunde: Wie kommt eine Report-Datei aus der App heraus und wieder hinein?

Ticket: [issues/03-dateien-teilen-und-laden.md](../issues/03-dateien-teilen-und-laden.md)
Stand der Recherche: 15.12.2026. Aktuell sind iOS 27 und die Safari-26.x-Reihe; Chromium-Quellcode wurde im Zweig `main` gelesen.

Sicherheit: **hoch** = Erstquelle (Quellcode, Spezifikation, Herstellerdoku) liest sich eindeutig; **mittel** = Erstquelle, aber älter, indirekt oder nur zusammengefasst gelesen; **niedrig** = nur Fehlerbericht von Dritten oder Sekundärquelle.

## Weg gegen Umfeld

„Eigene Endung“ meint eine Datei wie `bericht.coachreport`. Die Zeile „Öffnen“ beschreibt `<input type="file">`.

| Weg | iOS Safari | Chrome auf iOS | Web-App auf iOS (Home-Bildschirm) | Chrome auf Android | Chrome/Edge unter Windows |
|---|---|---|---|---|---|
| **Teilen, PDF** | geht | geht (WebKit-Unterbau, nicht eigens belegt) | geht | geht | geht |
| **Teilen, JSON/ZIP/eigene Endung** | geht (kein Typfilter in WebKit) | geht vermutlich wie Safari (nicht eigens belegt) | geht | **geht nicht** (Typ-Liste) | **geht nicht** (Typ-Liste) |
| **Speichern per `<a download>`** | geht, mit Bestätigungsdialog | geht mit Einschränkung (früher falscher Dateiname) | **geht nicht verlässlich** (Sackgasse ohne Rückweg) | geht | geht |
| **Öffnen, `.json`/`.zip`/`.pdf`** | geht | geht | geht | geht | geht |
| **Öffnen, eigene Endung** | geht mit Einschränkung (nur mit Umweg im `accept`) | geht mit Einschränkung (wie Safari) | geht mit Einschränkung | geht (alle Dateien wählbar) | geht |
| **Ziehen und Ablegen** | entfällt | entfällt | entfällt | entfällt | geht |
| **File Handling (Doppelklick öffnet App)** | geht nicht | geht nicht | geht nicht | geht nicht | geht, nur installierte App |

## 1. Teilen mit der Web Share API

**Chromium führt eine feste Liste erlaubter Dateitypen; `.json`, `.zip` und eigene Endungen stehen nicht darauf.** Die Liste umfasst PDF, gängige Bild-, Audio- und Videoformate sowie `.txt`, `.csv`, `.css` und `.html`. Sicherheit: hoch. Quelle: Chromium, `FILE_TYPES.md` (main, gelesen 15.12.2026), https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/webshare/FILE_TYPES.md; dieselbe Liste bei MDN (Stand 16.07.2026), https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share

**Unter Windows prüft Chrome Endung und MIME-Typ getrennt; scheitert eine Prüfung, lehnt `share()` mit `NotAllowedError` ab.** Die Funktionen `IsDangerousFilename()` und `IsDangerousMimeType()` vergleichen mit je einer Erlaubt-Liste und melden sonst `PERMISSION_DENIED`. Eine eigene Endung scheitert also auch dann, wenn der MIME-Typ `text/plain` lautet, und umgekehrt. Sicherheit: hoch. Quelle: https://chromium.googlesource.com/chromium/src/+/main/chrome/browser/webshare/share_service_impl.cc

**Auf Android gilt dieselbe Liste in einer Java-Fassung, die mit der Desktop-Liste synchron gehalten wird.** Sicherheit: mittel (Datei nicht selbst geöffnet, Verweis in `FILE_TYPES.md` und in Fremdberichten). Quelle: `FILE_TYPES.md` wie oben; Pfad `components/browser_ui/webshare/android/.../ShareServiceImpl.java`.

**`canShare({ files })` prüft in Chromium den Dateityp nicht.** Die Methode liefert `true`, sobald die Dateiliste nicht leer ist; erst `share()` lehnt ab. Eine Erkennung „geht Teilen?“ allein über `canShare` führt deshalb bei JSON oder ZIP auf Android und Windows in die Irre. Weitere Grenzen in `share()`: höchstens 10 Dateien, zusammen höchstens 50 MiB. Sicherheit: hoch für den Quelltext, mittel für die Folgerung (Fremdberichte bestätigen sie, z. B. ein ZIP, das `canShare` passiert und in `share()` scheitert). Quelle: https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/webshare/navigator_share.cc

**Unterstützung für Dateien:** Chrome Android ab 76, Chrome unter Windows und ChromeOS ab 89, unter macOS ab 128, Edge unter Windows ab 81, Safari (macOS und iOS, auch WKWebView) ab 14. Sicherheit: hoch. Quelle: MDN browser-compat-data, `api/Navigator.json` (main, gelesen 15.12.2026), https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json

**WebKit filtert Dateien nicht nach Typ, Endung oder Größe.** `Navigator::canShare` und `share` prüfen nur, ob Dateien vorhanden sind und die Einstellung `webShareFileAPIEnabled` aktiv ist. `ShareDataReader` liest die Blobs ohne Filter. Die Oberfläche (`WKShareSheet.mm`) schreibt jede Datei unter ihrem bereinigten Namen in ein Temp-Verzeichnis und leitet den Uniform Type Identifier aus der Endung ab; bei unbekannter Endung fällt sie auf den generischen Typ `public.data` (`UTTypeData`) zurück. Welche Ziele das Teilen-Menü dann anbietet (etwa „In Dateien sichern“, AirDrop, Mail), entscheidet iOS. Sicherheit: hoch für den Quelltext; welche Ziele bei `public.data` erscheinen, ist nicht belegt. Quellen: https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/Navigator.cpp, https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/ShareDataReader.cpp, https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/Cocoa/WKShareSheet.mm

**Chrome auf iOS nutzt WebKit und verhält sich beim Teilen vermutlich wie Safari.** Belegt ist nur, dass WKWebView `share` mit Dateien ab iOS 14 trägt (BCD-Eintrag `webview_ios`). Ob Chrome auf iOS die Chromium-Typliste zusätzlich anwendet, ist nicht belegt. Sicherheit: mittel.

**Teilen braucht eine Nutzergeste, und die Geste verfällt nach fünf Sekunden.** Die Spezifikation verlangt transiente Aktivierung und verbraucht sie beim Aufruf (W3C-Empfehlung vom 30.05.2023, https://www.w3.org/TR/web-share/). WebKit setzt die Dauer auf 5 Sekunden (`defaultTransientActivationDuration { 5_s }` in `LocalDOMWindow.cpp`, main, gelesen 15.12.2026, https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/LocalDOMWindow.cpp); ältere WebKit-Fassungen hatten 2 Sekunden. Chromium nutzt nach Sekundärangaben ebenfalls etwa 5 Sekunden (`kActivationLifespan`, nicht selbst im Quelltext gelesen, Sicherheit mittel; Hintergrund: https://developer.chrome.com/blog/user-activation). Folge: Dauert das Erzeugen von PDF oder Exportdatei zwischen Tipp und `share()` länger als die Frist, scheitert `share()` mit `NotAllowedError`. Sicherheit: hoch.

**In der installierten Web-App auf iOS ist kein eigener Fehler beim Teilen dokumentiert.** Eine Suche in der WebKit-Fehlerdatenbank ergab keinen Eintrag zu `navigator.share({ files })` im Home-Bildschirm-Modus. Mehrere Projekte nutzen das Teilen dort gerade als Ausweg für das kaputte Herunterladen (siehe Abschnitt 2). Sicherheit: mittel (Fehlen eines Belegs, kein Beleg für das Funktionieren).

## 2. Speichern per `<a download>` mit Blob-Adresse

**iOS Safari unterstützt das Attribut `download` seit iOS 13.** Sicherheit: hoch. Quelle: WebKit-Fehler 167341, RESOLVED FIXED, Kommentar vom 02.04.2020, https://bugs.webkit.org/show_bug.cgi?id=167341

**Die Datei landet im Download-Ordner, den der Nutzer in den Einstellungen festlegt: iCloud Drive, „Auf meinem iPhone“ oder ein anderer Ort.** Der Weg dorthin: Einstellungen › Apps › Safari › Downloads. Welcher Ort ab Werk gilt, nennt die Quelle nicht (nicht belegt). Sicherheit: hoch. Quelle: Apple-Benutzerhandbuch „Customize your Safari settings on iPhone“, https://support.apple.com/en-euro/guide/iphone/iphb3100d149/ios

**Chrome auf iOS speichert über „Speichern in … › Dateien“ in den Standard-Downloadort; die Downloads sind in Chrome unter „Mehr › Downloads“ zu finden.** Sicherheit: mittel (Google-Hilfe, ohne Datum). Quelle: https://support.google.com/chrome/answer/95759?hl=en&co=GENIE.Platform%3DiOS

**Chrome auf iOS benannte heruntergeladene Dateien früher „Document“, weil es die WKDownload-Schnittstelle noch nicht nutzte.** Das wurde 2021 im WebKit-Fehler 167341 (Kommentare 65 bis 69) erklärt, mit Verweis auf crbug.com/1252380. Ob das heute behoben ist, ist nicht belegt. Sicherheit: mittel. Quelle wie oben.

**WKWebView (Grundlage von Chrome auf iOS) konnte Blob-Adressen in Links mit `download` lange nicht laden; ein Nachtest unter iOS 17.3 Beta lief.** Der Fehler 216918 ist als „RESOLVED CONFIGURATION CHANGED“ geschlossen, ein Kommentar meldet den Fehler in Firefox auf iOS weiter. Sicherheit: mittel. Quelle: https://bugs.webkit.org/show_bug.cgi?id=216918

**In der installierten Web-App auf iOS führt ein Download in eine Sackgasse.** Fehler 290847 (gemeldet 01.04.2025 für iOS 18.4, bestätigt auch für iOS 16.7.10, Status NEW, interne Apple-Nummer rdar://148831174, keine Antwort von WebKit): Ein Download zeigt einen „Öffnen in …“-Bildschirm ohne Rückweg; die Web-App lässt sich nur durch Beenden und Neustart wieder bedienen. Der Bericht betrifft Server-Antworten mit `Content-Disposition: attachment`. Für Blob-Adressen mit `download` meldete schon 2019 (iOS-13-Beta) ein Kommentar in Fehler 167341 eine Zwischenseite mit Dateiname „unknown“ in Home-Bildschirm-Apps. In den WebKit-Versionshinweisen zu Safari 26.0 bis 26.5 fand sich kein Hinweis auf eine Behebung. Sicherheit: mittel (Fehlerbericht ohne Herstellerbestätigung, Blob-Fall nur alt belegt). Quellen: https://bugs.webkit.org/show_bug.cgi?id=290847, https://bugs.webkit.org/show_bug.cgi?id=167341, https://webkit.org/blog/17333/webkit-features-in-safari-26-0/, https://webkit.org/blog/17938/webkit-features-for-safari-26-5/

**Seit iOS 26 öffnet jede zum Home-Bildschirm hinzugefügte Seite standardmäßig als Web-App.** Wer den Installationshinweis befolgt, landet also in dem Modus, in dem das Herunterladen hakt. Sicherheit: hoch. Quelle: WebKit-Blog vom 15.09.2025, https://webkit.org/blog/17333/webkit-features-in-safari-26-0/

**Falle Dateiname und Typ auf iOS:** Safari 26.5 (Blog vom 11.05.2026) leitet die Endung eines Downloads nun aus dem `Content-Type` ab statt aus dem Pfad und behebt fehlende oder falsche Endungen. Ob das bei Blob-Adressen mit eigenem `download`-Namen und einem Typ wie `application/json` zu einer angehängten zweiten Endung führt (etwa `bericht.coachreport.json`), ist nicht belegt. Sicherheit: niedrig für die Folgerung. Quelle: https://webkit.org/blog/17938/webkit-features-for-safari-26-5/

**Ältere Falle in Safari 12/13:** Blob-Downloads schlugen fehl, wenn Pop-ups erlaubt waren; `target="_self"` am Link half. Ob das heute noch auftritt, ist nicht belegt. Sicherheit: niedrig. Quelle: https://bugs.webkit.org/show_bug.cgi?id=190351

**Chrome auf Android und Chrome/Edge unter Windows** speichern Blob-Downloads mit `download` regulär im Download-Ordner. Für diese Aussage wurde keine eigene Erstquelle gelesen; sie entspricht dem Standardverhalten des Attributs. Ob Chrome bei einer eigenen Endung eine Warnung zeigt, ist nicht belegt. Sicherheit: mittel.

## 3. Öffnen

**`accept` ist nur ein Hinweis an den Dateiauswahldialog, keine Prüfung; die App muss die gewählte Datei selbst prüfen.** Sicherheit: hoch. Quelle: MDN, Stand 14.10.2026, https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/accept

**iOS ignoriert Endungen im `accept`, die das System nicht kennt.** WebKit wandelt jede Angabe in einen Uniform Type Identifier um; eine unbekannte Endung wie `.coachreport` hat keinen. Fehler 279606 (gemeldet 12.09.2024, iOS 17, Status NEW, rdar://136310927): Mit `accept=".foo"` allein ist jede Datei wählbar, als fehle das Attribut. Ein Test unter iOS 18.4 (MDN-Issue 26043, 24.02.2025) zeigt dazu: Bei `accept=".pdf,.ext"` ist die PDF wählbar, die `.ext`-Datei aber ausgegraut. Ein MDN-Mitarbeiter schreibt dagegen, ohne bekannte Endung sei gar keine Datei wählbar; das Issue ist offen, ein PR (30647, September 2026) will iOS als „teilweise“ markieren. Sicherheit: mittel (übereinstimmend für den Mischfall, widersprüchlich für den Fall „nur eigene Endung“). Quellen: https://bugs.webkit.org/show_bug.cgi?id=279606, https://github.com/mdn/browser-compat-data/issues/26043

**Als Umweg wird auf iOS `application/octet-stream` zusätzlich ins `accept` geschrieben; dann sind alle Dateien wählbar, und die Datei kommt mit leerem `type` an.** Das berichten Fremdprojekte (getestet unter iOS 18.3 und 26.3), nicht Apple oder WebKit. Sicherheit: niedrig.

**`.json`, `.zip` und `.pdf` kennt iOS als Systemtypen, sie sollten im `accept` greifen.** Die Apple-Doku zu `UTType.json` ließ sich nicht maschinell lesen; nicht belegt, aber naheliegend.

**Chrome auf Android macht aus einer unbekannten Endung `application/octet-stream` und lässt dann alle Dateien wählen.** Im Quelltext: `ensureMimeType()` schlägt die Endung in Androids `MimeTypeMap` nach, bei `null` folgt der generische Typ; ist ein generischer Typ dabei, entfällt der Filter („just let user select all files“). Eine eigene Endung wird also nicht ausgegraut, filtert aber auch nicht. Sicherheit: hoch. Quelle: https://chromium.googlesource.com/chromium/src/+/main/ui/android/java/src/org/chromium/ui/base/SelectFileDialog.java

**Ziehen und Ablegen am PC:** Das Ziel muss `dragover` abbrechen, damit `drop` feuert; die Dateien kommen über `dataTransfer.items` und `getAsFile()`. Ohne `preventDefault()` auf `window` öffnet oder lädt der Browser eine daneben abgelegte Datei selbst, was die App verlassen kann. Sicherheit: hoch. Quelle: MDN, Stand 22.08.2026, https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/File_drag_and_drop

**File Handling API:** Chrome und Edge ab 102, nur Desktop-Betriebssysteme, nur für installierte Web-Apps. Im Manifest ordnet `file_handlers[].accept` einen MIME-Typ Endungen zu; eigene Typen und Endungen sind ausdrücklich vorgesehen (Beispiel `application/vnd.grafr.graph` mit `.grafr`), und die Doku rät, eine eigene Endung zu wählen statt `.json` zu beanspruchen. Die Dateien kommen über `launchQueue`. Beim ersten Öffnen fragt der Browser um Erlaubnis; nach dreimaligem Ignorieren sperrt er, und jede Änderung an `file_handlers` setzt die Erlaubnis zurück. Kein Android, kein iOS. Sicherheit: hoch (Seite ohne Datum). Quelle: https://developer.chrome.com/docs/capabilities/web-apis/file-handling

**File System Access API:** `showOpenFilePicker()` und `showSaveFilePicker()` gibt es in Chrome und Edge ab 86 am Desktop; `types` ordnet MIME-Typen Endungen zu, verlangt Nutzergeste und HTTPS. Die Unterstützung auf Android ist in der Doku vage, auf iOS nicht vorhanden (nicht belegt für Android). Für das Ziel „am PC öffnen“ bringt sie gegenüber `<input type="file">` vor allem das Zurückschreiben in dieselbe Datei. Sicherheit: mittel. Quellen: https://developer.chrome.com/docs/capabilities/web-apis/file-system-access (19.08.2024), https://developer.mozilla.org/en-US/docs/Web/API/Window/showOpenFilePicker

## 4. Folgerung für das Format aus Sicht der Browser

**JSON mit eingebetteten Bildern (`.json`, `application/json`).** Die Bilder stehen als Base64 darin, was die Datei um etwa ein Drittel vergrößert (Rechenwert, keine Quelle nötig).
- Teilen: hakt auf Chrome Android und Chrome/Edge Windows (nicht auf der Liste). Auf iOS ohne Filter.
- Speichern: hakt in der installierten Web-App auf iOS (Sackgasse); sonst gängig.
- Öffnen: `.json` ist überall ein bekannter Typ; auf iOS keine ausgegrauten Einträge zu erwarten (nicht belegt). Am PC per Ziehen und Ablegen problemlos.
- File Handling: möglich, die Chrome-Doku rät aber davon ab, `.json` zu beanspruchen.

**ZIP (`.zip`, `application/zip`).**
- Teilen: hakt auf Chrome Android und Windows wie JSON.
- Speichern: wie JSON.
- Öffnen: bekannter Typ, im Dateidialog wählbar. In der Dateien-App auf iOS entpackt ein Tipp auf das ZIP es in einen Ordner (Apple-Support, https://support.apple.com/en-us/102532); wer die Datei vor dem Weitergeben antippt, hat danach einen Ordner statt eines Reports. Lesen braucht eine ZIP-Bibliothek im Browser.

**Eigene Endung (z. B. `.coachreport`, MIME-Typ eigener Wahl).**
- Teilen: hakt auf Chrome Android und Windows (Endung nicht auf der Liste). Auf iOS geht es; iOS behandelt die Datei als generische Daten.
- Speichern: wie JSON; zusätzlich offen, ob iOS seit Safari 26.5 eine Endung aus dem MIME-Typ anhängt.
- Öffnen: auf iOS greift `accept=".coachreport"` nicht wie gedacht (siehe Abschnitt 3); verlässlich nur mit `application/octet-stream` als Zusatz oder ohne `accept` und eigener Prüfung nach der Wahl. Auf Android sind alle Dateien wählbar. Am PC unproblematisch.
- File Handling: hier spielt die eigene Endung ihren Vorteil aus (Doppelklick öffnet die installierte App unter Windows).

**Querschnitt:** Keine der drei Varianten lässt sich auf Chrome Android oder Windows teilen. Auf Android bleibt für den Export das Speichern; auf iOS in der installierten Web-App bleibt das Teilen. Der Inhalt einer Datei lässt sich vom Namen trennen: Ein Fremdprojekt teilt JSON als `*.json.txt` mit `text/plain`, was die Chromium-Liste passiert (Sicherheit niedrig, Quelle: GitHub-PR, nur als Wegweiser).

## 5. Das PDF in der installierten Web-App auf iOS

**Teilen ist der verlässlichere Weg.** `application/pdf` steht in Chromium auf der Liste, WebKit filtert ohnehin nicht, und für das Teilen in der Web-App ist kein Fehler dokumentiert. Das Herunterladen dagegen führt laut Fehler 290847 in eine Sackgasse, die nur ein Neustart der App löst (Stand der Quelle: April 2025, offen, ohne Behebung in den Safari-26.x-Hinweisen). Bedingung beim Teilen: Das PDF muss innerhalb von fünf Sekunden nach dem Tipp an `share()` übergeben sein, sonst lehnt der Browser ab. Sicherheit: mittel. Quellen wie in den Abschnitten 1 und 2.

## Am Gerät zu prüfen

1. **iPhone, installierte Web-App (iOS 26 oder 27):** Knopf, der ein Blob-PDF per `<a download>` herunterlädt. Prüfen: erscheint ein Dialog oder eine Vorschau, gibt es einen Rückweg in die App, wie heißt die Datei in „Dateien“?
2. **Dasselbe mit `navigator.share({ files: [pdf] })`:** Erscheint das Teilen-Menü mit „In Dateien sichern“, kehrt die App danach normal zurück?
3. **iPhone, Safari und Web-App:** `share()` mit einer Datei `test.coachreport` (Typ `application/octet-stream` und, zweiter Versuch, ein eigener `application/vnd.…`-Typ) sowie mit `test.json`. Prüfen: welche Ziele bietet das Menü, wie heißt die gesicherte Datei?
4. **iPhone, Safari:** `<a download="test.coachreport">` mit Blob vom Typ `application/json`. Prüfen in „Dateien“: hängt iOS `.json` an?
5. **iPhone, Safari und Chrome:** `<input type="file">` mit (a) `accept=".coachreport"`, (b) `accept=".coachreport,.json"`, (c) `accept=".coachreport,application/octet-stream"`, (d) ohne `accept`. Prüfen: welche Einträge sind in „Dateien“ ausgegraut, welchen `file.type` liefert die App?
6. **Chrome auf iOS:** Download per `<a download>` mit Blob. Prüfen: richtiger Dateiname oder „Document“, wo liegt die Datei?
7. **Chrome auf Android:** `share()` mit `test.json` und mit `test.coachreport`. Erwartet: `canShare` liefert `true`, `share()` wirft `NotAllowedError`. Dazu `<a download>` für beide Dateien: Warnung, Ablageort, Dateiname.
8. **Chrome auf Android:** Laufzeit von jsPDF für einen vollen Report messen (Tipp bis fertiges Blob) und gegen die Frist von fünf Sekunden halten; dasselbe auf einem älteren iPhone.
9. **Dateien-App auf iOS:** ZIP mit der Endung `.zip` antippen (entpackt es?) und dieselbe Datei mit eigener Endung (bleibt sie heil?).
10. **Windows, Chrome und Edge:** installierte App mit `file_handlers` für die eigene Endung; Doppelklick auf die Datei, Erlaubnisdialog, Ankunft in `launchQueue`.

## Nicht belegt

- Ob Chrome auf iOS beim Teilen zusätzlich Chromiums Typliste anwendet oder ganz WebKit folgt.
- Ob der Fehler 290847 auch Blob-Downloads mit `download` in iOS 26 oder 27 betrifft (nur ein Kommentar von 2019 zum Blob-Fall).
- Der Standard-Ablageort für Safari-Downloads ab Werk.
- Ob Chrome auf iOS den Dateinamen inzwischen richtig setzt.
- Ob iOS `.json` ohne Umweg im `accept` filtert (Apple-Doku zu `UTType.json` nicht lesbar).
- Ob Chrome Android und Windows bei einer eigenen Endung oder bei JSON eine Download-Warnung zeigen.
- Die Unterstützung der File System Access API auf Android.

## Was das für die Entscheidung heißt

Die fünf Umfelder lassen sich nicht über einen gemeinsamen Weg bedienen. Teilen trägt auf iOS, auch in der installierten Web-App, aber auf Chrome Android und am PC nur für PDF, Bilder, Text, Audio und Video, nicht für JSON, ZIP oder eine eigene Endung. Speichern trägt auf Android und am PC, in der installierten Web-App auf iOS dagegen nach den vorliegenden Belegen nicht. Wer die Export-Taste plant, muss also je Umfeld einen anderen Weg vorsehen und die Wahl nicht allein auf `canShare` stützen, weil Chromium dort keine Typen prüft.

Beim Format verschiebt sich die Abwägung vor allem beim Öffnen auf iOS und bei der Bequemlichkeit am PC: JSON und ZIP sind bekannte Typen und werden im Dateidialog auf iOS nicht ausgegraut, eine eigene Endung braucht dort einen Umweg im `accept`, bringt aber am PC mit File Handling das Öffnen per Doppelklick. ZIP trägt das zusätzliche Risiko, dass iOS es beim Antippen entpackt. Ob eine Tarnung als zugelassener Typ (etwa `.txt`) für das Teilen auf Android in Frage kommt, ist eine Abwägung zwischen Reichweite und Verständlichkeit für die Nutzer.

Für das PDF spricht in der installierten Web-App auf iOS alles für Teilen, sofern das PDF bei Tipp schon fertig oder binnen fünf Sekunden erzeugt ist. Mehrere Kernaussagen hängen an Fehlerberichten ohne Herstellerantwort; die Liste „Am Gerät zu prüfen“ entscheidet, ob sie unter iOS 26 und 27 noch gelten.
