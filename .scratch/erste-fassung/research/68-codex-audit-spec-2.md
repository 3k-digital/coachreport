# Zweites Audit des Spec-Entwurfs durch Codex

Unabhängige, rein lesende Prüfung der zweiten Fassung des Specs `docs/superpowers/specs/2026-12-16-erste-fassung.md` im Stand des Commits `0891203`, am 2026-12-16 mit der Codex-CLI 0.178.0. Auftrag war der Abgleich gegen die Karte, alle Tickets, `GLOSSARY.md` und das ADR, dazu der Stand jedes Befunds aus dem ersten Audit (`68-codex-audit-spec.md`) und die Frage, ob die Tickets 70 bis 73 vollständig eingearbeitet sind. Der Bericht steht unten unverändert. Die Zeilenangaben gelten für den genannten Stand, nicht für spätere Fassungen des Specs. Die Kennungen H1 bis G3 zählen in diesem Bericht neu und sind nicht die des ersten Audits.

Die Befunde sind Prüfhinweise, keine Entscheidungen. Die Session hat die hohen Befunde gegen den Spec gegengelesen: H1, H2, H3 und H6 treffen zu, H4 trifft rechnerisch zu und betrifft nur eigene Kataloge ab etwa 32 Merkmalen, H5 trifft in Teilen zu (Zeilen 425 und 433), die übrigen Unterpunkte sind nicht einzeln nachgeprüft. Was aus den Befunden folgt:

- H1: `../issues/74-standbild-zeit-nach-videowechsel.md`
- H2, H3, H5: `../issues/75-kopierabschluss-aufraeumen-kennungen.md`
- H4: `../issues/76-groesse-der-report-datei.md`
- H6: `../issues/77-merkmal-hoeher-als-eine-seite.md`
- M1, M6, M7, M9: treffen zu und brauchen keine neue Entscheidung; sie sind in der dritten Fassung des Specs nachzutragen.
- M3, M10: in der Schärfe überzogen (Zeile 217 trennt erstes Laden und Ersetzen schon, Zeile 197 nennt die fehlende Disziplinfassung). Offen bleiben die drei Zusatzfälle zum vollen Speicher aus M3 und ein klarstellender Satz zu M10, beides für die dritte Fassung.
- M8: wiederholt M12 des ersten Audits. `../issues/67-ablauf-der-schlussrunde.md` hat entschieden, dass die Prüfblätter erst nach dem Spec aus den Tickets entstehen.
- M2, M4, M5, G1 bis G3, R1 bis R4: beim Ablegen des Berichts noch nicht gegengelesen.

Nachtrag vom selben Tag, nach dem dritten Entwurf des Specs: M2 steht in `../issues/78-anfangszustand-eines-reports.md`, die Zusatzfälle aus M3 in `../issues/79-voller-speicher-zusatzfaelle.md`, M5 und R2 in `../issues/80-uebergaenge-beim-aktualisieren.md`, der Rest von M1 mit M4, R1 und dem Leerzustand aus M10 in `../issues/81-format-1-restliche-luecken.md`, R3 und R4 in `../issues/82-offline-und-bereich-des-aufraeumens.md`. G1 und G3 sind im Spec nachgetragen, G2 bleibt bei `../issues/69-design-md-schreiben.md`.

---

# Zweitaudit der Spec „Coachreport, erste Fassung“

**Stand:** `master`, Commit `0891203`, sauberer Arbeitsbaum.  
**Prüfumfang:** Spec, Karte, alle 52 Tickets, Glossar, ADR 0001 und Erstaudit zu `bb723a1`.

Die zweite Fassung behebt wesentliche Probleme des ersten Entwurfs. Insbesondere das neue Speichermodell, die Regeln zur Rangfolge und das Zurückrollen sind deutlich präziser. Beim Zusammenspiel dieser Entscheidungen entstehen allerdings neue Widersprüche.

**Ergebnis: 6 hohe, 10 mittlere und 3 geringe bestätigte Befunde.** Hinzu kommen vier Restrisiken.

Alle Zeilenangaben ohne abweichende Pfadangabe beziehen sich auf [2026-12-16-erste-fassung.md](docs/superpowers/specs/2026-12-16-erste-fassung.md).

# 1. Bestätigte Befunde

## Hohe Schwere

### H1 – Ein gültiger Report kann nach einem Videowechsel eine ungültige Report-Datei erzeugen

**Zeilen 133, 216–226, 241, 421–422, 431, 487 · Tickets 70, 71, 72**

