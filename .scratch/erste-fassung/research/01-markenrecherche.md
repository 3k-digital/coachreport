# Markenrecherche „Coachreport“

Befunde zum Ticket [01-markenrecherche](../issues/01-markenrecherche.md). Alle Abfragen stammen vom 15.12.2026. Es gibt keine rechtliche Bewertung, nur Befunde. Jeder Abschnitt trennt klar zwischen „Register abgefragt, kein Treffer“ und „Register nicht abfragbar“.

## Übersicht

| Quelle | Ergebnis | Art der Prüfung |
|---|---|---|
| DPMAregister (nationale Marken DE, Unionsmarken EM, internationale Marken IR) | kein Treffer für „Coachreport“ und alle geprüften Schreibvarianten | Register abgefragt |
| EUIPO eSearch plus | nicht geprüft | Register nicht abfragbar (Verbindung abgebrochen) |
| TMview | nicht geprüft | Register nicht abfragbar (Bot-Sperre, JavaScript-Oberfläche) |
| WIPO Global Brand Database | nicht geprüft | Register nicht abfragbar (Rechenrätsel als Bot-Schutz) |
| Apple App Store | keine App „Coachreport“ oder „Coach Report“ | Suchschnittstelle abgefragt |
| Google Play | keine App „Coachreport“ oder „Coach Report“ | Suchseite abgefragt |
| Domains `.de`, `.com`, `.app`, `.io` | `.de` und `.com` vergeben, `.app` und `.io` frei | Registry-Abfragen |
| Websuche | ein gleichnamiges Produkt „CoachReport“ unter `coachreport.ai` (Großbritannien, Jugendfußball) | Websuche und Abruf der Seite |

## DPMAregister

