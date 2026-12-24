# Auftrag: Design-Session „Bedienung neu“

Status: freigegeben von Kilian am 2026-12-23, bereit für die Design-Session. Ersetzt die Fassung vom selben Tag (Commit d192438).
Stand: 2026-12-23

## Ziel

Coachreport 1.0.1 funktioniert, wirkt aber wie eine Folge von Formularen: sieben Schrittseiten, große Knöpfe, viel erklärender Text. Die Session entwirft Navigation, Seitenaufbau, Gesten, Oberfläche und Bewegung neu, für Handy und PC, hell und dunkel. Ergebnis ist ein klickbarer Entwurf, den Kilian am eigenen Handy und am PC abnimmt, und danach ein kurzer Spec für den Umbau. Produktiver Code entsteht in dieser Session nicht.

## Wer, wann, wo

Gefilmt wird am Hang, bewertet wird danach und drinnen: abends im Bett, in der Hütte oder als Büroarbeit am Schreibtisch. Bedienung am Berg ist kein Maßstab mehr. Daraus folgen vier Leitlinien, in dieser Reihenfolge:

1. **Das Video ist die Bühne.** Jede Leiste rechtfertigt ihre Höhe gegen das Video. Im Zweifel fällt sie weg.
2. **Daumen zuerst.** Am Handy liegt Häufiges unten, Seltenes oben. Was man je Merkmal braucht, liegt in der unteren Bildschirmhälfte. Der Kopf zeigt an, er wird nicht gebraucht.
3. **Der PC ist kein Nachtrag.** Er wird im selben Entwurf mitgestaltet, dicht und mit Tastatur.
4. **Hell und dunkel sind gleichwertig.** Kein Bildschirm entsteht nur in einem Schema.

## Was fest bleibt

- Schriften, Ecken von 0 und 2 px, keine Schatten und die vier Ampelfarben aus `DESIGN.md`. Kupfer höchstens einmal je Seite und nie beim Bewerten.
- Inhalt und Optik des PDF (immer hell), Report-Format 1, Speicherschicht, Katalog.
- Begriffe aus `GLOSSARY.md`.
- Das Video wird nie beschnitten und nie verdeckt.
- Jede Ampelstufe trägt ihren Namen. Ausnahme ist die Ampelspalte neben dem Video, siehe „Bewerten am Handy“.
- Text hält 4,5:1, Kanten von Bedienelementen 3:1, in beiden Schemata.

## Was dafür fällt

Diese Regeln aus Spec und `DESIGN.md` widersprechen dem Vorhaben. Der Entwurf darf sie brechen, der Spec am Ende ersetzt sie ausdrücklich:

- „Kein dunkles Schema“ (Spec 2 und 14, `DESIGN.md`).
- Knöpfe ab 48 px, Ampel 64 px, Listenzeilen 72 px und die Videoleiste als einzige Ausnahme (Spec 14, `DESIGN.md`). Neue Maße unter „Größen“.
- Der Hinweis „Bitte halte das Handy hochkant“ beim Bewerten (Spec 6.6, Ticket 51). In den anderen Stationen bleibt er.
- „Keine weiteren Tasten“ (Ticket 63). Der Grund war, dass am PC noch niemand bewertet hatte.
- „Ein Menü gibt es nirgends“ (Spec 6.2) und „Kein Menü“ (`DESIGN.md`, Kopfzeile).
- „Wischen und langes Drücken gibt es nicht“ (Spec 6.1): Wischen kommt, langes Drücken bleibt draußen.
- Die sieben Schritte als eigene Seiten mit „Weiter: …“ im Fuß und die Report-Seite als Drehscheibe (Spec 6.2).
- Kopfzeile, Ampelstreifen, zweizeilige Videoleiste und Fuß als vier eigene Leisten (Spec 5.4 und 6.3).
- Hoch gefilmtes Video in rund 47 % der Höhe mit Kurztitel und benannten Stufen daneben (Spec 6.3 und 14).

## Größen