Die App behält Standbilder beim Entfernen und Ersetzen eines Videos. Format 1 verlangt gleichzeitig, dass deren Zeitpunkt höchstens eine halbe Sekunde hinter der Dauer des Videos liegt.

Ein vollständig zulässiger Ablauf:

1. Ein Video dauert 60 Sekunden.
2. Der Coach übernimmt ein Standbild bei Sekunde 45.
3. Er ersetzt das Video durch eines mit 20 Sekunden Dauer.
4. Das Standbild bleibt ausdrücklich erhalten.
5. Die App exportiert den Report.
6. Dieselbe App muss die Datei wegen `45 > 20,5` abweisen.

Dasselbe Problem entsteht beim Ersetzen durch eine Report-Datei mit abweichender Videodauer und nach einer gescheiterten Videokopie, während der bereits Standbilder übernommen wurden.

Auch der Sprung zum Standbild aus Zeile 241 ist danach nicht mehr definiert.

**Empfehlung:** Den Zeitpunkt eines Standbilds auf sein Ursprungsvideo beziehen oder seine Gültigkeit unabhängig von der aktuellen Videodauer definieren. Das Verhalten beim Springen und die Prüfung beim Import entsprechend festlegen. Einen Export-Import-Test nach Videowechsel verlangen.

---

### H2 – Die Hintergrundkopie kann mit einer späteren Änderung desselben Reports konkurrieren

**Zeilen 135–136, 157–168, 216–224, 429–434 · Ticket 70**

Jede Änderung benötigt die Reportsperre. Diese wird beim Wechsel zur Übersicht freigegeben. Die Videokopie läuft mit einer eigenen Sperre weiter.

Damit kann folgender Zustand entstehen:

1. Fenster A startet eine Videokopie und geht zur Übersicht.
2. Fenster B erhält die Reportsperre.
3. B ersetzt den Report durch eine Datei oder öffnet ihn und löscht ihn.
4. A beendet die Kopie und will den Videoverweis speichern.

Die Spec regelt weder die endgültige Übernahme durch A noch den Konflikt mit einer zwischenzeitlichen Ersetzung oder Löschung. Ausdrücklich abgewiesen wird lediglich „Video entfernen“ aus einem anderen Fenster.

Ein spätes Schreiben könnte einen gelöschten Report wiederherstellen, einen ersetzten Report mit dem falschen Video verbinden oder neuere Eingaben überschreiben.

**Empfehlung:** Für den Abschluss der Kopie festlegen, unter welcher Sperre und gegen welchen aktuellen Reportzustand der Verweis übernommen wird. Löschung, Import, zweite Videokopie und zwischenzeitliche Bearbeitung ausdrücklich einschließen.

---

### H3 – Das Aufräumen kann eine inzwischen gültige Videodatei löschen

**Zeilen 84, 166, 172–178 · Ticket 70**

Die Bereinigung ermittelt zunächst mögliche Reste und fordert anschließend deren Kopiersperre an. Der erfolgreiche Erwerb wird als Beweis betrachtet, dass die Datei verwaist ist.

Das reicht nicht aus:

1. Die Bereinigung erkennt Datei B als unverknüpft.
2. Die Kopie von B wird abgeschlossen.
3. Der Report verweist jetzt auf B.
4. Die Kopiersperre wird freigegeben.
5. Die Bereinigung erhält die Sperre und löscht B anhand ihres früheren Befunds.

Dasselbe Zeitfenster besteht beim erneuten Löschversuch nach `NoModificationAllowedError`.

Für das Entfernen eines vermeintlich verwaisten Verweises in Zeile 177 fehlt ebenfalls die erneute Prüfung unter der Reportsperre.

**Empfehlung:** Vor jedem Löschversuch unter der zuständigen Sperre den aktuellen Verweis erneut lesen. Einen fehlenden Verweis nur ändern, wenn er noch exakt dem geprüften Zustand entspricht.

---

### H4 – Die zulässigen Höchstwerte überschreiten die maximale Dateigröße erheblich

**Zeilen 62, 109, 238, 404, 421, 486–489 · Tickets 08, 10, 72**

Die Grenzen ergeben zusammen:

- 60 Merkmale
- 2 Standbilder je Merkmal
- 300 KB je Standbild
- 120 Standbilder mit zusammen 36 MB JPEG-Daten
- rund 48 MB nach Base64-Kodierung, zuzüglich des übrigen JSON

Erlaubt sind 25 MB.

