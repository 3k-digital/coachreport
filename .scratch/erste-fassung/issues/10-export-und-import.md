# Wie sieht die Report-Datei aus, und was passiert beim Import?

Type: grilling
Status: resolved
Assignee: —
Blocked by: 03, 09, 24
Sperre aufgehoben: 23 (Kilian, 2026-12-15). Die Gerätebefunde gehen als Annahmen ein, ein abweichender Befund macht das Ticket wieder auf.
Part of: ../map.md

## Question

Ein Report lässt sich als Datei exportieren und importieren, mit Eingaben und Standbildern, ohne Video. Das Erfolgskriterium nennt den Weg vom Handy zum PC.

- Format und Endung: eine JSON-Datei mit eingebetteten Bildern, ein ZIP oder eine eigene Endung? Trägt die Datei eine Versionsnummer und die Angabe des Katalogs?
- Befund aus `03-dateien-teilen-und-laden.md`: Chrome auf Android und am PC teilt keines dieser Formate, iOS öffnet eine eigene Endung nur über einen Umweg im `accept`, und iOS entpackt ein ZIP beim Antippen in der Dateien-App.
- Soll der Export auf Android als zugelassener Typ auftreten (etwa `.txt`), damit Teilen dort geht, oder bleibt es beim Speichern?
- Gehören eine eigene Endung und das Öffnen per Doppelklick am PC (`file_handlers`) in die erste Fassung?
- Weg am Handy: Teilen, Speichern oder beides, je Umfeld wie beim PDF („Wie verlässt das PDF die App?“, `24-pdf-weg.md`)? Wie heißt die Datei?
- Import: Was passiert, wenn der Report auf dem Gerät schon existiert (ersetzen, als Kopie anlegen, nachfragen)? Woran erkennt die App „denselben“ Report?
- Video am PC: Der importierte Report hat kein Video. Wie lädt man es nach, und merkt die App, wenn es ein anderes Video ist als das, aus dem die Standbilder stammen (Name, Länge, Zeitpunkte der Standbilder)?
- Katalog: Was passiert beim Import einer Datei, deren Katalog oder Katalogversion auf dem Gerät fehlt?
- Fehlerfälle: beschädigte Datei, Datei einer neueren App-Version, Speicher voll beim Import.
- Enthält die Datei Namen von Personen (Coach, gecoachte Person)? Braucht der Export einen Hinweis dazu?
- Gibt es einen Export aller Reports auf einmal, oder nur einzeln?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16. Der Gerätetest „Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?“ (`23-geraetetest-dateien.md`) lag nicht vor, seine Befunde gehen als Annahmen ein. Die Begründung für Format und Endung steht auch in `docs/adr/0001-report-datei-als-textdatei.md`.

Zwei Fragen waren schon entschieden: Die Report-Datei bringt ihren Katalog mit (`08-katalog-als-datei.md`), und ein abweichendes Video erkennt die App an der Dauer (`09-speichermodell.md`).

### Format und Name

- Die Report-Datei ist eine JSON-Datei mit eingebetteten Standbildern. Mit allen Standbildern wiegt sie höchstens rund 7 MB.
- Sie heißt überall `Report-Name-JJJJ-MM-TT.coachreport.txt` und ist als Text ausgewiesen. Chrome auf Android teilt weder JSON noch ZIP noch eine eigene Endung, wohl aber Text, und das iPhone graut im Dateiwähler unbekannte Endungen aus, kennt aber `.txt`.
- Das erste Feld der Datei ist ein lesbarer Satz, was die Datei ist und wo man sie öffnet, für alle, die sie im Editor aufmachen.
- Verworfen: eine eigene Endung `.coachreport` (auf Android nur Speichern, danach selbst aus „Downloads“ weitergeben; am iPhone der Umweg über `application/octet-stream`) und ein ZIP (weitere Bibliothek, das iPhone entpackt es beim Antippen).
- `file_handlers` und das Öffnen per Doppelklick am PC gibt es nicht.

### Inhalt

- Alle Felder des Reports aus `09-speichermodell.md` samt Katalogkopie, die Standbilder, die Angaben zum Video (Dateiname, Größe, Dauer), die Formatnummer, die Version der App und der Zeitpunkt des Exports.
- Kein Video, keine Geräteeinstellungen.

### Weg aus der App

