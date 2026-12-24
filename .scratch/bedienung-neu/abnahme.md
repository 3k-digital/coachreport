# Abnahme: Bedienung neu (Coachreport 1.1.0)

Stand: 1.1.0+416072d auf der Testinstanz, Branch `bedienung-neu`. Die echte Instanz läuft unverändert mit 1.0.1. Nichts ist gepusht oder zusammengeführt. Die Antworten aus Abschnitt 5 sind enthalten, in der App ist das allein das Datum im PDF.

**Ergebnis vom 2026-12-24: abgenommen.** Alle fünf Aufgaben und alle Handy-Punkte aus Abschnitt 2 passen, auf 1.1.0+416072d. `skipped: vom Betreiber ausgelassen` ist nur der Punkt zu TalkBack. Dazu aus dem Prüfblatt am echten Handy: Ein Report mit Video, Standbild und PDF entsteht im Flugmodus nach einem Neustart der App, und die Report-Datei vom Handy lädt am PC. Beides passt.

## 1. Fünf Aufgaben (Spec 17)

Einhändig am Android-Handy, danach am PC, ohne nachzulesen. Je Aufgabe reicht „ging“ oder die Stelle, an der es stockte.

Vorher: Testinstanz öffnen, „Jetzt aktualisieren“ antippen, falls es angeboten wird. In der Test-App auf dem Handy liegt noch ein Report „Ohne Namen“ von meinen Prüfungen, der kann weg.

- [x] 1. Neuen Report mit Video beginnen und das erste Merkmal bewerten.
- [x] 2. Alle 17 Merkmale bewerten, eines davon nachträglich ändern.
- [x] 3. Eine Stelle bildgenau suchen, ein Standbild übernehmen, einen Hinweis schreiben.
- [x] 4. Drei Fehler in Rangfolge bringen und die Reihenfolge ändern.
- [x] 5. Den Report von gestern öffnen, den Namen nachtragen, das PDF weitergeben.

Am PC zusätzlich einmal nur mit der Tastatur: 1 bis 4, H, Pfeile, Leertaste, Z, S.

## 2. Was nur ein echtes Handy zeigt

- [x] Installierte App: Start hell und dunkel. Auf der Testinstanz bleibt die Statusleiste in beiden Schemata dunkel, das ist richtig so.
- [x] Zurück-Geste vom Rand gegen Wischen und gegen das Ziehen über die Ampel, vor allem ab „Grün“ und „Rot“ am Rand.
- [x] Zwei Finger auf dem Video und neben der Ampel: Es wird keine Farbe gesetzt.
- [x] Zeitleiste ziehen und sofort „Standbild“: Das Standbild zeigt das Bild, das gerade stand. Dasselbe nach ein paar schnellen Sprüngen.
- [x] Drehen beim Bewerten, mit offener Tastatur und mit Notch.
- [x] Hinweis schreiben: Das Feld steht über der Tastatur, das Video bleibt zu sehen.
- [x] Langer Druck auf den aufgeklappten Wortlaut, dann seitlich ziehen: Text wird markiert, das Merkmal wechselt nicht.
- [x] PDF an eine echte App weitergeben, zum Beispiel an eine Nachricht an dich selbst.
- [x] Report öffnen, einige Minuten in die Kamera wechseln, zurückkommen, weiter bewerten, App neu starten: Alles ist noch da.
- [x] Bleibt das Videobild irgendwann stehen, während die Zeit weiterläuft? Am Emulator kam das zweimal vor, seither nicht mehr.
- (skipped) Falls TalkBack zur Hand ist: Ein Wechsel der Station wird angesagt, nach „Nächstes Merkmal“ liest es das neue Merkmal.

`skipped: kein Gerät` ist weiter das iPhone. Die Punkte dafür stehen in Anhang A.

## 3. Wortlaute, die ohne dich entstanden sind

