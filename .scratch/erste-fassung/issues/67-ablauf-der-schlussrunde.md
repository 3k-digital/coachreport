# Wie läuft die Schlussrunde der Gerätetests ab?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

`21-mindestfassungen.md` legt fest, welche Geräte das Erfolgskriterium prüfen: Android und Windows laufend, iPhone und Mac in einer Schlussrunde mit geliehenen Geräten. Die Gerätetests 22, 23, 26 und 47 sind am Android-Handy weitgehend gefahren und haben je eine Liste „Offen“. `32-geraetetest-ios.md` und `56-ios-simulator-pruefen.md` warten auf iPhone und Mac. Offen ist, wie die Schlussrunde abläuft.

- **Was sie prüft:** die fertige App gegen das Erfolgskriterium (Report mit Video, Standbildern und PDF, offline, Export am Handy und Import am PC), die Probeseite gegen die offenen Annahmen, oder beides? In welcher Reihenfolge, wenn die Testinstanz nur eines von beiden zeigen kann (`50-vorschau-adressen.md`)?
- **Wann:** einmal kurz vor der Veröffentlichung, oder zweimal, zuerst mit der Probeseite vor der Umsetzung und dann mit der App? Die Leihgeräte gibt es nur für kurze Zeit.
- **Geräte:** Welche genau (iPhone mit iOS 17 oder 18 und eines mit iOS 26, Mac, Windows-PC mit Chrome und Edge, ein zweites Android-Gerät), und wer bedient sie?
- **Die Liste der Handgriffe:** Sie entsteht aus den Listen „Offen“ und den Prüfpunkten der Tickets 22, 23, 26, 32, 47 und 56 und aus dem Erfolgskriterium. Wie wird sie zu einem Blatt, das man am Gerät von oben nach unten abarbeitet, mit Feld für das Ergebnis?
- **Echte Dateien:** Die Tests brauchen Kameradateien (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam) und ein Video von rund 500 MB. Woher kommen sie, ohne dass Videos mit Personen ins Repo geraten?
- **Was bei einem abweichenden Befund passiert:** Welche Befunde halten die Veröffentlichung auf, welche werden als bekannte Grenze notiert? Wer entscheidet das, und wie kommt der Befund zurück in das betroffene Ticket?
- **Was vorab ohne Leihgerät geht:** die Windows-Punkte an diesem PC, der iOS-Simulator, sobald ein Mac da ist.

Die Antwort legt Zeitpunkt, Geräte und den Aufbau des Prüfblatts fest. Das Prüfblatt selbst entsteht danach aus den Tickets.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in zwei Runden.

**Ausgangslage, nachgeschlagen:** `21-mindestfassungen.md` verlangt, das Erfolgskriterium vor jeder Veröffentlichung auf Android und Windows durchzuspielen, iPhone und Mac in einer Schlussrunde. `50-vorschau-adressen.md` regelt den Wechsel auf der Testinstanz zwischen Probeseite und App. Die offenen Punkte der Geräte-Tickets zerfallen in drei Arten: solche, die nur die Probeseite braucht (iPhone, Mac, Windows, echte Kameradateien, 500 MB), solche, die erst die App zeigen kann (beide Instanzen nebeneinander, Tastatur und Zeitleiste aus `18-handy-oberflaeche.md`, der Hinweis beim quer gehaltenen Handy), und Handgriffe, die etwas verschicken.

### Zwei Runden

- **Runde A, Annahmen:** mit der Probeseite auf der Testinstanz, als erster Schritt der Umsetzung, bevor Speicher- und Videoschicht gebaut werden. Sie prüft, was das Speichermodell kippen könnte: OPFS mit 500 MB auf dem iPhone, Abspielen aus OPFS, Erkennen der installierten Web-App, Teilen und Dateiwähler.
- **Runde B, Erfolgskriterium:** mit der fertigen App, erst auf der Testinstanz, dann kurz auf der echten Instanz, vor der ersten Veröffentlichung.
- Der Spec wartet auf keine der beiden.
- Preis: Die Leihgeräte braucht es zweimal. Dafür kostet ein Fund in Runde A eine Entscheidung und nicht die halbe Umsetzung.

### Geräte

- Ein iPhone mit iOS 26 oder neuer, mit Safari und Chrome.
- Ein Mac mit Safari, dazu der iOS-Simulator aus `56-ios-simulator-pruefen.md`, wenn Xcode darauf ist.
- Der Windows-PC mit Chrome und Edge.
- Das Android-Handy mit Chrome, einmal mit Samsung Internet.
- Ein zweites iPhone mit iOS 17 oder 18 gibt es nicht. iOS 17 und 18 stehen im README als „sollte laufen“.
- Kilian bedient die Geräte. Vorbereitet und ausgelesen wird, wo es geht, per Kabel.

### Was vor welchem Release geprüft wird

Das ändert die Stufe „geprüft“ aus `21-mindestfassungen.md` für iPhone und Mac, weil sich die volle Prüfung dort nicht vor jedem Release durchhalten lässt.