| Wo | Trefferfläche mindestens |
|---|---|
| Ampel, Werkzeugleiste, Hauptknopf am Handy | 44 px |
| Alles andere am Handy | 40 px |
| PC mit Maus (`pointer: fine`) | 32 px |
| Tablet und Touch-Laptop (`pointer: coarse`) | wie am Handy |

- Kleiner als 40 px wird es am Handy nicht: Einhändig im Liegen trifft der Daumen ungenauer als am Tisch.
- Eine Leiste darf flacher aussehen als ihre Trefferfläche. Die Zeitleiste ist 36 px hoch, ihre Fläche ragt ins Video.
- Eingabefelder behalten 16 px Schrift, sonst vergrößert Safari am iPhone beim Antippen die Seite.

## Hell und dunkel

- Das Schema folgt dem Gerät. Im Menü lässt es sich umstellen: Gerät, Hell, Dunkel.
- Grundlage ist das dunkle Schema der 3K-Marke (`tokens.css` im Design-Hub, `3k-brand/`), keine umgekehrten hellen Farben.
- Die vier Ampelfarben bleiben gleich. Auf den drei dunklen Gründen halten sie mindestens 3:1 (knappster Wert Rot auf der tiefen Fläche, 3,09:1). Rahmen und Haken der gewählten Stufe werden im Dunkeln weiß.
- Neu zu bestimmen: die Farbe für „unbewertet“ und die Kante auf Flächen. Die Kante der Marke hält 3:1 nur auf dem Grund, auf Flächen sind es 2,79:1 und 2,54:1.
- Seitengrund und Videofläche unterscheiden sich im Dunkeln kaum (1,03:1). Eine Haarlinie trennt sie.
- Auch Statusleiste, Startbild der installierten App und Rollbalken folgen dem Schema.
- Prüfen: Samsung Internet dunkelt helle Seiten selbst ab und trübt dabei die Ampel (Ticket 95). Ob ein eigenes dunkles Schema das verhindert, zeigt erst das Gerät.

## Bedienkonzept

### Start
Eine Seite, keine Bottom-Nav und keine zweite Seite „Reports“. Am Handy ist sie von unten nach oben gebaut:

- **Ganz unten, fest:** „Neuer Report“ über die volle Breite, der eine Kupferknopf.
- **Direkt darüber, fest:** „Weiter bei ‹Fahrer\*in›“ mit Ampelstreifen und Stand, der zuletzt geänderte Report. Ein Tipp führt zum ersten offenen Merkmal.
- **Darüber:** die übrigen Reports als Liste, der neueste zuerst. Wenige Einträge liegen unten an, nicht oben.
- **Kopf:** nur der Name der Instanz und ein Zeichen für das Menü.
- **Menü** (Bogen von unten): Speicher, Schema, Installieren, Feedback, Über, Impressum, Datenschutz. Impressum und Datenschutz bleiben mit höchstens zwei Tipps erreichbar.
- **Ohne Report** erklären drei kurze Zeilen die App: Video, Ampel, PDF. Dazu der Satz, dass Videos auf dem Gerät bleiben.
- Am PC gilt die Daumenregel nicht: „Weiter bei“ und „Neuer Report“ stehen oben, darunter die Tafel mit Spalten.

### Neuer Report
- „Neuer Report“ öffnet einen Bogen von unten: Disziplin (vorbelegt mit der letzten), „Video wählen“, „Ohne Video beginnen“, „Report-Datei laden“ und der kurze Satz zum Einverständnis beim Filmen.
- Nach der Videowahl steht man sofort beim ersten Merkmal. Das Video spielt, während die Kopie noch läuft; das kann die App heute schon.
- Name, Coach, Datum und Fahraufgabe kommen später in der Station „Fahrt“. Fehlt der Name, sagt es die Station „Teilen“.
- Ziel: 4 Tipps vom Start bis zur ersten Bewertung statt heute 7. Beim allerersten Report kommt je ein Tipp für die Disziplin dazu.

