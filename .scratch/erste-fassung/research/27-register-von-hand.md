# Register von Hand: EUIPO, TMview, WIPO, UK IPO, coachreport.com

Befunde zum Ticket [27-register-von-hand](../issues/27-register-von-hand.md). Es ergänzt die Recherche [01-markenrecherche](01-markenrecherche.md), die nur das DPMAregister abfragen konnte. Alle Abfragen stammen vom 15.12.2026 und liefen über die normalen Suchoberflächen im Browser. Keine Seite verlangte ein Rätsel, eine Anmeldung oder ein Konto. Bei Cookie-Bannern wurde „nur notwendige Cookies“ gewählt. Es gibt keine rechtliche Bewertung, nur Befunde.

## Übersicht

| Quelle | Ergebnis | Art der Prüfung |
|---|---|---|
| EUIPO eSearch plus | kein Treffer für `coachreport`, `coach report`, `coach-report`, `*coach*report*`; kein Unionsmarken-Wortlaut enthält zugleich „coach“ und „report“ | Register abgefragt, kein Treffer |
| TMview (alle 81 Ämter, darunter EM, DE, WO, GB) | kein Treffer für `coachreport`, auch nicht unscharf; `coach report` und `coach-report` finden 9 Marken weltweit, keine bei EUIPO, DPMA oder WIPO | Register abgefragt, kein Treffer im Schutzgebiet DE/EU |
| WIPO Global Brand Database | kein Treffer für `coachreport` als Wortsuche; die unscharfe Suche findet 7 ähnliche Zeichen, darunter „CatchReport“ (UK) und „CASHREPORT“ (EU, beendet) | Register abgefragt, kein Treffer für das Zeichen selbst |
| UK IPO | keine Marke „Coachreport“ oder „Coach Report“, auch nicht in der Ähnlichkeitssuche | Register abgefragt, kein Treffer |
| `coachreport.com` | kein Produkt sichtbar: HTTPS scheitert am Zertifikat, HTTP zeigt nur eine Fehlerseite des Hosters | Seite abgerufen |

Der nächste Treffer über alle Register ist „COACH'S REPORT“, eine US-Marke für Sammelkarten und Poster (Klasse 16), die seit 2001 beendet ist.

## EUIPO eSearch plus

Adresse: https://euipo.europa.eu/eSearch/ , Reiter „Trade marks“.

**Vorsicht bei Such-Adressen.** Wer eSearch plus über eine fertige Such-Adresse öffnet (etwa `https://euipo.europa.eu/eSearch/#basic/1+1+1+1/100+100+100+100/coach`), bekommt bei jedem Begriff „No results“, auch bei `coach`. Die Seite führt die Suche beim ersten Laden offenbar nicht richtig aus. Belastbar sind nur Suchen, die man in der geladenen Seite ins Suchfeld eingibt. Alle folgenden Zahlen stammen aus solchen Eingaben. Ein Hash-Wechsel in der geladenen Seite löst ebenfalls keine Suche aus.

**Grundsuche** (Suchfeld oben, alle Status, alle Klassen):

| Suchbegriff | Unionsmarken |
|---|---|
| `coachreport` | 0 |
| `coach report` | 0 |
| `coach-report` | 0 |
| `*coach*report*` | 0 |
| Gegenprobe `coach` | 1.393 |
| Gegenprobe `*coach*` | 1.393 |

**Erweiterte Suche** („Advanced search“, Feld „Trade mark name“, Operator „contains“, zwei Zeilen mit „and“ verknüpft, alle Status, alle Klassen):

| Kriterien | Treffer |
|---|---|
| Name enthält `coach` und Name enthält `report` | 0 |
| Gegenprobe: Name enthält `coach` und Name enthält `stage` | 8 (darunter 000030437 „STAGE COACH“ und 000128603 „STAGECOACH“) |
| Name enthält `coach` und Name enthält `rep` | 2 |

Die Gegenprobe zeigt, dass „contains“ auch Teilwörter findet („STAGECOACH“). Eine Unionsmarke mit „coach“ und „report“ im Wortlaut, auch zusammengeschrieben, gibt es also nicht. Weil die Suche ohne Klassenfilter schon null Treffer ergibt, ist eine Einschränkung auf die Klassen 9, 41 und 42 überflüssig.

