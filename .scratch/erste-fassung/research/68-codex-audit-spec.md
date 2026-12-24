# Audit des Spec-Entwurfs durch Codex

Unabhängige, rein lesende Prüfung des Spec-Entwurfs `docs/superpowers/specs/2026-12-16-erste-fassung.md` im Stand des Commits `bb723a1`, am 2026-12-16 mit der Codex-CLI 0.178.0 (Modell `gpt-6.3-astra`). Auftrag war der Abgleich gegen die Karte, alle Tickets, `GLOSSARY.md` und das ADR. Der Bericht steht unten unverändert. Die Zeilenangaben gelten für den genannten Stand, nicht für spätere Fassungen des Specs.

Die Befunde sind Prüfhinweise, keine Entscheidungen. Was aus ihnen folgt:

- H1, H2, H5, H8, M2, M6: `../issues/70-video-und-report-konsistent.md`
- M1: `../issues/71-zustaende-im-report.md`
- H3, H4 (Grenzen), M4, M5, M10: `../issues/72-format-der-report-datei.md`
- H6, H7: `../issues/73-zurueckrollen-und-aktualisieren.md`
- G2 (Kontrast der Kante auf getönten Flächen): `../issues/69-design-md-schreiben.md`
- H4 (Umgang mit fremden Texten), M3, M7, M8, M9, M11, M13, G1, G3, G4: ohne neue Entscheidung im Spec nachgetragen.
- M12 nur zum Teil: `../issues/67-ablauf-der-schlussrunde.md` hat entschieden, dass die Prüfblätter erst nach dem Spec aus den Tickets entstehen.

---

# Audit der Spec

**Urteil: Noch nicht abnahmefähig.** Die Spec übernimmt den Großteil der Entscheidungen korrekt. Die wesentlichen Lücken betreffen Datenverlust bei parallelen Zugriffen, Aktualisierungen, das Dateiformat und die Verarbeitung fremder Eingaben. Mehrere verbindliche Ticketentscheidungen fehlen außerdem in der Zusammenfassung.

Geprüfter Stand ist `master`, Commit `bb723a1`. Alle folgenden Zeilenangaben beziehen sich auf die [Spec](docs/superpowers/specs/2026-12-16-erste-fassung.md), sofern keine andere Datei genannt ist.

## Hohe Schwere

### H1 · Die Startbereinigung kann eine laufende Videokopie löschen

**Bestätigte Spezifikationslücke · Z. 78–79, 134–142, 167–169 · Abschnitte 4.1, 4.8, 4.9, 5.2 · Tickets 09, 47**

Eine fehlende Abschlussmarke kennzeichnet sowohl eine abgebrochene als auch eine gerade laufende Kopie. Öffnet ein zweites Fenster während der Kopie die App, soll es die Datei löschen und bei einer Sperre sogar erneut versuchen.

Ticket 47 belegt, dass ein Worker nach einem Neuladen noch fast 1 GB weiterschreiben konnte. Zwischen Schließen der Datei und Setzen der Marke besteht zusätzlich ein Zeitfenster.

**Empfehlung:** Die Bereinigung muss dieselbe Sperre wie der Schreibvorgang respektieren und den Zustand nach Erwerb der Sperre erneut prüfen. Das Verhalten ohne Web Locks muss ausdrücklich feststehen.

### H2 · Ersetzen und Löschen sind über OPFS und IndexedDB hinweg nicht abgesichert

**Bestätigte Spezifikationslücke · Z. 78–80, 113–123, 167–174, 368, 437 · Abschnitte 4, 5, 8, 10 · Tickets 09, 10, 64, 66**

Eine Videodatei pro Report unter dessen Kennung, eine separate Abschlussmarke und Metadaten in IndexedDB ergeben keine gemeinsame Transaktion.

Ungeklärt bleiben insbesondere folgende Fälle:

- Das neue Video überschreibt das alte, dann scheitert die Kopie.
- Die alte Abschlussmarke bleibt beim Überschreiben erhalten.
- Der Report wird während der Hintergrundkopie gelöscht.
- Die Videodatei ist vollständig, die Speicherung ihrer Metadaten scheitert.
- Das Entfernen des Videos gelingt nur in einer der beiden Ablagen.

Die Startbereinigung behandelt ausschließlich Dateien ohne Marke. Vollständige verwaiste Dateien und widersprüchliche Zuordnungen bleiben bestehen.

