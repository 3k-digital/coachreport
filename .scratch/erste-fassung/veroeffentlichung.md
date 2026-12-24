# Vermerk zur Veröffentlichung von Coachreport 1.0.0

Plan Task 34, Step 4. Stand 2026-12-20.

## Ausgeliefert

- Version `1.0.0+bb1f0b0`, Tag `v1.0.0` auf `master`, Release `20261220-141719` unter `https://coachreport.3k-digital.de`.
- Vor dem Tag: Typprüfung ohne Befund, 614 Unit-Tests und 214 E2E-Tests bestanden, Produktions-Build grün, Platzhalter-Prüfung der Pflichtseiten sauber.
- Von außen: `scripts/pruef-live.sh` meldet 13 OK (HTTPS, kein `X-Robots-Tag`, Zwischenspeicherung, Service Worker, Manifest, `release.json` mit Commit `bb1f0b0`).
- Am selben Tag `1.0.1+cc49d0c` (Tag `v1.0.1`): „Dr. Arno Krombholz“ überall mit Titel. Tests und `pruef-live.sh` wie oben grün; Punkt 17 aus Runde B ist an PC und Handy bestanden.

## Inbetriebnahme der echten Instanz (Spec 15)

| Punkt | Stand |
|---|---|
| DNS | `A coachreport.3k-digital.de` auf die Server-IP, nur DNS, wie die Testinstanz. |
| Container | `coachreport-static` unter `~/coachreport`, `deploy/site.conf` ohne Kennzeichnung der Testinstanz; Vorlage `server/coachreport/` im Repo `supabase-ops`. |
| Proxy | Block `coachreport.3k-digital.de` im Haupt-Caddy, per Reload ohne Unterbrechung; Zertifikat gültig. |
| Vertrag zur Auftragsverarbeitung | Vereinbarung nach Art. 28 DSGVO mit dem Hoster, liegt dem Betreiber vor. |
| Feedback-Dienst | Coachreport ist als Absender `coachreport` eingetragen; Adresse, Schlüssel und Ziel sind im Build gesetzt. Probe mit gefülltem Honeypot vom Dienst abgewiesen, Schlüssel und Schema werden also angenommen. |
| Löschen nach zwölf Monaten | pg_cron-Job `coachreport-feedback-retention` in Stack C, täglich, löscht nur Zeilen mit `source = 'coachreport'` (Migration `00003` im Feedback-Dienst). |
| Pflichtseiten | Rechtsgrundlagen und Kontakt für Lizenzanfragen eingetragen (Ticket 90). |

## Geräte und Ergebnis

| Gerät, Betriebssystem, Browser | Wo | Ergebnis |
|---|---|---|
| Windows-PC (RTX 3060 Ti), Windows 11, Edge 159 und Chrome 159 | Testinstanz, Runde B | passt: Installation, Offline, Speicher, Ziehen und Ablegen, Report-Datei, echte Kameradateien bis 2,2 GB, HDR-Standbild auf SDR-Bildschirm, großes Video nach Neustart. |
| Windows-PC, Windows 11, Edge 159 | echte Instanz | passt: Übersicht ohne Testinstanz-Band, Feedback-Knopf vorhanden, Datenschutz mit Abschnitt Feedback; echtes Handy-Video hochkant übernommen, spielt, Einzelbild je 16,7 ms. |
| Samsung Galaxy S21 FE, Android 16, Chrome 159 und Samsung Internet 31 | Testinstanz, Runde B | passt: Installation, Offline, Teilen, Querformat, Symbol; echtes 4K-Video von 469 MB nach hartem Beenden; HDR10-Standbild am HDR-Display. |
| iPhone, Mac | — | skipped: Entscheidung des Betreibers am 2026-12-20; die Testinstanz bleibt für Nutzer mit iPhone und Mac offen. |

Belege: `runde-a/`, `runde-b/pruefblatt-runde-b.md`.

## Nach 1.0.0 erledigt (Stand 2026-12-20)

- Punkt 17 aus Runde B: an PC und Handy bestanden, siehe `runde-b/pruefblatt-runde-b.md`.
- Spec 22, rechtliches Gegenlesen: Kilian hat Impressum, Datenschutz und Zusatzerlaubnis am 2026-12-20 gegengelesen und freigegeben.
- Spec 22, Zusage des Mitinhabers: von Dr. Arno Krombholz am 2026-12-16 gegeben.
- Spec 22, Markensuche: am 2026-12-20 wiederholt, in DPMAregister, EUIPO eSearch plus und TMview keine Marke „Coachreport“ oder „Coach Report“ für Deutschland, die EU oder als internationale Registrierung; Befund in `research/01-markenrecherche.md`.

Damit ist aus Spec 22 nichts mehr offen.