- **Vor jedem Release:** das dauerhafte Prüfblatt auf Android und Windows.
- **Vor der ersten Veröffentlichung:** einmal die volle Runde B auf Leih-iPhone und Mac.
- **Danach auf iOS:** ein Durchklicken durch Freunde und Kollegen auf der Testinstanz, aber nur, wenn das Release Speicher, Video, Installation, Teilen oder die Formatnummer anfasst. Andere Releases gehen ohne iOS-Prüfung hinaus.
- Das README sagt: „Vor jeder Veröffentlichung geprüft: Android und Windows. iPhone und Mac: vollständig geprüft mit Version 1.0.0, seither in Stichproben.“

### Prüfblätter

- **Form:** Markdown, in der Reihenfolge der Handgriffe am Gerät statt nach Tickets. Jede Zeile hat vier Spalten: Handgriff, erwartetes Ergebnis, Ergebnis (passt, weicht ab, nicht geprüft), Ticket. Die Ticketnummer führt den Befund zurück.
- **Runde A:** ein Blatt je Gerät, einmalig, unter `.scratch/erste-fassung/`. Es entsteht aus den Listen „Offen“ und den Prüfpunkten der Tickets 22, 23, 26, 32, 47 und 56.
- **Dauerhaftes Prüfblatt:** `docs/pruefblatt.md` im Repo. Es entsteht für Runde B aus dem Erfolgskriterium und den Punkten, die erst die App zeigen kann, und ist danach die Liste vor jedem Release.
- **Kurzes Blatt für iOS:** `docs/pruefblatt-kurz.md`, in zehn Minuten durch und ohne Erklärung verständlich: installieren, Report mit eigenem Video anlegen, ein Merkmal bewerten, ein Standbild übernehmen, PDF teilen, Flugmodus an und App neu öffnen, Report-Datei teilen. Jeder Schritt hat nur „ging“ oder „ging nicht, und zwar …“.
- **Rückweg beim Durchklicken:** Kilian schickt den Link zur Testinstanz mit dem kurzen Blatt als Text, die Antwort kommt auf demselben Weg zurück. Die Testinstanz bleibt ohne Feedback-Knopf. Im Vermerk zum Release stehen Gerät, iOS-Version und Ergebnis, ohne Namen.

### Echte Dateien

- Kilian nimmt sie in der Runde selbst auf, ohne Personen im Bild: mit dem Leih-iPhone je Kameraeinstellung ein kurzer Clip (H.264, HEVC, HDR, 4K60, einmal hochkant), mit dem Android-Handy HEVC, dazu eine lange 4K-Aufnahme für die 500 MB.
- Eine Actioncam nur, wenn eine zur Hand ist, sonst `skipped`.
- Die Dateien liegen in einem gitignorierten Ordner. Ins Repo kommt nur die Liste mit Gerät, Einstellung, Codec und Größe.

### Abweichende Befunde

Zwei Klassen, Kilian entscheidet die Einordnung:

- **Hält die Veröffentlichung auf:** Das Erfolgskriterium scheitert auf einem geprüften Gerät, oder es gehen Daten verloren.
- **Bekannte Grenze:** alles andere, etwa auf geduldeten Browsern oder mit Ausweg. Sie kommt ins README.

Der Befund steht im Prüfblatt und als Kommentar im Geräte-Ticket. Kippt er eine Annahme, wird das Entscheidungsticket wieder aufgemacht, wie dort vermerkt. Wirft er eine neue Frage auf, wird sie ein eigenes Ticket.

### Wann die Geräte-Tickets schließen

Die Tickets 22, 23, 26, 32, 47 und 56 schließen nach Runde A. Punkte, die erst die App zeigen kann, wandern als Zeilen ins dauerhafte Prüfblatt und stehen dann nicht mehr als „Offen“ in den Tickets.

### Vorab ohne Leihgerät

Reihenfolge: nach diesem Ticket die Windows- und adb-Punkte, dann der Spec. Sie brauchen nur die Probeseite und sperren nichts.

- **Windows an diesem PC**, Chrome und Edge: OPFS, Video, Dateien, Favicon in 16 px.
- **Android-Handy per adb:** die App wirklich schließen und neu öffnen, sie während des Schreibens beenden, mehrere Downloads nacheinander. Testdateien liegen in einem eigenen Ordner `Download/coachreport-test/`, der Dateiwähler wählt nur von dort, Bildschirmfotos zeigen nur die Probeseite und diesen Ordner.
- **Bei Kilian bleiben:** entsperren, Berechtigungsdialoge, eine Aufnahme mit der Kamera ohne Personen (die Datei wird danach per adb geholt) und das Absenden über Mail, WhatsApp und Signal, weil es etwas an Dritte verschickt. Die Ankunft am PC wird bytegenau verglichen.

### Folgen für andere Tickets

- `21-mindestfassungen.md`: „Geprüft“ heißt für iPhone und Mac nicht mehr „vor jeder Veröffentlichung“, sondern „vollständig mit Version 1.0.0, seither in Stichproben“. Die ältere Antwort bleibt stehen, der Spec übernimmt diese Fassung.
- `65-readme-und-hinweise.md`: Die Zeile zu unterstützten Browsern im Abschnitt „Entwickeln“ nennt die drei Angaben getrennt: geprüft vor jeder Veröffentlichung, vollständig geprüft mit 1.0.0, sollte laufen.
- Der Spec bekommt `docs/pruefblatt.md` und `docs/pruefblatt-kurz.md` als Teil des Lieferumfangs und Runde A als ersten Schritt der Umsetzung.

Neue Tickets sind keine entstanden.