**Empfehlung:** Verbindlich festlegen, wann ein Austausch wirksam wird, was bei jedem Abbruch erhalten bleibt und wie die App widersprüchliche Zustände erkennt und bereinigt. Die Vorgabe einer unveränderlichen OPFS-Ablage aus Ticket 66 dabei berücksichtigen.

### H3 · Der Import hat kein ausreichend bestimmtes und begrenztes Format

**Bestätigte Spezifikationslücke · Z. 85–103, 344–361, 457–460 · Abschnitte 4.2, 8.1, 8.3, 10.5 · Tickets 08, 09, 10, 66**

Die Spec verlangt eine vollständige Prüfung einschließlich Textlängen und unbekannter Felder. Sie definiert jedoch weder die Textgrenzen noch die konkrete JSON-Struktur, die Kodierung der Standbilder, zulässige Zeitwerte, Pflichtfelder oder die Darstellung fehlender Werte.

Auch die Obergrenze von rund 8 MB ist nicht belastbar. Ticket 23 hat eine Beispieldatei mit 34 Standbildern gemessen. Die Zahl der Merkmale eines eigenen Katalogs und die JPEG-Größe sind nicht entsprechend begrenzt.

Damit fehlen sowohl die Grundlage für interoperable Report-Dateien als auch verbindliche Grenzen gegen übergroße Eingaben.

**Empfehlung:** Format 1 einschließlich Feldtypen, Grenzen, Beziehungen und Bildkodierung verbindlich beschreiben. Messwerte und zulässige Höchstwerte trennen. Grenzen müssen vor speicherintensiven Verarbeitungsschritten greifen.

### H4 · Die Prüfung fremder Eingaben schützt die spätere Verwendung nicht ausreichend

**Bestätigte Sicherheitslücke in der Anforderung · Z. 45–49, 307–317, 358–361, 458 · Abschnitte 3, 7, 8, 10 · Tickets 08, 10, 66**

Eine importierte Katalogkopie enthält fremde Texte und Links. Auch Dateinamen, Personenangaben, Kennungen und JPEG-Daten stammen aus einer nicht vertrauenswürdigen Quelle.

Die bisherige Prüfung fordert nur strukturelle Gültigkeit und die Möglichkeit, ein JPEG zu öffnen. Sie schließt beispielsweise externe Ressourcen, aktive Inhalte bei der Darstellung, unzulässige Linkziele oder JPEG-Dateien mit extremen Bildabmessungen nicht ausdrücklich aus. Alte Dateien erreichen die Anhebe-Kette sogar vor der abschließenden Prüfung.

**Empfehlung:** Fremde Texte ausschließlich als Daten behandeln, externe Abrufe beim Laden und Darstellen ausschließen, Linkziele beschränken und Bildabmessungen sowie Ressourcenverbrauch begrenzen. Auch die Anhebe-Kette muss mit ungeprüften Eingaben sicher umgehen.

### H5 · Die Mehrfensterregel deckt konkurrierende Änderungen außerhalb des Editors nicht ab

**Bestätigte Spezifikationslücke · Z. 136–138, 204, 366–369, 450–451 · Abschnitte 4.8, 6.1, 8.4, 10.4 · Tickets 09, 10, 66**

Web Locks schützen nur Vorgänge, die dieselbe Sperre tatsächlich erwerben. Die Spec beschreibt das Bearbeiten eines Reports, lässt aber offen, wie das Entfernen eines Videos aus dem Speicherbogen, ein Import, das Löschen und Hintergrundarbeiten koordiniert werden.

Ein weiterer konkreter Fall ist ein bereits geöffneter Ersetzen-Dialog. Zwischen seiner Anzeige und der Bestätigung kann ein anderes Fenster den Report verändern oder öffnen. Die angezeigten Änderungsdaten sind dann veraltet.

Ohne Web Locks widerspricht die Regel „letzte Speicherung“ zudem der uneingeschränkten Zusage, einen anderweitig geöffneten Report niemals zu ersetzen.

**Empfehlung:** Den Geltungsbereich der Sperre für sämtliche verändernden Operationen bestimmen. Vor dem endgültigen Ersetzen die Voraussetzungen erneut prüfen und die eingeschränkten Garantien ohne Web Locks kenntlich machen. [MDN zu Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/LockManager/request)

### H6 · Das Zurückrollen ist widersprüchlich geregelt