Bereits 63 Standbilder mit 300 KB überschreiten nach Base64-Kodierung die Grenze von 25 MB bei dezimaler Berechnung. Verborgene Standbilder verschärfen das Problem.

Ein zulässiger Report eines eigenen Katalogs kann deshalb die zugesicherte Weitergabe verlieren. Die Rechnung mit 34 Standbildern gilt ausschließlich für den mitgelieferten Katalog.

**Empfehlung:** Eine verbindliche Gesamtgrößenregel festlegen, die auch für eigene Kataloge gilt. Dabei ausdrücklich entscheiden, wie die App die Weitergabe sämtlicher bereits gespeicherter Standbilder gewährleistet. Keine stillen Auslassungen.

---

### H5 – Der Import ist bei Kennungskollisionen und konkurrierenden Importen nicht verlustsicher

**Zeilen 85, 420–425, 429–434, 466, 485–493 · Tickets 10, 70, 72**

Kennungen aus fremden Dateien werden übernommen. Folgende Fälle bleiben offen:

- Zwei Fenster importieren gleichzeitig dieselbe bisher unbekannte Report-Kennung. Ticket 70 verlangt dafür ausdrücklich keine Sperre.
- Die Datei enthält zweimal dieselbe Standbild-Kennung.
- Ein fremdes Standbild hat dieselbe Kennung wie ein bereits lokal gespeichertes Standbild eines anderen Reports.
- Eine Kopie erhält eine neue Report-Kennung, ihre Standbilder behalten möglicherweise die bisherigen Kennungen.
- Ein Report wird während des geöffneten Ersetzen-Dialogs gelöscht und mit derselben Kennung neu importiert.

Die Prüfung ausschließlich anhand von `geaendert` erkennt nicht jede Ersetzung. Ein Import übernimmt diesen fremden Zeitwert ausdrücklich unverändert.

Der Anspruch „ganz oder gar nicht“ verlangt außerdem eine gemeinsame Transaktion für Report, neue Standbilder und die Entfernung alter Standbilder. Die Spec beschreibt diese Grenze nicht.

**Empfehlung:** Eindeutigkeit und Gültigkeitsbereich aller Kennungen bestimmen. Unbekannte Report-Kennungen atomar anlegen, Kollisionen erneut entscheiden lassen und das vollständige Ersetzen einschließlich Standbildern als gemeinsame Transaktion festlegen. Die Änderungszeit allein genügt nicht als Konfliktnachweis.

---

### H6 – Die PDF-Regeln sind für zulässige Eingaben mathematisch nicht erfüllbar

**Zeilen 62, 121, 366–370, 381, 488, 836 · Tickets 20, 72**

Die Schätzung von 150 mm berücksichtigt gewöhnlichen Fließtext und übliche Bildformate. Die tatsächlichen Eingabegrenzen erlauben wesentlich höhere Inhalte.

Zwei Gegenbeispiele:

- Ein Hinweis mit 150 einzelnen Zeilen bleibt deutlich unter 600 Zeichen. Schon bei 10,5 pt ohne zusätzlichen Zeilenabstand benötigt er rund 556 mm.
- Ein gültiges JPEG mit 96 × 960 Pixeln wäre bei der festgelegten Breite von 40 mm bereits 400 mm hoch.

Beide überschreiten die Höhe eines A4-Blatts. Trotzdem darf ein Merkmal niemals geteilt werden und das PDF soll sich immer erstellen lassen.

Ein Test mit dem längsten zulässigen Merkmal deckt diese Fälle nicht automatisch ab.

**Empfehlung:** Die zulässige Zahl von Zeilen, die maximale Bildhöhe und das Verhalten bei tatsächlich zu hohen Merkmalsblöcken verbindlich festlegen. Grenztests mit vielen Zeilenumbrüchen, ungewöhnlichen Seitenverhältnissen und langen untrennbaren Zeichenfolgen ergänzen.

## Mittlere Schwere

### M1 – Format 1 ist noch nicht vollständig und eindeutig beschrieben

**Zeilen 53–62, 403–406, 448–493 · Ticket 72, ADR 0001**

Die Feldtabelle beseitigt einen großen Teil des früheren Problems. Für interoperable Dateien fehlen weiterhin verbindliche Regeln.

