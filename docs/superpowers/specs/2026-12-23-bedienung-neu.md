# Coachreport, Bedienung neu: Spec

Stand: 2026-12-23, **vom Betreiber der Instanz von 3K freigegeben**, hier kurz „der Betreiber“.

**Nachtrag beim Umsetzen:** Was sich beim Bauen ergeben hat und wer die App benutzt bemerkt, steht seit dem 2026-12-24 an seiner Stelle und beginnt mit diesen Worten. Was sich an der Bedienung später geändert hat, beginnt mit „Nachtrag nach 1.2.0“.

Dieser Spec beschreibt den Umbau der Oberfläche von Coachreport 1.0.1. Er beruht auf dem Auftrag `.scratch/bedienung-neu/auftrag.md` und auf dem klickbaren Entwurf `docs/design/entwuerfe/bedienung-neu/`, den der Betreiber am 2026-12-23 abgenommen hat. Er ändert den Spec der ersten Fassung (`2026-12-16-erste-fassung.md`, hier „Spec 1“). Alles, was hier nicht steht, gilt dort weiter. Abschnitt 14 nennt jede ersetzte Regel mit Fundstelle.

Für Aussehen, Abstände und Wortlaut gilt der Entwurf, solange dieser Spec nichts anderes sagt. Sein Code ist Wegwerf-Code und kein Ausgangspunkt für die App; die gemessenen Schwellen und Zeiten stehen deshalb hier. Die Begriffe sind die aus `GLOSSARY.md`.

## 1. Ziel und Leitlinien

Bewertet wird nach dem Fahren und drinnen: abends im Bett, in der Hütte, am Schreibtisch. Daraus folgen vier Leitlinien, in dieser Reihenfolge:

1. **Das Video ist die Bühne.** Jede Leiste rechtfertigt ihre Höhe gegen das Video.
2. **Daumen zuerst.** Am Handy liegt Häufiges unten, Seltenes oben.
3. **Der PC ist kein Nachtrag.** Er ist dicht und ganz mit der Tastatur bedienbar.
4. **Hell und dunkel sind gleichwertig.**

| Messwert | 1.0.1 | Ziel |
|---|---|---|
| Tipps vom Start bis zur ersten Bewertung, Disziplin vorbelegt | 7 | 4 |
| Dasselbe beim allerersten Report | 8 | 5 |
| Tipps für 17 Bewertungen | 33 | 17 |
| Hoch gefilmtes Video bei 360 × 680 px | 179 × 319 px | mindestens 285 px breit |
| Quer gefilmtes Video bei quer gehaltenem Handy (680 × 360 px) | gesperrt | mindestens 570 px breit |
| Höhe aller Leisten beim Bewerten | 261 px | höchstens 164 px |

Der Entwurf erreicht alle sechs Werte. Sie gelten ohne das Band der Testinstanz.

## 2. Was sich nicht ändert

- Report-Format 1, Katalog, Speicherschicht und `SCHEMA_VERSION`. Reports aus 1.0.1 öffnen unverändert, und ein Zurückrollen auf 1.0.1 bleibt möglich.
- Inhalt und Aussehen des PDF, immer hell. Der Weg aus der App (Spec 1, 7.3).
- Speichern, Sperren, mehrere Fenster, Aufräumen, Weichen, Offline und neue Versionen (Spec 1, 4, 9 und 10), bis auf die Orte ihrer Meldungen (Abschnitt 11).
- Die Regeln zum Annehmen, Kopieren und Ersetzen von Videos und zum Standbild (Spec 1, 5.1 bis 5.3 und 5.5).
- Schriften, Ecken von 0 und 2 px, keine Schatten, die vier Ampelfarben. Kupfer trägt höchstens ein Knopf je Seite, beim Bewerten keiner.
- Das Video wird nie beschnitten und nie verdeckt.
- Die Kennung eines Reports steht nur im Fragment der Adresse.
- Text hält 4,5:1, Kanten von Bedienelementen 3:1, in beiden Schemata.

## 3. Layouts und Größen

### 3.1 Drei Layouts

| Layout | Wann | Was |
|---|---|---|
| PC | Fensterfläche ab 900 × 500 px | zwei oder drei Spalten |
| Quer | Bildschirm im Querformat, Fensterfläche unter 500 px hoch, Hauptzeigegerät ist der Finger | nur „Bewerten“ (6.4), sonst der Drehhinweis |
| Handy | alles andere | eine Spalte, höchstens 640 px breit, mittig |

- Die Grenze für den PC sinkt von 1024 auf 900 px. Damit bekommt auch ein halb breites Fenster auf einem großen Bildschirm das dichte Layout.
- Die drei Bedingungen für „Quer“ sind die aus Spec 1, 6.6. Ein flaches Fenster am PC bleibt beim Handy-Layout.
- Der Entwurf kennt die Bedingung „Finger“ nicht; hier gilt der Spec.

### 3.2 Trefferflächen

| Wo | mindestens |
|---|---|
| Handy und quer: Ampel, Werkzeugleiste, Hauptknopf | 44 px |
| Handy und quer: alles andere | 40 px |
| PC mit Maus (`pointer: fine`) | 32 px |
| PC-Layout auf Tablet und Touch-Laptop (`pointer: coarse`) | wie am Handy |

- Eine Leiste darf flacher aussehen als ihre Trefferfläche. Die Zeitleiste ist 36 px hoch, ihre Fläche ragt 8 px ins Video.
- Eingabefelder haben bei `pointer: coarse` 16 px Schrift, sonst vergrößert Safari auf iPhone und iPad beim Antippen die Seite. Mit Maus sind es 15 px.

### 3.3 Leisten beim Bewerten am Handy

| Leiste | Höhe | Inhalt |
|---|---|---|
| Kopf | 44 px | Schließkreuz, „Bewerten“, Fahrer\*in, Zähler; der Ampelstreifen direkt darunter ohne eigene Zeile |
| Zeitleiste | 36 px | Bild zurück, Spur, Bild vor, Zeit mit Hundertsteln |
| Titelzeile | 40 px, unter 340 px Breite 56 px | Inhaltsbogen, Kurztitel, gewählte Stufe als Wort |
| Werkzeugleiste | 44 px | voriges Merkmal, Zeitlupe, Abspielen, Standbild, nächstes Merkmal |

Lange Kurztitel laufen über zwei Zeilen und werden nicht abgeschnitten. Die Werkzeugleiste hat fünf gleich breite Felder, Abspielen in der Mitte. Der Knopf für den Inhaltsbogen steht links in der Titelzeile.

## 4. Hell und dunkel

### 4.1 Farben

Alle Farben kommen aus Variablen in `src/app.css`, je Schema ein Satz. Komponenten enthalten keine festen Farbwerte. Ausnahme ist der Code des PDF.

| Rolle | Hell | Dunkel |
|---|---|---|
| Seitengrund | `#f3ebe4` | `#090b0c` |
| Blatt | `#ffffff` | `#14181c` |
| Fläche | `#faf6f2` | `#1b2127` |
| Fläche tief | `#f3ebe4` | `#232a31` |
| Kante von Bedienelementen | `#878787` | `#6f7a85` |
| Haarlinie | `#e2d8ce` | `#2c343c` |
| Trennung von Video und Blatt | `#cfc4b9` | `#3a434c` |
| Text | `#2a3138` | `#b9c0c8` |
| Text stark (Tinte) | `#14181c` | `#e5e7eb` |
| Text gedämpft | `#56606b` | `#9aa2ac` |
| Text leise | `#626c77` | `#8b949f` |
| Unbewertet | `#ddd3c9` | `#3f4953` |
| Stahlblau, als Schrift und Fokus | `#527fa5`, `#3e678a` | `#80a5c7`, `#9dc0e0` |
| Kupfer mit Schrift darauf | `#b65c25`, `#ffffff` | `#c47d52`, `#090b0c` |
| Fehler, Warnung, Erfolg | `#b3323f`, `#7d5d10`, `#2f7048` | `#e07a84`, `#d9b65c`, `#7dbb8f` |

- Die Ampelfarben und die Videofläche `#0d1013` sind in beiden Schemata gleich. Der Rahmen der gewählten Stufe hat auf dem Blatt die Farbe „Text stark“ des Schemas, in der Spalte neben dem Video ist er in beiden Schemata weiß.
- Gerechnet über alle vier Gründe: Text mindestens 4,53:1, Kanten mindestens 3,05:1, beides im Hellen auf „Fläche tief“.

### 4.2 Wahl und Ablage