Die beiden Treffer zu `coach` und `rep` enthalten „rep“ nur als Teil von „Entrepreneur“:

| Zeichen | Nummer | Inhaber | Klassen | Status | Schutzgebiet |
|---|---|---|---|---|---|
| ENTREPRENEUR COACHING | 014576367 | Entrepreneur Media, Inc. | 9, 35, 41 | Anmeldung zurückgenommen | EU |
| entreprecoaching | 018418424 | Einzelperson | 35, 41 | eingetragen | EU |

**Ähnlichkeitssuche.** Der Quelltext der Seite enthält für das Feld „Trade mark name“ eine Auswahl „fuzzy (minor variation)“ und „phonetic“, die Oberfläche blendet sie aber aus. Sie wurde nicht benutzt. Die Ähnlichkeitssuche für den EU-Bestand ist über TMview und WIPO abgedeckt (siehe unten).

## TMview

Adresse: https://www.tmdn.org/tmview/ . Die Seite lud im Browser ohne Sperre. Die Suche lief über das Suchfeld „Wortlaut der Marke“, ohne Ämterfilter, also über alle 81 teilnehmenden Ämter. Sie umfassen EUIPO (EM), DPMA (DE), WIPO (WO) und UKIPO (GB).

| Operator | Suchbegriff | Treffer weltweit |
|---|---|---|
| Enthält | `coachreport` | 0 |
| Unscharfe Suche | `coachreport` | 0 |
| Enthält | `coach report` | 9 |
| Enthält | `coach-report` | 9 (dieselben) |
| Unscharfe Suche | `coach report` | 59.644 (nach Relevanz sortiert) |
| Gegenprobe Enthält | `coach` | 46.316 |

**Die 9 Treffer für „Enthält coach report“.** Keiner liegt bei EUIPO, DPMA, WIPO oder UKIPO. Bis auf den ersten sind es lange Slogans oder Schaubild-Marken, in denen „coach…“ und „report…“ irgendwo vorkommen.

| Zeichen | Nummer | Inhaber | Klassen | Status | Amt |
|---|---|---|---|---|---|
| COACH'S REPORT | 74399257 | Upper Deck Company, The | 16 | beendet | USPTO (USA) |
| CREDIT REPORT CREDITCOACH Q | 97290706 | Einzelperson | 41 | eingetragen | USPTO (USA) |
| CONCENTRIC HEALTH CONCEPT … HEALTH COACHING … EMPLOYEE REPORTING … | 85027476 | Wellness Partners LLC | 35 | beendet | USPTO (USA) |
| METODOLOGIA DE COACHING BIZ YANTRA … PROGRESS REPORT … | 050000565767 | BYZ YANTRA CONSULTING - UNIPESSOAL LDA | 42 | eingetragen | INPI (Portugal) |
| METODOLOGIA DE COACHING BYZ YANTRA - PROGRESS REPORT … | 200000038531 | BYZ YANTRA CONSULTING - UNIPESSOAL LDA | – | eingetragen | INPI (Portugal) |
| POPULIS … 2.7 COACHING … 4.2 REPORTS … | 1728382 | Populis Pty Ltd | 35 | abgelaufen | IPA (Australien) |
| STRATEGIC INTENT … INCIDENTAL COACHING … REPORTING … | 2356667 | Nicholson Sheehan Consulting Pty Ltd | 35 | angemeldet | IPA (Australien) |
| W MODEL MANAGEMENT PROCESS … MEASURE, REPORT, COACH AND IMPROVE … | 87739441 | WinSource Group LLC | 35 | beendet | USPTO (USA) |
| EL PARCHE DE LOS SEIS … COACHINO … REPORTERCO … | SD2020/0102603 | Einzelperson | 41 | beendet | SIC (Kolumbien) |

Zu „COACH'S REPORT“: Waren laut TMview „016 - Trading cards, posters“. Anmeldung am 07.06.1993; die WIPO Global Brand Database nennt als Status „Ended (July 6, 2001)“. Link nach dem Adressschema des USPTO (die Seite lud im Test ohne lesbaren Inhalt): https://tsdr.uspto.gov/#caseNumber=74399257&caseType=SERIAL_NO&searchType=statusSearch

**Unscharfe Suche `coach report`, gefiltert nach Amt.** Je Amt wurden die ersten 30 Treffer gelesen, nach Relevanz sortiert.

