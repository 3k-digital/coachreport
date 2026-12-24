# Die Report-Datei ist JSON in einer Textdatei

Die Report-Datei ist eine JSON-Datei mit eingebetteten Standbildern, heißt aber `….coachreport.txt` und ist als Text ausgewiesen. Der Grund ist der Weg vom Handy zum PC: Chrome auf Android teilt nur Dateien einer festen Liste (PDF, Bild, Audio, Video, Text) und lehnt JSON, ZIP und eigene Endungen ab, und das iPhone graut unbekannte Endungen im Dateiwähler aus. Als Textdatei lässt sich die Report-Datei auf beiden Handys mit einem Tipp teilen und überall wieder auswählen.

## Considered Options

- **Eigene Endung `.coachreport`:** Am PC ginge das Öffnen per Doppelklick. Auf Android bliebe nur Speichern, danach müsste man die Datei selbst aus „Downloads“ weitergeben.
- **ZIP mit JSON und Bildern:** braucht eine weitere Bibliothek, und das iPhone entpackt es beim Antippen.

## Consequences

- Ein Doppelklick öffnet die Datei im Texteditor. Deshalb ist ihr erstes Feld ein lesbarer Satz, was sie ist und wo man sie öffnet.
- Die App erkennt eine Report-Datei am Inhalt, nie an der Endung.
- Die Endung lässt sich später ändern, ohne alte Dateien auszuschließen, solange der Import beim Prüfen des Inhalts bleibt.