- Ticket 72 verlangt UTF-8 **ohne BOM**. Die Spec nennt nur UTF-8.
- Die genaue Verschachtelung der Disziplinfassungen unter dynamischen Schlüsseln bleibt sprachlich beschrieben.
- Doppelte Disziplinschlüssel und Kollisionen mit `id` oder `gruppe` sind nicht ausgeschlossen.
- Für `groesse`, `dauer` und mehrere numerische Felder fehlen vollständige Wertebereiche und teilweise die Ganzzahligkeit.
- Für `app`, `info`, Disziplinnamen und Lizenznamen fehlen Längengrenzen.
- Es fehlt eine einheitliche Definition von Zeichen, KB und MB.
- Das Verhalten bei doppelten JSON-Schlüsseln ist offen.
- Ticket 72 verlangt eine gemeinsame Prüffunktion für Eingabe, Import und Beispieldatei. Zeile 198 beschränkt diese Gemeinsamkeit auf die fachlichen Zustandsregeln.

Außerdem verlangt Zeile 406 alle Felder aus 4.2, während die Feldtabelle den lokalen OPFS-Verweis zu Recht auslässt.

**Empfehlung:** Den Formatvertrag vollständig festlegen, inklusive einer normativen Beispieldatei für die dynamische Struktur. Lokale Felder ausdrücklich vom Austauschformat ausnehmen und die gemeinsame Prüfung aus Ticket 72 übernehmen.

---

### M2 – Der erste Report besitzt keinen definierten speicherbaren Anfangszustand

**Zeilen 95–100, 125–126, 195, 252, 266–269, 320, 448, 469–473 · Tickets 09, 64, 71, 72**

Beim ersten Report muss der Nutzer die Disziplin wählen. „Neuer Report“ und das Ablegen eines Videos erzeugen jedoch unmittelbar einen Report. Jede Änderung soll sofort gespeichert werden.

Format 1 verlangt bereits einen gültigen Disziplinschlüssel und ein Datum. Ein nicht gewählter Zustand ist nicht vorgesehen.

Unklar bleiben außerdem die anfängliche Merkmalsauswahl sowie das Verhalten, wenn der Nutzer vor der Disziplinwahl zurückgeht oder die App schließt.

**Empfehlung:** Zeitpunkt der Report-Erzeugung, Anfangswerte und den Umgang mit einem abgebrochenen ersten Anlegen festlegen. Dasselbe Verhalten für den Video-Drop definieren.

---

### M3 – Die Regeln für einen vollen Speicher widersprechen der Ersetzungsregel

**Zeilen 140–145, 184–185, 217, 223–224, 442 · Tickets 09, 18, 70**

Zeile 142 verlangt bei einem nicht passenden Video einen Report ohne Video. Zeile 224 verlangt beim Ersetzen ausdrücklich die Rückkehr zum alten Video.

Zusätzlich fehlen Regeln für folgende Fälle:

- Die OPFS-Datei wurde vollständig geschrieben, das anschließende Speichern des Verweises scheitert.
- Der Report benötigt zum Entfernen des Videoverweises selbst einen Schreibvorgang in der vollen IndexedDB.
- Eine Eingabe wurde nach der Speicherwarnung geändert, anschließend wird Platz freigegeben.

Es ist nicht bestimmt, welche ungespeicherten Eingaben erneut gespeichert werden oder wann der Warnstreifen verschwindet.

**Empfehlung:** Erstmalige Übernahme und Ersetzen in 4.5 getrennt behandeln. Den Fehler beim abschließenden Datenbankschreiben und die Wiederaufnahme nach dem Freigeben von Speicher verbindlich regeln.

---

### M4 – Das Anheben alter Dateien kann unbekannte Felder weiterhin unbemerkt akzeptieren

**Zeilen 421–424, 552–558, 582–585 · Ticket 66**

Unbekannte Felder sollen beim Anheben weitergereicht und erst danach vom aktuellen Prüfer erkannt werden.

Das funktioniert nicht bei einer Namenskollision:

1. Format 1 kennt das Feld `zusatz` nicht.
2. Eine fremde Datei mit Formatnummer 1 enthält es trotzdem.
3. Format 2 führt ein gültiges Feld `zusatz` ein.
4. Der Anhebe-Schritt übernimmt oder überschreibt das vorhandene Feld.
5. Der aktuelle Prüfer erkennt die ursprüngliche Abweichung nicht mehr.

Damit ist die Zusage in Zeile 584 falsch. Das Problem betrifft ebenso neue verschachtelte Felder.

**Empfehlung:** Für jeden Anhebe-Schritt festlegen, wie bereits vorhandene, erst im Zielformat zulässige Felder erkannt werden. Die Herkunft unbekannter Felder muss bis zur Ablehnung nachvollziehbar bleiben.

---

### M5 – Das Aktualisieren und Zurückrollen lässt mehrere Übergänge offen