### Vier Stationen

| Station | Inhalt heute |
|---|---|
| Fahrt | Angaben und Video, Gesamtbild |
| Bewerten | Merkmale bewerten |
| Fazit | Fehler in Rangfolge, Korrekturmaßnahmen |
| Teilen | PDF und Report-Datei |

- Der Report ist eine normale Seite, kein Sheet. Zwei Griffe übereinander lösen sich sonst gegenseitig aus. Es gibt höchstens ein Blatt je Bildschirm.
- Jede Station behält eine Adresse, damit Neuladen, Zurück-Taste und Links weiter gehen. Die alten Adressen führen zur passenden Station.
- **Inhaltsbogen:** der eine Ort zum Springen. Er zeigt die vier Stationen mit ihrem Stand, darunter alle Merkmale mit ihrer Stufe, und öffnet sich beim aktuellen Merkmal. Hier wählt man auch Merkmale ab. Am Ende stehen „Zur Startseite“ und „Report löschen“ mit Rückfrage.
- Am Handy öffnet ihn ein Zeichen links in der Zeile mit dem Kurztitel, also in Daumennähe. Ein Tipp auf den Kopf tut dasselbe.
- Am PC stehen die vier Stationen als Reiter in der Kopfzeile.
- Fazit: Die drei Ränge liegen am Handy unten, die bewerteten Merkmale rollen darüber. Antippen setzt den nächsten freien Rang, Ziehen am Griff ändert die Reihenfolge.
- Teilen: „PDF weitergeben“ steht unten in der Leiste, in Kupfer.

### Bewerten am Handy

Leisten bei 360 × 680 px, von oben nach unten:

| Leiste | Höhe heute | Höhe neu | Inhalt neu |
|---|---|---|---|
| Kopf mit Ampelstreifen | 102 px | 44 px | Schließkreuz, Titel, Zähler; der Streifen direkt darunter ohne eigene Zeile |
| Zeitleiste | 82 px (Videoleiste) | 36 px | Bild zurück, Spur, Bild vor, Zeit |
| Zeile mit Kurztitel | keine | 40 px | Inhaltsbogen, Kurztitel, gewählte Stufe als Wort |
| Werkzeugleiste | 77 px (Fuß) | 44 px | voriges Merkmal, Zeitlupe, Abspielen, Standbild, nächstes Merkmal |

- Der Zähler schließt rechts bündig mit dem Ampelstreifen ab.
- **Werkzeugleiste:** fest am unteren Rand, fünf gleich breite Felder, Abspielen in der Mitte. Zeitlupe und Standbild tragen einen kleinen Namen unter dem Zeichen. Sie zeigt nur, was gerade geht: ohne Video nur die Pfeile, „Standbild“ nur beim Bewerten.
- Vom ersten und letzten Merkmal führen die Pfeile zur Station davor und danach, in den anderen Stationen immer.
- Die Leisten wirken leiser als heute: Zeichen statt gerahmter Knöpfe, Haarlinien statt gefüllter Flächen.
- Bei offener Tastatur verschwinden Zeitleiste und Werkzeugleiste, das Video schrumpft wie heute auf rund 27 %, der Platz gehört dem Eingabefeld.
- Lange Kurztitel (bis 56 Zeichen im Katalog) laufen über zwei Zeilen und werden nicht abgeschnitten.

**Hoch gefilmtes Video, Handy hochkant**
- Das Video steht links in voller Höhe zwischen Kopf und Zeitleiste: rund 290 × 516 px statt heute 179 × 319 px, die 2,6-fache Fläche.
- Rechts bleibt eine Spalte von rund 70 px für die Ampel: vier Felder ohne Text, je mindestens 44 × 44 px, als Stapel am unteren Ende. Die Reihenfolge ist immer Grün, Gelb, Orange, Rot von oben nach unten.
- Das Blatt hat zwei Raststufen: klein (nur die Zeile mit Kurztitel) und groß (Hinweis und Standbilder). In der großen schrumpft das Video auf rund 36 % der Höhe, für die Eingabe bleiben rund 270 px.