- EUIPO (1.316 Treffer): nur Zeichen mit „Coach“ (etwa „COACH“, „Coach2Coach“, „MY COACH“, „VIRTUAL COACH“) oder mit „Report“ („REPORT“, „REPORT:“), keines mit beiden Bestandteilen.
- DPMA und WIPO gemeinsam (Filter DE und WO, 2.193 Treffer): ebenso nur „Coach“- oder „Report“-Zeichen. Am nächsten kommen „TDR Transfer-Dokumentation und -Report“ (DE 304680699, abgelaufen) und „WEATHER REPORT:“ (DE 395335825, abgelaufen).
- UKIPO (1.804 Treffer): nur „Coach“-Zeichen und „4Report“ (UK00002603086, Klassen 9 und 42, eingetragen).

Der Versuch, EM zusammen mit DE und WO über die Filterleiste zu setzen, nahm EM nicht mit. EM wurde deshalb getrennt gefiltert (Adresse mit `fOffices=EM`).

Such-Adresse für die Nachprüfung: https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=coach%20report (`criteria=C` = Enthält, `criteria=F` = Unscharfe Suche, Ämterfilter mit `&fOffices=EM`). Wichtig: Nach dem Laden einer Such-Adresse zeigte die Auswahl einmal „Unscharf“, obwohl die Adresse „Enthält“ verlangte. Bei Zweifeln den Operator in der Oberfläche wählen und „Suchen“ klicken.

## WIPO Global Brand Database

Adresse: https://branddb.wipo.int/ . Die Startseite blieb zweimal weiß (die Anwendung startete nicht). Über `https://branddb.wipo.int/en/similarname` lud die Suchmaske. Ein Rechenrätsel erschien nicht.

| Strategie | Suchbegriff | Treffer |
|---|---|---|
| Wortsuche („contains the word“) | `coachreport` | 0 |
| Fuzzy („resembles“) | `coachreport` | 7 |
| Phonetic („sounds like“) | `coachreport` | 37 |
| Wortsuche | `coach report` | 22.680 (Wörter einzeln, nach Relevanz) |
| Wortsuche, Benennung DE | `coach report` | 2.125 |

**Die 7 Treffer der unscharfen Suche `coachreport`:**

| Zeichen | Nummer | Inhaber | Klassen | Status | Schutzgebiet |
|---|---|---|---|---|---|
| CatchReport | UK00003925194 | BluecatchAI ltd (UK) | 9, 35, 38, 42 | eingetragen am 22.09.2023 | Vereinigtes Königreich |
| CATHREPORT | 1203850 | Cardiología Intervencional Ltda. | 9, 42 | eingetragen am 29.04.2016 | Chile |
| coachsport | 3627378 | Einzelperson (Frankreich) | 10, 35, 41 | abgelaufen am 04.02.2019 | Frankreich |
| CASHREPORT | 99826409 | DATALOG FINANCE SA (Frankreich) | 9, 38, 42 | abgelaufen am 30.11.2009 | Frankreich |
| CASHREPORT | 002868719 | DATALOG FINANCE SA (Frankreich) | 38 | Anmeldung beendet am 13.09.2005 | Europäische Union |
| CO CROSSMEDIA REACHREPORT | 6698793 | – | – | eingetragen am 17.05.2023 | Japan |
| COACH Export europe WWW.COACHExport.com | 3316735 | Einzelperson (Frankreich) | 5, 10, 28, 29, 41 | abgelaufen am 06.10.2014 | Frankreich |

Link zu „CatchReport“ beim UK IPO (geprüft, zeigt eine Serie aus „CatchReport“ und „Catch Report“, Verlängerung fällig am 21.06.2033): https://trademarks.ipo.gov.uk/ipo-tmcase/page/Results/1/UK00003925194

**Phonetische Suche `coachreport`.** Die gelesenen Treffer klingen entfernt ähnlich, etwa „QUICKREPORT“ (Japan 2108862, USA 75731420 und 73496900), „COCORPORT“ (Japan 6572146 und 6190735), „QUACKERBOARD“ (USA 8065194) und „AirAsia GoCorporate“ (unter anderem EU 003777869, abgelaufen 2014). Keines enthält „coach“ und „report“.