**Zeilen 532–537, 565–576, 593, 648–659, 730–735 · Ticket 73**

Die Entscheidung zum Zurückrollen selbst ist konsistent. Die Ausführung bei laufenden Fenstern bleibt teilweise unbestimmt.

- Die Meldung „In einem anderen Fenster läuft eine neuere Version“ passt weder zum selbst ausgelösten Update noch zum Zurückrollen.
- Ein Update ohne Schemaänderung erzeugt kein erforderliches Datenbankereignis, an dem das neue Fenster auf die alten Fenster warten könnte. Die Spec verlangt trotzdem das Weichen aller Fenster.
- Beim Weichen ist nur das Schließen der Datenbank ausdrücklich geregelt. Die Reportsperre kann im weiterhin geöffneten Fenster bestehen bleiben.
- Die Testinstanz darf beliebige committete Stände mit derselben App-Version ausliefern. Ein Cache „je Version“ ist dafür ohne eindeutige Build-Identität mehrdeutig.
- Ein separater Cache verhindert für sich genommen keine Mischung zweier erfolgreich geladener Versionsstände beim Wechsel von `current`.

**Empfehlung:** Die Identität eines ausgelieferten Builds und die Übergänge für auslösendes Fenster, weitere Fenster und Rückwechsel festlegen. Das Weichen muss auch die Freigabe sämtlicher Sperren und die Behandlung noch laufender Vorgänge umfassen.

---

### M6 – Das iPhone erhält trotz möglicher Sackgasse weiterhin einen Download-Ausweg

**Zeilen 389–393, 863 · Tickets 03, 24, 72**

Zeile 392 macht „Stattdessen speichern“ auf dem iPhone vom Ergebnis der Runde A abhängig. Zeile 393 bietet bei anderen Fehlern uneingeschränkt „Speichern“ an. Zeile 390 verlangt ebenfalls das Speichern, wenn Teilen fehlt.

Ticket 72 schließt diesen Ausweg auf dem iPhone aus, wenn die Web-App danach in der bekannten Sackgasse endet. Dort soll nur ein erneuter Versuch bleiben.

**Empfehlung:** Die iPhone-Bedingung auf sämtliche Download-Auswege anwenden. Abbruch, fehlendes Teilenziel, fehlende API und sonstige Fehler getrennt beschreiben.

---

### M7 – Die Datenschutzbeschreibung widerspricht dem tatsächlichen Feedback-Inhalt

**Zeilen 29, 618–622, 644 · Tickets 13, 14, Karte**

Der Rahmen verspricht, dass über den Feedback-Knopf nur das Getippte nach außen geht.

Abschnitt 11.2 übermittelt zusätzlich App-Version, Seitenmuster, `source` und Honeypot. Das entspricht der späteren Entscheidung aus Ticket 13.

Die Aussagen zur Report-Kennung und zum Referrer sind inzwischen konsistent. Der pauschale Satz im Rahmen bleibt falsch.

**Empfehlung:** Den Rahmen an die tatsächlich beschlossenen Feedback-Felder angleichen. Nutzerinitiierte Dateiweitergabe, externe Links und automatisch übermittelte Feedback-Metadaten sauber unterscheiden.

---

### M8 – Die Geräteprüfung ist weiterhin nicht eigenständig aus der Spec ableitbar

**Zeilen 5, 795–806, 857–871 · Tickets 22, 23, 26, 31, 32, 47, 56, 61, 67, 68**

Zeile 806 erklärt ausdrücklich, dass die Prüfpunkte aus den Tickets zu entnehmen sind. Damit widerspricht sie der Anforderung aus Ticket 68, wonach der Umsetzungsplan ohne erneute Ticketlektüre entstehen können muss.

Unter anderem fehlen weiterhin:

- die genaue Prüfung der Speichertrennung verschiedener iOS-Installationswege,
- der bytegenaue Vergleich nach Versand über Mail, WhatsApp und Signal,
- die manuelle Prüfung der Download-Dialoge am PC,
- die Abgrenzung zwischen Simulatorbefunden und echten Gerätebefunden,
- die Statusleiste und das Startbild auf Android,
- die nur bei Verfügbarkeit vorgesehene Actioncam,
- der konkrete Rückweg der späteren iOS-Stichproben über die Testinstanz.

Die Reihenfolge der Runden, die Prüfblätter und das Übertragen offener Punkte sind inzwischen übernommen.