**Quer gefilmtes Video, Handy hochkant**
- Das Video füllt die Breite (360 × 202 px) und wird durch weniger Leisten nicht größer. Das Blatt steht deshalb fest darunter, ohne Griff und ohne Raststufen: rund 350 px für Kurztitel, Hinweis, Standbilder und Ampel.
- Die Ampel liegt ganz unten, direkt über der Werkzeugleiste, als waagerechte Schiene mit Namen. Hinweis und Standbilder rollen darüber.

**Handy quer gehalten (nur Bewerten)**
- Das Video steht in der Mitte, die Werkzeuge links als Spalte, die Ampelspalte rechts. Beide Daumen erreichen alles. Oben entfällt der Kopf, unten liegt die Zeitleiste mit dem Kurztitel.
- Ein quer gefilmtes Video wird so rund 576 × 324 px groß (bei 680 × 360 px), die 2,5-fache Fläche.
- Geschrieben wird hier nicht. Für Hinweis und Inhaltsbogen dreht man zurück. Beim Drehen bleiben Merkmal, Stelle im Video und Eingaben erhalten.

**Ampel**
- Eine Schiene mit vier Stufen: antippen oder mit dem Finger ziehen, sie rastet ein. Erneutes Tippen hebt die Wahl auf.
- Ohne Namen auf den Feldern steht die gewählte Stufe als Wort neben dem Kurztitel, das Feld trägt Rahmen und Haken. Grund: Grün und Rot sind fast gleich hell (1,03:1), bei Rot-Grün-Schwäche trennt sie sonst nur die Position. Für Screenreader behält jedes Feld seinen Namen.

**Automatisch weiter**
- Nach der ersten Wahl einer Stufe ist sie kurz zu sehen (rund 500 ms), dann rückt das nächste offene Merkmal nach. Jede Berührung in dieser Zeit hält an.
- Es rückt nicht nach, wenn man eine vorhandene Bewertung ändert, wenn das Blatt groß ist oder wenn kein Merkmal mehr offen ist. Dann bietet die App das Fazit an.
- Neben einem quer gefilmten Video steht das Hinweisfeld immer offen. Wer etwas schreiben will, tut es vor der Wahl der Stufe oder hält mit einem Tipp ins Feld an.
- Ein voller Durchgang mit 17 Merkmalen braucht so 17 Tipps statt heute 33.
- Im Entwurf abschaltbar, damit Kilian beides vergleicht.

### Bewerten am PC
- Die Aufteilung aus Ticket 19 bleibt: Video links, Merkmal rechts, bei hoch gefilmtem Video die Liste aller Merkmale als dritte Spalte. Leisten, Felder und Abstände werden dichter, der Gewinn geht an Video und Hinweisfeld.
- Neue Tasten: 1 bis 4 wählen Grün, Gelb, Orange, Rot, dieselbe Ziffer hebt die Wahl auf. Pfeil hoch und runter wechseln das Merkmal. Leertaste, Pfeil links und rechts, S und Z bleiben beim Video. Im Textfeld ruhen alle Tasten.
- Ampel und Merkmalswechsel tragen ihre Taste als Kappe wie die Videoleiste.
- Kein automatisches Weiter, weil das Hinweisfeld immer offen daneben steht.
- Auch „Fahrt“ und „Teilen“ nutzen die Breite: Video oder Vorschau links, Eingaben rechts, statt einer schmalen Spalte in der Mitte.

### Gesten

| Zone | Geste | Wirkung | Weg ohne Geste |
|---|---|---|---|
| Video und Zeitleiste | waagerecht ziehen | spult | Bild zurück, Bild vor |
| Video | tippen | abspielen, anhalten | Abspielen in der Werkzeugleiste |
| Blatt und Zeile mit Kurztitel | waagerecht wischen | anderes Merkmal | Pfeile, Inhaltsbogen |
| Griff des Blatts | senkrecht ziehen | klein oder groß | Tipp auf den Griff |
| Ampelschiene | entlang der Schiene ziehen | Stufe wählen | Stufe antippen |
| Zeile der Rangfolge | am Griff ziehen | Rang ändern | „Einen Rang nach oben“ |