**Was abgefragt wurde.** Die „Einfach suchen“-Funktion des DPMAregister ruft die Schnittstelle `https://register.dpma.de/DPMAregister/smartsearch?queryString=<Begriff>` auf und liefert die Trefferzahlen als JSON zurück. Das steht im Skript der Seite selbst, `https://register.dpma.de/DPMAregister/js/smartsearchInt.js` (abgerufen am 15.12.2026). Die Marken-Trefferliste dahinter stellt die Suche als `(rn="…" OR akz="…") OR (marke="…") OR (inh="…" OR anm="…")` dar. Gesucht wird also im Markenwortlaut, in Aktenzeichen und Registernummer sowie bei Anmelder und Inhaber. Die Treffer stammen aus allen drei Datenbeständen DE, EM und IR, und gelöschte oder abgelaufene Marken sind enthalten (zum Beispiel „Kein Schutz“, „Eintragung abgelaufen“). Die Feldhilfe der Basisrecherche beschreibt die drei Datenbestände als „nationale Marken (DE), Unionsmarken (EM) und internationale Marken (IR)“ (https://register.dpma.de/DPMAregister/marke/basis, abgerufen am 15.12.2026).

**Gegenprobe.** Der Begriff „DPMAdirektWeb“, eine bekannte Marke aus dem Beispieltext der Suchmaske, ergab einen Treffer. Die Schnittstelle liefert also echte Ergebnisse.

**Abfragen und Ergebnisse (Marken-Treffer):**

| Suchbegriff | Treffer |
|---|---|
| `coachreport` | 0 |
| `coach report` | 0 |
| `coach-report` | 0 |
| `coachreports` | 0 |
| `coachrep?` (Rechtstrunkierung, `?` steht für beliebig viele Zeichen) | 0 |
| `coaching report` | 0 |
| `coaching-report` | 0 |
| `coachingreport` | 0 |
| `coach*report*` | 0 |
| `coach` | 1.734 |
| `coach?` | 5.367 |
| `report?` | 1.004 |

**Auswertung der großen Listen.** Die Trefferlisten zu `coach?` (5.355 Einträge in der Liste: 3.853 DE, 1.249 EM, 253 IR) und `report?` (1.001 Einträge) wurden über die CSV-Ausgabe der Trefferliste heruntergeladen und nach dem jeweils anderen Wortbestandteil durchsucht.

- In der `coach?`-Liste enthält kein Markenwortlaut „report“ oder „bericht“. Die einzigen Einträge mit der Zeichenfolge „rep“ sind drei Marken ohne Bezug zu „Report“ (Unionsmarke 006023485 „The Entrepreneurial Time System“, abgelaufen; Unionsmarke 014576367 „ENTREPRENEUR COACHING“, zurückgenommen; DE 3020162112119, ein Repetitorium mit Coaching, eingetragen).
- In der `report?`-Liste enthält kein Markenwortlaut „coach“.

Quelle für alle Zahlen: DPMAregister, Smartsearch und Trefferliste, abgerufen am 15.12.2026, https://register.dpma.de/DPMAregister/marke/erweitert?fromSmartSearch=true&queryString=coachreport

**Ergebnis:** Register abgefragt, kein Treffer. Im DPMAregister gibt es keine deutsche Marke, keine Unionsmarke und keine internationale Marke mit „Coachreport“, „Coach Report“, „Coach-Report“, „CoachReports“, „Coaching Report“ oder „Coachingreport“ im Wortlaut, gleich in welcher Klasse und gleich in welchem Status.

**Grenzen dieser Abfrage.**

- Bildmarken ohne erfassten Wortbestandteil findet eine Textsuche nicht.
- Ob der EM-Bestand im DPMAregister vollständig und tagesaktuell mit dem EUIPO-Register übereinstimmt, wurde nicht geprüft. Die DPMA-Seite zu Datenbestand und Aktualität (https://register.dpma.de/DPMAregister/service/datenbestand) ließ sich ohne laufende Sitzung nicht lesen.
- Ob internationale Registrierungen, die nur die EU benennen (nicht Deutschland), im IR-Bestand des DPMAregister stehen, ist nicht belegt. Dafür ist die direkte Abfrage bei EUIPO oder WIPO nötig (siehe unten).
- Eine Ähnlichkeitssuche (phonetisch, unscharf) bietet die Smartsearch nicht. Geprüft wurden nur Wortbestandteile und Rechtstrunkierung.

## EUIPO eSearch plus

**Was versucht wurde.** Abruf von `https://euipo.europa.eu/eSearch/` und einer direkten Such-Adresse (`https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/coachreport`) am 15.12.2026. Die Verbindung brach ab (Zeitüberschreitung beziehungsweise „ECONNRESET“). Die neue Suchseite `https://www.euipo.europa.eu/en/search` antwortete mit HTTP 403. Eine offene Abfrage-Schnittstelle ohne Anmeldung gibt es nicht.

**Ergebnis:** nicht geprüft (Register nicht abfragbar).

**So prüft man es von Hand (etwa fünf Minuten):**

1. https://euipo.europa.eu/eSearch/ im Browser öffnen, Reiter „Trade marks“.
2. Im Suchfeld nacheinander `coachreport`, `coach report` und `*coach*report*` eingeben, Suche starten.
3. Über „Advanced search“ zusätzlich bei „Nice class“ die Klassen `9`, `41`, `42` setzen und mit „Trade mark name“ = `coach report` (Option „Contains“ beziehungsweise Platzhalter `*`) suchen.
4. Status nicht einschränken, damit auch Anmeldungen und gelöschte Marken erscheinen.

## TMview

**Was versucht wurde.** Die Oberfläche `https://www.tmdn.org/tmview/` ist eine JavaScript-Anwendung. Der Abruf mit WebFetch lieferte keinen Inhalt. Die Such-Schnittstelle hinter der Oberfläche (`https://www.tmdn.org/tmview/api/search/results`) antwortete auf eine direkte Anfrage mit „Request Rejected“ (Web-Application-Firewall). Diese Sperre wurde nicht umgangen.

**Ergebnis:** nicht geprüft (Register nicht abfragbar).

**So prüft man es von Hand (etwa fünf Minuten):**

1. https://www.tmdn.org/tmview/ öffnen.
2. Im Suchfeld `coachreport` eingeben, Suche starten.
3. Links im Filter „Offices“ mindestens `EM` (EUIPO), `DE` (DPMA) und `WO` (WIPO) zulassen, bei „Nice class“ `9`, `41`, `42`.
4. Danach `coach report` und `coach-report` wiederholen. In der erweiterten Suche „Trade mark name“ mit dem Operator „Contains“ oder „Is similar to“ prüfen, um auch nahe Zeichen zu sehen.

## WIPO Global Brand Database

**Was versucht wurde.** Der Abruf von `https://branddb.wipo.int/en/quicksearch?by=brandName&v=coachreport` lieferte eine Seite, die vor der Suche ein Rechenrätsel als Bot-Schutz verlangt (ALTCHA). Dieser Schutz wurde nicht umgangen.

**Ergebnis:** nicht geprüft (Register nicht abfragbar).

**So prüft man es von Hand (etwa fünf Minuten):**

1. https://branddb.wipo.int/ öffnen.
2. Im Feld „Brand name“ `coachreport` eingeben, Suche starten.
3. Filter „Designation“ auf `DE` und `EM` setzen, Filter „Nice class“ auf `9`, `41`, `42`. Den Status nicht einschränken.
4. Danach `coach report` wiederholen und die Ähnlichkeitssuche (Option „fuzzy“ beziehungsweise „similar“) einschalten.

## Apps im App Store und bei Google Play

**Apple App Store.** Abgefragt über die öffentliche iTunes-Suchschnittstelle (`https://itunes.apple.com/search?term=…&country=…&entity=software`) für die Länder DE, US und GB mit den Begriffen `coachreport` und `coach report`, je bis zu 50 Ergebnisse, am 15.12.2026. Keine App trägt „Coachreport“ oder „Coach Report“ im Namen. Die einzige App, deren Name beide Wörter enthält, heißt „LitKeep: AI Book Report Coach“ (Buchberichte, kein Sportbezug), https://apps.apple.com/de/app/litkeep-ai-book-report-coach/id6761290990 . Im deutschen Store lieferte `coachreport` gar kein Ergebnis.

**Google Play.** Abgefragt über die Suchseiten `https://play.google.com/store/search?q=coachreport&c=apps&hl=de&gl=DE` und dieselbe Seite mit `"coach report"`, am 15.12.2026. Keine der angezeigten Apps heißt „Coachreport“ oder „Coach Report“. Die Ergebnisse sind Trainingstagebücher und Fitness-Apps (zum Beispiel „V-Core – Running Intelligence“, „Raout: Trainingstagebuch“, „Pivot - Coaching Platform“). In den Beschreibungen einiger Apps heißt eine Funktion „Coach-Report“ oder „Coach Report“, etwa eine Zusammenfassung aus einem Fitness-Tagebuch oder eine Statistikseite in einem Poker-Trainer. Das sind Funktionsnamen innerhalb anderer Apps, keine Produktnamen. Die Suchseite zeigt nur die erste Ergebnisseite.

## Domains

| Domain | Stand am 15.12.2026 | Quelle |
|---|---|---|
| `coachreport.de` | vergeben (Status „connect“, letzte Änderung 08.03.2017). Ein Aufruf per HTTP leitet weiter auf `http://www.rauen.de/coaching-report.html`. | Whois der DENIC (`whois.denic.de`), HTTP-Abruf von `http://coachreport.de/` |
| `coachreport.com` | vergeben seit 08.04.2006, läuft bis 08.04.2027. Die Webseite antwortete mit HTTP 406 (Schutzfilter des Servers), ein Produkt war nicht zu sehen. | RDAP über https://rdap.org/domain/coachreport.com |
| `coachreport.app` | nicht registriert („coachreport.app not found“) | RDAP der Registry, https://pubapi.registry.google/rdap/domain/coachreport.app |
| `coachreport.io` | nicht registriert („Domain not found.“) | Whois der Registry (`whois.nic.io`) |

**Zu `coachreport.de`.** Die Zielseite gehört zur RAUEN Group, einem Anbieter aus der Coaching-Branche. „Coaching-Report“ ist dort ein Wissensbereich mit Zahlen und Fakten zum Thema Coaching. Ein Markenzeichen (®) steht auf der Seite nicht. Quelle: https://www.rauen.de/coaching-report.html , abgerufen am 15.12.2026. Im DPMAregister ergab `coaching-report` und `coachingreport` keinen Treffer (siehe oben). Unter dem Begriff `rauen` findet das DPMAregister 48 Marken, darunter keine mit „Report“ im Wortlaut.

## Gleichnamiges Produkt: CoachReport unter coachreport.ai

Die Websuche fand ein Produkt namens „CoachReport“ unter https://coachreport.ai/ (abgerufen am 15.12.2026). Es ist ein browserbasiertes Werkzeug, mit dem Trainer\*innen im Jugendfußball (U5 bis U18) aus Notizen KI-gestützte Entwicklungsberichte für Eltern erzeugen. Laut Seite stammt es aus Großbritannien und ist der Handelsname einer in England und Wales eingetragenen Gesellschaft. Neben dem Namen steht kein ® oder ™. Eine App im App Store oder bei Google Play erwähnt die Seite nicht, und die Store-Abfragen oben fanden keine.

Im DPMAregister gibt es keine Marke „Coachreport“ in den Beständen DE, EM und IR (siehe oben). Auch die Suche nach dem Firmennamen des Betreibers als Inhaber ergab keine Marke mit „Coach“ oder „Report“ im Wortlaut. Ob für dieses Produkt eine britische Marke beim UK IPO besteht oder angemeldet ist, wurde nicht geprüft. Eine britische Marke wirkt nicht in Deutschland oder der EU; sie wäre aber ein Hinweis auf eine mögliche spätere Anmeldung bei EUIPO oder WIPO.

Quelle der Websuche: Suche nach `"CoachReport" app` am 15.12.2026; Treffer https://coachreport.ai/blog und https://coachreport.ai/templates .

## Websuche zu Marken

Websuchen nach `"coachreport" trademark` und `"Coach Report" Marke OR trademark EUIPO OR DPMA OR USPTO` am 15.12.2026 fanden keine eingetragene oder angemeldete Marke „Coachreport“ oder „Coach Report“. Die Treffer betrafen Marken „COACH“ (vor allem die Modemarke) und eine kanadische Zeitschrift „Coaches Report“ (https://sportlaw.ca/coaches-as-innovators/). Websuchen sehen die Register nicht direkt; sie ersetzen die Abfragen bei EUIPO, TMview und WIPO nicht.

## Nicht geprüft

- EUIPO eSearch plus, TMview und WIPO Global Brand Database (Wege zur Handprüfung oben in den jeweiligen Abschnitten).
- UK IPO für das Produkt unter `coachreport.ai`: https://www.gov.uk/search-for-trademark öffnen, „Start now“ wählen, nach Wortlaut suchen und `coachreport` eingeben, Suche starten (etwa zwei Minuten).
- Inhalt der Webseite unter `coachreport.com` (Server lehnte den Abruf ab): im Browser `https://coachreport.com` aufrufen und nachsehen, ob dort ein Produkt angeboten wird.
- Phonetisch oder unscharf ähnliche Zeichen außerhalb der Wortbestandteile „coach…“ und „report…“ (zum Beispiel „Kochreport“, „Coach Rapport“).

## Wiederholung 2026-12-20

Zweiter Lauf vor der Veröffentlichung des Repos, wie Spec 22 verlangt. Alle Abfragen stammen vom 20.12.2026. Es gibt keine rechtliche Bewertung, nur Befunde. Anders als am 15.12. ließen sich diesmal alle drei Register abfragen: DPMAregister wie beim ersten Mal über die Smartsearch-Schnittstelle, EUIPO eSearch plus und TMview über einen echten Browser (die Seiten laufen dort normal, die Sperren vom ersten Lauf galten nur für Skriptabrufe). Kein Konto, keine Anmeldung, keine Formulare; bei beiden EU-Seiten wurden nur die optionalen Cookies abgelehnt.

### Übersicht

| Register | Suchbegriff | Datum | Treffer |
|---|---|---|---|
| DPMAregister (DE, EM, IR) | `coachreport` | 20.12.2026 | 0 |
| DPMAregister | `coach report` | 20.12.2026 | 0 |
| DPMAregister | `coach-report`, `coachreports`, `coachrep?`, `coach*report*` | 20.12.2026 | je 0 |
| DPMAregister | `coaching report`, `coaching-report`, `coachingreport` | 20.12.2026 | je 0 |
| EUIPO eSearch plus (Unionsmarken) | `coachreport` | 20.12.2026 | 0 |
| EUIPO eSearch plus | `coach report` | 20.12.2026 | 0 |
| EUIPO eSearch plus | `*coach*report*`, `coach-report`, `coachreports`, `coaching report` | 20.12.2026 | je 0 |
| TMview (alle teilnehmenden Ämter) | `coachreport` | 20.12.2026 | 0 |
| TMview | `coach report` | 20.12.2026 | 9, davon keiner bei DE, EM oder WO |
| TMview | `coach-report` | 20.12.2026 | 9 (dieselben wie bei `coach report`) |
| TMview | `coachreports` | 20.12.2026 | 0 |
| TMview | `coaching report` | 20.12.2026 | 5 (Teilmenge der 9) |

**Ergebnis:** Keine Marke „Coachreport“ oder „Coach Report“ in Deutschland, als Unionsmarke oder als internationale Registrierung, in keiner Klasse und keinem Status. Der Befund vom 15.12. hat sich bestätigt und ist um EUIPO und TMview ergänzt, die damals nicht abfragbar waren. Die einzigen Treffer stammen aus TMview und liegen bei Ämtern außerhalb Deutschlands und der EU-Ebene (USA, Australien, Kolumbien, Portugal); keiner berührt Coachreport für Software (Klasse 9 und 42) oder Unterricht (Klasse 41) im Schneesport (Einschätzung je Treffer unten).

### DPMAregister

**Was abgefragt wurde.** Dieselbe Schnittstelle wie am 15.12.: `https://register.dpma.de/DPMAregister/smartsearch?queryString=<Begriff>`, ausgewertet wurde das Feld `marHits` (Marken in den Beständen DE, EM und IR, alle Status). Begriffe und Schreibweisen wie im ersten Lauf.

**Gegenprobe.** `DPMAdirektWeb` ergab wie beim ersten Mal 1 Treffer.

| Suchbegriff | Treffer 15.12. | Treffer 20.12. |
|---|---|---|
| `coachreport` | 0 | 0 |
| `coach report` | 0 | 0 |
| `coach-report` | 0 | 0 |
| `coachreports` | 0 | 0 |
| `coachrep?` | 0 | 0 |
| `coaching report` | 0 | 0 |
| `coaching-report` | 0 | 0 |
| `coachingreport` | 0 | 0 |
| `coach*report*` | 0 | 0 |
| `coach` | 1.734 | 1.730 |
| `coach?` | 5.367 | 5.357 |
| `report?` | 1.004 | 1.001 |

Die großen Listen `coach?` und `report?` wurden diesmal nicht erneut als CSV heruntergeladen und gegeneinander durchsucht. Ihre Zahlen sind seit dem 15.12. leicht gesunken, nicht gestiegen; eine neue Marke mit beiden Bestandteilen hätte außerdem bei `coach report` oder `coach*report*` angeschlagen.

Quelle: DPMAregister, Smartsearch, abgerufen am 20.12.2026, https://register.dpma.de/DPMAregister/marke/erweitert?fromSmartSearch=true&queryString=coachreport

### EUIPO eSearch plus

**Was abgefragt wurde.** Einfache Suche unter https://euipo.europa.eu/eSearch/ im Browser, Begriff ins Suchfeld eingegeben, Reiter „Trade marks“ ausgewertet. Die einfache Suche durchsucht Marken, Designs, Inhaber und Vertreter in einem Lauf; der Status wurde nicht eingeschränkt.

**Gegenproben.** `coach` ergab 1.393 Marken, `*report*` ergab 504 Marken. Die Suche liefert also echte Ergebnisse, und der Platzhalter `*` wirkt.

| Suchbegriff | Marken | Designs | Inhaber |
|---|---|---|---|
| `coachreport` | 0 | 0 | 0 |
| `coach report` | 0 | 0 | 0 |
| `*coach*report*` | 0 | 0 | 0 |
| `coach-report` | 0 | 0 | 0 |
| `coachreports` | 0 | 0 | 0 |
| `coaching report` | 0 | 0 | 0 |

**Klassenfilter.** Die Einschränkung auf die Klassen 9, 41 und 42 über „Advanced search“ wurde nicht gesetzt, weil schon die Suche ohne Klassenfilter null Treffer ergab; ein Filter kann die Zahl nur verkleinern.

Quelle: EUIPO eSearch plus, abgerufen am 20.12.2026, https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/coachreport

### TMview

**Was abgefragt wurde.** Suche im Feld „Wortlaut der Marke“ mit dem Operator „Enthält“ unter https://www.tmdn.org/tmview/ im Browser, ohne Einschränkung nach Amt, Klasse oder Status. Ausgewertet wurde die Antwort der Such-Schnittstelle der Seite (`api/search/results`, Feld `totalResults`), die der Browser beim Suchen selbst abruft. „Enthält“ findet bei zwei Wörtern Marken, die beide Wörter irgendwo im Wortlaut tragen, auch weit auseinander.

**Gegenprobe.** `coach` ergab 46.347 Marken weltweit.

**Treffer zu `coach report` und `coach-report` (9, identisch):**

| Marke | Amt, Nummer | Inhaber | Klassen | Status | Berührt Coachreport? |
|---|---|---|---|---|---|
| COACH'S REPORT | US, 74399257 (angemeldet 1993) | Upper Deck Company, The | 16 | beendet | Nein. Nächster Wortlaut, aber US-Marke, erloschen, Klasse 16 (Druckerzeugnisse, Sammelkarten), keine Wirkung in DE oder der EU. |
| CREDIT REPORT CREDITCOACH Q | US, 97290706 (2022) | Sumrall, Quintel | 41 | eingetragen | Nein. Anderes Zeichen („Creditcoach“, Kreditberatung), nur USA. |
| CONCENTRIC HEALTH CONCEPT … HEALTH COACHING … EMPLOYEE REPORTING … | US, 85027476 (2010) | Wellness Partners LLC | 35 | beendet | Nein. Langer Werbetext, Gesundheitsmanagement, erloschen, nur USA. |
| METODOLOGIA DE COACHING BIZ YANTRA – PROGRESS REPORT – ACTION PLAN – … | PT, 050000565767 (2016) | BYZ YANTRA CONSULTING – UNIPESSOAL LDA | 42 | eingetragen | Nein. Portugiesische nationale Marke, Zeichen ist ein langer Methodentitel mit „Biz Yantra“ als Kern; wirkt nicht in Deutschland. |
| METODOLOGIA DE COACHING BYZ YANTRA – PROGRESS REPORT – … | PT, 200000038531 (2016) | BYZ YANTRA CONSULTING – UNIPESSOAL LDA | keine angegeben | eingetragen | Nein. Gleicher Inhaber und Wortlaut wie oben, andere Schutzart im portugiesischen Register. |
| POPULIS PROCESS STRATEGY CULTURE PEOPLE … 2.7 COACHING … 4.2 REPORTS … | AU, 1728382 (2015) | Populis Pty Ltd | 35 | abgelaufen | Nein. Führungsmodell als Wortlaut, abgelaufen, nur Australien. |
| STRATEGIC INTENT + VISION + VALUES … INCIDENTAL COACHING … REPORTING | AU, 2356667 (2023) | Nicholson Sheehan Consulting Pty Ltd | 35 | angemeldet | Nein. Langer Diagrammtext, Unternehmensberatung, nur Australien. |
| W MODEL MANAGEMENT PROCESS … MEASURE, REPORT, COACH AND IMPROVE … | US, 87739441 (2017) | WinSource Group LLC | 35 | beendet | Nein. Langer Diagrammtext, erloschen, nur USA. |
| EL PARCHE DE LOS SEIS – … COACHINO – … REPORTERCO – … | CO, SD2020/0102603 (2020) | Ivan Alberto Giraldo Lopera | 41 | beendet | Nein. Liste von Figurennamen („Coachino“, „Reporterco“), erloschen, nur Kolumbien. |

**Treffer zu `coaching report` (5):** CONCENTRIC HEALTH (US 85027476), beide BYZ-YANTRA-Marken (PT), POPULIS (AU 1728382) und STRATEGIC INTENT (AU 2356667), alle schon in der Tabelle oben.

**Ämter.** Keiner der Treffer stammt vom DPMA (DE), vom EUIPO (EM) oder von der WIPO (WO); damit ergibt auch der in der Handanleitung vom 15.12. vorgesehene Filter auf diese Ämter und die Klassen 9, 41 und 42 null Treffer. Die Ämterliste auf der Startseite von TMview nennt auch GB; `coachreport` ergab über alle Ämter null Treffer, also auch keinen beim UK IPO. Das betrifft das Produkt unter `coachreport.ai` aus dem ersten Lauf, für das eine britische Marke damals offen war. Ob der GB-Bestand in TMview vollständig ist, wurde nicht geprüft.

Quelle: TMview, abgerufen am 20.12.2026, https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=coachreport

### Grenzen dieses Laufs

- Wie am 15.12. nur Wortsuche: Bildmarken ohne erfassten Wortbestandteil und phonetisch ähnliche Zeichen („Kochreport“, „Coach Rapport“) sind nicht abgedeckt. Die Option „Ist ähnlich wie“ in TMview wurde nicht genutzt.
- WIPO Global Brand Database, App-Stores, Domains und Websuche aus dem ersten Lauf wurden nicht wiederholt; Spec 22 verlangt nur die drei Register.
- Anmeldungen der letzten Tage können in allen drei Registern mit Verzögerung erscheinen.