**Empfehlung:** Die entscheidungsrelevanten Prüfpunkte einschließlich Gerät, Runde und erwartetem Ergebnis in die Spec aufnehmen. Die späteren Prüfblätter dürfen diese Angaben ausarbeiten.

---

### M9 – Der Installationshinweis verspricht einen nicht belegten Schutz

**Zeilen 153, 521–523, 846, 851, 866 · Tickets 09, 22, 68**

„Die Installation schützt sie“ bleibt eine uneingeschränkte Zusicherung.

Der Entwurf dokumentiert zugleich, dass Android bereits im Tab dauerhaften Speicher gewährte und der Effekt einer Installation am PC ungeprüft ist. Für das konkrete Gerät mit abgelehntem `persist()` ist die Wirkung gerade nicht nachgewiesen.

Der frühere Befund wurde somit in Abschnitt 19 weitgehend korrigiert, im vorgesehenen Hinweis aber beibehalten.

**Empfehlung:** Im Hinweis zwischen möglichem Schutz und bestätigtem dauerhaftem Speicher unterscheiden. Eine Zusicherung nur für tatsächlich belegte Fälle verwenden.

---

### M10 – Eine fehlende Disziplinfassung ist beim Import nicht vollständig als Ausschlussgrund für die Rangfolge definiert

**Zeilen 194–198, 269, 421–422, 473–475 · Ticket 71**

Ticket 71 verlangt ausdrücklich, einen Fehler abzuweisen, dessen Merkmal in der aktuellen Disziplin nicht vorhanden ist.

Zeile 196 nennt als Voraussetzungen nur Auswahl, vorhandene Ampel und eine andere Farbe als Grün. Zeile 197 entfernt einen Fehler beim Disziplinwechsel. Die Datei darf aber bereits mit einer solchen widersprüchlichen Rangfolge eintreffen.

Eine verborgene Auswahl mit nicht grüner Bewertung ist zulässig und erfüllt die drei Bedingungen aus Zeile 196. Der Übergang aus Zeile 197 findet beim Import nicht zwingend statt.

Zudem meldet Zeile 269 bei ausschließlich grünen Bewertungen „Noch kein Merkmal bewertet“, obwohl Bewertungen vorliegen. Dieser Wortlaut stammt bereits aus Ticket 71.

**Empfehlung:** Die vorhandene Fassung in der aktuellen Disziplin als vierte, jederzeit geltende Voraussetzung der Rangfolge festschreiben. Den Leerzustand für ausschließlich grüne Bewertungen sachlich korrekt formulieren.

## Geringe Schwere

### G1 – Die Übersicht der abgelösten Entscheidungen bleibt unvollständig

**Zeilen 7, 888–920 · Tickets 68, 70–73**

Mehrere frühere Auslassungen wurden nachgetragen. Die neuen Änderungen sind jedoch nicht vollständig gesammelt.

Beispiele:

- Ticket 72 ersetzt den allgemeinen Umgang mit abgebrochenem Teilen und ergänzt den ungefilterten Dateiwähler.
- Ticket 70 behält bei scheiterndem Ersetzen das alte Video.
- Ticket 71 ergänzt die Behandlung verborgener Bewertungen und unzulässiger Rangfolgen.
- Die endgültige Quelle des Katalogs ohne Erhöhung seiner Version aus Ticket 46 fehlt weiterhin in der entsprechenden Tabellenzeile.

**Empfehlung:** Abschnitt 20 um die tatsächlich abgelösten Vorgaben ergänzen. Unveränderte oder rein zusätzliche Entscheidungen müssen dort nicht erneut katalogisiert werden.

### G2 – Die Kontrastvorgabe ist weiterhin unentschieden

**Zeilen 714, 720, 961 · Tickets 17, 69**

Die Spec verlangt mindestens 3:1 für Kontrollkanten und nennt `#939393`. Diese Farbe unterschreitet die Vorgabe auf beiden getönten Flächen. Der Entwurf erkennt das inzwischen selbst an und verweist auf Ticket 69.

`DESIGN.md` liegt im geprüften Stand noch nicht vor.

**Empfehlung:** Die zulässigen Flächen oder eine geeignete alternative Kantenfarbe in der Designentscheidung festlegen. Bis dahin den Wert als noch nicht abschließend entschieden kennzeichnen.

### G3 – Einzelne Begriffe und Referenzen widersprechen weiterhin der eigenen Vorgabe

**Zeilen 3, 700, 730, 962 · Glossar, Tickets 06, 68, 69**