Seitliche Gesten beginnen nicht in den äußeren 24 px, dort liegt die Zurück-Geste von Android. Textfelder, Zeitleiste und Ampelschiene haben Vorrang vor dem Wischen. Ziehen nach unten lädt die Seite nicht neu.

### Weniger Text
Regel: **Erklärungen wandern hinter ein „i“, Folgen bleiben stehen.**

- Hinter dem „i“: volle Fassung und Fehlerfassung eines Merkmals, was ein PDF-Abzug ist, was die Report-Datei enthält, was Speicher bedeutet.
- In Aufklapper: Coach, Datum und Disziplin, wenn sie vorbelegt sind. Eine Zeile fasst sie zusammen.
- Immer sichtbar: Fehler, voller Speicher, „nur lesen“, was beim Löschen verloren geht, fehlendes Video, die Zahl offener Merkmale vor dem Teilen und der Satz zum Einverständnis beim Filmen.
- Zielwert: je Bildschirm im Ruhezustand höchstens ein erklärender Satz.

## Oberfläche und Bewegung

Eine Richtung, voll ausgearbeitet: **Bühne und Blatt.** Das Video läuft randlos an den Kanten, die es berührt. Das Blatt schiebt sich darunter hervor, im Hellen weiß, im Dunkeln als Fläche der Marke. Haarlinien und Eckwinkel bleiben, Tiefe entsteht nur durch die Überlagerung.

Bewegung: Druck 100 ms, Einrasten der Ampel 160 ms, Merkmalwechsel 220 ms, Blatt und Bögen 260 ms. Bei `prefers-reduced-motion` ohne Bewegung.

## Vorlagen in boul4friends

Unter `D:/dev/privat/boul4friends/src/lib`. Verhalten übernehmen, Aussehen nicht:

- `components/Sheet.svelte`: Griff, Schließen durch Ziehen ab 80 px, ein Weg für alle Arten zu schließen.
- `wisch.ts`: Achsenentscheidung, Dämpfung am Rand, Flick, Vorrang waagerechter Scroller.
- `components/InfoChip.svelte` und `InfoSheet.svelte`: kleines Zeichen mit größerer Trefferfläche.

## Der Entwurf

Unter `docs/design/entwuerfe/bedienung-neu/`, klickbar, mit erfundenen Namen.

- **Umschaltbar:** hell und dunkel, automatisches Weiter an und aus. Die Bildschirme für Handy, Handy quer und PC ergeben sich aus der Fenstergröße.
- **Eigenes Video:** Man wählt am Gerät ein eigenes Video aus. Es bleibt im Browser und landet weder im Repo noch auf einem Server. Ohne eigenes Video stehen Platzhalter bereit, quer und hoch.
- **Umfang:** Start, „Neuer Report“, alle vier Stationen und der Inhaltsbogen, je an Handy und PC. Bewerten zusätzlich mit quer gehaltenem Handy.
- **Zustände:** erster Start ohne Report, Start mit einem und mit zwölf Reports, Video wird kopiert, Video fehlt, ohne Video, voller Speicher, nur lesen, längster Kurztitel, offene Tastatur, alles bewertet, Name fehlt beim Teilen.

## Ablauf

