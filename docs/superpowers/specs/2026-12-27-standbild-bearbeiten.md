# Coachreport, Standbilder bearbeiten: Spec

Stand: 2026-12-27. Der Betreiber der Instanz von 3K hat den Entwurf ausprobiert und freigegeben, mit einer Änderung: Markierungen halb so dick und ohne weißen Rand.

Im Code heißt dieser Spec „spec 3“, die erste Fassung ist „spec 1“, die neue Bedienung „spec 2“. Er ergänzt Spec 1, 5.5 und Spec 2, 6.3 und hebt in Spec 2, Abschnitt 19 „Zeichnen auf Standbildern“ auf.

## 1. Ziel

Aufnahmen sind oft weit weg gefilmt, die Fahrer\*in ist auf dem Standbild klein. Der Coach wählt deshalb den Ausschnitt, der in den Report geht, und zeigt mit Linie, Pfeil oder Kreis, was er meint.

## 2. Ablauf

- „Standbild“ (Taste S) hält das Video an, nimmt das gezeigte Bild in voller Größe und öffnet den Editor. In den Report kommt es erst mit „Übernehmen“. Wer nichts ändern will, tippt sofort darauf und bekommt dasselbe Standbild wie vorher.
- Schließen, Esc und die Zurück-Geste übernehmen nichts. Wer dasselbe Bild am selben Merkmal noch einmal nimmt, findet seine Bearbeitung wieder, solange „Bewerten“ offen ist.
- Ein Tipp neben den Editor schließt ihn nicht, auch Ziehen am Kopf nicht: Beides geht beim Arbeiten am Bild zu leicht daneben. Während das Standbild gespeichert wird, bleibt er offen.
- Die Sperren aus Spec 1, 5.5 (zwei je Merkmal, 50 je Report, dasselbe Bild) greifen vor dem Öffnen. Was beim Speichern schiefgeht, steht danach wie bisher am Merkmal, und die Bearbeitung bleibt erhalten.

## 3. Ausschnitt

- Zwei Finger, Mausrad oder Regler ändern die Größe, Ziehen verschiebt. Die Pfeiltasten verschieben, solange das Bild den Fokus hat.
- Der Ausschnitt hat immer die Form des Videos. So bleiben Vorschaubilder und PDF, wie sie sind.
- Er geht bis 320 px des Videos an der langen Kante, höchstens achtfach: bei 720p vierfach, bei Full HD sechsfach. 320 px sind auf den 85 mm eines quer gefilmten Standbilds im PDF noch 96 dpi.
- Er kommt aus dem Bild in voller Größe. Ein dreifacher Ausschnitt aus Full HD hat 640 px, aus dem Standbild von 960 px wären es 320.

## 4. Markierungen

- Es gibt Linie, Pfeil und Kreis. Ein Kreis hat seine Mitte dort, wo der Finger aufsetzt, ein Pfeil zeigt dorthin, wo er loslässt. Unter 12 px war es ein Tipp und zeichnet nichts.
- Mit „Bewegen“ lassen sich Enden und ganze Markierungen verschieben, ein Kreis an seiner Linie vergrößern. Mit einem Zeichenwerkzeug beginnt immer eine neue Markierung, auch am Ende einer anderen. So entsteht ein Knick, etwa am Knie.
- „Rückgängig“ (Strg+Z) nimmt Änderungen an Markierungen zurück, „Markierung löschen“ (Entf) die gewählte.
- Eine Farbe, `#d4007a`, ohne Rand. Sie kommt weder in der Ampel noch in Schnee, Himmel oder Wald vor. Der Strich ist 0,4 % der langen Kante breit, im PDF rund 0,35 mm.
- Markierungen sitzen am Videobild, nicht am Ausschnitt: Wer danach noch näher herangeht, findet sie an derselben Stelle des Körpers.
- Ein Ausschnitt mit Markierungen wird so groß gespeichert wie das ganze Bild (höchstens 960 px), damit die feinen Linien nicht ausfransen. Ohne Markierungen bleibt er so groß, wie er im Video ist (Ticket 88).

## 5. Erneut bearbeiten

- Neben jedem Standbild steht ein Stift. Er öffnet den Editor mit Ausschnitt und Markierungen von zuletzt. „Übernehmen“ ersetzt das Standbild; Merkmal und Zeitpunkt bleiben. Ohne Änderung wird nichts gespeichert.
- Dafür liegt am Datensatz des Standbilds im Feld `quelle` das ganze Videobild als JPEG und die Bearbeitung. Die Schema-Version der Datenbank bleibt 1: Ältere Versionen der App übergehen das Feld, und Standbilder von früher haben es nicht.
- Ein Standbild ohne `quelle`, aus einer Report-Datei oder von vor Version 1.2, wird aus seinem eigenen JPEG bearbeitet. Was darin schon eingezeichnet ist, bleibt.
- Das geänderte Standbild bekommt eine neue Kennung. Wer das alte kennt, etwa die Vorschau in einem anderen Fenster, hält die beiden so nicht für dasselbe Bild.
- Reicht der Speicher für beides nicht, speichert die App das Standbild ohne `quelle`.
- Die Speicheranzeige zählt das ganze Bild mit. Bei Full HD sind es meist einige hundert Kilobyte je Standbild.

## 6. Was den Report verlässt

Ausschnitt und Markierungen sind fest ins JPEG gerechnet. Report-Format 1 und der Aufbau des PDF bleiben, wie sie sind. Report-Datei und PDF enthalten nur den Ausschnitt; was außerhalb lag, verlässt das Gerät nicht.

## 7. Oberfläche

- Der Editor ist ein Bogen, der das ganze Fenster nimmt, am PC höchstens 1160 × 820 px. Als einziger geht er auch am quer gehaltenen Handy auf.
- Hoch gehalten liegt die Bedienung unter dem Bild, quer und am PC rechts daneben, „Übernehmen“ immer am unteren Rand. Ein quer gefilmtes Video ist am hochkant gehaltenen Handy klein; quer gehalten füllt es den Platz.
- Um das Bild bleiben 12 px frei, damit eine Linie am Rand nicht die Zurück-Geste von Android auslöst.

## 8. Nicht im Umfang

- Freihandzeichnen, Text im Bild, Winkelmessung, weitere Farben und Strichstärken.
- Ein anderes Seitenverhältnis als das des Videos.
- Zoomen im laufenden Video.
- Bearbeitungen in der Report-Datei weitergeben.