**Bestätigter Widerspruch · Z. 438, 444–446, 606, 729 · Abschnitte 10.2, 10.3, 15, 19.3 · Tickets 49, 66**

Abschnitt 10.2 erlaubt nach einem fehlgeschlagenen Anheben das Zurückrollen. Abschnitt 10.3 verbietet es, sobald andere Geräte bereits angehoben haben. Abschnitt 19.3 verbietet es nach jeder Formatänderung.

Ein fehlgeschlagener Umbau sagt ausschließlich etwas über die lokale Datenbank aus. Bei einer statischen App ohne Statistik weiß der Betreiber nicht, welche anderen Geräte bereits erfolgreich umgestellt wurden.

Zusätzlich kann eine reine Erhöhung der Schema-Version ohne Änderung der Formatnummer denselben `VersionError` verursachen. Die Warnung des Deploy-Skripts berücksichtigt diesen Fall bisher nicht.

**Empfehlung:** Lokale Wiederherstellbarkeit und die Entscheidung für die gesamte Instanz trennen. Den zulässigen Rückweg anhand der tatsächlich inkompatiblen Datenbankschemata eindeutig festlegen.

### H7 · Neue Versionen können offene Reports unterbrechen oder dauerhaft warten

**Bestätigte Spezifikationslücke · Z. 107, 124, 414–416, 450–451 · Abschnitte 4.3, 4.5, 9.5, 10.4 · Tickets 12, 66**

„Solange ein Report offen ist, passiert nichts“ kollidiert mit dem sofortigen Weichen eines alten Fensters beim Datenbankumbau.

Zudem kann ein Service Worker bei weiteren geöffneten Fenstern im Wartezustand bleiben. Eine erzwungene Aktivierung betrifft auch andere kontrollierte Fenster. Ein neuer App-Start allein garantiert die Übernahme deshalb nicht.

Das alte Fenster soll seine letzte Eingabe sichern. Für fehlgeschlagene Schreibvorgänge, ausstehende Freitexte, laufende Videokopien und ein dauerhaftes `blocked` fehlt eine Regel.

