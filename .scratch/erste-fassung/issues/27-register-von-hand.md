# Was zeigen EUIPO, TMview, WIPO und das britische Register?

Type: task
Mode: AFK im Browser, wo die Seite es zulässt, sonst HITL (Bot-Sperren und Rechenrätsel werden nicht umgangen)
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Die Recherche in „Ist der Name ‚Coachreport‘ markenrechtlich frei?“ (`01-markenrecherche.md`) konnte nur das DPMAregister abfragen. Drei Register und zwei Nebenpunkte blieben offen, weil sie sich per Werkzeug nicht abfragen ließen. Die Handgriffe stehen je Register in [research/01-markenrecherche.md](../research/01-markenrecherche.md).

- EUIPO eSearch plus: `coachreport`, `coach report`, `*coach*report*`, Klassen 9, 41, 42, Status offen.
- TMview: dieselben Begriffe, Ämter EM, DE und WO, dazu die Ähnlichkeitssuche.
- WIPO Global Brand Database: dieselben Begriffe, Benennung DE und EM, dazu die Ähnlichkeitssuche.
- UK IPO: Gibt es eine britische Marke für das gleichnamige Produkt unter `coachreport.ai`?
- `coachreport.com`: Wird dort ein Produkt angeboten?

Die Antwort hält je Register fest, was gesucht wurde, und je Treffer Zeichen, Registernummer, Inhaber, Klassen, Status und Schutzgebiet. Keine rechtliche Bewertung.

## Answer

Alle fünf Punkte sind geprüft, abgerufen am 15.12.2026 über die normalen Suchoberflächen im Browser. Keine Seite verlangte ein Rätsel oder eine Anmeldung. Ausführliche Befunde, Gegenproben und Such-Adressen: [research/27-register-von-hand.md](../research/27-register-von-hand.md). Keine rechtliche Bewertung.

- **EUIPO eSearch plus** (https://euipo.europa.eu/eSearch/): `coachreport`, `coach report`, `coach-report`, `*coach*report*` je 0 Treffer, alle Status, alle Klassen. Die erweiterte Suche „Name enthält coach“ und „Name enthält report“ ergibt 0; „contains“ findet dort auch Teilwörter (Gegenprobe „STAGECOACH“). Ergebnis: Register abgefragt, kein Treffer. Hinweis: Fertige Such-Adressen liefern bei eSearch plus immer 0 Treffer, auch für `coach`; nur Eingaben ins Suchfeld sind belastbar.
- **TMview** (https://www.tmdn.org/tmview/, alle 81 Ämter einschließlich EM, DE, WO, GB): `coachreport` 0 Treffer, auch unscharf. „Enthält coach report“ bzw. `coach-report`: 9 Marken weltweit, keine bei EUIPO, DPMA, WIPO oder UKIPO. Die unscharfe Suche `coach report`, gefiltert auf EM, DE/WO und GB, zeigt in den ersten 30 Treffern je Amt nur Zeichen mit einem der beiden Wörter. Ergebnis: Register abgefragt, kein Treffer im Schutzgebiet DE/EU.
- **WIPO Global Brand Database** (https://branddb.wipo.int/): Wortsuche `coachreport` 0 Treffer. Die unscharfe Suche findet 7 ähnliche Zeichen, die phonetische 37 entfernte; keines enthält „coach“ und „report“. Ergebnis: Register abgefragt, kein Treffer für das Zeichen selbst.
- **UK IPO** (https://trademarks.ipo.gov.uk/ipo-tmtext): „Contains String“ `coachreport` 0 Treffer, „Similar“ `coach report` 0 Treffer, Status „All“. Für das Produkt unter `coachreport.ai` ist keine britische Marke eingetragen oder angemeldet. Ergebnis: Register abgefragt, kein Treffer.
- **coachreport.com**: HTTPS scheitert am Zertifikat (falscher Name), HTTP zeigt nur „Error. Page cannot be displayed. Please contact your service provider for more details.“ Ergebnis: Seite abgerufen, kein Produkt sichtbar.

**Nächstliegende Treffer** (keiner lautet „Coachreport“ oder „Coach Report“):

| Zeichen | Registernummer | Inhaber | Klassen | Status | Schutzgebiet | Link |
|---|---|---|---|---|---|---|
| COACH'S REPORT | 74399257 | Upper Deck Company, The | 16 (Sammelkarten, Poster) | beendet (2001) | USA | https://tsdr.uspto.gov/#caseNumber=74399257&caseType=SERIAL_NO&searchType=statusSearch |
| CatchReport / Catch Report | UK00003925194 | BluecatchAI ltd | 9, 35, 38, 42 | eingetragen (22.09.2023) | Vereinigtes Königreich | https://trademarks.ipo.gov.uk/ipo-tmcase/page/Results/1/UK00003925194 |
| CASHREPORT | 002868719 | DATALOG FINANCE SA | 38 | Anmeldung beendet (13.09.2005) | EU | über WIPO-Suche „resembles coachreport“ |
| CASHREPORT | 99826409 | DATALOG FINANCE SA | 9, 38, 42 | abgelaufen (30.11.2009) | Frankreich | über WIPO-Suche „resembles coachreport“ |
| CATHREPORT | 1203850 | Cardiología Intervencional Ltda. | 9, 42 | eingetragen (29.04.2016) | Chile | über WIPO-Suche „resembles coachreport“ |
| Coach My Sport | UK00003926713 | – | 41 | eingetragen (Anmeldung 26.06.2023) | Vereinigtes Königreich | UK-IPO-Suche „Similar coachreport“ |

Grenzen: Bildmarken ohne Wortbestandteil findet keine der Suchen; unscharfe und phonetische Listen wurden auf den ersten Seiten gelesen; die Ähnlichkeitsauswahl von eSearch plus ist in der Oberfläche ausgeblendet und wurde durch TMview und WIPO ersetzt.