- Wie beim PDF (`24-pdf-weg.md`): Am Handy teilt die App die Datei, am PC speichert sie sie. Scheitert das Teilen, bietet die App Speichern als Ausweg. Ein abgebrochenes Teilen ist kein Fehler.
- Die Datei entsteht auf Tipp.
- Vor dem Weitergeben steht ein Satz: „Die Datei enthält Namen, Texte und Standbilder dieses Reports, aber kein Video.“ Es gibt keine Abfrage und kein Häkchen. Die Datenschutzseite bekommt einen Absatz dazu.
- Weitergegeben wird nur ein einzelner Report. Die Report-Datei dient der Weitergabe an ein anderes Gerät, nicht der Sicherung.
- Die Beschriftung der Knöpfe vermeidet „Export“ als Hauptwort, wie im Glossar festgelegt. Den Wortlaut legt „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`) fest.

### Import

- Importiert wird in der Übersicht über einen Dateiwähler, am PC zusätzlich durch Ablegen einer Datei auf die Übersicht. Auf der Installationsseite des iPhones gibt es keinen Import.
- Die App prüft den Inhalt, nicht die Endung. Eine umbenannte Datei geht also auch.
- Die Datei gilt als fremde Eingabe und wird vollständig geprüft, bevor etwas gespeichert wird: Aufbau, Grenzen (Standbilder, Fehler, Korrekturmaßnahmen, Textlängen), jedes Standbild muss sich als JPEG öffnen lassen, und die Katalogkopie besteht dieselbe Prüfung wie beim Bauen. Es gilt ganz oder gar nicht.
- Nach dem Import öffnet die App den Report direkt. Er behält „angelegt“ und „geändert“ aus der Datei.

### Der Report existiert schon

- Derselbe Report ist der mit derselben Kennung, die Datei trägt sie mit.
- Bei unbekannter Kennung entsteht der Report ohne Nachfrage.
- Bei gleicher Kennung fragt die App nach und zeigt beide Änderungsdaten: „Ersetzen“, „Als Kopie anlegen“ oder abbrechen. Ist die Datei älter als der Report auf dem Gerät, sagt die Nachfrage das ausdrücklich.
- Beim Ersetzen bleibt ein auf dem Gerät vorhandenes Video am Report. Eine Kopie bekommt eine neue Kennung.
- Ist der Report gerade in einem anderen Fenster offen, lässt er sich nicht ersetzen, nur als Kopie anlegen.
- Verworfen: immer kopieren (füllt die Übersicht mit Doppelten) und still ersetzen, wenn die Datei neuer ist (kann Arbeit kosten).

### Video nachladen

- Der importierte Report hat kein Video. Er nennt den ursprünglichen Dateinamen und die Dauer als Suchhilfe, etwa „Video fehlt: `IMG_2041.MOV`, 0:42“.
- Beim Laden vergleicht die App nur die Dauer, mit einer halben Sekunde Spielraum. Weicht sie ab, warnt sie wie in `09-speichermodell.md` und lässt es trotzdem zu.
- Name und Größe werden nicht verglichen, weil sie sich auf dem Weg über Messenger oft ändern.

### Fehlerfälle

- Beschädigt oder keine Report-Datei: „Das ist keine Report-Datei von Coachreport.“ Nichts entsteht.
- Formatnummer neuer als die App: „Diese Datei stammt aus einer neueren Version. Aktualisiere Coachreport.“ Nichts entsteht.
- Formatnummer älter: Die App hebt die Datei beim Import an. Wie, bleibt in der Fog „Neue Versionen der App auf Geräten mit gespeicherten Reports“.
- Speicher voll: Nichts entsteht, die Meldung ist die aus `09-speichermodell.md` mit der Liste der Videos nach Größe.

### Annahmen für den Gerätetest

Weicht ein Befund ab, wird dieses Ticket wieder aufgemacht. Die Prüfpunkte stehen in `23-geraetetest-dateien.md`.

- Chrome auf Android teilt eine Textdatei von rund 7 MB mit der Endung `.coachreport.txt`.
- Das iPhone teilt die Datei aus der installierten Web-App, lässt sie im Dateiwähler wählen und behält ihren Namen in „Dateien“.
- Mail und Messenger reichen die Datei unverändert durch.
- Die Datei entsteht am Handy innerhalb der Frist der Nutzergeste.

## Comments

**2026-12-17, Runde A, Android:** Samsung SM-G990B, Android 16, Chrome 159.0.8154.81. Karte „Datei teilen“ mit der Report-Datei (7,8 MB) und dem PDF: `canShare` true, das System-Teilen-Menü öffnet sich. Per Oberflächen-Auslese (kein Bildschirmfoto, es zeigt Kontakte) erscheinen WhatsApp (App und 12 Direktziel-Einträge) und Quick Share, aber weder Gmail noch Outlook noch Telegram als Ziel mit Namen, obwohl alle drei installiert sind; Signal ist nicht installiert. Die Erwartung „Direktziele für Mail, Messenger und Quick Share“ ist damit für Mail nicht belegt. Nicht mit dem Auge geprüft, bitte beim Handtest ansehen. Beleg: `runde-a/pruefblatt-android.md`.