„Zweite Fassung“ und „dieser Fassung“ verwenden den im Glossar ausdrücklich eingeschränkten Begriff weiterhin für den Dokumentstand. „Die letzten drei Releases“ weicht vom vorgeschriebenen Begriff „Version“ ab.

Zeile 700 beschreibt `DESIGN.md` als bereits vorhandene Quelle. Tatsächlich ist die Datei noch Gegenstand des offenen Tickets 69.

Die früher fehlerhaften Verweise auf die Symbolentwürfe sind dagegen korrigiert. Die referenzierten Favicon-Dateien und PDF-Muster sind vorhanden.

**Empfehlung:** Für den Dokumentstand „zweiter Entwurf“ verwenden, Versionsbezeichnungen vereinheitlichen und `DESIGN.md` bis zur Erstellung als ausstehendes Ergebnis benennen.

# 2. Restrisiken

Die folgenden Punkte sind noch keine nachgewiesenen Implementierungsfehler.

### R1 – Fremde JPEG-Dateien können bereits bei der Prüfung erhebliche Ressourcen beanspruchen

**Mittel · Zeilen 420–423, 488–489 · Ticket 72**

Die tatsächlichen Bildmaße müssen geprüft werden. Der Entwurf lässt offen, ob das vor einer vollständigen Dekodierung geschieht. Die deklarierte Größe im JSON ist nicht vertrauenswürdig.

**Empfehlung:** Die tatsächlichen JPEG-Abmessungen vor einer unbeschränkten Dekodierung prüfen und die Zahl gleichzeitig dekodierter Bilder begrenzen.

### R2 – Die Zwei-Sekunden-Frist garantiert keine abgeschlossene Speicherung

**Mittel · Zeilen 574–576 · Ticket 73**

Ein alter Client kann nach Ablauf der Frist noch eine laufende Transaktion oder mehrere ungespeicherte Eingaben haben. Die Anzeige eines einzelnen Texts deckt solche Fälle nicht zwingend ab.

**Empfehlung:** Das Verhalten bei ausstehendem Commit, mehreren ungespeicherten Feldern und verspätetem Abschluss bestimmen und unter verzögerter Speicherung prüfen.

### R3 – Installations- und Offline-Fähigkeit sind unterschiedlich verbindlich

**Mittel · Zeilen 17, 186, 501, 527–528 · Tickets 12, 21**

Der Service Worker ist eine weiche Voraussetzung. Gleichzeitig gehört Offline-Betrieb zum Erfolgskriterium. Eine sichtbare Warnung ist vorgesehen, die Grenze zwischen geduldetem Betrieb und einem veröffentlichungsblockierenden Fehler bleibt jedoch auslegungsbedürftig.

**Empfehlung:** Den fehlenden Offline-Betrieb auf einem verbindlich geprüften Zielgerät ausdrücklich dem Erfolgskriterium zuordnen.

### R4 – Die Aufräumregel umfasst potenziell fremde OPFS-Dateien derselben Herkunft

**Gering · Zeilen 83–84, 174–178, 663**

Die Bereinigung betrachtet jede nicht referenzierte Datei und jeden entsprechenden Ordner in OPFS als Rest. Das funktioniert unter der Annahme eines ausschließlich dafür verwendeten Speichers. Die Testinstanz hatte zuvor bereits eine andere Anwendung.

**Empfehlung:** Den von Coachreport verwalteten Speicherbereich eindeutig abgrenzen und die Bereinigung darauf beschränken.

# 3. Vollständigkeit der Tickets 70–73

- **Ticket 70 – teilweise übernommen.** Das neue Verweismodell, die harten Web Locks, die Löschreihenfolge und die Metadatenentscheidung sind enthalten. Die Konkurrenz zwischen Kopierabschluss, Bereinigung und anderen Änderungen bleibt unzureichend geregelt.
- **Ticket 71 – weitgehend übernommen.** Verborgene Daten, erneute Auswahl, Ampelaufhebung und Entfernen aus der Rangfolge sind beschrieben. Bei der Importprüfung fehlt die eindeutige Disziplinbedingung.
- **Ticket 72 – teilweise übernommen.** Die Feldtabelle und die meisten Grenzen sind vorhanden. BOM-Regel, gemeinsame Prüffunktion und widerspruchsfreier iPhone-Ausweg fehlen. Mehrere beschlossene Grenzen sind miteinander unverträglich.
- **Ticket 73 – weitgehend übernommen.** Die Rollback-Entscheidung einschließlich Schema-Version ist konsistent. Die Koordination der tatsächlich laufenden Fenster und die Identität des Offline-Vorrats bleiben lückenhaft.