**Wortsuche `coach report`.** Die Wortsuche verknüpft die Wörter mit ODER und sortiert nach Relevanz. Ganz oben steht „COACH'S REPORT“ (USA 74399257, beendet), danach nur Zeichen aus einem der beiden Wörter. Mit dem Filter „Designation country: DE“ (2.125 Treffer, die Liste enthält auch EU-Marken) stehen oben „Report“-Marken (etwa DE 30613155 „Report“, Klassen 35, 41, 42, eingetragen; EU 003312154 „REPORT“, Klasse 16) und „COACH“-Marken, keine mit beiden Wörtern. Ob der zusätzlich gesetzte Filter „EM“ griff, ließ sich in der Kopfzeile nicht bestätigen; sie zeigte nur DE.

Grenzen: Such-Adressen mit Leerzeichen im Begriff oder mit `rows=100` fielen auf die ganze Datenbank zurück (78 Millionen Einträge). Solche Abfragen wurden verworfen und über die Suchmaske wiederholt.

## UK IPO

Adresse: https://trademarks.ipo.gov.uk/ipo-tmtext („Search for a trade mark by word, phrase and/or image“). Suche nach Wort, Status „All“, alle Klassen, Zeitraum 1876 bis 15.12.2026.

| Suchtyp | Suchbegriff | Treffer |
|---|---|---|
| Similar | `coachreport` | 7 |
| Contains String | `coachreport` | 0 („No trade marks matching your search criteria were found“) |
| Similar, alle Wörter | `coach report` | 0 |
| Gegenprobe Contains String | `catchreport` | 2 (UK00003925194) |

**Die 7 Treffer der Ähnlichkeitssuche `coachreport`:**

| Zeichen | Nummer | Klassen | Status | Anmeldedatum |
|---|---|---|---|---|
| CatchReport | UK00003925194 | 9, 35, 38, 42 | Registered | 21.06.2023 |
| Catch Report (zweites Zeichen derselben Serie) | UK00003925194 | 9, 35, 38, 42 | Registered | 21.06.2023 |
| Choc Creator | UK00003138034 | 7 | Refused | 26.11.2015 |
| CHOP CREATOR | UK00004465005 | 9, 41, 42 | Application Published | 25.10.2026 |
| coach support | UK00917884596 | 35, 36, 45 | Registered | 06.04.2018 |
| Coach My Sport | UK00003926713 | 41 | Registered | 26.06.2023 |
| The CheckReport | UK00002382771 | 35, 45 | Dead | 25.01.2005 |

**Ergebnis für das Produkt unter `coachreport.ai`:** Beim UK IPO ist keine Marke „CoachReport“ oder „Coach Report“ eingetragen oder angemeldet, gleich in welchem Status. Gesucht wurde nach dem Zeichen. Nach dem Firmennamen des Betreibers wurde nicht gesucht, weil die Befunde aus Ticket 01 ihn nicht nennen. Eine Anmeldung, die nach dem Abrufdatum eingeht, erfasst diese Abfrage nicht.

## coachreport.com

Abruf am 15.12.2026:

- `https://coachreport.com/` und `https://www.coachreport.com/`: Der Browser zeigt den Zertifikatsfehler („Datenschutzfehler“). curl meldet „SEC_E_WRONG_PRINCIPAL“: Das Zertifikat passt nicht zum Namen. Die Warnung wurde nicht umgangen.
- `http://coachreport.com/` und `http://www.coachreport.com/`: HTTP 200 vom Server „Apache“. Die Seite besteht nur aus dem Satz „Error. Page cannot be displayed. Please contact your service provider for more details.“ Im Browser endete der Aufruf ohne Seite.

**Ergebnis:** Unter `coachreport.com` wird kein Produkt angeboten oder gezeigt. Die Domain ist laut Ticket 01 seit 2006 vergeben und läuft bis 08.04.2027.

## Grenzen

- Bildmarken ohne erfassten Wortbestandteil findet eine Textsuche nicht.
- Die unscharfen und phonetischen Listen wurden nur auf den ersten Seiten gelesen (nach Relevanz sortiert). Treffer weiter hinten sind weniger ähnlich, aber nicht einzeln geprüft.
- Die Ähnlichkeitssuche von eSearch plus selbst war nicht nutzbar (ausgeblendet). Für den EU-Bestand stehen TMview (Filter EM) und WIPO (unscharf und phonetisch) dafür.
- Alle Register sind Momentaufnahmen vom 15.12.2026.