- Ohne Wahl folgt die App dem Gerät. Im Menü lässt sich „Gerät“, „Hell“ oder „Dunkel“ einstellen. Ein Wechsel am Gerät wirkt sofort, ohne Neuladen.
- Die Wahl liegt in `localStorage` unter `coachreport-farbschema` mit `hell` oder `dunkel`; ohne Eintrag gilt das Gerät. Grund: Ein kleines Skript im Kopf der Seite muss sie vor dem ersten Bild kennen, sonst blitzt die Seite nachts weiß auf. IndexedDB antwortet dafür zu spät. Lässt sich nichts lesen, folgt die App dem Gerät.
- Andere offene Fenster übernehmen die Wahl über das Ereignis `storage`.
- Die Seite „Datenschutz“ bekommt unter „Was auf deinem Gerät bleibt“ den Punkt „Deine Wahl für helles oder dunkles Schema.“ Der Betreiber prüft den Wortlaut.

### 4.3 Was das Schema noch umfasst

- `color-scheme` folgt der Wahl, damit Rollbalken, Datumsfeld und Auswahlknöpfe des Browsers mitgehen.
- Es gibt ein einziges `<meta name="theme-color">`. Das Skript im Kopf setzt es auf die Farbe des Blatts, die App hält es nach. Zwei Einträge mit `media` reichen nicht, weil sie der Wahl im Menü nicht folgen. Die Testinstanz behält Tinte in beiden Schemata.
- **Startbild:** Das Manifest kennt nur eine Hintergrundfarbe. Ein eigenes Feld für das dunkle Schema (`color_scheme_dark`) steht im W3C-Entwurf, einen Beleg, dass Chrome auf Android es nutzt, gab es am 2026-12-23 nicht (https://www.w3.org/TR/appmanifest/, https://progressivewebapps.com/design/splash-screens/). Das Startbild folgt dem Schema auf Android also nicht. Es wird Tinte statt Weiß, weil ein weißes Aufleuchten im Dunkeln mehr stört als ein dunkles im Hellen. Ein Nutzerbericht sagt, dass Android ab Version 15 auch die Navigationsleiste nach dieser Farbe färbt. Das prüft Lieferung 1 am Gerät; stört es im hellen Schema, bleibt es bei Weiß.
- **Nachtrag beim Umsetzen:** Am S21 FE mit Android 16 geprüft. Im hellen Schema steht etwa eine halbe Sekunde lang Tinte mit dem weißen Zeichen, danach die helle Startseite; im Dunkeln blitzt nichts auf. Es bleibt bei Tinte.
- Alle Seiten haben beide Schemata, auch Installationsseite, Hinweisseiten, Pflichtangaben und der Schleier beim Ziehen.

## 5. Start, Menü und „Neuer Report“

### 5.1 Startseite

Es gibt eine Startseite ohne Leiste zum Umschalten von Bereichen.

**Handy**, von unten nach oben:
- „Neuer Report“ über die volle Breite, in Kupfer, fest.
- „Weiter bei ‹Fahrer\*in›“ mit Fahraufgabe, Ampelstreifen und Stand, fest. Es zeigt den zuletzt geänderten Report.
- Die übrigen Reports als Liste, der zuletzt geänderte zuerst. Wenige Einträge liegen unten an. Je Zeile: Fahrer\*in, Fahraufgabe, Disziplin, Datum, Speicher, Ampelstreifen, „11 von 17“.
- Kopf mit dem Namen der Instanz und dem Zeichen für das Menü.

**PC:** eine Tafel von höchstens 1040 px Breite. Oben „Weiter bei …“ und „Neuer Report“, darunter „Reports“ mit der Speicheranzeige als Knopf und die Tabelle mit Spaltenköpfen.

**Ohne Report** stehen dort „Aus einer Fahrt wird ein Report“, drei Zeilen (Video wählen, mit der Ampel bewerten, als PDF weitergeben) und „Videos bleiben auf diesem Gerät, ohne Konto und ohne Server.“

Ein Tipp auf einen Report führt zu „Bewerten“ beim ersten offenen Merkmal. Ist alles bewertet, führt er zu „Fazit“, und wenn dort schon ein Fehler steht, zu „Teilen“.

### 5.2 Menü

Ein Bogen, von unten nach oben nach Häufigkeit: Schema, Speicher mit der belegten Menge, Installieren, „Feedback geben“, Über, Datenschutz, Impressum.

- „Installieren“ erscheint nur, wenn der Browser es anbietet oder abgelehnt hat oder wenn er dauerhaften Speicher verweigert. Der Bogen dahinter trägt die Sätze aus Spec 1, 4.7 und 9.3 und den Knopf.
- „Feedback geben“ erscheint nur mit eingerichtetem Dienst (Spec 1, 11.2).
- **Nachtrag nach 1.2.0:** Über dem Schema steht der Schalter „Vibration“ (7.6).
- Impressum, Datenschutz und „Über“ bleiben eigene Seiten unter ihren Adressen, mit einem Pfeil zurück. Drittlizenzen und Zusatzerlaubnis hängen weiter an „Über“.
- Ganz oben im Menü steht klein der Name der Instanz mit Zusatz, der Offline-Stand und die Version.

### 5.3 Bogen „Neuer Report“

Von oben nach unten: Disziplin, die Zeile „Alle 17 Merkmale“ mit „Ändern“, „Filme nur Personen, die einverstanden sind.“, „Ohne Video beginnen“ und „Report-Datei laden“, in Kupfer „Video wählen“.

- Die Disziplin ist mit der zuletzt genutzten vorbelegt. Fehlt sie, sagt ein Tipp auf „Video wählen“, „Ohne Video beginnen“ oder „Ändern“: „Wähle zuerst die Disziplin.“ Die Zeile heißt bis dahin „Alle Merkmale“.
- Alle Zahlen kommen aus dem Katalog und zählen nur Merkmale, die es in der Disziplin gibt (Snowboard im mitgelieferten Katalog: 16).
- „Ändern“ öffnet „Merkmale wählen“ (8.2). Danach steht dort zum Beispiel „3 von 17 Merkmalen“. Ein Wechsel der Disziplin behält die Auswahl.
- Jeder neue Report beginnt mit allen Merkmalen. Die letzte Auswahl wird nicht gemerkt.
- „Video wählen“ öffnet die Dateiauswahl. Danach steht im Bogen „Video wird geprüft“. Spielt der Browser das Video nicht, ist es sehr groß oder eine Camcorder-Datei, steht die Meldung aus Spec 1, 5.1 mit ihren Auswegen in diesem Bogen. Es entsteht noch kein Report.
- Nach der Prüfung steht man in „Bewerten“ beim ersten gewählten Merkmal. Das Video läuft, während die Kopie noch schreibt.
- **Wann ein Report entsteht:** mit dem geprüften Video oder mit „Ohne Video beginnen“. Wer den Bogen schließt, hinterlässt nichts. Den Entwurf im Fenster aus Spec 1, 4.3 gibt es nicht mehr: Er war nötig, weil der erste Tipp schon in den Report führte. Jede Station hat damit immer eine Kennung.
- „Report-Datei laden“ folgt Spec 1, 8.3 bis 8.5. Fehlermeldungen und „Datei nicht dabei? Alle Dateien zeigen“ stehen in diesem Bogen, die Rückfrage „Diesen Report gibt es schon“ ersetzt seinen Inhalt. Nach dem Laden öffnet sich der Report in der Station, zu der auch sein Eintrag auf der Startseite führt (5.1).
- **Nachtrag beim Umsetzen:** „Wähle zuerst die Disziplin.“ steht gleich unter der Auswahl der Disziplin. Zu einer gewählten Datei steht höchstens eine Meldung im Bogen: Wer ein Video wählt, nimmt die Meldung zur Report-Datei weg, und umgekehrt. Die Meldung zu einem Video, das nicht spielt oder sehr groß ist, hat hier keinen eigenen Knopf für ein anderes Video, weil „Video wählen“ im selben Bogen steht; „Trotzdem nehmen“ bleibt. Sie verweist auch nicht auf den Report auf einem anderen Gerät, weil es noch keinen gibt. „Filme nur Personen, die einverstanden sind.“ bleibt neben jeder Meldung stehen.

Name, Coach, Datum und Fahraufgabe trägt man in „Fahrt“ ein. Fehlt der Name, sagt es „Teilen“.

## 6. Der Report

### 6.1 Vier Stationen und ihre Adressen

| Station | Adresse | Inhalt | Früher |
|---|---|---|---|
| Fahrt | `/report/fahrt#KENNUNG` | Angaben mit Video, Gesamtbild | Schritte 1 und 2 |
| Bewerten | `/report/bewerten#KENNUNG` | Ampel, Hinweis, Standbilder | Schritte 3 und 4 |
| Fazit | `/report/fazit#KENNUNG` | Fehler, Korrekturmaßnahmen | Schritte 5 und 6 |
| Teilen | `/report/teilen#KENNUNG` | PDF und Report-Datei | Schritt 7 |

- Eine Report-Seite als Drehscheibe gibt es nicht mehr.
- **Alte Adressen** bleiben als Seiten bestehen und ersetzen sich selbst durch die neue: `/report` durch die Station aus 5.1, `angaben` und `gesamtbild` durch Fahrt, `merkmale` durch Bewerten, `fehler` und `korrekturmassnahmen` durch Fazit, `weitergeben` durch Teilen. `gesamtbild` und `korrekturmassnahmen` öffnen gleich die zweite Hälfte der Station. Die Umleitung geschieht in der App, weil sie auch ohne Netz gehen muss.
- Fehlt die Kennung oder kennt das Gerät sie nicht, führt jede dieser Adressen zur Startseite.
- Am Handy zeigen „Fahrt“ und „Fazit“ je eine Hälfte, umgeschaltet mit zwei Reitern in der Titelzeile. Am PC stehen beide untereinander. Welche Hälfte offen ist, steht nicht in der Adresse und beginnt nach dem Neuladen bei der ersten.

### 6.2 Rahmen

- Ein gemeinsamer Rahmen für alle vier Adressen hält Kopf, Bühne, Zeitleiste, Titelzeile und Werkzeugleiste. **Es gibt genau ein `<video>` je Fenster.** Es bleibt beim Wechsel der Station, beim Drehen und beim Verkleinern dasselbe Element und behält Bild, Stelle und Zeitlupe.
- Die Lage von Video, Blatt und Ampel berechnet eine reine Funktion aus Fenstergröße, Seitenverhältnis, Station, Größe des Blatts und Tastatur. Bewegt wird nur mit `transform`.
- **Handy, Wechsel der Station:** Die Pfeile der Werkzeugleiste führen in „Bewerten“ vom ersten Merkmal zu „Fahrt“ und vom letzten zu „Fazit“, in den anderen Stationen immer zur Nachbarstation, deren Name darunter steht. Dazu kommt der Inhaltsbogen (8.1). Ein Tipp auf den Kopf öffnet ihn ebenfalls.
- **PC, Wechsel der Station:** vier Reiter in der Kopfzeile, „Bewerten“ mit „11/17“, „Fazit“ mit „2/3“.
- Das Schließkreuz führt immer zur Startseite.
- Außer in „Teilen“ steht das Video in jeder Station auf der Bühne. Am Handy ist es in „Fahrt“ bei den Angaben und in „Fazit“ höchstens 27 % der Höhe groß, beim Gesamtbild 36 %. Bei offener Tastatur weicht es ganz, außer beim Gesamtbild und bei den Korrekturmaßnahmen, dort bleiben 27 %.
- Ohne Video entfallen Zeitleiste, Zeitlupe, Abspielen und Standbild. In „Bewerten“ steht dann eine 52 px hohe dunkle Fläche mit „Kein Video“, „Video fehlt“, „Video entfernt“ oder „Video lässt sich nicht abspielen“, dem Dateinamen und „Video wählen“.
- **Nachtrag beim Umsetzen:** „Video entfernt“ steht nur in dem Fenster, in dem man es entfernt hat. Nach dem Neuladen und in einem zweiten Fenster heißt es „Video fehlt“, weil das Report-Format den Unterschied nicht kennt.
- **Nachtrag beim Umsetzen:** Die vier Reiter am PC, auch die in Lieferung 6 (Abschnitt 15), sind Links in einer Navigation, der Link der offenen Station ist als aktuelle Seite ausgezeichnet. Reiter bleiben nur die zwei Hälften von „Fahrt“ und „Fazit“ am Handy. Der Seitentitel nennt die Station („Fazit · Coachreport“, in der Testinstanz mit „Test ·“ davor), nie den Namen einer Person. Geht beim Wechsel der Station der Fokus verloren, bekommt ihn die neue Station, am Handy wie am PC.
- **Nachtrag beim Umsetzen:** Meldet der Browser beim Abspielen einen Fehler, öffnet die App dasselbe Video von selbst noch einmal, angehalten an derselben Stelle. Erst ein zweiter Fehler innerhalb von 10 Sekunden heißt „Video lässt sich nicht abspielen“. Ein späterer Fehler zählt wieder als erster.

### 6.3 Bewerten am Handy, hochkant gehalten

**Hoch gefilmtes Video:** Es steht links in voller Höhe zwischen Kopf und Zeitleiste (bei 360 × 680 px 290 × 516 px). Rechts bleibt eine Spalte von 64 bis 78 px. An ihrem unteren Ende liegt die Ampel als Stapel aus vier Feldern ohne Namen, von oben Grün, Gelb, Orange, Rot. Das Blatt hat zwei Größen: klein zeigt nur die Titelzeile, groß dazu Hinweis und Standbilder. In der großen schrumpft das Video auf 36 % der Höhe, mindestens 188 px.

**Nachtrag beim Umsetzen:** In einem niedrigen Fenster, etwa im geteilten Bildschirm, bleiben neben der Ampelspalte weniger als 184 px Höhe für das Video. Dann liegt die Ampel auch hier als waagerechte Schiene mit Namen.

**Quer gefilmtes Video:** Es füllt die Breite. Das Blatt steht fest darunter. Die Ampel liegt als waagerechte Schiene mit Namen direkt über der Werkzeugleiste, Hinweis und Standbilder rollen darüber. Ohne Video gilt dieselbe Anordnung.

**Tastatur offen:** Zeitleiste und Werkzeugleiste weichen, das Video schrumpft auf höchstens 27 %, das Feld bleibt sichtbar. Auf Android bleibt es beim Weg aus Ticket 91 (`overlaysContent`). In Browsern ohne diese Schnittstelle, also auch in Safari, bestimmt `visualViewport` die Höhe der App. „Fertig“ auf der Tastatur schließt sie.

**Merkmal im Wortlaut:** Fassung und Fehlerfassung stehen hinter „Merkmal im Wortlaut“ und bleiben offen oder zu, bis man es ändert, auch beim nächsten Merkmal. Der Zähler am Hinweis erscheint ab 500 von 600 Zeichen.

**Standbilder:** Wie Spec 1, 5.5. Beim dritten geht das Blatt auf und sagt „Höchstens zwei Standbilder. Entferne zuerst eines.“ Dasselbe Bild wird kein zweites Mal übernommen. Alle Meldungen zum Standbild stehen dort: 50 je Report, voller Speicher, kein Bild bekommen, Stelle gibt es im jetzigen Video nicht. Quer gehalten steht die Meldung kurz in der Titelzeile.

**Nachtrag nach 1.2.0:** Wer ein Standbild entfernt, findet an seinem Platz „Standbild entfernt.“ mit „Rückgängig“, bis zur nächsten Handlung: eine andere Stufe, ein Zeichen im Hinweis, ein anderes Merkmal, ein neues, geändertes oder entferntes Standbild. Springen, Abspielen und ein Blick in den Editor zählen nicht. Zurück kommt es mit Ausschnitt und Markierungen.

### 6.4 Bewerten, Handy quer gehalten

- In der Mitte das Video, links die fünf Werkzeuge als Spalte auf der dunklen Fläche, rechts die Ampelspalte. Unten eine Leiste von 36 px mit Zeitleiste, Nummer, Kurztitel und gewählter Stufe. Der Kopf entfällt, ein Band aus 11.1 bleibt.
- Geschrieben wird hier nicht. Hinweis und Bögen brauchen das Hochformat. Ein offener Bogen wartet unsichtbar und sperrt die Seite darunter nicht.
- Beim Drehen bleiben Merkmal, Stelle im Video und Eingaben erhalten, das Video hält an.
- **Nachtrag beim Umsetzen:** Wartet eine Meldung zum Video auf das Hochformat, steht unter dem Kurztitel „Videomeldung: hochkant drehen“. Nummer, Kurztitel und Stufe bleiben sichtbar, weil das Bewerten weitergeht.
- In allen anderen Stationen und auf der Startseite steht „Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.“ In den Stationen gibt es dazu „Zurück zum Bewerten“.

### 6.5 Bewerten am PC

- Links die Bühne mit dem Video, darunter Zeitleiste und Werkzeuge in einer Zeile von 48 px, bei einer Bühne unter 760 px in zwei Zeilen.
- Rechts die Spalte mit dem Merkmal, ein Drittel der Breite, mindestens 400 und höchstens 480 px: „11 von 17 bewertet“ mit „Alle Merkmale“, Ampelstreifen, Merkmalsgruppe, Kurztitel, Ampel mit Namen in einer Reihe (44 px), Hinweis, Standbilder, fest unten „Voriges“ und „Nächstes“.
- Bei hoch gefilmtem Video und ab 1200 px Breite kommt rechts die Liste aller Merkmale dazu, 320 px breit. Die Spalte mit dem Merkmal ist dann höchstens 440 px breit.
- Kein automatisches Weiter, weil das Hinweisfeld immer offen daneben steht.

### 6.6 Fahrt, Fazit und Teilen

**Fahrt, Angaben:** Fahrer\*in, Fahraufgabe, dann Coach, Datum und Disziplin. Am Handy fasst eine Zeile diese drei zusammen und klappt auf. Darunter das Video mit Name, Dauer, Größe und Stand der Kopie, „Anderes Video“ und „Video entfernen“, ohne Video in Kupfer „Video wählen“. Zuletzt der Satz zum Einverständnis. Ein Wechsel der Disziplin fragt wie bisher nach (Spec 1, 4.11).

**Nachtrag beim Umsetzen:** Lässt sich das gespeicherte Video nicht abspielen, stehen dort weiter „Anderes Video“ und „Video entfernen“ statt „Video wählen“, weil die Datei noch Speicher belegt.

**Fahrt, Gesamtbild:** ein Freitext, der den Platz füllt.

**Nachtrag beim Umsetzen:** Bei offener Tastatur ist der Name „Gesamtbild“ über dem Feld am Handy nur noch für Screenreader da, damit mehr vom Text zu sehen ist.

**Fazit, Fehler:** Die drei Ränge liegen am Handy fest unten, die bewerteten Merkmale rollen darüber, das schlechteste zuerst. Ein Tipp setzt den nächsten freien Rang. Je Rang gibt es den Griff zum Ziehen, „Einen Rang nach oben“ und „Aus der Rangfolge nehmen“. Rang 1 trägt „Hauptfehler“. Leer steht dort „Noch kein Merkmal bewertet.“ oder „Bisher ist alles grün, es gibt keinen Fehler zum Einordnen.“ Am PC stehen die Ränge oben.

**Nachtrag beim Umsetzen:** Beim Ziehen zeigen die Ziffern schon die Plätze, die beim Loslassen gelten. Das Wort „Hauptfehler“ ist so lange nicht zu sehen.

**Nachtrag nach 1.2.0:** Unter „Noch kein Merkmal bewertet.“ steht „Zum Bewerten“.

**Fazit, Korrekturmaßnahmen:** bis zu sechs Zeilen, je mit Entfernen. Nach dem Entfernen einer beschriebenen Zeile steht dort „Korrekturmaßnahme entfernt.“ mit „Rückgängig“, bis zur nächsten Handlung.

**Nachtrag nach 1.2.0:** Der Satz steht am Platz der entfernten Zeile, nicht mehr unter allen.

**Teilen:** siehe Abschnitt 9.

## 7. Eingabe

### 7.1 Ampel

- Vier Knöpfe mit Zustand „gewählt“. Tippen wählt, erneutes Tippen hebt auf. Man kann auch den Finger über die Schiene ziehen; sie zeigt die Stufe unter dem Finger und nimmt sie beim Loslassen. Wer mehr als 56 px neben der Schiene loslässt, ändert nichts.
- Wo die Felder keine Namen tragen, steht die gewählte Stufe als Wort in der Titelzeile, und das Feld trägt Rahmen und Haken. Grund: Grün und Rot sind fast gleich hell (1,03:1). Für Screenreader hat jedes Feld seinen Namen.
- **Nur lesen:** Die Ampel steht nur als Rahmen da, die gewählte Stufe bleibt gefüllt.

### 7.2 Automatisch weiter

Nur am Handy, hochkant und quer. Es gibt keinen Schalter dafür.

- Nach der ersten Wahl einer Stufe läuft 500 ms lang eine Linie in der Titelzeile, dann rückt das nächste offene Merkmal nach, nach dem letzten das erste offene davor.
- Jede Berührung und jede Taste in dieser Zeit hält an. Ist es die Korrektur der eben gewählten Stufe, beginnen die 500 ms neu.
- Es rückt nicht nach, wenn man eine ältere Bewertung ändert oder wenn das Blatt groß ist.
- War es das letzte offene Merkmal, steht in der Titelzeile „Alle Merkmale bewertet“ mit „Zum Fazit“. Bei großem Blatt erscheint es, sobald man das Blatt verkleinert.
- **Nachtrag beim Umsetzen:** Bei hoch gefilmtem Video öffnet auch „Alle Merkmale bewertet“ das Blatt, so wie sonst der Kurztitel.
- Ein Tipp auf „nächstes Merkmal“ bis 700 ms nach dem Nachrücken wird geschluckt, er meinte denselben Schritt.
- Ein Tipp ins Hinweisfeld oder das Öffnen des Blatts bis 1 s nach dem Nachrücken holt das eben bewertete Merkmal zurück.
- **Nachtrag beim Umsetzen:** Eine andere Stufe oder „Standbild“ bis 250 ms nach dem Nachrücken gehört noch zum eben bewerteten Merkmal. Es kommt zurück, und nach einer neuen Stufe beginnen die 500 ms von vorn. Dieselbe Stufe gilt dagegen dem neuen Merkmal, denn zwei gleiche Bewertungen hintereinander sind häufig.

### 7.3 Rangfolge bei einem Fehltipp

Heute fällt ein Fehler sofort und endgültig aus der Rangfolge, wenn sein Merkmal grün wird oder die Ampel verliert. Mit Ziehen und erneutem Tippen passiert das leicht aus Versehen.

- Solange der Report offen ist, merkt sich das Fenster die zuletzt von Hand gesetzte Rangfolge. Gespeichert wird daraus immer nur, was die vier Bedingungen aus Spec 1, 4.11 erfüllt. Report-Format, Laden und PDF ändern sich nicht.
- Erfüllt ein Merkmal die Bedingungen wieder, steht es wieder auf seinem Rang. Jede Änderung der Rangfolge von Hand ersetzt das Gemerkte. Nach dem Schließen des Reports gilt, was gespeichert ist.
- Der Satz „‹Kurztitel› steht nicht mehr in der Rangfolge.“ entfällt beim Bewerten. Beim Wechsel der Disziplin und nach „Merkmale wählen“ bleibt er.

### 7.4 Gesten

| Zone | Geste | Wirkung | Weg ohne Geste |
|---|---|---|---|
| Video | waagerecht ziehen | spult, 300 px sind 4 Sekunden | Bild zurück, Bild vor |
| Video | tippen | abspielen, anhalten; bei offener Tastatur schließt es sie | Abspielen |
| Zeitleiste | ziehen | springt an die Stelle | Bild zurück, Bild vor |
| Titelzeile und Eingabe | waagerecht wischen | anderes Merkmal | Pfeile, Inhaltsbogen |
| Titelzeile, hoch gefilmtes Video | senkrecht ziehen | Blatt klein oder groß | Tipp auf den Kurztitel |
| Ampel | über die Schiene ziehen | Stufe wählen | Stufe antippen |
| Rang | am Griff ziehen | Reihenfolge ändern | „Einen Rang nach oben“ |
| Kopf eines Bogens | nach unten ziehen, ab 80 px | schließt | Schließkreuz |

- Eine Geste beginnt nach 12 px. Als waagerecht gilt sie, wenn der waagerechte Weg mehr als das 1,5-Fache des senkrechten ist. Danach wechselt sie ihre Art nicht mehr.
- Seitliche Gesten auf Video und Blatt beginnen nicht in den äußeren 24 px, dort liegt die Zurück-Geste von Android.
- Ein Wischen zählt ab einem Viertel der Breite oder ab 24 px mit mehr als 0,3 px je ms. Am ersten und letzten Merkmal gibt es nur einen gedämpften Ausschlag.
- **Nachtrag nach 1.2.0:** Ein Bogen schließt auch mit Schwung: ab 24 px nach unten mit mehr als 0,3 px je ms. Langsam gezogen bleibt es bei 80 px.
- Textfelder, Zeitleiste und Ampel haben Vorrang vor dem Wischen.
- Ziehen nach unten lädt die Seite nicht neu. Langes Drücken gibt es nicht.
- **Nachtrag beim Umsetzen:** Der zweite Tipp eines Doppeltipps bewirkt nichts auf dem, was der erste geöffnet, geschlossen oder gewechselt hat, bei Bögen wie bei Stationen. Als zweiter Tipp gilt, was höchstens 350 ms später und höchstens 24 px daneben kommt; bei der Maus reicht der Doppelklick des Systems. Schnelle Tipps in derselben Station, etwa beim Bewerten, sind davon nicht betroffen.
- **Nachtrag nach 1.2.0:** Zwei Ausnahmen gibt es, weil dort etwas anderes an die Stelle eines Knopfs tritt: die Frage in der Zeile von „Speicher“ und „Rückgängig“ am Platz des Entfernten.
- Die Seite muss `touchmove` in den Zonen mit eigenen Gesten selbst abfangen (nicht passiv). Sonst hält Chrome auf Android das Ziehen für einen Schwung und verschluckt den nächsten Tipp.

### 7.5 Tasten

| Taste | Wirkung | Station |
|---|---|---|
| 1, 2, 3, 4 | Grün, Gelb, Orange, Rot; dieselbe Ziffer hebt auf | Bewerten |
| Pfeil hoch, Pfeil runter | voriges, nächstes Merkmal, an den Enden die Nachbarstation | Bewerten |
| H | ins Hinweisfeld | Bewerten |
| S | Standbild | Bewerten |
| Z | Zeitlupe | alle außer Teilen |
| Leertaste | abspielen, anhalten | alle außer Teilen |
| Pfeil links, Pfeil rechts | ein Bild, mit Umschalt eine Sekunde | alle außer Teilen |
| Esc | verlässt ein Feld, schließt einen Bogen | alle |

Alles andere bleibt wie in Spec 1, 6.8: Im Textfeld ruhen die Tasten, das Bedienelement mit Fokus gewinnt bei der Leertaste, ein Klick lässt keinen Fokus zurück, Kappen zeigt nur das PC-Layout. Ein voller Durchgang mit allen Merkmalen gelingt allein mit der Tastatur, ohne Maus.

### 7.6 Vibration

**Nachtrag nach 1.2.0:** Am Handy antwortet die App dem Finger auch spürbar.

- **8 ms beim Wählen:** eine Stufe der Ampel, ein Rang, die Disziplin, ein Merkmal in der Auswahl, ein Werkzeug im Editor, eine Einstellung im Menü, „Rückgängig“.
- **14 ms beim Abschließen:** das letzte offene Merkmal ist bewertet, ein Standbild ist übernommen, PDF oder Report-Datei sind hinausgegangen, das Feedback ist gesendet, ein Report oder ein Video ist gelöscht.
- Sonst nie, auch nicht beim Blättern, Spulen und Öffnen. Sie ist nie die einzige Antwort, denn das iPhone kann sie nicht.
- Im Menü lässt sie sich ausschalten. Den Schalter gibt es nur, wo der Browser vibrieren kann und das Hauptzeigegerät der Finger ist. Die Wahl liegt in `localStorage` unter `coachreport-vibration`, ohne Eintrag ist sie an; die Seite „Datenschutz“ nennt sie. Den Wortlaut prüft der Betreiber.

## 8. Bögen

### 8.1 Inhaltsbogen

Er ist der eine Ort zum Springen: oben die vier Stationen mit ihrem Stand, darunter die gewählten Merkmale mit ihrer Stufe, geöffnet beim aktuellen. Über der Liste steht „Merkmale wählen“. Am Ende stehen „Zur Startseite“, „Report löschen“ mit Rückfrage und klein die Links Impressum und Datenschutz.

### 8.2 Merkmale wählen

- Dieselbe Liste dient dem Bogen „Neuer Report“ und dem offenen Report: alle Merkmale der Disziplin in der Reihenfolge des Katalogs, oben „3 von 17 gewählt“, unten „Alle“, „Keines“ und „Fertig“.
- Mindestens ein Merkmal muss gewählt sein. Bei null sagt „Fertig“ „Wähle mindestens ein Merkmal.“ Schließt man den Bogen trotzdem, gilt die letzte Auswahl mit mindestens einem.
- Jede Änderung gilt sofort. Jede Art zu schließen führt eine Ebene zurück und behält die Auswahl.
- Schon bewertete Merkmale zeigen ihre Stufe. Bewertungen abgewählter Merkmale bleiben verborgen gespeichert (Spec 1, 4.11). War das aktuelle Merkmal abgewählt, geht es beim ersten offenen weiter.
- Reports aus 1.0.1 und Report-Dateien können null gewählte Merkmale haben. „Bewerten“ zeigt dann „Noch keine Merkmale gewählt.“ mit „Merkmale wählen“.

### 8.3 Verhalten aller Bögen

- Am Handy von unten mit Griff, am PC mittig mit höchstens 520 px Breite. Es ist nie mehr als ein Bogen offen; ein zweiter ersetzt den Inhalt des ersten.
- Schließen geht über Kreuz, Schleier, Esc, Ziehen und die Zurück-Taste, alle auf demselben Weg.
- Ein offener Bogen ist ein Eintrag im Verlauf des Browsers. Dafür nutzt die App die flache Navigation von SvelteKit (`goto` mit `state` und `shallow`, geprüft an der installierten Version 3.5.3).
- Nach dem Neuladen ist kein Bogen offen.
- Der Fokus geht auf den Titel des Bogens und nach dem Schließen dorthin zurück, wo er war.
- **Nachtrag nach 1.2.0, Rückfragen:** Links steht das Verb, das alles lässt, wie es ist, rechts die Tat. „Abbrechen“ gibt es nicht mehr: Bei „Video ersetzen?“ und „Disziplin wechseln?“ heißt es „Behalten“, bei „Diesen Report gibt es schon“ „Nicht laden“. Auch in der Zeile im Bogen „Speicher“ steht „Behalten“ links und „Entfernen“ rechts. Weil „Entfernen“ damit dort erscheint, wo eben „Video entfernen“ war, bewirkt der zweite Tipp eines Doppeltipps nichts (7.4). Die Frage bleibt in der Zeile, denn über „Neuer Report“ wäre sie sonst der dritte Bogen übereinander.
- **Nachtrag nach 1.2.0, Richtungszeichen:** Zeilen und Textknöpfe zeigen, ob sie eine Seite öffnen, einen Bogen oder etwas, das darunter aufklappt; Links, die die App verlassen, tragen einen eigenen Pfeil (`DESIGN.md`, „Richtungszeichen“). „Merkmal im Wortlaut“ hat deshalb einen Winkel statt des „i“. Das Kreuz schließt nur noch: Eine Korrekturmaßnahme entfernt man am Papierkorb, einen Fehler nimmt man mit dem Minus aus der Rangfolge. Das Kreuz links oben im Report bleibt, weil es den ganzen Report schließt, über alle Stationen hinweg, und der Pfeil nach links auf demselben Bildschirm schon „voriges Merkmal“ heißt.

### 8.4 Verlauf

- Jede Station ist ein Eintrag. Die Startseite ist immer der erste: Das Schließkreuz geht so weit zurück, bis sie erreicht ist. Die Zurück-Taste führt danach nicht wieder in den geschlossenen Report.
- **Nachtrag nach 1.2.0:** Ein Klick auf die Station, die schon offen ist, legt keinen Eintrag an.
- Wer einen Report über einen Link öffnet, hat keinen Eintrag davor; dann ersetzt die Startseite die Station.
- Ein Wechsel des Merkmals und das große Blatt sind keine Einträge. Die Zurück-Taste führt aus „Bewerten“ zur Seite davor. Verloren geht dabei nichts, „Weiter bei …“ führt zurück.

## 9. Teilen

- Auf der Bühne steht die erste Seite des PDF. Am Handy öffnet „Ansehen“ oder ein Tipp darauf alle Seiten in einem Bogen, dort vergrößert „Größer“. Am PC rollen alle Seiten auf der Bühne.
- „PDF weitergeben“ steht am Handy fest unten in Kupfer. Am PC heißen die Knöpfe „PDF herunterladen“ und „Report-Datei herunterladen“, weil dort genau das passiert.
- Darüber, nur wenn es zutrifft: „Der Name fehlt.“ mit dem Feld gleich darunter, „6 Merkmale sind noch offen.“ mit dem Weg dorthin. Dazu eine Zeile, was im PDF steht. Erklärungen zum Abzug und zur Report-Datei stehen hinter einem „i“.
- Der Weg aus der App, der zweite Tipp nach Ablauf der Geste und die Fehlerfälle bleiben wie in Spec 1, 7.3.

**So entsteht die Vorschau:** `drawPlan` in `src/lib/pdf/render.ts` zeichnet heute mit rund einem Dutzend einfacher Aufrufe in ein jsPDF-Dokument (Text, Linie, Rechteck, Bild, Farbe, Schrift). Diese Aufrufe werden zu einer Schnittstelle mit zwei Umsetzungen, jsPDF und Zeichenfläche (`canvas`). Der Umbruch kommt in beiden Fällen aus `planLayout` und den Maßen von jsPDF, Vorschau und PDF haben deshalb dieselben Seiten und Zeilen. Eine Bibliothek zum Anzeigen von PDF kommt nicht dazu.

Die Vorschau entsteht beim Betreten der Station und nach einer Änderung am Namen neu. Das PDF selbst entsteht weiter erst auf Tipp. Scheitert die Vorschau, bleibt die Bühne leer mit „Vorschau nicht möglich“, und das Weitergeben geht trotzdem.

**Nachtrag beim Umsetzen:** Weitergegeben wird der Report, wie er beim Tipp ist. Ändert sich etwas, das im PDF steht, gilt ein fertiges PDF nicht mehr: „PDF ist fertig“ mit dem zweiten Tipp entfällt, ebenso die Meldung, was aus dem letzten PDF geworden ist, und der nächste Tipp erstellt es neu. Für die Report-Datei gilt das bei jeder Änderung am Report. Eine Änderung, während die Datei entsteht, kommt noch hinein.

## 10. Ziehen und Ablegen

Der Schleier und die Prüfung beim Ziehen bleiben (Spec 1, 6.7). Neu ist, was wo passiert:

| Seite | Datei | Was passiert |
|---|---|---|
| Startseite | Report-Datei | wird geladen |
| Startseite | Video | Mit bekannter Disziplin entsteht ein Report mit allen Merkmalen und öffnet „Bewerten“. Sonst öffnet sich „Neuer Report“, und das Video wartet, bis die Disziplin gewählt ist. |
| alle vier Stationen, ohne Video | Video | wird übernommen |
| alle vier Stationen, mit Video | Video | Rückfrage „Video ersetzen?“ |
| nur lesen, andere Seiten, mehrere Dateien | | wie bisher |

**Nachtrag beim Umsetzen:** Die Rückfrage „Video ersetzen?“ kommt auch, wenn sich das gespeicherte Video gerade nicht lesen oder nicht abspielen lässt. Nur wenn es sicher keines mehr gibt, wird das neue ohne Frage übernommen.

## 11. Zustände und Meldungen

Regel: **Ein Band meldet, ein Bogen erklärt.** Das Band steht über dem Kopf, eine Zeile mit höchstens einem Knopf. Es gibt höchstens eines, in dieser Reihenfolge.

### 11.1 Bänder im Report

| Vorrang | Zustand | Band | Knopf |
|---|---|---|---|
| 1 | Eingaben lassen sich nicht speichern | „Änderungen werden nicht gespeichert. Der Speicher ist voll.“ | „Freigeben“ öffnet „Speicher“ |
| 1 (Nachtrag) | Eingaben lassen sich aus einem anderen Grund nicht speichern | „Änderungen werden nicht gespeichert.“ | „Neu laden“ |
| 2 | Kopie des Videos gescheitert | „Das Video ist nicht gespeichert.“ | „Ansehen“ öffnet die Meldung aus Spec 1, 4.5 oder 5.3 als Bogen |
| 3 | nur lesen | „In einem anderen Fenster geöffnet. Hier kannst du nur lesen.“ oder „Für diesen Report wird gerade ein Video gespeichert. Hier kannst du nur lesen.“ | keiner |

Das erste Band erscheint auch auf der Startseite. Quer gehalten stehen die Bänder ohne Knopf.

**Nachtrag beim Umsetzen:** Die drei Bänder aus zwei Sätzen brauchen am Handy (gemessen bei 320, 360 und 390 px Breite) zwei Zeilen. Gekürzt wird nichts.

**Nachtrag beim Umsetzen:** Vom vollen Speicher sprechen Band und Meldungen nur, wenn der Browser wirklich einen meldet. Bei jedem anderen Grund steht das Band „Änderungen werden nicht gespeichert.“ mit „Neu laden“, ebenfalls auch auf der Startseite. Beide Bänder haben denselben Vorrang und stehen nie zugleich da, weil der letzte Fehler zählt. Sie gehen, sobald das Speichern wieder gelingt.

**Nachtrag beim Umsetzen:** Verliert der Browser die Verbindung zur Datenbank, öffnet die App sie von selbst wieder, auch beim zweiten und dritten Mal, und speichert, was noch aussteht. Ein Band bleibt nur stehen, wenn das nicht gelingt. „Neu laden“ versucht zuerst dasselbe und lädt die Seite erst neu, wenn es nicht hilft. Sind die Daten der App inzwischen gelöscht, schreibt sie aus dem offenen Fenster nichts zurück und lädt die Startseite.

**Nachtrag beim Umsetzen:** Kann die Startseite die Reports nicht lesen, steht über der Liste „Die Reports lassen sich gerade nicht lesen.“ mit „Neu laden“. Die Liste bleibt, wie sie war. Steht darüber schon das Band mit demselben Knopf, hat die Meldung keinen eigenen.

**Nachtrag beim Umsetzen:** Das Band „Das Video ist nicht gespeichert.“ steht auch, wenn ein Video aus einem anderen Grund als vollem Speicher nicht gespeichert ist. In seiner Meldung steht dann „Noch einmal versuchen“ statt „Speicher freigeben“ und „Altes Video entfernen und noch einmal versuchen“. Ein erstes Video, das nur bis zum Schließen der App spielt, speichert sie von selbst, sobald wieder Platz ist oder die Datenbank wieder schreibt.

### 11.2 Wo die übrigen Meldungen hinkommen

| Meldung | Heute | Neu |
|---|---|---|
| Neue Version bereit, „Jetzt aktualisieren“ | Übersicht, über der Liste | Startseite, unter dem Kopf |
| Offline-Stand, Version, Name mit Zusatz | Fuß der Übersicht | im Menü ganz oben |
| Satz zum Speicher, Installieren | Fuß der Übersicht | Bogen „Installieren“ |
| iPhone: „Wer … vom Home-Bildschirm entfernt, löscht alle Reports.“ | Übersicht | bleibt auf der Startseite, unter dem Kopf, weil es um Datenverlust geht |
| Video spielt nicht, ist sehr groß, andere Dauer | „Angaben und Video“ | im Bogen, in jeder Station gleich |
| Kopie läuft | „Angaben und Video“ | „Video: 40 % gespeichert“ im Kopf aller Stationen und in „Fahrt“ |
| Fehler beim Laden einer Report-Datei | über der Liste | im Bogen „Neuer Report“, nach dem Ablegen am PC auf der Startseite |
| Band der Testinstanz | über allem | bleibt |

**Nachtrag beim Umsetzen:** „Jetzt aktualisieren“ erscheint erst, wenn in diesem Fenster keine Kopie eines Videos mehr läuft. Von einer Kopie in einem anderen Fenster weiß die Meldung nichts; wer dann aktualisiert, beendet sie.

**Nachtrag beim Umsetzen:** „Video: 40 % gespeichert“ steht nur im Kopf. In „Fahrt“ heißt es beim Video nach Dauer und Größe „wird gespeichert, 40 %“.

Hinweisseite, Weigerungsseite, Weichen, Seite nach gescheitertem Anheben und Installationsseite behalten Aufbau und Text und bekommen das dunkle Schema.

## 12. Weniger Text und Bewegung

- Erklärungen wandern hinter ein „i“, Folgen bleiben stehen. Immer sichtbar sind Fehler, voller Speicher, nur lesen, was beim Löschen verloren geht, fehlendes Video, offene Merkmale vor dem Teilen und der Satz zum Einverständnis.
- Zielwert: je Bildschirm im Ruhezustand höchstens ein erklärender Satz.
- **Nachtrag beim Umsetzen:** Die eine Ausnahme ist der Bogen „Feedback geben“. Er behält seine Sätze zum Datenschutz, weil sie sagen, was gesendet wird und was nicht (Spec 1, 11.2).
- Zeiten: Druck 100 ms, Einrasten der Ampel 160 ms, Merkmalwechsel 220 ms, Blatt und Bögen 260 ms. Bei `prefers-reduced-motion` ohne Bewegung; die 500 ms bis zum Weiterrücken bleiben.
- **Nachtrag nach 1.2.0:** Jedes Ziel antwortet, solange der Finger darauf liegt, auch Zeilen, Reiter, Links und Textknöpfe. Wie, steht in `DESIGN.md` unter „Knöpfe“.

## 13. Was der Spec über den Entwurf hinaus festlegt

Beim Abgleich mit der App sind Stellen aufgefallen, die der Entwurf offen lässt oder anders zeigt:

1. **Weg zum Inhaltsbogen am PC:** Im Entwurf öffnet ihn nur „Bewerten“. „Report löschen“ wäre aus den anderen Stationen nicht erreichbar. Der Name der Fahrer\*in in der Kopfzeile wird deshalb am PC in jeder Station zum Knopf dafür.
2. **Impressum und Datenschutz im Inhaltsbogen:** Ohne sie wären es aus einem Report drei Tipps statt der zwei aus Spec 1, 11.1.
3. **Ein unlesbares Video legt keinen Report an.** Der Entwurf tut es und zeigt danach den Streifen. Den Streifen gibt es in der App nur, wenn ein schon gespeichertes Video später nicht mehr spielt.
4. **Ablegen eines zweiten Videos fragt nach.** Der Entwurf ersetzt es ohne Rückfrage.
5. **Rangfolge bei Fehltipp** ohne Änderung am Speicher (7.3).
6. **Startbild** in nur einer Farbe (4.3).

## 14. Ersetzte Regeln

| Bisher | Gilt jetzt | Hier |
|---|---|---|
| Spec 1, 2, 14 und 21, `DESIGN.md`: nur helles Schema | hell und dunkel, folgt dem Gerät, umstellbar | 4 |
| Spec 1, 14, `DESIGN.md`: Kante `#939393` auf Weiß, `#878787` auf Tönung | überall `#878787` | 4.1 |
| Spec 1, 13.3: `background_color` Weiß, `theme-color` fest | Tinte; `theme-color` folgt dem Schema | 4.3 |
| Spec 1, 14 und 6.5, `DESIGN.md`: Knöpfe 48 px, Ampel 64 px, Listenzeilen 72 px, Videoleiste 44 px als einzige Ausnahme | 44, 40 und 32 px | 3.2 |
| Spec 1, 6.6: breites Layout ab 1024 px | ab 900 px | 3.1 |
| Spec 1, 6.6 und 21, Ticket 51: quer gehaltenes Handy ist überall gesperrt, kein Knopf im Hinweis | beim Bewerten erlaubt; in den Stationen führt ein Knopf dorthin | 6.4 |
| Spec 1, 4.7, 6.1 und 6.5: Übersicht mit fester Reihenfolge und Fuß, Speicheranzeige in der Titelzeile, Hinweis zum Speicher auf der Übersicht | Startseite von unten nach oben, Menü | 5.1, 5.2 |
| Spec 1, 6.1: kein Wischen | Wischen, Ziehen; langes Drücken bleibt draußen | 7.4 |
| Spec 1, 6.2: kein Menü | Menü auf der Startseite, Inhaltsbogen im Report | 5.2, 8.1 |
| Spec 1, 6.2: Report-Seite als Drehscheibe, sieben Schritte, „Weiter: …“ | vier Stationen | 6.1 |
| Spec 1, 4.3 und 18, Ticket 78: neuer Report als Entwurf im Fenster bis zur ersten Eingabe | entsteht mit geprüftem Video oder „Ohne Video beginnen“ | 5.3 |
| Spec 1, 6.2: null Merkmale wählbar | mindestens eines; Leerzustand nur für ältere Reports | 8.2 |
| Spec 1, 6.2: grüne Merkmale stehen unter „Fehler in Rangfolge“ blass dabei | sie fehlen in der Liste, weil sie dort nichts bewirken | 6.6 |
| Spec 1, 5.4 und 6.3: zweizeilige Videoleiste, Zeit mit Zehnteln, Kopf, Streifen und Fuß | vier flache Leisten, Zeit mit Hundertsteln | 3.3 |
| Spec 1, 6.3 und 14: hoch gefilmtes Video in 47 % der Höhe, Stufen mit Namen daneben | volle Höhe, Ampelspalte ohne Namen | 6.3 |
| Spec 1, 14: jede Stufe trägt ihren Namen | in der Spalte neben dem Video nicht; das Wort steht in der Titelzeile | 7.1 |
| Spec 1, 6.3 und 19.3: Fassung immer sichtbar, drei Fassungen rollen | hinter „Merkmal im Wortlaut“; die Grenze entfällt | 6.3 |
| Spec 1, 6.4 und 6.5: Bewertung rechts bis 520 px, Liste bis 380 px, übrige Seiten als schmale Spalte | bis 480 px, Liste 320 px, alle Stationen nutzen die Breite | 6.5, 6.6 |
| Spec 1, 6.7: Video ablegen nur auf bestimmten Schritten, sonst grauer Schleier | in jeder Station, mit Rückfrage | 10 |
| Spec 1, 6.8 und 21, Ticket 63: keine weiteren Tasten | 1 bis 4, Pfeil hoch und runter, H | 7.5 |
| Spec 1, 4.11: ein Fehler kommt nicht von selbst zurück | kommt zurück, solange der Report offen ist | 7.3 |
| Spec 1, 7.2 und 21: keine Vorschau des PDF | Vorschau aus demselben Zeichencode | 9 |
| Spec 1, 7.3: Knöpfe heißen überall „… weitergeben“ | am PC „… herunterladen“ | 9 |
| Spec 1, 11.1 und 11.2: Pflichtlinks und Feedback im Fuß von Übersicht und Report-Seite | im Menü, Pflichtlinks auch im Inhaltsbogen | 5.2, 8.1 |
| Nachtrag, Spec 1, 4.5, 5.2 und 5.3: Was sich nicht speichern lässt, meldet die App wie bei vollem Speicher | nur wenn er wirklich voll ist; sonst „Neu laden“ im Band und „Noch einmal versuchen“ beim Video | 11.1 |
| Nachtrag nach 1.2.0, Spec 1, 5.3, 6.1 und 8.4: Rückfragen mit „Abbrechen“, „Entfernen“ vor „Behalten“ | links ein Verb, das alles lässt, rechts die Tat | 8.3 |

### Nachtrag nach 1.3.0: Interaction Grammar 1.4

Wo Spec 1 bis 3 oder ein früherer Nachtrag etwas anderes sagen, gilt diese Tabelle. Maße stehen in `DESIGN.md`, die begründeten Abweichungen in der README unter „Bedienung“.

| Bisher | Gilt jetzt | Abschnitt |
|---|---|---|
| „Rückgängig“ nur für das zuletzt Entfernte, bis zur nächsten Handlung | eine Zeile für alles Entfernte, bis man Station oder Merkmal verlässt oder etwas anderes ändert | 6.3, 6.6 |
| Liste, Stationen und Rechtstexte beginnen beim Zurückkommen oben, eine Station mit ihrer ersten Hälfte | alles steht, wie man es verlassen hat; auf der Startseite hat die Zeile den Fokus, durch die man ging | 5.1, 6.1 |
| Wer „Neuer Report“ schließt, hinterlässt nichts | Disziplin und Auswahl bleiben, bis ein Report daraus wird; einen Report gibt es weiterhin erst mit Video oder „Ohne Video beginnen“ | 5.3 |
| Ein angefangenes Feedback bleibt, solange die App offen ist | es bleibt auf dem Gerät, bis es gesendet ist; ohne Antwort sagt die App, dass die Ankunft unklar ist | Spec 1, 11.2 |
| Reportzeile mit Disziplin, Speicher und Katalog | eine Nebenzeile mit Datum und Fahraufgabe; ein anderer Katalog steht im Inhaltsbogen; ab neun Reports Überschriften nach Zeit | 5.1 |
| Rückfrage in der Zeile von „Speicher“ | eigener Bogen darüber | 8.3 |
| Kreuz im Kopf des Reports | Pfeil | 3.3 |
| „Korrekturmaßnahme hinzufügen“ als Knopf unter der Liste | „Hinzufügen“ in der Überschrift | 6.6 |
| Band über dem Kopf | Band unter dem Kopf | 11.1 |
| Schriftgrößen in px, 15 px in Feldern mit Maus | Schrift folgt der Einstellung des Handys, Felder überall mindestens 16 px | 3.2 |
| Zeiten 160, 220 und 260 ms | 160 ms Zustand, 200 ms Abgang, 280 ms Auftritt; Seiten gleiten von der Seite herein | 12 |
| Das nächste Merkmal folgt immer von selbst | im Menü abschaltbar | 5.2, 7.2 |
| Tooltips am PC | keine | 7.5 |

Die Grenze zu den Kürzeln aus einem Buchstaben (Spec 1, 19.3) gilt weiter und umfasst jetzt auch H und die Ziffern.

## 15. Umbau in Lieferungen

Der Umbau entsteht auf dem Branch `bedienung-neu`, damit `master` jederzeit für eine Korrektur an 1.0.1 frei bleibt. Nach jeder Lieferung startet die App, alle Tests sind grün, und jeder Report lässt sich vom Start bis zum PDF bearbeiten. Zwischenstände gehen auf Wort des Betreibers auf die Testinstanz. Veröffentlicht wird einmal, nach der letzten Lieferung, als 1.1.0.

| Nr. | Lieferung | Fertig, wenn |
|---|---|---|
| 1 | **Farben, Maße, Bögen.** Beide Farbsätze, Skript im Kopf, `theme-color`, Startbild; neuer Bogen mit Griff und Verlauf. Die alten Seiten laufen damit weiter. | jede heutige Seite steht in beiden Schemata, die Kontraste sind gerechnet, das Startbild ist am Gerät geprüft |
| 2 | **Start, Menü, „Neuer Report“** mit Merkmalsauswahl und neuem Zeitpunkt der Entstehung. | ein neuer Report beginnt mit 4 Tipps bis zur ersten Bewertung |
| 3 | **Rahmen des Reports.** Ein Video für alle Stationen, neue und alte Adressen, Kopf, Werkzeugleiste, Inhaltsbogen, Bänder. Die Inhalte der alten Schritte stehen vorläufig unverändert in den Stationen. | alle alten Adressen führen richtig, das Video läuft über einen Wechsel der Station weiter |
| 4 | **Bewerten am Handy.** Drei Anordnungen, Blatt, Ampel, automatisches Weiter, Tastatur, Rangfolge bei Fehltipp. | 17 Tipps für 17 Bewertungen, Leisten höchstens 164 px |
| 5 | **Gesten und quer gehaltenes Handy.** | am S21 FE löst keine Geste eine andere aus |
| 6 | **Bewerten am PC** mit Reitern, Tasten und Liste. | voller Durchgang allein mit der Tastatur |
| 7 | **Fahrt und Fazit**, Handy und PC. | Aufgabe 4 der Abnahme gelingt |
| 8 | **Teilen** mit Vorschau. | Vorschau und PDF stimmen Seite für Seite überein |
| 9 | **Abschluss.** Alte Seiten und Bausteine entfernen, `DESIGN.md` neu fassen, Spec 1 mit Verweisen versehen, `GLOSSARY.md`, `docs/pruefblatt.md`, README und Datenschutz anpassen, Abnahme an den Geräten. | Abschnitt 17 ist erfüllt |

`DESIGN.md` ändert sich erst mit Lieferung 9, nach der Abnahme.

**Betroffene Teile:**

- **Neu:** Farbschema (`src/lib/app/`), gemeinsamer Rahmen (`src/routes/report/+layout.svelte`), Berechnung der Lage, Gesten und automatisches Weiter als eigene Module ohne Oberfläche, Zeichenfläche für die Vorschau (`src/lib/pdf/`).
- **Umgebaut:** `src/lib/report/route.ts` (Stationen statt Schritte), `current.svelte.ts` (Anlegen aus dem Bogen statt `startDraft`), `player.svelte.ts` (lebt im Rahmen statt je Seite), `keys.ts`, `layout.svelte.ts`, `orientation.ts`, `keyboard.ts`, `drop.ts`, `Sheet.svelte`, `StorageSheet.svelte`, `VideoMessages.svelte`, `LoadReportFile.svelte`, `render.ts`, `build/manifest.ts`, `instance-head.ts`; in `session.svelte.ts` nur das Merken der Rangfolge.
- **Entfällt:** die sechs alten Schrittseiten bis auf ihre Umleitung, `StepPage`, `StepNav`, `StepList`, `StepVideo`, `FeatureListPopover`, `FeaturePanel`, `VideoBar`, `Footer`.
- **Unberührt:** `src/lib/storage/`, `src/lib/format/`, `src/lib/report-file/`, `src/lib/rules.ts`, `src/lib/pdf/layout.ts`, `katalog/`, `deploy/`.

## 16. Tests

Vorhandene Tests wandern mit der Lieferung, die ihre Seite umbaut. Ein Test entfällt nur, wenn seine Regel in Abschnitt 14 steht.

**Einheiten**
- Lage von Video, Blatt und Ampel für 360 × 680, 390 × 732, 680 × 360, 1280 × 720 und 1440 × 810 px, je mit hoch und quer gefilmtem und ohne Video, dazu mit offener Tastatur: Das Video bleibt ganz sichtbar, nichts überlappt es, die Messwerte aus Abschnitt 1 gelten.
- Automatisches Weiter mit gestellter Uhr: jede Regel aus 7.2.
- Entscheidung der Gesten: Schwelle, Achse, Rand, Schwung.
- Tastenbelegung je Station, im Textfeld, bei offenem Bogen.
- Rangfolge: Fehltipp auf Grün und zurück, Aufheben und Wiederwählen, Abwählen und Wiederwählen, Änderung von Hand dazwischen. Das Gespeicherte erfüllt nach jedem Schritt die vier Bedingungen.
- Alte Adressen auf neue, mit, ohne und mit unbekannter Kennung.
- Vorschau und PDF: Beide Umsetzungen bekommen für die Musterreports dieselben Aufrufe.
- Kontraste aller Paare aus 4.1, gerechnet aus den Variablen.

**Im Browser**
- Dunkles Gerät: Das erste Bild ist dunkel. Die Wahl im Menü überlebt das Neuladen und erreicht ein zweites Fenster.
- „Neuer Report“ schließen: Es gibt keinen Datensatz. Ein unlesbares Video: Meldung im Bogen, kein Datensatz. Ohne Disziplin: Hinweis, kein Datensatz.
- Drei von 17 Merkmalen im Bogen gewählt: Der Report zählt „1/3“ und bietet nach dem dritten das Fazit an.
- 17 Bewertungen mit 17 Tipps; ein voller Durchgang allein mit Tasten.
- Wechsel der Station und Drehen bei laufendem Video: dasselbe Element, dieselbe Stelle.
- Zurück-Taste aus Bogen, Merkmalsauswahl und jeder Station; Schließkreuz und danach Zurück.
- Report mit null gewählten Merkmalen aus einer Report-Datei.
- Jedes Band aus 11.1 und der Vorrang bei zweien zugleich.
- Mit offenem Report trägt weiter keine Anfrage die Kennung.
- Je Bildschirm und Schema: keine Trefferfläche unter dem Maß aus 3.2, kein waagerechtes Rollen bei 320 px Breite.

## 17. Abnahme

Der Betreiber löst fünf Aufgaben einhändig am Android-Handy und danach am PC, ohne Erklärung:

1. Neuen Report mit Video beginnen und das erste Merkmal bewerten.
2. Alle 17 Merkmale bewerten, eines davon nachträglich ändern.
3. Eine Stelle bildgenau suchen, ein Standbild übernehmen, einen Hinweis schreiben.
4. Drei Fehler in Rangfolge bringen und die Reihenfolge ändern.
5. Den Report von gestern öffnen, den Namen nachtragen, das PDF weitergeben.

Dazu gelten die Messwerte aus Abschnitt 1, die Kontraste aus Abschnitt 2 und die Aussage, dass sich Spulen, Merkmalwechsel, Rollen und Ziehen des Blatts am Gerät nicht gegenseitig auslösen.

## 18. Annahmen und offene Prüfungen am Gerät

| Annahme | Wo geprüft | Wenn nicht |
|---|---|---|
| Ein dunkles Startbild stört im hellen Schema nicht, auch nicht an der Navigationsleiste | Android, Lieferung 1 | `background_color` bleibt Weiß |
| Statusleiste der installierten App folgt einem per Skript geänderten `theme-color` | Android, Lieferung 1 | sie folgt nur beim Start |
| Samsung Internet dunkelt eine Seite mit eigenem dunklem Schema nicht noch einmal ab (Ticket 95) | Android, Lieferung 1 | bleibt bekannte Grenze |
| Zurück-Geste und Wischen kommen sich mit 24 px Rand nicht in die Quere | Android, Lieferung 5 | Rand wächst |
| Tastatur, Gesten, Statusleiste und Dateiauswahl gehen auf dem iPhone wie auf Android | iPhone, sobald eines da ist | bekannte Grenze oder Nacharbeit; bis dahin sagt die App nichts Neues zum iPhone zu |
| Nachtrag: Ein Video spielt wieder, wenn die App lange im Hintergrund war; der zweite Versuch aus 6.2 reicht dafür | iPhone, sobald eines da ist | der zweite Versuch wartet, bis die App wieder zu sehen ist |
| Nachtrag: Verliert iOS im Hintergrund die Verbindung zur Datenbank, öffnet die App sie wie in 11.1 wieder | iPhone, sobald eines da ist | Nacharbeit; bis dahin hilft „Neu laden“ |
| Nachtrag: Bögen schließen auch nach dem Drehen unter iOS 17.0 bis 17.3 | iPhone mit so altem iOS, falls eines da ist | bekannte Grenze |

Am Android-Handy (S21 FE, Chrome) sind mit dem Entwurf schon bestätigt: Dateiauswahl mit eigenem Video, Teilen-Menü, Auswahl weniger Merkmale und die Zurück-Taste in den Bögen.

**Nachtrag beim Umsetzen:** Mit der App auf der Testinstanz ist am S21 FE geprüft: Das dunkle Startbild stört im hellen Schema nicht (4.3); offen ist nur noch, wie die Navigationsleiste der echten Instanz im hellen Schema aussieht. Samsung Internet meldet der Seite auf einem dunklen Gerät ein helles und dunkelt dieses dann selbst ab, auch wenn im Menü „Dunkel“ gewählt ist. Keine Seite kann das verhindern, es bleibt eine bekannte Grenze.

## 19. Nicht im Umfang

- Änderungen an Report-Format, Katalog, PDF oder Speicherschicht.
- Gemerkte oder benannte Auswahlen von Merkmalen.
- Ein Schalter für das automatische Weiter, frei belegbare Tasten.
- Zoomen im Video, Zeichnen auf Standbildern. *Das Zeichnen gibt es seit 1.2.0, siehe `2026-12-27-standbild-bearbeiten.md`.*
- Schreiben bei quer gehaltenem Handy.
- Weitere Punkte aus Spec 1, 21, soweit Abschnitt 14 sie nicht ersetzt.