Die grundlegende Entscheidung aus **ADR 0001** ist eingehalten. JSON in einer Textdatei, Endung `.coachreport.txt`, `text/plain`, lesbares erstes Feld und inhaltsbasierte Erkennung sind übernommen.

# 4. Status sämtlicher Befunde des Erstaudits

Die Bewertung bezieht sich auf den ursprünglichen Befund. Neue Probleme desselben Themenbereichs sind oben separat ausgewiesen.

| ID | Status | Begründung |
|---|---|---|
| H1 | Teilweise behoben | Kopiersperre vorhanden, erneute Prüfung vor dem Löschen fehlt. |
| H2 | Teilweise behoben | Sicherer Dateitausch grundsätzlich geregelt, konkurrierender Kopierabschluss offen. |
| H3 | Teilweise behoben | Feldtabelle und Grenzen vorhanden, Format und Gesamtgröße noch inkonsistent. |
| H4 | Teilweise behoben | Textdarstellung, HTTPS und Bildgrenzen ergänzt, Kennungskollisionen und vollständige Eingabeprüfung offen. |
| H5 | Teilweise behoben | Web Locks verbindlich, Hintergrundkopie und konkurrierende Importe unvollständig koordiniert. |
| H6 | **Behoben** | Notausgang, Folgen, Schema-Warnung und Nummernvergabe konsistent. |
| H7 | Teilweise behoben | Aktivierung, Weichen, Fristen und Blockierung geregelt, einzelne Übergänge und Sperren offen. |
| H8 | **Behoben** | `QuotaExceededError` bei der Startprobe und Weg zur Speicherfreigabe ausdrücklich geregelt. |
| M1 | Teilweise behoben | Zustandswechsel beschrieben, Anfangszustand und Rangfolge beim Import unvollständig. |
| M2 | Teilweise behoben | Lokale Videometadaten haben Vorrang, erhaltene Standbildzeitpunkte können ungültig werden. |
| M3 | Teilweise behoben | Unbekannte Felder werden weitergereicht, spätere Namenskollisionen bleiben möglich. |
| M4 | **Behoben** | Download wird als gestartet bezeichnet, entsprechend Ticket 72. |
| M5 | Teilweise behoben | `AbortError` berücksichtigt, allgemeiner iPhone-Download-Ausweg weiterhin widersprüchlich. |
| M6 | **Behoben** | Fragment, Referrer-Regel, keine Netzabrufe beim Anzeigen und ausdrücklicher Test ergänzt. |
| M7 | **Behoben** | Vorgaben zu Feedback-Einsicht, Kontakt, Weitergabe und Löschung übernommen. |
| M8 | **Behoben** | Zusatzerlaubnis, Bearbeitungen, Haftung, Gestaltung und Lizenzverweise ergänzt. |
| M9 | **Behoben** | Installationswege, Lesezeichenfall, Installations-API und Safari-Nutzungstage beschrieben. |
| M10 | Teilweise behoben | Gemischte Bildformate und Textgrenzen ergänzt, Seitenumbruch weiterhin nicht garantiert. |
| M11 | Teilweise behoben | Gerätebefunde überwiegend präzisiert, Installationsschutz weiterhin zu pauschal. |
| M12 | Teilweise behoben | Prüfablauf und Ergebnisablage ergänzt, konkrete Prüfpunkte bleiben ausgelagert. |
| M13 | **Behoben** | Die im Erstaudit einzeln genannten Bedienentscheidungen wurden übernommen. |
| G1 | Teilweise behoben | Frühere Ablösungen weitgehend ergänzt, neue Ablösungen fehlen teilweise. |
| G2 | Teilweise behoben | Tastengrößen, Dateigrößen und iOS-Angaben korrigiert, Kontrast ausgelagert. |
| G3 | Teilweise behoben | Terminologie überwiegend korrigiert, einzelne Abweichungen verbleiben. |
| G4 | **Behoben** | Fehlende Abschnittszuordnungen und der beanstandete Favicon-Pfad korrigiert. |

**Bilanz des Erstaudits:** 9 behoben, 16 teilweise behoben, 0 vollständig offen.

Rein lesendes Dokumentenaudit. Keine Dateien verändert, keine Implementierung und keine Laufzeittests. Die Gegenbeispiele ergeben sich aus den festgelegten Regeln des Entwurfs.

**Abnahmeurteil: Noch nicht abnahmefähig.** Insbesondere die sechs hohen Befunde verhindern eine widerspruchsfreie Ableitung des Umsetzungsplans.