| Wo | Text |
|---|---|
| Neuer Report ließ sich nicht anlegen | „Der Report wurde nicht angelegt. Versuche es noch einmal.“ |
| Löschen, während der Report in einem zweiten Fenster offen ist | „Der Report ließ sich gerade nicht löschen. Er ist in einem anderen Fenster geöffnet.“ |
| Video wird nach der Auswahl geprüft (bis zu 8 Sekunden) | „Video wird geprüft“ |
| Report-Datei auf einen offenen Report gezogen | „Eine Report-Datei lädst du auf der Startseite.“ |
| Video in einem anderen Fenster entfernt, nach fehlgeschlagenem Tausch | „passt nicht mehr auf dieses Gerät“ |
| Handy quer, während eine Meldung zum Video wartet | „Videomeldung: hochkant drehen“ |
| Speichern scheitert, obwohl Platz da ist | „Änderungen werden nicht gespeichert.“ mit „Neu laden“ |
| Erstes Video ließ sich nicht speichern, obwohl Platz da ist | „Das Video ist nicht gespeichert. Der Report bleibt vorerst ohne Video. Bis du die App schließt, spielt es trotzdem.“ mit „Noch einmal versuchen“ |
| Ersatzvideo ließ sich nicht speichern, obwohl Platz da ist | „Das neue Video konnte nicht gespeichert werden.“, neu ist der Knopf „Noch einmal versuchen“ |
| Startseite kann die Reports nicht lesen | „Die Reports lassen sich gerade nicht lesen.“ mit „Neu laden“ |
| Installieren | „Installiert startet … ohne Browserleiste und auch ohne Netz.“ |
| Titel des Fensters | „Fahrt · Coachreport“, „Bewerten · …“, „Fazit · …“, „Teilen · …“ |
| Datenschutzseite | neuer Punkt zum gemerkten Farbschema |

Im Bogen „Neuer Report“ sind bei einem Video, das nicht abspielt, der Knopf „Anderes Video wählen“ und der Satz „Öffne den Report auf dem Handy, mit dem gefilmt wurde.“ entfallen: „Video wählen“ steht ohnehin darunter.

„Video entfernt“ steht nur bis zum Neuladen da, danach heißt es „Video fehlt“; das Dateiformat kennt den Unterschied nicht. „Video fehlt“ erscheint auch nach einem Lesefehler.

## 4. Entscheidungen, die du ansehen solltest

1. Bis 250 ms nach dem automatischen Weiterrücken gehört ein weiterer Tipp auf die Ampel noch zum eben bewerteten Merkmal (R39). So wird ein schnelles Korrigieren nicht zur Bewertung des nächsten.
2. Der Inhaltsbogen zeigt auch am PC die vier Stationen, der Entwurf ließ sie dort weg (R27).
3. Unter dem Pfeil in der Titelzeile steht „offen“ für „noch nicht bewertet“. Wenn du beim ersten Hinsehen „Blatt ist offen“ gelesen hast, nehmen wir das Wort weg.
4. Die drei langen Hinweisbänder (zum Beispiel „in einem anderen Fenster geöffnet“) brauchen am Handy zwei Zeilen.
5. Zwischen 900 und 1200 px Breite rücken die Stationen am PC mit dem Text mit.
6. Das „i“ in „Teilen“ öffnet einen Bogen, statt den Text auszuklappen.

## 5. Offene Fragen

Beantwortet am 2026-12-24.