1. `DESIGN.md`, Spec Abschnitt 6, Tickets 18, 19 und 51 lesen, die App an Handy und PC ansehen.
2. Zuerst „Bewerten“ mit hoch gefilmtem Video in beiden Schemata bauen und Kilian zeigen. Erst wenn diese Seite sitzt, folgt der Rest.
3. Alle übrigen Bildschirme und Zustände bauen.
4. Selbst prüfen: bei 360 × 680, 390 × 732, 680 × 360, 1280 × 720 und 1440 × 810 px, hell und dunkel, dazu Kontraste und Trefferflächen gerechnet.
5. Ein Reviewer mit frischem Blick prüft gegen die Abnahme, ohne die Begründungen zu kennen. Seine Funde werden behoben, bevor Kilian den Entwurf sieht.
6. Kilian löst die fünf Aufgaben unten am Android-Handy und am PC. Eine Korrekturrunde.
7. Spec unter `docs/superpowers/specs/` mit der Liste der ersetzten Regeln und einer Aufteilung in kleine Lieferungen. `DESIGN.md` ändert sich erst mit der Abnahme.

## Abnahme

**Fünf Aufgaben, einhändig am Handy und danach am PC, ohne Erklärung:**
1. Neuen Report mit Video beginnen und das erste Merkmal bewerten.
2. Alle 17 Merkmale bewerten, eines davon nachträglich ändern.
3. Eine Stelle bildgenau suchen, ein Standbild übernehmen, einen Hinweis schreiben.
4. Drei Fehler in Rangfolge bringen und die Reihenfolge ändern.
5. Den Report von gestern öffnen, den Namen nachtragen, das PDF weitergeben.

**Messbar:**

| Punkt | Heute | Ziel |
|---|---|---|
| Tipps vom Start bis zur ersten Bewertung, Disziplin vorbelegt | 7 | 4 |
| Dasselbe beim allerersten Report | 8 | 5 |
| Tipps für 17 Bewertungen | 33 | 17 |
| Hoch gefilmtes Video bei 360 × 680 px | 179 × 319 px | mindestens 285 px breit |
| Quer gefilmtes Video bei quer gehaltenem Handy | gesperrt | mindestens 570 px breit |
| Höhe aller Leisten beim Bewerten | 261 px | höchstens 164 px |

Die heutigen Tipps sind am 2026-12-23 an einem Durchlauf des Builds mit dem allerersten Report gezählt, zwei davon für „Video wählen“ und das Video in der Dateiauswahl. Der Wert mit vorbelegter Disziplin ist daraus abgeleitet.

**Außerdem:**
- Video, Kurztitel und Ampel sind bei 360 × 680 px ohne Rollen zu sehen.
- Ampel, Werkzeuge, Pfeile und Inhaltsbogen liegen am Handy in der unteren Bildschirmhälfte.
- Jede Geste hat einen sichtbaren Weg ohne Geste.
- Spulen, Merkmalwechsel, Rollen und Ziehen des Blatts lösen sich am echten Gerät nicht gegenseitig aus.
- Am PC gelingt ein voller Durchgang mit 17 Merkmalen nur mit der Tastatur.
- Beide Schemata halten 4,5:1 für Text und 3:1 für Kanten.

## Entscheidungen (Kilian, 2026-12-23)

1. **Nutzung:** Bewertet wird meist abends im Bett, in der Hütte oder am Schreibtisch. Platz sparen geht vor großen Flächen.
2. **Schema:** hell und dunkel.
3. **Oberfläche:** Nur „Bühne und Blatt“, dafür voll ausgearbeitet. Ersetzt „alle drei Richtungen“. „Spur im Schnee“ lebt von weißen Flächen und trägt im Dunkeln nicht.
4. **Stationen:** Vier Stationen ersetzen die sieben Schritte.
5. **Start:** Daumen zuerst, auch auf der Startseite. Eine Seite ohne Bottom-Nav, die Hauptaktionen liegen unten. Ersetzt „Start, Neuer Report, Reports“.
6. **Handy quer:** beim Bewerten erlaubt, mit der Ampelspalte neben dem Video.
7. **Farbnamen:** Die Ampelspalte neben dem Video trägt keine Namen, die gewählte Stufe steht als Wort neben dem Kurztitel. Die waagerechte Ampel behält die Namen.
8. **Raststufen bei hoch gefilmtem Video:** zwei, klein und groß.
9. **Zeitlupe und Standbild:** in die Werkzeugleiste am unteren Rand.