**Empfehlung:** Die Aktualisierungsregel fensterübergreifend definieren. Festlegen, wie ausstehende Änderungen behandelt werden und was bei fehlgeschlagenem Sichern oder blockiertem Umbau sichtbar bleibt. [Service-Worker-Lebenszyklus](https://web.dev/articles/service-worker-lifecycle) und [IndexedDB-Spezifikation](https://w3c.github.io/IndexedDB/)

### H8 · Voller Speicher kann den Zugang zu den vorhandenen Reports sperren

**Bestätigte Spezifikationslücke · Z. 120–128, 148, 204, 377 · Abschnitte 4.5, 4.10, 6.1, 8.5 · Tickets 09, 10, 18**

Die Schreibprobe beim Start ist eine harte Voraussetzung. Scheitert sie wegen Platzmangels, endet die App möglicherweise auf der Hinweisseite zum privaten Modus. Der Speicherbogen zum Entfernen alter Videos bleibt dann unerreichbar.

Bei einem gescheiterten Import verweist Abschnitt 8.5 außerdem pauschal auf 4.5, obwohl dort drei verschiedene Fehlerfälle geregelt sind. Ticket 10 verlangt ausdrücklich den Weg zur nach Größe sortierten Videoliste.

**Empfehlung:** Fehlende Speicherfunktion und erschöpfte Kapazität getrennt behandeln. Den Zugang zur Speicherfreigabe sowie die Wiederaufnahme fehlgeschlagener Speichervorgänge eindeutig regeln.

## Mittlere Schwere

### M1 · Der Zustand eines Reports ist fachlich nicht vollständig definiert

**Bestätigte Spezifikationslücke · Z. 91–108, 210–219, 307–312 · Abschnitte 4.2, 4.3, 6.2, 7.1 · Tickets 06, 08, 09, 18**

Offen bleibt, was mit Bewertungen, Hinweisen, Standbildern und Fehlern passiert, wenn der Coach

- die Disziplin wechselt,
- ein bewertetes Merkmal abwählt,
- eine Ampelwahl aufhebt,
- sämtliche Merkmale abwählt.

Auch der erste Report ohne bereits gewählte Disziplin und eine gespeicherte Disziplin, die im neuen Katalog fehlt, sind nicht geregelt.

Das Glossar bindet Hinweise an bewertete Merkmale. Die Rangfolge setzt ebenfalls entsprechende Beziehungen voraus. Ohne Regeln kann ein Report Fehler enthalten, deren Merkmale im PDF fehlen.

**Empfehlung:** Zustandsübergänge und gültige Beziehungen festlegen und für Eingabe, Import und PDF gleichermaßen verwenden.

### M2 · Beim Ersetzen eines Reports können Video und Metadaten auseinanderfallen

**Bestätigte Spezifikationslücke · Z. 99–100, 174, 346, 362, 368 · Abschnitte 4.2, 5.3, 8.1, 8.3, 8.4 · Ticket 10**

Beim Ersetzen bleibt ein lokales Video erhalten. Die importierte Datei bringt möglicherweise Angaben zu einem anderen Video mit. Die Spec bestimmt weder die maßgeblichen Metadaten noch den Umgang mit abweichender Dauer, Videoposition oder Standbildzeitpunkten.

Außerdem behauptet 8.3 uneingeschränkt, der geladene Report habe kein Video. Für den Ersetzen-Fall trifft das nicht zu.

**Empfehlung:** Den Ersetzen-Fall ausdrücklich ausnehmen und bestimmen, welche Videoangaben danach gelten und wann die Dauerwarnung erscheint.

### M3 · Alte Report-Dateien sind nicht eindeutig gegen unbekannte Felder abgesichert

**Bestätigte Inkonsistenz · Z. 361, 375, 431, 457–460, 728 · Abschnitte 8.3, 8.5, 10.1, 10.5, 19.3 · Ticket 66**

Abschnitt 8.3 weist jede Datei mit unbekanntem Feld ab. Abschnitt 10.5 beschränkt die Aussage auf die aktuelle Formatnummer und prüft ältere Dateien erst nach dem Anheben.

Ein Anhebeschritt könnte unbekannte Felder bereits verworfen haben. Die anschließende Validierung erkennt das nicht mehr.

Außerdem können ältere und neuere App-Versionen dieselbe Formatnummer verwenden. Die pauschale Aussage in 19.3, eine ältere App lese keine Datei einer neueren, ist daher falsch.

**Empfehlung:** Die Kompatibilität an der Formatnummer festmachen und den Umgang mit unbekannten Feldern während des Anhebens ausdrücklich regeln.

### M4 · Der PC bestätigt einen Download, dessen Erfolg die App nicht kennt

**Bestätigter technischer Fehler · Z. 331–336 · Abschnitt 7.3 · Tickets 19, 23, 24**

Die Meldung „PDF gespeichert. … liegt bei den Downloads des Browsers.“ behauptet einen abgeschlossenen Speichervorgang. Ein gewöhnlicher Download über `<a download>` liefert der Seite keine zuverlässige Bestätigung über Abschluss, Abbruch, tatsächlichen Namen oder Zielordner.

Ticket 23 dokumentiert ausdrücklich, dass Playwright die Downloads übernahm und die normalen Dialoge am PC nicht geprüft wurden.

**Empfehlung:** Nur den angestoßenen Download bestätigen. Die abweichende Ticketentscheidung in Abschnitt 20 nachvollziehbar korrigieren. [MDN zum Download-Attribut](https://developer.mozilla.org/en-US/docs/Web/API/HTMLAnchorElement/download)

### M5 · `AbortError` bedeutet nicht zwingend einen Abbruch durch den Nutzer

**Bestätigter technischer Fehler · Z. 332–334 · Abschnitt 7.3 · Tickets 03, 10, 24**

Web Share verwendet `AbortError` auch, wenn kein geeignetes Freigabeziel vorhanden ist. Die Spec verschluckt damit potenziell einen echten Fehler ohne angebotenen Ausweg.

Zudem ist der Download als allgemeiner Ersatzweg für die installierte iOS-Web-App vorgesehen, obwohl Ticket 03 dort ausdrücklich eine mögliche Sackgasse dokumentiert.

**Empfehlung:** Die Mehrdeutigkeit des Fehlers berücksichtigen und einen unabhängig erreichbaren Ausweg vorsehen. Den iOS-Download einschließlich Rückkehr zur App in Abschnitt 19 aufnehmen. [W3C Web Share API](https://www.w3.org/TR/web-share/)

### M6 · Die Datenschutzzusage deckt indirekte Übertragungswege nicht ab

**Bestätigte Anforderungslücke · Z. 25, 409, 484, 491–495 · Abschnitte 2, 9.4, 11 · Tickets 13, 14**

Der Feedback-Inhalt wird auf ein Seitenmuster beschränkt. Für die tatsächliche URL eines Reports, Navigation, Referrer, externe Links und vom Service Worker ausgelöste Netzwerkanfragen fehlt eine entsprechende Regel.

Enthält eine auf dem Server angeforderte Route die Report-Kennung, verlässt diese das Gerät bereits beim Neuladen. Ein deaktiviertes Zugriffsprotokoll verhindert die Übertragung nicht.

**Empfehlung:** Die Datenschutzanforderung ausdrücklich auf URLs, Header und sämtliche Netzwerkanfragen ausweiten. Die Prüfung in Abschnitt 18 um ausgehende Requests mit geöffnetem Report ergänzen.

### M7 · Verbindliche Datenschutzentscheidungen fehlen

**Bestätigte Auslassung · Z. 481–495, 610, 763 · Abschnitte 11, 15, 22 · Tickets 13, 14**

Ticket 14 entscheidet ausdrücklich:

- Nur der Betreiber liest Rückmeldungen.
- Bei Bedarf erhält der Katalogautor Inhalte ohne Namen.
- Dieselbe Kontaktadresse von 3K gilt für Impressum, Datenschutz und Lizenzanfragen.
- Die Datenschutzerklärung beschreibt auch das Löschen über Websitedaten und Entfernen der Web-App.

Die Spec lässt diese Festlegungen teilweise offen. Ticket 13 verlangt außerdem einen nicht leeren Text und nennt die Grenzen für Abschnitt und Honeypot. Abschnitt 11.2 übernimmt nur die Höchstlängen für Text und Name.

**Empfehlung:** Die konkreten Entscheidungen übernehmen. Die Weitergabe ohne Namen auch als Gegenstand des rechtlichen Gegenlesens aufnehmen.

### M8 · Wesentliche Entscheidungen zur Zusatzerlaubnis fehlen

**Bestätigte Auslassung · Z. 618–640, 763 · Abschnitte 16, 22 · Tickets 15, 16, 65**

Es fehlen insbesondere folgende ausdrücklich entschiedene Punkte:

- Die Anwendung der Zusatzerlaubnis auf Kopien und Bearbeitungen sowie die Einschränkung für Änderungen Dritter, Ticket 15, Entscheidung 11.
- Der Verweis zur Gewährleistung und Haftung, Entscheidung 12.
- Die Einordnung von Farben, Schriftwahl und Gestaltung unter PolyForm, Entscheidung 6.
- Die konkrete Katalog-Copyright-Zeile und die Verweise auf Drittlizenzen, Entscheidungen 5 und 7.
- Die Verweise auf beide Lizenzdateien und die Kontaktangabe direkt unter „Was darf ich damit?“, Ticket 65.

Abschnitt 22 verweist für die Prüfpunkte ausdrücklich zurück auf die Tickets. Das verletzt die geforderte Eigenständigkeit.

**Empfehlung:** Die fehlenden Festlegungen und die in Tickets 14 und 15 beschlossenen Prüffragen in der Spec selbst abbilden. Dieser Befund betrifft die Vollständigkeit der Entscheidungen, keine rechtliche Bewertung.

### M9 · Die Installationsanleitung ist unvollständig

**Bestätigte Auslassung · Z. 387–405 · Abschnitt 9 · Tickets 05, 12**

Die Spec nennt einen „Chrome-Weg“ und einen „Safari-Weg“, beschreibt beide aber nicht vollständig. Die konkreten Menüfolgen aus Ticket 05 fehlen. Ticket 12 nennt außerdem `<install>` neben `navigator.install()` und die Behandlung eines als Lesezeichen hinzugefügten Eintrags.

Die Aussage zur Sieben-Tage-Löschung auf dem Mac ist zu pauschal. WebKit beschreibt sieben Tage **Safari-Nutzung ohne Interaktion mit der betreffenden Seite**. Das entspricht keinem allgemeinen Ablauf nach sieben Kalendertagen. [WebKit zur Speicherlöschung](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)

**Empfehlung:** Menüfolgen und Lesezeichenverhalten übernehmen, die noch ungeprüften Beschriftungen kennzeichnen und die Speicherwarnung präzisieren.

### M10 · Die PDF-Regeln garantieren keinen möglichen Seitenumbruch

**Bestätigte Spezifikationslücke · Z. 93–103, 310–312, 360 · Abschnitte 4.2, 7.1, 8.3 · Tickets 10, 20**

Ein Merkmal darf nie geteilt werden. Die Länge von Hinweis und Katalogtext ist jedoch unbeschränkt. Ein einzelnes Merkmal kann damit höher als eine A4-Seite werden.

Auch zwei Standbilder unterschiedlicher Ausrichtung sind nach einem Videowechsel möglich. Die Layoutregel kennt nur zwei quer oder zwei hoch gefilmte Standbilder.

**Empfehlung:** Zulässige Textlängen und das Verhalten bei übergroßen Merkmalen sowie gemischten Bildformaten festlegen.

### M11 · Abschnitt 19 überschätzt die abgeschlossenen Gerätetests

**Bestätigte Abweichung · Z. 132, 180–188, 332–333, 700–718, 723 · Abschnitte 4.7, 5, 7.3, 19 · Tickets 11, 22, 23, 26, 47**

Die Kommentare der Gerätetickets belegen mehrere Einschränkungen:

- **Ticket 47:** 500 MB wurden überwiegend mit künstlichen Daten geprüft. Abspielen und Springen eines echten Videos dieser Größe sind weiter offen. Das harte Beenden wurde auf Android geprüft. `usage` war unmittelbar nach dem Löschen nachweislich vorübergehend falsch.
- **Ticket 23:** Das Teilen-Menü auf Android öffnete sich. Gesendet wurde nichts. Der tatsächliche Empfang über Mail und Messenger ist offen.
- **Ticket 26:** Auch bei fester Bildrate gab es einzelne Wiederholungen. Abschnitt 19.3 nennt nur wechselnde Bildraten.
- **Ticket 22:** Ob die Installation selbst dauerhaften Speicher gewährt, wurde weder am PC noch auf Android nachgewiesen. Die Formulierung „die Installation schützt sie“ ist in dieser Allgemeinheit zu stark.

**Empfehlung:** Je Befund Plattform, tatsächlich geprüften Vorgang und verbleibende Annahme auseinanderhalten. Die Messwerte nicht zu allgemeinen Garantien erweitern.

### M12 · Der Umfang von Runde A und B ist nicht eigenständig beschrieben

**Bestätigte Auslassung · Z. 662–680, 709–719 · Abschnitte 17, 19 · Tickets 21, 22, 23, 26, 31, 32, 47, 56, 61, 67**

Ticket 67 verlangt ein einmaliges Blatt pro Gerät, abgeleitet aus den offenen Prüfpunkten. Die Spec übernimmt nur einen Teil davon.

Es fehlen unter anderem die genaue Speichertrennung verschiedener iOS-Installationswege, die echte Speichergrenze, das manuelle Download-Verhalten am PC, die Überprüfung der Statusleiste und des Startbilds auf Android, die Abgrenzung der Simulatorergebnisse sowie der bytegenaue Vergleich nach Mail, WhatsApp und Signal.

Auch die Regel zur Übernahme verbleibender Prüfpunkte ins dauerhafte Prüfblatt, die Dokumentation als Ticketkommentar, die optionale Actioncam und die Kennzeichnung als `skipped` fehlen.

**Empfehlung:** Die vollständigen Prüfpunkte einschließlich Zuständigkeit, Ergebnisablage und Übertrag in Runde B aufnehmen. iOS 17 und 18 dürfen mit dem vorgesehenen Leihgerät nicht als tatsächlich geprüft gelten.

### M13 · Mehrere Bedienentscheidungen wurden abgeschwächt oder fehlen

**Bestätigte Auslassung · Z. 122–124, 198–206, 222–226, 246–248, 262–274, 291–297 · Abschnitte 4.5, 6 · Tickets 17, 18, 19, 62, 64**

- **Ticket 18:** „Neuer Report“ steht am Handy fest am unteren Rand. Die Position fehlt.
- **Ticket 18:** Bei fehlendem Speicher für Video oder Standbild öffnet „Speicher freigeben“ den Speicherbogen. Beschriftung und Platzierung fehlen.
- **Ticket 19:** Die Übersicht am PC zeigt zusätzlich zum Ampelstreifen den numerischen Bewertungsstand. Die Spec nennt nur den Spaltenkopf.
- **Ticket 64:** Ein abgewiesenes Video auf der Übersicht erzeugt keinen Report und zeigt dort die Fehlermeldung. Abschnitt 5.1 verortet diese ausschließlich bei „Angaben und Video“.
- **Ticket 64:** Der Schleier kündigt ausdrücklich an, dass ein neuer Report entsteht. Diese konkrete Zusage fehlt.
- **Ticket 64:** Beim Ersetzen folgt nach der Rückfrage gegebenenfalls die Dauerwarnung. Abschnitt 5.3 beschreibt hauptsächlich das Nachladen.
- **Tickets 17–19:** Die Rückfrage von unten am Handy und die Eckwinkel der Rückfrage sind nicht vollständig übernommen.

Zusätzlich widerspricht die allgemeine Navigation „in jedem Schritt“ den speziellen Kopf- und Fußzeilen beim Bewerten und Weitergeben.

**Empfehlung:** Die verbindlichen Bedienregeln ergänzen und die Ausnahmen von der allgemeinen Schrittnavigation kennzeichnen.

## Geringe Schwere

### G1 · Abschnitt 20 enthält nicht alle Ablösungen

**Bestätigte Auslassung · Z. 732–747 · Abschnitt 20**

Die folgenden Änderungen fehlen oder sind nur teilweise erfasst:

- **03 → 10, 24:** Der frühere Schluss „Speichern auf Android“ wird durch Teilen als Hauptweg für PDF und Report-Datei ersetzt.
- **17 → 18:** Die allgemeine Mindesthöhe von 48 px erhält die Ausnahme von 44 px für die Videoleiste. Das Video über die volle Handybreite erhält die Ausnahme für hoch gefilmte Videos.
- **08 → 46:** Neues Feld `einrichtung`, strukturierte Lizenz- und Disziplinfelder sowie die endgültige Quelle ohne Erhöhung der Katalogversion.
- **15 → 14, 65:** Die Drittlizenzen entstehen als App-Seite beim Build und werden nicht als eigene gepflegte Datei abgelegt.
- **21 → 67:** Ticket 21 führt Safari am Mac ausdrücklich auch als geduldet. Die spätere Prüfregel ersetzt diese uneinheitliche Einordnung.
- **50, 60 → 61:** Die Kennzeichnung der Testinstanz wird um die Manifestfarbe und das Meta-Tag erweitert.

Die Zeile zu `file_handlers` schreibt Ticket 10 außerdem einen Prüfpunkt zu, obwohl dessen endgültige Antwort die Funktion bereits ausschließt. Die frühere Prüfanforderung steht im Geräteticket 23.

**Empfehlung:** Die Übersicht um die tatsächlichen Ablösungen ergänzen und deren Herkunft berichtigen.

### G2 · Einige Zahlen und Bezeichnungen sind nicht konsistent

**Bestätigte Inkonsistenz · Z. 181, 229, 248, 344, 396, 587–593, 713, 747 · Tickets 17–19, 23, 46**

- Die Videoleiste hat 44 px Mindestgröße, während das breite Layout pauschal 48 px fordert. Die Ausnahme ist nicht eindeutig.
- Die Kontrollkante `#939393` erreicht auf `#faf6f2` rechnerisch rund 2,86:1 und auf `#f3ebe4` rund 2,61:1. Auf diesen Flächen wäre Abschnitt 14 mit mindestens 3:1 verletzt.
- Die 7,7 bis 7,8 MB aus Ticket 23 sind Messwerte. Abschnitt 8.1 macht daraus eine ungeprüfte Höchstgröße.
- Abschnitt 9.2 berücksichtigt iOS 17 bis 27, Abschnitt 19.2 begrenzt die Speicherannahme auf 17 bis 26, obwohl das Testgerät auch neuer sein darf.

**Empfehlung:** Ausnahmen, zulässige Farbkombinationen und die Reichweite der Messwerte konkret benennen.

### G3 · Die Terminologie weicht mehrfach vom Glossar ab

**Bestätigte Abweichung · Z. 13, 229, 396, 446, 547, 603–606, 628, 670–672, 729, 765 · Ticket 06 und `GLOSSARY.md`**

„Gruppe“ steht allein für Merkmalsgruppe. „Release“ wird mehrfach für Version verwendet. „Fassung“ bezeichnet unter anderem Installationsschritte, die Symbolvariante, angepasste Software und eine schriftliche Zusage.

Das Glossar beschränkt „Fassung“ ausdrücklich auf Merkmalstexte und den festen Ausdruck „erste Fassung“.

Die historische Bezeichnung „Coaching-Report“ in Zeile 13 ist als Herkunftsangabe nachvollziehbar, sollte aber eindeutig als damalige Bezeichnung markiert sein.

**Empfehlung:** Die verbindlichen Begriffe durchgängig verwenden. Technische Pfadnamen und wörtliche historische Zitate können unverändert bleiben.

### G4 · Die Herkunft einzelner Anforderungen und Referenzen ist unvollständig

**Bestätigte Abweichung · Z. 3, 15, 151, 192, 299, 547, 684–696, 749–766 · Ticket 68**

Die Spec verspricht Ticketnummern am Ende jedes Abschnitts. Unter anderem fehlen sie bei den Abschnitten 1, 18, 19, 21 und 22. Abschnitt 5 enthält Entscheidungen aus Ticket 09 sowie Befunde aus 47, nennt aber 47 nicht.

Der Pfad `./e-spur-c-favicon.svg` ist relativ zur Spec kein gültiger Verweis. Die Datei liegt unter `.scratch/erste-fassung/prototype/app-symbol/symbole/`.

**Empfehlung:** Die Herkunftsangaben und Dateiverweise vervollständigen. Einen eindeutig falschen numerischen Abschnittsverweis habe ich darüber hinaus nicht gefunden.

## Bewertung der drei Ergänzungen gegenüber den Tickets

| Ergänzung | Urteil |
|---|---|
| Abschlussmarke, Z. 79 | Sinnvoll und ausdrücklich als erprobte Umsetzung gekennzeichnet. Die festgestellten Nebenläufigkeitsprobleme H1 und H2 bleiben offen. |
| Instanzadresse als Build-Wert, Z. 510 | Sachlich sinnvoll für PDF und Report-Datei. Als zusätzliche Entscheidung gegenüber Ticket 65 nicht kenntlich gemacht. Außerdem fehlt die Pflichtangabe in README-Anforderungen und Build-Tests. |
| `accept=".txt,text/plain"`, Z. 358 | Für Android durch Ticket 23 belegt und für iOS korrekt als offen markiert. Der Filter kann umbenannte Dateien ausblenden, obwohl Ticket 10 diese ausdrücklich zulässt. Ein Weg zur freien Dateiauswahl bleibt zu klären. |

## Restrisiken

Diese Punkte sind bisher weder bestätigte Implementierungsfehler noch durch die bisherigen Gerätetests ausgeräumt.

- **Mittel · Z. 78, 142, 713:** Die Marke allein beweist keine vollständig geschriebene Datei. Die tatsächliche Zahl geschriebener Bytes und Fehler beim abschließenden Synchronisieren müssen berücksichtigt werden. [MDN zu `write()`](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemSyncAccessHandle/write)
- **Mittel · Z. 180–188:** Ein festes Warten auf `requestVideoFrameCallback` kann bei ausbleibendem neuen Bild hängen. Für erfolglose Sprünge und nicht mehr dekodierbare Videos fehlt ein Abbruchverhalten.
- **Mittel · Z. 409–416, 603–607:** Ein Wechsel des ausgelieferten Ordners kann während des Ladens alter und neuer Dateien unterschiedliche Versionsstände zusammenführen. Die Konsistenz des Offline-Vorrats bei unvollständiger Aktualisierung ist nicht zugesichert.
- **Gering · Z. 493, 503:** Die Trennung öffentlicher Feedback-Werte von geheimen Zugangsdaten ist grundsätzlich richtig. Eine begrenzte Mustersuche im aktuellen Git-Stand ergab keine Treffer für die geprüften Schlüsseltypen. Das ist kein vollständiger Nachweis für die gesamte Historie.

## Gesamtbewertung

Die grundlegenden Aussagen zur atomaren IndexedDB-Umbau-Transaktion, zu `VersionError`, `versionchange` und `blocked` sind technisch korrekt. Auch das Textdateiformat entspricht der ADR.

**Die Eigenständigkeit als Grundlage eines Umsetzungsplans ist dennoch nicht erreicht.** Besonders H1 bis H8 erfordern Entscheidungen, die ein Implementierer andernfalls selbst treffen müsste und die unmittelbar über Datenverlust, Kompatibilität und Wiederherstellbarkeit entscheiden.

Rein lesendes Audit. Keine Dateien geändert, keine Implementierung, kein Gegenplan und keine Review-Übergabe.