1. **Datum oben rechts im PDF.** Es ragte etwa 1,4 mm über den rechten Rand, auch schon in 1.0.1. Entschieden: beheben. Erledigt, das Datum endet genau am Rand.
2. **Hotfix für 1.0.1.** Vier Fehler stecken auch in der laufenden Version: Eingaben direkt nach dem Öffnen gehen auf langsamen Geräten verloren, die Seite kann auf dem Handy unter die Browserleiste rutschen, ein Speicherfehler ohne vollen Speicher bleibt stumm, und ein eingefrorener zweiter Tab kann das Speichern aufhalten. Entschieden: kein Hotfix, 1.1.0 bald veröffentlichen.
3. **iPhone.** Entschieden: 1.1.0 erscheint ohne iPhone-Zusage, die Punkte aus Anhang A folgen, sobald eines da ist.
4. **Kontaktangabe im README.** Entschieden: 3K. Eingetragen ist die Adresse, die in der App schon unter „Zusatzerlaubnis“ steht (https://3k-digital.de/impressum), auch in `LICENSE.md` und `ZUSATZERLAUBNIS.md`, die denselben Platzhalter trugen.
5. **Alte Designdatei.** `.impeccable/design.json` enthielt noch die Werte der alten Oberfläche. Entschieden: löschen. Erledigt.

## 6. Kleine Reste

Bekannt und bewusst stehen gelassen.

- „Speicher“ zeigt „0 kB belegt. Kein Report hat ein Video.“, wenn sich die Datenbank gerade nicht lesen lässt.
- Verlässt man „Teilen“, während das PDF entsteht, öffnet sich das Teilen-Menü trotzdem noch.
- Scheitert nur ein Ersatzvideo, sagt das Band „Das Video ist nicht gespeichert.“, obwohl das alte noch da ist. Der Bogen dazu erklärt es richtig.
- Nach einer Störung des Speichers wartet eine nicht gespeicherte Eingabe auf die nächste Eingabe, auf den Wechsel der App oder auf „Neu laden“. Das Band steht so lange da.
- Bleibt das Speichern ohne Fehler einfach hängen, sagt die App das nicht. Die eine bekannte Ursache dafür ist behoben.
- Ein Update in einem zweiten Fenster bricht ein laufendes Kopieren des Videos ab.
- Ist derselbe Report in zwei Fenstern offen, kann das vordere nach einem Ausflug zur Startseite „In einem anderen Fenster geöffnet“ sagen, bis man das andere ansieht. Es geht nichts verloren.
- Auf sehr kleinen Handys (320 x 568) schaut nach der Meldung zu einem nicht abspielbaren Video nur der obere Rand von „Video wählen“ heraus, der Bogen lässt sich schieben.

## 7. Was schon geprüft ist

- **Automatisch**, auf 5876e00: Typprüfung ohne Fehler, 853 Unit-Tests, 966 von 966 Browser-Tests. Nach den Antworten aus Abschnitt 5: 854 Unit-Tests grün, 965 von 966 Browser-Tests. Der eine rote prüfte das schnelle Zuziehen des Blatts und zog dabei genau an der Grenze des Tempos, ab der die App einen Schwung erkennt. Er zieht jetzt deutlich schneller und lief 20 von 20 Mal grün, die App blieb unverändert.
- **Update von 1.0.1:** Ein vollständiger Report (Video, Bewertungen, Hinweis, Standbild, Rangfolge, Maßnahme, Gesamtbild) ist danach unverändert da, die gespeicherten Daten sind vorher und nachher gleich.
- **Android-Emulator mit echten Berührungen:** Spulen, Wischen, Blatt auf und zu, Drehen während der Wiedergabe und beim Schreiben, Doppeltipp, Rangfolge ziehen, Name nachtragen, PDF-Vorschau, Teilen-Menü. Der letzte Stand unterscheidet sich davon nur in vier kleinen Korrekturen; auf ihm liefen Drehen, Schreiben und der Versuch mit zwei Tabs.
- **Zwei Tabs:** Am Emulator hielt ein eingefrorener Tab im Hintergrund das Speichern im vorderen auf, ohne Meldung. Das ist behoben: Im nachgestellten Versuch am PC hingen vorher 12 von 12 Speichervorgängen, danach 0 von 24, am Emulator danach 0 von 12.
- **Gesamtprüfung mit frischem Blick**, einmal für Daten und Fehlerfälle, einmal für die Oberfläche gegen die Spec, danach eine Korrekturrunde und eine Gegenprüfung: kein wichtiger Punkt offen. Noten für die einhändige Bedienung am Handy: Start 9,5, Fahrt 9, Bewerten 9,5, Fazit 9, Teilen 9.
- **Von außen:** Die Testinstanz liefert 1.1.0+416072d, alle Prüfungen der Auslieferung sind in Ordnung.
- `skipped: kein Gerät` für iPhone, iPad, Mac und Samsung Internet. Das echte Android-Handy hat zuletzt Lieferung 2 und einen frühen Stand von Lieferung 3 gesehen, alles danach lief nur am Emulator.

## 8. Danach

Auf dein Wort: Branch nach `master`, Tag `v1.1.0`, Push, Auslieferung auf die echte Instanz, Prüfung von außen. Bis dahin passiert nichts davon.

## Anhang A: iPhone, sobald eines da ist

Installiert auf dem Home-Bildschirm; im Safari-Tab gibt es nur die Installationsseite.

1. Hinweis antippen: Zeitleiste und Werkzeuge gehen, das Video wird kleiner, das Feld steht über der Tastatur. Springt die Seite vorher?
2. „Fertig“ schließt die Tastatur ohne leere Zeile.
3. Video antippen beim Schreiben: Tastatur geht, Video startet nicht. „Merkmal im Wortlaut“, Pfeil und Kreuz zählen beim ersten Tipp.
4. Seite bei offener Tastatur auf und ab ziehen: Kopf und Hinweis bleiben sichtbar.
5. Tastatur dreimal auf und zu: Unten bleibt kein Streifen frei.
6. „Fahrt“ und „Fazit“ mit den Pfeilen über der Tastatur durchgehen: Jedes Feld kommt ins Bild.
7. „Feedback geben“ und der Name in „Teilen“: Bogen steht auf der Tastatur, „Senden“ ist erreichbar.
8. Mit zwei Fingern vergrößern, zurück, dann schreiben: Die Leisten weichen noch.
9. Beim Schreiben die App wechseln und zurückkommen, danach noch einmal schreiben.
10. Langer Hinweis: letzte Zeile antippen. Ist sie zu sehen, bevor du tippst?
11. Feld aktiv, aber keine Tastatur (nach Sperren): Bleibt unten ein Streifen frei?
12. Wort mit offener Autokorrektur und „Fertig“: Welches Wort steht danach da?
13. Seitenzoom 85 % und 115 %: Leisten und Hinweis wie bei 100 %.
14. „Ansehen“ und „Größer“ bei einem PDF mit mehreren Seiten: Reicht der Speicher?
15. Report mit Video öffnen, 10 bis 30 Minuten in andere Apps wechseln, zurückkommen: Spielt das Video wieder, und ist eine neue Bewertung nach einem Neustart der App noch da?
16. Nur auf iOS 17.0 bis 17.3: Bogen öffnen, drehen, Bogen schließen. Die App zeigt keine Fehlerseite.

## Anhang B: Alle Festlegungen beim Bauen

Alles, was ich ohne Rückfrage festgelegt habe, in der Reihenfolge der Entstehung. In Klammern, was es kostet, wenn es falsch war.

**Sichtbar in der App**

- R2: Das Kreuz führt immer zur Startseite, auch wenn der Report über einen Link geöffnet wurde (kleine Änderung an der Navigation).
- R6: Das Band der Testinstanz bleibt in beiden Schemata dunkel (eine Zeile).
- R12: Das Startbild der installierten App ist dunkel, auch im hellen Schema (eine Zeile).
- R13: Ein neuer Report, der sich nicht speichern ließ, zählt als ungespeichert (zwei Einträge).
- R14: Ein Video, das nur für diese Sitzung läuft, bekam immer die Meldung „voll“. Durch R53 ersetzt.
- R16: Nach dem Anlegen läuft das Video von selbst los (ein Aufruf).
- R17: Neuer Satz, wenn ein Report nicht angelegt wurde (ein Satz).
- R18: In sehr niedrigen Fenstern gibt das Video nach, die Ampel nie (nur Randfälle).
- R21: Ein neues Video beginnt bei 0, nicht an der alten Stelle (eine Zeile).
- R23: „Zum Fazit“ wird sofort angeboten, nicht erst nach einer halben Sekunde (wenige Zeilen).
- R25: Wer von Hand das Merkmal wechselt, verwirft das Angebot „Zum Fazit“ (eine Funktion).
- R26: Rechtsbündiger Text in der Vorschau steht genau wie im PDF (ein Text 1,6 mm daneben).
- R27: Die vier Stationen stehen auch am PC im Inhaltsbogen (eine Regel).
- R30, R31: Der zweite Tipp eines Doppeltipps auf etwas, das einen Bogen öffnet oder schließt, tut nichts; seit der Korrekturrunde auch beim Wechsel der Station (ein Modul).
- R34: „Video entfernt“ nur in diesem Fenster, sonst „Video fehlt“ (ein Feld im Dateiformat).
- R38: Ist alles bewertet, öffnet „Alle Merkmale bewertet“ das Blatt (eine Zeile).
- R39, R44: 250 ms nach dem Weiterrücken gehört ein Tipp oder Ziehen auf der Ampel noch zum vorigen Merkmal (eine Konstante, eine Bedingung).
- R40: Vor dem Ersetzen wird gefragt, auch wenn das alte Video nicht lesbar war (eine Frage zu viel).
- R41: Ein Video, das nicht abspielt, lässt sich in „Fahrt“ ersetzen und entfernen (zwei Knöpfe).
- R42: Der Fokusrahmen hat überall das Stahlblau der Schrift (ein Farbwert).
- R43: Die Sperre von 700 ms nach dem Weiterrücken gilt auch fürs Wischen (eine Bedingung).
- R46: „Gesamtbild“ ist mit offener Tastatur mindestens 72 statt 88 px hoch (ein Wert).
- R47: Quer in sehr niedrigen Fenstern sind die Werkzeuge ohne Wort und mindestens 40 px hoch (eine Regel).
- R48: „Zurück zum Bewerten“ ist ein normaler Knopf der App (eine Regel).
- R49: Quer bleiben Nummer, Titel und Stufe stehen, auch wenn eine Meldung zum Video wartet (ein Block).
- R50: Die Prüfung eines gewählten Videos wartet 8 statt 3 Sekunden (eine Zahl).
- R53: Jedes fehlgeschlagene Speichern meldet sich, die Datenbank öffnet sich von selbst neu (zwei Wortlaute).
- R54: Alle Meldungen sehen aus wie im Entwurf, ohne Tönung und mit 14 px (ein Baustein).
- R55: Der Feedback-Bogen behält zwei erklärende Sätze, weil sie Datenschutz erklären (ein Satz).
- R56: Die Stationen am PC sind Links statt Reiter, damit ein Screenreader keine falschen Tasten ansagt (eine Kopfzeile).
- R57: Ein Fenster im Hintergrund liest erst wieder, wenn es sichtbar wird, damit ein eingefrorener Tab das Speichern nicht aufhält. Vor Lieferung 9 noch behoben, obwohl die Korrekturrunde schon zu war (eine Stunde).
- R58: Hält ein Fenster im Hintergrund denselben Report offen, kann das vordere nach einem Ausflug zur Startseite „In einem anderen Fenster geöffnet“ sagen. Bleibt so, weil nichts verloren geht (eine Bedingung).

**Technik und Reihenfolge**

- R1, R3, R4, R9: Übergänge zwischen den Lieferungen, damit nach jedem Schritt alles benutzbar blieb (heute ohne Wirkung).
- R5: Prüfung des Startbilds erst nach deinem Go (heute ohne Wirkung).
- R7, R8: Kontrast der blassen Ampelfelder im Dunkeln, erst verschoben, dann sofort behoben (heute ohne Wirkung).
- R10: Wechsel aus einem offenen Bogen geht erst zurück und dann weiter, damit „Zurück“ stimmt (eine Funktion).
- R11: Höhen in Prozent statt `dvh`, weil die Seite auf dem Handy unter die Browserleiste rutschte (eine Zeile). Kein Hotfix für 1.0.1 ohne dein Wort.
- R15, R20, R29, R33, R37: Kleine Prüfbefunde gleich mit behoben (längere Runden).
- R19: Zwei Tests zum vollen Speicher sind manchmal rot, die Ursache lag vor diesem Vorhaben (inzwischen durch den Speicher-Fix erledigt).
- R22, R24, R28, R32: Aufgaben vorgezogen und parallel gebaut (Konflikte beim Zusammenführen, alle gelöst).
- R35, R36, R45: Zusätzliche Runde zur Absicherung von Speichern und Fokus (ein Commit mehr).
- R51: Lieferungen 6 bis 8 gemeinsam ausgeliefert, Lieferung 9 erst nach der Korrekturrunde (nichts).
- R52: Die Gesamtprüfung hatte zwei Prüfer statt einem (ein Prüfer mehr).
