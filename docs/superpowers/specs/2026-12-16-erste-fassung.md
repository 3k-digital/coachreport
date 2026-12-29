# Coachreport, erste Fassung: Spec

Stand: 2026-12-16, **vom Betreiber der Instanz von 3K abgenommen** (vierter Entwurf). Zwei unabhängige Audits (`.scratch/erste-fassung/research/68-codex-audit-spec.md` zum ersten Entwurf, `68-codex-audit-spec-2.md` zum zweiten) haben Lücken gefunden. Die Entscheidungen dazu stehen in den Tickets 70 bis 82 und sind hier eingearbeitet. Nach der Abnahme kamen am 2026-12-17 aus dem Codex-Audit der Speicherschicht die Tickets 86 und 87 dazu (4.8, 4.10, 10.2), aus der Umsetzung die Tickets 88 (4.2, 5.5) und 89 (6.1) und mit `DESIGN.md` Ticket 69 (14). Was noch aussteht, nennt Abschnitt 23.

Dieser Spec fasst die Entscheidungen der Karte `.scratch/erste-fassung/map.md` zusammen. Er steht für sich: Der Umsetzungsplan entsteht aus ihm, ohne die Tickets zu lesen. Am Ende der Abschnitte stehen die Nummern der Tickets, aus denen er stammt (`.scratch/erste-fassung/issues/NN-….md`); dort stehen Begründungen und verworfene Alternativen. Die Begriffe sind die aus `GLOSSARY.md`.

Wo eine spätere Antwort eine frühere überholt hat, gilt die spätere. Abschnitt 20 nennt diese Stellen gesammelt. Was erst ein Gerätetest bestätigen kann, steht in Abschnitt 19 als Annahme.

Mit Version 1.1.0 ist die Oberfläche neu. Wo `2026-12-23-bedienung-neu.md` eine Regel ersetzt, steht das an ihrer Stelle; der alte Text bleibt stehen.

Der Spec ist keine Rechtsberatung. Zusatzerlaubnis, Impressum, Datenschutzerklärung und der README-Abschnitt „Was darf ich damit?“ gehen vor der Veröffentlichung in ein rechtliches Gegenlesen.

## 1. Ziel

Coachreport ist eine quelloffene Web-App für Schneesportlehrer\*innen (Ski alpin und Snowboard). Ein Coach lädt das Video einer Fahrt, bewertet Merkmale mit der Ampel, übernimmt Standbilder, hält Fehler und Korrekturmaßnahmen fest und gibt das Ergebnis als PDF weiter. Die App läuft auf dem Handy und am PC, ohne Server und ohne Konto. Videos verlassen das Gerät nie.

Startpunkt ist der Teil der Workshop-App „Korrigieren im Schneesport“, der dort „Coaching-Report“ hieß; in Coachreport heißt das Erzeugnis nur „Report“. Coachreport beginnt mit frischer Historie und übernimmt daraus rund 1.200 Zeilen (Report-Zustand, PDF-Erzeugung, die Seiten des Reports).

**Erfolgskriterium.** Ein Report mit Video, Standbildern und PDF entsteht auf dem iPhone (Safari), auf Android (Chrome) und am PC (Chrome oder Edge), auch offline. Ein am Handy weitergegebener Report lässt sich am PC laden. Das Repo ist mit beiden Lizenzen und der Zusatzerlaubnis öffentlich, die Instanz von 3K ist unter `coachreport.3k-digital.de` erreichbar.

**Gegenüber der Workshop-App neu:** mehrere Reports mit Übersicht, Disziplin und Fahraufgabe je Report, „Korrekturmaßnahmen“ statt „Übungen“, Report-Datei, Einzelbildschritt, breites Layout am PC mit Ablegen und Tasten, Installationsseite für iPhone und iPad, Feedback-Knopf, Pflichtangaben, Katalog als austauschbare Datei.

Tickets: Rahmen der Karte, 09, 21.

## 2. Rahmen

- **Technik:** SvelteKit als statische Seite, Tailwind, jsPDF, Bun. Nur Deutsch. Kein dunkles Schema. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4 (helles und dunkles Schema).*
- **Name und Adresse:** „Coachreport“ unter `coachreport.3k-digital.de`. Die Adresse steht fest, weil ein Wechsel die Reports auf den Geräten zurücklässt.
- **Lizenzen:** Code unter PolyForm Noncommercial 1.0.0, Katalog unter CC BY-NC-SA 4.0, dazu eine Zusatzerlaubnis für den Unterricht. Das Projekt heißt „quelloffen“, nicht „Open Source“.
- **Rechteinhaber:** die zwei Personen, die `LICENSE.md` nennt, beide für das Ganze. Eine von ihnen ist Urheber des Katalogs und hat am 2026-12-16 zugestimmt.
- **Daten:** kein Server, kein Konto, keine Statistik, keine Cookies. Nach außen geht nur, was man selbst auslöst: eine Rückmeldung über den Feedback-Knopf (der Text, der freiwillige Name, die Seite ohne Kennung des Reports und die Version der App, siehe 11.2), Dateien, die man weitergibt, und Links, die man antippt. Schriften liegen in der App.
- **Bibliotheken:** nur solche unter MIT, ISC, BSD, Apache-2.0, MPL-2.0 oder SIL OFL. Der Build bricht bei einer anderen Lizenz ab.

Tickets: 01, 06, 07, 15, 16, 25, 27, Rahmen der Karte.

## 3. Katalog

### 3.1 Datei und Kopfblock

Der Katalog ist eine Markdown-Datei im Repo, die der Build einliest. „Austauschbar“ heißt: Man ersetzt die Datei vor dem Bauen, ohne Code anzufassen. Jede Instanz hat genau einen Katalog. Einen Katalog am Gerät laden gibt es nicht.

Über den Merkmalen steht ein YAML-Kopfblock:

| Feld | Inhalt im mitgelieferten Katalog |
|---|---|
| `name` | Merkmale hochwertiger Kurven |
| `version` | ganze Zahl, steigt bei jeder Textänderung um eins; Start 1 |
| `urheber` | Dr. Arno Krombholz |
| `einrichtung` | Ruhr-Universität Bochum, Fakultät für Sportwissenschaft, Lehr- und Forschungsbereich Sportarten und Bewegungsfelder |
| `jahr` | 2026 |
| `lizenz` | ein Block aus `name` (CC BY-NC-SA 4.0) und `link` auf den Lizenztext |
| `quelle` | Link auf die Katalogdatei im öffentlichen Coachreport-Repo |
| `disziplinen` | Liste aus `name` (etwa „Ski alpin“) und `schluessel` (etwa „Ski“) |

Je Merkmal stehen die Felder der Quelle: `ID`, `Gruppe` (die Merkmalsgruppe), je Disziplin die Fassung, `Kurz …` und `Fehler …` (die Feldnamen ergeben sich aus dem Schlüssel der Disziplin), dazu `Anmerkung`. Der mitgelieferte Katalog hat 17 Merkmale in zwei Disziplinen.

Regeln beim Einlesen:

- Der Build bricht ab, wenn ein Pflichtfeld fehlt, eine ID oder der Schlüssel einer Disziplin doppelt vorkommt oder der Kopfblock unvollständig ist.
- Ein fehlender Kurztitel gilt als die volle Fassung.
- Ein leeres Disziplinfeld heißt: Das Merkmal gibt es in dieser Disziplin nicht.
- Die Merkmalsgruppen folgen der Reihenfolge der Datei.
- `Anmerkung` ignoriert die App.
- Der Build bricht auch ab, wenn der Katalog eine Grenze überschreitet: höchstens 60 Merkmale und 6 Disziplinen; Fassung und Fehlerfassung je bis 400 Zeichen; Kurztitel und Name der Merkmalsgruppe bis 80; Name des Katalogs bis 120; Urheber und Einrichtung je bis 200; Name einer Disziplin bis 40; Name der Lizenz bis 80. Eine Merkmals-ID hat bis 32 Zeichen aus Kleinbuchstaben, Ziffern und Bindestrich, der Schlüssel einer Disziplin dieselbe Länge und darf Großbuchstaben haben. Links (Lizenz, Quelle) beginnen mit `https://` und haben bis 300 Zeichen. Der mitgelieferte Katalog bleibt weit darunter (längste Fassung 192 Zeichen).

### 3.2 Identität und Kopie im Report

- Eine Merkmals-ID bleibt, solange das Merkmal dasselbe meint, auch bei geändertem Wortlaut. Eine vergebene ID wird nie für ein anderes Merkmal wiederverwendet.
- Ein Report übernimmt beim Anlegen eine Kopie des ganzen Katalogs (alle Merkmale aller Disziplinen, Kopfblock eingeschlossen) und behält sie dauerhaft, ohne Ausnahme, auch wenn im Katalog nur ein Tippfehler berichtigt wurde. Ein neues PDF aus einem alten Report gleicht dem alten.
- Neue Reports bekommen den Katalog der Instanz.
- Weicht der Katalog eines Reports (Name oder Version) von dem der Instanz ab, zeigt die App am Report neutral Name und Version seines Katalogs, ohne „veraltet“ und ohne Knopf.
- Die Disziplinen zur Wahl sind genau die des Katalogs. Hat er nur eine, entfällt die Wahl.
- Die Fahraufgabe hat keine Verbindung zum Katalog.

### 3.3 Quelle

Die Quelle liegt im privaten Repo des Autors und trägt den Kopfblock schon. Sie wird bei jeder neuen Version von Hand eins zu eins kopiert, die Gleichheit lässt sich per `diff` prüfen. Es gibt kein Skript und keine Umformung. Das Feld `quelle` zeigt vorläufig auf das Repo und wird auf die Datei gesetzt, sobald ihr Pfad feststeht. Das ist keine Textänderung, die Version bleibt 1.

Tickets: 08, 16, 46, 66, 72, 81.

## 4. Daten auf dem Gerät

### 4.1 Wo liegt was

- **Video:** im Origin Private File System (OPFS), unter dem festen Ordner `reports/`. Jeder Report hat darin einen Ordner unter seiner Kennung, jedes Video darin einen eigenen zufälligen Namen (`reports/‹Kennung›/‹Dateiname›`). Was sonst in OPFS liegt, fasst die App nicht an. Der Name `reports/` steht ab der ersten Version fest. Geschrieben wird in einem Worker über `createSyncAccessHandle()`, in Stücken, auf allen Browsern derselbe Weg. Abgespielt wird über `getFile()`, also vom Datenträger. `createWritable()` nutzt die App nicht, Umbenennen (`move()`) auch nicht.
- **Der Report sagt, welches Video gilt.** Erst wenn der Worker alle Bytes geschrieben, die Bytezahl gegen die Größe der Quelle geprüft und die Datei ohne Fehler geschlossen hat, trägt die App den Dateinamen in den Report ein. Gültig ist genau die Datei, auf die der Report zeigt. Alles andere im Ordner ist Rest (4.9). Eine Marke neben der Datei, wie sie die Probeseite der Gerätetests nutzt, gibt es nicht. Der Wechsel geschieht so in einem einzigen Schreiben in IndexedDB.
- **Alles andere** in einer IndexedDB: ein Datensatz je Report, ein Datensatz je Standbild (JPEG als Blob, mit Verweis auf Report und Merkmal und mit seinem Zeitpunkt in dem Video, aus dem es stammt), ein kleiner Speicher für Geräteeinstellungen (zuletzt genutzte Disziplin und Fahraufgabe).
- Die Kennung eines Standbilds ist je Report eindeutig. Sein Schlüssel in IndexedDB ist das Paar aus Kennung des Reports und Kennung des Standbilds.
- `localStorage` nutzt die App nicht. *Eine Ausnahme seit 1.1.0: die Wahl des Farbschemas, siehe `2026-12-23-bedienung-neu.md`, Abschnitt 4.2.*

### 4.2 Der Report

| Feld | Bemerkung |
|---|---|
| Kennung | zufällige UUID |
| angelegt, geändert | „geändert“ steigt nur bei echten Eingaben, nicht beim Abspielen und nicht durch die Videoposition |
| Fahrer\*in, Coach | Freitext |
| Datum | Datum der Fahrt, frei änderbar, nicht dasselbe wie „angelegt“ |
| Disziplin | aus der Katalogkopie |
| Fahraufgabe | Freitext |
| Gesamtbild | Freitext |
| Auswahl | Merkmals-IDs |
| Bewertungen | je Merkmal Ampelstufe und Hinweis, auch für abgewählte oder in der Disziplin fehlende Merkmale (4.11) |
| Rangfolge | höchstens 3 Fehler |
| Korrekturmaßnahmen | höchstens 6 Freitexte |
| Katalogkopie | siehe 3.2 |
| letzte Videoposition | |
| Angaben zum Video | Dateiname, Größe, Dauer, falls ein Video da ist oder war |
| Verweis auf das Video | Name der gültigen Datei im Ordner des Reports, oder leer; liegt nur auf dem Gerät |
| Zähler | steigt bei jedem Speichern des Reports; liegt nur auf dem Gerät (8.4) |
| Formatnummer | dieselbe wie in der Report-Datei, Start 1 |

Grenzen: 2 Standbilder je Merkmal und 50 je Report (verborgene mitgezählt), 3 Fehler, 6 Korrekturmaßnahmen, Standbilder mit höchstens 960 px an der langen Kante, nie größer als das Video selbst, und höchstens 300 KB. Die Ampel hat vier Stufen: grün, gelb, orange, rot. Erneutes Tippen auf die gewählte Stufe hebt die Wahl auf. Ein Report kennt keinen Zustand „abgeschlossen“.

Textgrenzen, bei der Eingabe wie in der Report-Datei:

| Feld | Höchstlänge |
|---|---|
| Fahrer\*in, Coach | je 80 Zeichen |
| Fahraufgabe | 120 |
| Hinweis je Merkmal | 600 |
| Korrekturmaßnahme | 200 |
| Gesamtbild | 1500 |

Ein Feld nimmt nicht mehr an, als die Grenze erlaubt, und zeigt ab 80 Prozent einen Zähler. Zeilenumbrüche gibt es nur im Gesamtbild (höchstens 20) und im Hinweis (höchstens 8). Ist die Zahl erreicht, nimmt das Feld keinen weiteren an.

### 4.3 Speichern und Vorbelegen

- **Ein neuer Report ist zuerst ein Entwurf im Fenster.** „Neuer Report“ öffnet „Angaben und Video“, gespeichert ist noch nichts. Der Report entsteht mit der ersten Eingabe oder dem ersten Video. Wer ohne Eingabe zurückgeht oder die App schließt, hinterlässt nichts. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.3.*
- Ab dann wird jede Änderung sofort gespeichert, ohne Knopf. Freitexte werden kurz nach der letzten Taste und beim Verlassen des Feldes gesichert.
- Disziplin und Fahraufgabe übernehmen beim Anlegen den zuletzt genutzten Wert. Beim allerersten Report bleibt die Fahraufgabe leer, und die Disziplin wird gewählt: „Angaben und Video“ zeigt dann zuerst nur die Disziplinen, mit dem Tipp steht sie fest, und die übrigen Felder erscheinen. Vorher lässt sich nichts eingeben. Einen Report ohne Disziplin gibt es nicht. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.3 (Wahl der Disziplin im Bogen „Neuer Report“).*
- **Anfangswerte:** alle Merkmale gewählt, die es in der Disziplin gibt; Datum heute; alle übrigen Texte leer; keine Bewertung, keine Rangfolge, keine Korrekturmaßnahme.
- Still scheitern darf nichts (siehe 4.5).

### 4.4 Löschen

Beide Wege fragen nach, einen Papierkorb gibt es nicht. Die Rückfrage nennt, was verloren geht und was bleibt.

- **Video entfernen:** Alles andere bleibt, auch Standbilder. Neue Standbilder gehen erst wieder mit Video. Ein Video lässt sich jederzeit neu laden.
- **Report löschen:** entfernt Report, Standbilder und Video.
- **Reihenfolge:** IndexedDB immer zuerst. Die App entfernt erst den Verweis oder den Report und löscht dann die Datei. Scheitert das zweite, bleibt ein Rest für das Aufräumen (4.9), nie umgekehrt. Die eine Ausnahme steht in 4.5.
- Beide Vorgänge brauchen die Sperre des Reports (4.8). Läuft im selben Fenster gerade die Kopie eines Videos, bricht die App sie zuerst ab.

### 4.5 Speicher voll

Die App prüft vorher nichts, weil die Zahlen des Browsers nicht taugen (`quota` aus `estimate()` ist in Chrome der Verbrauch plus ein fester Wert). Sie versucht es und fängt `QuotaExceededError` ab. Lesen geht bei vollem Speicher immer. Dass auch Löschen und „Video entfernen“ immer gehen, ist eine Annahme (19.2), weil beides mit einem Schreiben in IndexedDB beginnt.

- **Entfernen und Löschen, wenn IndexedDB nicht schreibt:** Scheitert das Schreiben aus 4.4 mit `QuotaExceededError`, und nur dann, löscht die App zuerst die Videodatei und schreibt danach. Bricht sie dazwischen ab, zeigt der Report auf eine fehlende Datei, und das Aufräumen stellt ihn auf „Video fehlt“ (4.9). Bei „Report löschen“ gilt dasselbe: erst die Datei, dann Report und Standbilder.
- **Kopie fertig, Verweis lässt sich nicht speichern:** dieselbe Meldung wie bei einem Video, das nicht passt. Die fertige Datei wird sofort aufgeräumt, damit der Platz frei wird; beim Ersetzen bleibt das alte Video (5.3). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11.1 (Meldung, wenn der Speicher nicht voll ist).*
- **Video passt nicht:** Die angefangene Datei wird gelöscht, der Report bleibt ohne Video. Die Meldung nennt die Größe des Videos und bietet an, Videos älterer Reports zu entfernen.
- **Standbild passt nicht:** Es wird nicht übernommen, die Meldung nennt denselben Ausweg.
- In beiden Meldungen öffnet der Knopf „Speicher freigeben“ den Bogen „Speicher“ (6.1). Die Meldung zum Video steht bei „Angaben und Video“, die zum Standbild im rollenden Teil von „Merkmale bewerten“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11 (Ort der Meldungen).*
- **Eingaben lassen sich nicht speichern:** Ein bleibender Streifen über der Kopfzeile jeder Seite sagt „Änderungen werden nicht gespeichert. Der Speicher ist voll.“ mit dem Knopf „Freigeben“. Die ungesicherten Änderungen bleiben im Fenster. Die App versucht nach jedem Freigeben und bei jeder weiteren Eingabe, alles Ungesicherte zu speichern; der Streifen verschwindet erst nach dem ersten gelungenen Speichern. Wer vorher schließt, verliert die ungesicherten Eingaben; am PC fragt der Browser vor dem Schließen nach. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11.1 (Ort und Form der Meldung, andere Gründe als ein voller Speicher).*

### 4.6 Speicheranzeige

Je Report und gesamt, aus den eigenen Byte-Zahlen: Größe des Videos plus Summe der Standbilder plus Report. *Seit 1.2.0 zählt zum Standbild das ganze Videobild, aus dem es stammt (`2026-12-27-standbild-bearbeiten.md`, Abschnitt 5).* Freien Platz zeigt die App nicht. Gezählt werden nur Videos, auf die ein Report zeigt.

### 4.7 Dauerhafter Speicher

Die App ruft `navigator.storage.persist()` still beim Anlegen des ersten Reports auf und danach bei jedem Start, solange die Antwort „nein“ ist. Bleibt es bei „nein“, zeigt die Übersicht einen leisen Hinweis: Der Browser kann Reports bei Platzmangel löschen, die Installation kann davor schützen. Zugesagt wird der Schutz nicht, weil er für ein Gerät mit der Antwort „nein“ nicht belegt ist. Auf Android war die Antwort im Test sofort „ja“, im Tab wie in der installierten App; am PC im frischen Profil „nein“. Ob die Installation am PC die Antwort auf „ja“ setzt, ist nicht geprüft (19.2). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.2 (Ort des Hinweises).*

### 4.8 Mehrere Fenster

Web Locks sind eine harte Voraussetzung (4.10). Jeder Vorgang, der einen Report verändert, braucht dessen Sperre.

| Vorgang | Wenn die Sperre belegt ist |
|---|---|
| Report öffnen: hält sie von der Report-Seite durch alle Schritte und gibt sie auf der Übersicht frei | nur lesen, mit dem Hinweis „in einem anderen Fenster geöffnet“ |
| „Video entfernen“ im Bogen „Speicher“ | abgewiesen, mit demselben Hinweis |
| „Report löschen“ | geht nur im Fenster, das den Report offen hat |
| Ersetzen durch eine Report-Datei | nur „Als Kopie anlegen“ (8.4) |

- **Ungesichertes hält die Sperre:** Hat das Fenster zu einem Report Eingaben, die sich nicht speichern ließen (4.5), gibt es die Sperre auf der Übersicht nicht frei, sondern erst nach dem ersten gelungenen Speichern oder mit dem Schließen. So ändert kein anderes Fenster den Report, während hier noch Ungesichertes wartet. Öffnet man ihn im selben Fenster wieder, sind die ungesicherten Eingaben da.
- **Nur lesen endet von selbst:** Ein Fenster, das einen Report nur lesen darf, weil er in einem anderen Fenster offen ist, wartet auf dessen Sperre. Bekommt es sie, liest es den Report neu und gibt ihn zur Bearbeitung frei, ohne Neuladen (Ticket 93).
- Die Kopie eines Videos hält für ihre Dauer eine zweite, eigene Sperre je Report („Video dieses Reports wird geschrieben“). So läuft sie weiter, wenn man zur Übersicht zurückgeht. Die Sperre hält das Fenster, nicht der Worker.
- Solange diese Sperre gehalten wird, ist der Report für jedes andere Fenster nur lesbar, mit dem Hinweis „Für diesen Report wird gerade ein Video gespeichert.“ Das gilt für das Öffnen, für „Video entfernen“, für „Report löschen“ und für das Ersetzen durch eine Report-Datei; dort bleibt „Als Kopie anlegen“. Das kopierende Fenster selbst darf den Report weiter öffnen und ändern.
- Den Verweis auf das fertige Video trägt das kopierende Fenster in einer Transaktion ein, die den Report vorher liest. Gibt es den Report nicht mehr, schreibt sie nichts, und die Datei ist ein Rest (4.9). Ein gelöschter Report entsteht so nie neu.
- Die Übersicht aktualisiert sich fensterübergreifend über `BroadcastChannel`.

Nachgeschlagen am 2026-12-16: Beim Entladen eines Dokuments und beim Ende eines Agenten gibt der Browser dessen Sperren frei und bricht seine Anfragen ab (Web-Locks-Spezifikation, Abschnitt 2.6, https://w3c.github.io/web-locks/). Für Worker nennt die Spezifikation dieses Verhalten selbst vage; deshalb hält das Fenster die Sperre. Was mit den Sperren einer eingefrorenen Seite geschieht, sagt die Spezifikation nicht (19.2).

### 4.9 Aufräumen

Ein Rest ist jede Datei und jeder Ordner unter `reports/` in OPFS, auf den kein Report zeigt. Aufgeräumt wird beim Start und nach jeder beendeten oder gescheiterten Kopie.

- Für jeden Rest fragt das Aufräumen die Sperre der Kopie an, ohne zu warten (`ifAvailable`). Bekommt es sie nicht, läuft in einem anderen Fenster eine Kopie, und die Datei bleibt liegen. Bekommt es sie, liest es die Verweise neu und löscht die Datei nur, wenn weiterhin kein Report auf sie zeigt. Eine Kopie, die zwischen dem Feststellen und dem Löschen fertig wurde, bleibt so erhalten.
- Zeigt ein Report auf eine Datei, die fehlt, wird der Verweis gelöscht, aber nur unter der Sperre des Reports, ohne zu warten, und nachdem Report und Ordner neu gelesen sind. Ist die Sperre belegt, bleibt der Verweis bis zum nächsten Aufräumen. Der Report steht dann mit „Video fehlt: ‹Dateiname›, ‹Dauer›“ da, wie nach dem Laden einer Report-Datei. Eine eigene Fehlermeldung gibt es nicht.
- Direkt nach einem Neuladen kann das Löschen mit `NoModificationAllowedError` scheitern, weil der alte Worker die Datei noch kurz hält (im Test an Handy und PC). Die App fängt den Fehler ab und versucht es kurz darauf noch einmal, wieder erst nach erneutem Lesen der Verweise.

### 4.10 Startvoraussetzungen

Die App prüft beim Start Funktionen, keine Versionsnummern.

- **Hart:** Die IndexedDB lässt sich öffnen und beschreiben (eine Probe beim Start), OPFS lässt sich über `createSyncAccessHandle()` in einem Worker beschreiben, und Web Locks sind vorhanden. Fehlt eines, erscheint eine Hinweisseite, die den privaten Modus als häufigste Ursache nennt, und die App endet dort. Dazu zählt auch, dass sich die Datenbank beim allerersten Start nicht anlegen lässt. Einen Betrieb ohne Video gibt es nicht.
- **Voller Speicher ist kein fehlendes Merkmal.** Scheitert die Probe mit `QuotaExceededError`, startet die App normal und zeigt den Streifen aus 4.5 mit „Freigeben“. Nur jeder andere Fehler führt auf die Hinweisseite.
- **Weich:** `persist()`, `BroadcastChannel`, Service Worker, der Installationsknopf des Browsers. Fehlt eines, entfällt nur die jeweilige Hilfe. Für den Service Worker heißt das: Die App läuft ohne ihn; auf welchen Geräten fehlender Offline-Betrieb trotzdem die Veröffentlichung aufhält, sagt 17.4.

### 4.11 Was bei späteren Änderungen mit Eingaben geschieht

Grundsatz: Eingaben hängen an der Merkmals-ID und gehen durch eine spätere Änderung nie verloren. Was gerade nicht passt, ist verborgen, nicht gelöscht. Die einzige Ausnahme ist die Rangfolge.

- **Bewertetes Merkmal abwählen:** Ampel, Hinweis und Standbilder bleiben verborgen gespeichert und sind beim erneuten Wählen wieder da. Es gibt keine Rückfrage, „Keines“ verhält sich genauso. Das PDF lässt das Merkmal weg, die Speicheranzeige zählt seine Standbilder weiter.
- **Ampel aufheben:** Hinweis und Standbilder bleiben am unbewerteten Merkmal und sind in „Merkmale bewerten“ sichtbar. Das PDF lässt das Merkmal weg, „Weitergeben“ zählt es unter „noch offen“.
- **Disziplin wechseln:** Alles bleibt an seinen IDs, die App zeigt die Fassungen der neuen Disziplin. Ein Merkmal, das es dort nicht gibt, verschwindet aus allen Listen und aus dem PDF; seine Daten bleiben verborgen und kommen beim Zurückwechseln wieder. Im mitgelieferten Katalog hat ein Merkmal keine Snowboard-Fassung. Eine Rückfrage gibt es nur, wenn ein gewähltes oder bewertetes Merkmal betroffen ist: „1 Merkmal gibt es in Snowboard nicht. Seine Bewertung wird ausgeblendet.“ mit „Wechseln“ und „Abbrechen“.
- **Vorbelegung:** Kommt die zuletzt genutzte Disziplin im Katalog der Instanz nicht mehr vor, wählt man sie wie beim allerersten Report.
- **Wer in die Rangfolge kann:** nur gewählte Merkmale mit Ampel, nicht die grünen, und nur solche, die es in der aktuellen Disziplin gibt. Die vier Bedingungen gelten jederzeit, auch für eine geladene Report-Datei. Das ist enger als in der Workshop-App, die jedes Merkmal zuließ.
- **Ein Fehler verliert seine Voraussetzung:** Wird sein Merkmal abgewählt, verliert es die Ampel, wird es grün oder fehlt es in der neuen Disziplin, fällt der Fehler aus der Rangfolge, und die folgenden rücken auf. Dort, wo es passiert, steht kurz: „‹Kurztitel› steht nicht mehr in der Rangfolge.“ Er kommt nicht von selbst zurück. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.3.*
- Die Regeln gelten an einer Stelle im Code für Eingabe, Laden und PDF.

Tickets: 02, 09, 21, 22, 47, 70, 71, 72, 75, 76, 77, 78, 79, 82, 86, 87, 88.

## 5. Video

### 5.1 Annehmen

- Die App wandelt nicht um und packt nicht um. Sie nimmt, was der Browser abspielt.
- Ein Video gilt erst als angenommen, wenn der Browser wirklich ein Bild daraus zeigt, nicht schon bei lesbaren Metadaten. `canPlayType` entscheidet nichts (H.264 in `.mov` meldet dort leer und spielt trotzdem). Die Prüfung liegt vor der Kopie in den Speicher.
- Wird es abgelehnt, steht bei „Angaben und Video“, nach dem Ablegen auf der Übersicht dort als Meldung über der Liste: „Dieses Video spielt hier nicht ab. Der Browser zeigt kein Bild daraus, es wurde nicht übernommen.“ Darunter die Auswege und der Knopf „Anderes Video wählen“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.3 und 11.2 (Ort der Meldung; Auswege und Knopf im Bogen „Neuer Report“).*
  - Camcorder-Datei (`.mts`, `.m2ts`): am PC in MP4 umwandeln, etwa mit HandBrake.
  - Sonst am PC: im anderen Browser versuchen (Chrome oder Edge), den Report am Handy öffnen, und für künftige Videos am iPhone „Maximale Kompatibilität“ einstellen.
  - Am Handy: den Report auf dem Handy öffnen, mit dem gefilmt wurde; eine Kamera-Datei am PC in MP4 umwandeln.
- Ab 1 GB erscheint vor dem Speichern ein Hinweis („Eine Fahrt reicht, kürzere Videos laden schneller“) mit „Trotzdem nehmen“. Eine harte Grenze gibt es nicht.

### 5.2 Kopie in den Speicher

- Das Video spielt sofort aus der gewählten Datei. Die Kopie nach OPFS läuft im Hintergrund mit Fortschritt („Wird auf diesem Gerät gespeichert, 64 %. Du kannst schon bewerten.“). Bewerten und Standbilder gehen währenddessen.
- Scheitert die Kopie und hatte der Report vorher kein Video, bleibt das neue nur für diese Sitzung, mit der Meldung wie bei vollem Speicher. Mit altem Video gilt 5.3. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11.1 (Meldung, wenn der Speicher nicht voll ist; späteres Speichern von selbst).*
- Wird die App während der Kopie geschlossen, greift das Aufräumen aus 4.9.

### 5.3 Ersetzen und Nachladen

- Hat der Report schon ein Video, fragt die App vor dem Ersetzen nach, beim Ablegen wie bei „Anderes Video wählen“, am PC wie am Handy. Die Rückfrage nennt das jetzige Video beim Namen und sagt, dass es vom Gerät verschwindet und die Standbilder bleiben. Knöpfe: „Ersetzen“, „Abbrechen“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 8.3.*
- Das alte Video verschwindet erst, wenn das neue vollständig kopiert und im Report eingetragen ist. Während der Kopie braucht es Platz für beide.
- Scheitert die Kopie, kehrt die App sofort zum alten Video zurück: „Das neue Video konnte nicht gespeichert werden. ‹Alter Name› ist weiter das Video dieses Reports.“ Auswege: „Speicher freigeben“ und „Altes Video entfernen und noch einmal versuchen“. Der Report zeigt so nie ein anderes Video, als gespeichert ist. Standbilder, die man inzwischen vom neuen Video übernommen hat, bleiben. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11.1 (Ausweg, wenn der Speicher nicht voll ist).*
- Weicht die Dauer des neuen Videos von der gespeicherten ab, folgt nach dem Ersetzen dieselbe Warnung wie beim Nachladen.
- Beim Laden eines Videos in einen Report, der schon Angaben zu einem Video hat (nach „Video entfernen“ oder nach dem Laden einer Report-Datei), vergleicht die App nur die Dauer, mit einer halben Sekunde Spielraum. Weicht sie ab, warnt sie, dass die Standbilder aus einem anderen Video stammen könnten, und lässt es trotzdem zu. Name und Größe werden nicht verglichen.

### 5.4 Steuerung

- Das Video läuft stumm und in Endlosschleife. Einen Ton-Knopf gibt es nicht. Ein Tipp aufs Video hält an oder spielt ab.
- **Zeitlupe:** ein Umschalter für halbes Tempo.
- **Einzelbildschritt:** ohne weitere Bibliothek. Die App misst beim Abspielen die Dauer eines Bildes über die Zeitstempel der gezeigten Bilder (`requestVideoFrameCallback`) und schreitet um genau diese Dauer. Bis zur Messung gilt 1/30 s.
- **Videoleiste:** dunkel wie die Videofläche, zwei Zeilen. Oben die Zeitleiste mit der Zeit rechts („0:07,4 / 0:21,0“) und einer Marke je Standbild. Unten von links: Bild zurück, Abspielen oder Anhalten, Bild vor, „Zeitlupe“, rechts „Standbild“. Jeder Knopf ist mindestens 44 px groß. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 3.3.*
- **Layout:** Das Video ist immer ganz sichtbar, nie beschnitten und nie verzerrt, die freie Fläche bleibt dunkel.

### 5.5 Standbild

*Seit 1.2.0 wählt man vor dem Übernehmen den Ausschnitt und kann Markierungen setzen, siehe `2026-12-27-standbild-bearbeiten.md`.*

- „Standbild“ übernimmt das gerade gezeigte Bild für das aktuelle Merkmal, als JPEG mit höchstens 960 px an der langen Kante (ein Video mit kürzerer Kante behält seine eigene, Ticket 88), richtig gedreht bei hochkant gefilmten Videos und höchstens 300 KB groß; liegt ein Bild darüber, komprimiert die App stärker, bis es passt. Sind zwei da, ist der Knopf gesperrt. Hat der Report 50 Standbilder, verborgene mitgezählt, ist er ebenfalls gesperrt, mit dem Hinweis, dass der Report voll ist und zuerst ein anderes Standbild gelöscht werden muss; gibt es Standbilder abgewählter Merkmale, sagt der Hinweis das.
- Nach einem Sprung wartet die App auf `requestVideoFrameCallback`, bevor sie das Bild nimmt. Direkt nach `seeked` zeigte das Handy im Test oft noch das alte Bild. Das Warten ist begrenzt: Kommt nach einem Sprung kein neues Bild, bricht die App ab, übernimmt kein Standbild und sagt das, statt hängen zu bleiben. Dasselbe gilt für den Einzelbildschritt und die Prüfung beim Annehmen.
- Vor dem ersten Abspielen ist kein Bild da (`readyState` 1). Das erste Standbild ohne vorheriges Abspielen braucht einen Sprung, der am Handy bis zu 300 ms dauern kann.
- Der Zeitpunkt eines Standbilds ist die Stelle im Video, aus dem es stammt, nicht eine Stelle im jetzigen Video des Reports. Ein Tipp auf ein Standbild springt im Video an diese Stelle. Liegt sie hinter dem Ende des jetzigen Videos (mit einer halben Sekunde Spielraum), springt der Tipp nicht und meldet kurz: „Diese Stelle gibt es im jetzigen Video nicht.“
- HDR bekommt keine Sonderbehandlung. Ein Standbild kann blasser wirken als das Video.

Tickets: 04, 09, 10, 11, 18, 26, 47, 64, 70, 72, 74, 76, 88.

## 6. Ablauf und Seiten

### 6.1 Übersicht

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.1, 5.2 und 5.3 (Startseite, Menü und „Neuer Report“; der Bogen „Speicher“ bleibt).*

- Kopfzeile mit dem Namen der Instanz. Darunter „Reports“ und die Speicheranzeige als Knopf, etwa „3 · 1,4 GB belegt“. Sortiert nach „geändert“, neueste oben.
- Je Report: Fahrer\*in (stark), Fahraufgabe, Disziplin, Datum, belegter Speicher und der Ampelstreifen der gewählten Merkmale. Ohne Video steht statt der Größe „kein Video“, nach dem Laden einer Report-Datei und nach „Video entfernen“ „Video fehlt“ (Ticket 89). Die ganze Zeile öffnet den Report.
- „Neuer Report“ in Kupfer führt ohne Zwischenschritt zu „Angaben und Video“, als Entwurf im Fenster (4.3). Am Handy steht der Knopf fest am unteren Rand.
- „Report-Datei laden“ als leiser Knopf unter der Liste, mit dem Satz „Übernimmt einen Report von einem anderen Gerät, ohne Video.“
- Gelöscht wird nicht in der Übersicht. Wischen und langes Drücken gibt es nicht. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.4 (Wischen und Ziehen; langes Drücken gibt es weiter nicht).*
- **Erster Start:** statt der Liste „Noch kein Report“, drei Sätze, was ein Report ist und dass Videos auf dem Gerät bleiben, und dieselben zwei Knöpfe.
- **Bogen „Speicher“** (aus der Speicheranzeige): die Gesamtzahl, ein Satz, dass fast alles Videos sind und was beim Entfernen bleibt, die Reports mit Video nach Größe, je mit „Video entfernen“. Die Nachfrage steht in derselben Zeile („Entfernen“, „Behalten“). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 8.3.*
- **Meldungen über der Liste:** „Neue Version bereit“ mit „Jetzt aktualisieren“, Fehler beim Laden einer Report-Datei.
- **Fuß**, in dieser Folge: auf Android und am PC der Satz zum Speicher mit dem leisen Knopf „Installieren“; die Zeile zum Offline-Stand mit Version; die Links Impressum, Datenschutz und „Über“; „Feedback geben“; zuletzt der Name der Instanz mit Zusatz (siehe 12.1).

### 6.2 Report-Seite und Schritte

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 6.1, 6.2, 6.6 und 8 (vier Stationen und der Inhaltsbogen).*

Die Report-Seite ist die Drehscheibe. Sie zeigt Fahrer\*in, Fahraufgabe und Metazeile, darunter die sieben Schritte als Liste mit ihrem Stand („11 von 17 bewertet“, „2 von 3“, „noch offen“). Fest unten steht in Tinte „Weiter bewerten“ (springt zum ersten offenen Merkmal), ist alles bewertet „Zum Weitergeben“. Am Ende der Seite steht „Report löschen“, im Fuß die Links zu den Pflichtangaben und „Feedback geben“.

Die sieben Schritte:

1. **Angaben und Video:** Fahrer\*in, Coach, Datum, Disziplin, Fahraufgabe, das Video mit „Video wählen“ oder „Anderes Video wählen“ und „Video entfernen“. Hier stehen die Meldungen aus Abschnitt 5 und, gedämpft und ohne Rahmen, der Satz „Filme nur, wer einverstanden ist. Das Video bleibt auf diesem Gerät, wem du das PDF gibst, entscheidest du.“
2. **Gesamtbild:** ein Freitext, daneben das Video.
3. **Merkmale wählen:** Liste nach Merkmalsgruppen mit Ankreuzfeld und Kurztitel, darüber „Alle“ und „Keines“. Schon bewertete Merkmale zeigen ihre Stufe. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 8.2.*
4. **Merkmale bewerten:** siehe 6.3 und 6.4. Ohne gewähltes Merkmal steht dort „Noch keine Merkmale gewählt.“ mit dem Knopf „Merkmale wählen“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 8.2 (null Merkmale gibt es nur noch in älteren Reports).*
5. **Fehler in Rangfolge:** daneben das Video; oben die drei Plätze mit der Fehlerfassung im Wortlaut, Rang 1 trägt „Hauptfehler“, je Platz „einen Rang nach oben“ und „herausnehmen“. Darunter die bewerteten Merkmale, die schlechteste Stufe zuerst, mit einem Tipp in die Rangfolge; grüne stehen blass und ohne Tipp (4.11). Ohne bewertetes Merkmal steht dort „Noch kein Merkmal bewertet.“ Gibt es bewertete Merkmale und sind alle grün: „Alle bewerteten Merkmale sind grün. Einen Fehler gibt es so nicht.“ *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.6.*
6. **Korrekturmaßnahmen:** bis zu sechs einzeilige Felder, je mit Entfernen, darunter „Korrekturmaßnahme hinzufügen“, daneben das Video.
7. **Weitergeben:** siehe Abschnitte 7 und 8.

**Video neben der Eingabe:** „Gesamtbild“, „Fehler in Rangfolge“ und „Korrekturmaßnahmen“ zeigen das Video mit Videoleiste und Tasten wie „Merkmale bewerten“, aber ohne „Standbild“, weil ein Standbild zu einem Merkmal gehört. Das Video steht an der zuletzt gesehenen Stelle. Am Handy liegt es fest unter der Kopfzeile, höchstens 36 % der Bildschirmhöhe hoch; bei offener Tastatur weichen Videoleiste und Fuß, und es schrumpft auf höchstens 27 %. Am PC steht es links in der Videospalte, der Schritt rechts (6.4). Ohne Video steht dort dieselbe dunkle Fläche wie beim Bewerten. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.2.*

Navigation: In jedem Schritt zeigt die Kopfzeile den Pfeil zurück zur Report-Seite, den Namen des Schritts und „2 / 7“. Der Fuß trägt links den vorigen Schritt und rechts in Tinte „Weiter: ‹nächster Schritt›“. Zwei Schritte weichen ab: „Merkmale bewerten“ zeigt in der Kopfzeile „Bewerten“ mit dem Zähler der Merkmale und im Fuß „voriges Merkmal“ und „Weiter“ (6.3), „Weitergeben“ trägt fest unten „PDF weitergeben“ (7.2). Von der Report-Seite führt der Pfeil zur Übersicht. Ein Menü gibt es nirgends. Kupfer trägt je Seite höchstens ein Knopf: „Neuer Report“, „Video wählen“ (solange keines da ist) und „PDF weitergeben“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.2, 6.2 und 8.1.*

### 6.3 Bewerten am Handy

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.3.*

- Von oben nach unten: Kopfzeile (Zurück, „Bewerten“, Zähler „4 / 17“), Ampelstreifen, Video, Videoleiste, darunter der rollende Teil mit Merkmalsgruppe, Kurztitel, Fassung, Ampel, Hinweis und Standbildern, fest unten „voriges Merkmal“ und „Weiter“. Es rollt nur der Teil unter der Videoleiste. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 3.3.*
- Der Ampelstreifen ist ein Knopf und öffnet die Liste aller gewählten Merkmale mit ihrer Stufe zum Springen.
- **Quer gefilmtes Video:** volle Breite im Seitenverhältnis des Videos. Bei 360 × 680 px bleiben Kurztitel, Fassung und Ampel ohne Rollen sichtbar, außer bei den drei längsten Fassungen des mitgelieferten Katalogs (19.3).
- **Hoch gefilmtes Video:** Video links in voller Höhe des oberen Blocks (rund 47 % der Bildschirmhöhe, mindestens 300 und höchstens 384 px), rechts daneben der Kurztitel und die vier Ampelstufen untereinander, je mindestens 48 px hoch. Merkmalsgruppe und Fassung stehen im rollenden Teil.
- **Offene Tastatur:** Videoleiste und Fuß verschwinden, das hoch gefilmte Video schrumpft auf rund 27 % der Höhe, das Feld bleibt über der Tastatur sichtbar.
- **Standbilder** stehen unter dem Hinweis als kleine Bilder mit Zeitpunkt und Entfernen, dazu „1 von 2“.
- **Ohne Video** steht an der Stelle des Videos eine niedrige dunkle Fläche mit „Kein Video“ oder „Video fehlt: ‹Dateiname›, ‹Dauer›“ und „Video wählen“. Ampel und Hinweis gehen weiter, vorhandene Standbilder bleiben sichtbar.

### 6.4 Bewerten am PC (breites Layout)

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.5.*

- Kopfzeile über die volle Breite: Zurück, „Bewerten“, gedämpft Fahrer\*in und Fahraufgabe, rechts der Zähler.
- Zwei Spalten. Links die dunkle Videospalte mit Video und Videoleiste am unteren Rand. Rechts die Bewertung in einer Spalte von einem Drittel der Fensterbreite, mindestens 400 und höchstens 520 px. Das Video bekommt den Rest.
- Rechts steht ein Merkmal wie am Handy: Ampelstreifen mit „11 von 17 bewertet“, Merkmalsgruppe, Kurztitel, Fassung, Ampel in einer Reihe (64 px hoch), Hinweis, Standbilder, fest unten „voriges Merkmal“ und „Weiter“. Bei 1440 × 810 px ist das ohne Rollen sichtbar, sonst rollt nur diese Spalte.
- Der Ampelstreifen klappt die Liste aller gewählten Merkmale über der rechten Spalte auf.
- **Hochkant gefilmtes Video:** Die Videospalte ist so breit, wie das Video bei voller Höhe braucht. Ab 1200 px Fensterbreite steht neben dem Merkmal (höchstens 560 px) die Liste aller Merkmale als dritte Spalte (höchstens 380 px), das aktuelle umrandet, ein Klick springt. Darunter bleibt es bei zwei Spalten. Übriger Platz geht als dunkle Fläche an die Videospalte.
- **Ohne Video** zeigt die Videospalte „Kein Video“ oder „Video fehlt: …“, den Satz „Zieh das Video in dieses Fenster.“ und „Video wählen“.

### 6.5 Übrige Seiten am PC

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.1, 6.5 und 6.6.*

- Zwei Spalten haben „Merkmale bewerten“ und die drei Schritte mit Video neben der Eingabe (6.2). Alle anderen Seiten behalten die Spalte des Handys, mittig und höchstens 640 px breit; die Kopfzeile läuft über die volle Breite. „Weiter: …“ ist mindestens 280 px breit.
- Die Übersicht ist eine Tafel von höchstens 1040 px Breite: in der Titelzeile „Reports“, die Speicheranzeige und rechts „Neuer Report“; je Report eine Zeile mit Spalten und Spaltenköpfen (Fahrer\*in mit Fahraufgabe, Disziplin, Datum, Speicher, Stand als Ampelstreifen mit „11 von 17 bewertet“); darunter „Report-Datei laden“ mit dem Zusatz „Du kannst die Datei auch in dieses Fenster ziehen.“; der Fuß in einer Zeile. Einen fest stehenden Fuß gibt es dort nicht.
- Rückfragen und Bögen („Report löschen?“, „Speicher“, „Diesen Report gibt es schon“, Feedback) kommen im Handy-Layout als Bogen von unten, im breiten Layout mittig mit höchstens 520 px Breite, in beiden Fällen mit den Eckwinkeln der Marke.
- Knöpfe bleiben mindestens 48 px hoch, weil das breite Layout auch auf Geräten mit Touch läuft. Die Knöpfe der Videoleiste sind in beiden Layouts mit mindestens 44 px die eine Ausnahme. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 3.2.*

### 6.6 Umbruch und quer gehaltenes Handy

- Das breite Layout gilt ab 1024 px Breite und mindestens 500 px Höhe der Fensterfläche. Darunter gilt das Handy-Layout als mittige Spalte von höchstens 640 px auf getöntem Grund. Das Layout hängt an der Fensterfläche, nicht am Gerät. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 3.1.*
- Tasten und Ablegen gelten unabhängig vom Layout, die Kappen an den Knöpfen zeigt nur das breite Layout.
- Das Manifest nennt keine `orientation`.
- **Quer gehaltenes Handy:** Ein Hinweis deckt die ganze Fläche, auf jeder Seite, auch auf der Installationsseite und über dem Band der Testinstanz: ein Dreh-Symbol und „Bitte halte das Handy hochkant. Coachreport gibt es am Handy nur im Hochformat.“ (mit dem Namen der Instanz). Es gibt keinen Knopf zum Wegtippen. Er erscheint, wenn drei Bedingungen zusammen gelten: Der Bildschirm steht laut Bildschirmausrichtung im Querformat, die Fensterfläche ist unter 500 px hoch, und das Hauptzeigegerät ist der Finger (`pointer: coarse`). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.4.*
- Beim Wechsel ins Querformat hält ein laufendes Video an. Nach dem Zurückdrehen steht alles wie vorher (Seite, Merkmal, Text, offener Bogen), das Video bleibt angehalten.
- Der Hinweis ist ein Baustein über allen Seiten, kein Zustand einzelner Seiten.

### 6.7 Ziehen und Ablegen

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 10 (was wo passiert; der Schleier und die Prüfung bleiben).*

- Ablagefläche ist immer das ganze Fenster.
- **Beim Ziehen** legt sich ein heller Schleier über das Fenster, mit vier Eckwinkeln in Stahlblau und einer Tafel in der Mitte, die sagt, was passiert. Passt die Datei nicht, sind die Eckwinkel grau, und die Tafel sagt, warum. Verrät der Browser beim Ziehen Art oder Anzahl nicht, zeigt der Schleier einen neutralen Text, und die Prüfung folgt nach dem Ablegen.
- Nach dem Ablegen gilt derselbe Weg wie nach der Dateiauswahl, mit denselben Meldungen.

| Seite | Datei | Was passiert |
|---|---|---|
| Übersicht | Report-Datei | wird geladen (Abschnitt 8) |
| Übersicht | Video | Ein neuer Report entsteht und öffnet „Angaben und Video“ mit diesem Video, vorbelegt wie bei „Neuer Report“. Ist die Disziplin noch zu wählen (4.3), wartet das Video im Fenster, und der Report entsteht erst mit der Wahl. Der Schleier sagt beim Ziehen „Video hier ablegen“ mit dem Satz, dass ein neuer Report entsteht. Spielt der Browser es nicht ab, entsteht kein Report, und die Meldung aus 5.1 steht auf der Übersicht. |
| Angaben und Video | Video | wird übernommen, bei vorhandenem Video nach Rückfrage (5.3) |
| Merkmale bewerten und Schritte mit Video neben der Eingabe (6.2), ohne Video | Video | wird übernommen |
| dieselben Schritte, mit Video | Video | grauer Schleier: „Dieser Report hat schon ein Video. Ersetzen kannst du es unter ‚Angaben und Video‘.“ |
| passt nicht zur Seite | | grauer Schleier mit Hinweis, wo die Datei hingehört |
| mehrere Dateien oder ein Ordner | | „Bitte nur eine Datei ablegen.“ Übernommen wird nichts. |
| alle anderen Seiten | | Die App zeigt nichts, nimmt die Datei aber an sich, damit der Browser sie nicht öffnet. |

Im Ruhezustand zeigt „Angaben und Video“ ohne Video im breiten Layout ein gestricheltes Feld „Video hierher ziehen“ mit „Video wählen“, mit Video den Satz „Ein anderes Video kannst du auch in dieses Fenster ziehen. Es ersetzt das jetzige.“

### 6.8 Tasten und Fokus

*Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.5 (die Tabelle der Tasten).*

Die Tasten gelten in „Merkmale bewerten“ und, außer S, in den drei Schritten mit Video neben der Eingabe (6.2).

| Taste | Wirkung |
|---|---|
| Leertaste | Abspielen und Anhalten |
| Pfeil links, Pfeil rechts | ein Bild zurück, ein Bild vor |
| Umschalt mit Pfeil | eine Sekunde |
| S | Standbild übernehmen |
| Z | Zeitlupe |
| Esc | verlässt ein Textfeld |

- Solange ein Textfeld den Fokus hat, wirken die Tasten nicht. Die Kappen sind dann blass, und beim Bewerten steht unter dem Feld „Die Tasten fürs Video ruhen, solange du schreibst. Esc verlässt das Feld.“
- **Das Bedienelement mit Fokus gewinnt.** Hat ein Knopf den Fokus, löst die Leertaste ihn aus. Das Video hört auf die Leertaste, wenn kein Bedienelement den Fokus hat.
- **Ein Klick mit der Maus lässt den Fokus nicht auf dem Knopf liegen.** Wer auf „Standbild“ klickt und danach die Leertaste drückt, startet das Video.
- Die Zeitleiste mit Fokus verschiebt mit den Pfeilen um genau ein Bild. Die Ampel sind vier einzelne Knöpfe mit Zustand „gewählt“, zwischen denen man mit Tab wechselt, keine Auswahlgruppe.
- Jeder Knopf der Videoleiste trägt seine Taste als kleine Kappe und im Tooltip. Umschalt mit Pfeil steht als Legende in der Leiste. In einer schmalen Videospalte heißt die Kappe „Leer“, und die Legende rutscht in eine zweite Zeile.
- Der Fokusring erscheint nur bei Bedienung mit der Tastatur: Stahlblau, 2 px stark mit 2 px Abstand, auf der dunklen Videofläche heller.
- Weitere Tasten und einen Schalter zum Abschalten gibt es nicht. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.5 (weitere Tasten; einen Schalter gibt es weiter nicht).*

### 6.9 Adressen

- Die Kennung eines Reports steht im Fragment der Adresse, etwa `/report#KENNUNG`, nie im Pfad und nie als Parameter. Ein Fragment sendet der Browser nicht an den Server (MDN, „URI fragment“, https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment, nachgeschlagen am 2026-12-16).
- Die App setzt `Referrer-Policy: no-referrer`, damit auch Links nach außen keine Adresse mitgeben.
- Beim Laden und Anzeigen eines Reports ruft die App nichts aus dem Netz ab.

Tickets: 11, 17, 18, 19, 51, 62, 63, 64, 70, 71, 78, 81, 89.

## 7. PDF

### 7.1 Inhalt und Aussehen

Das PDF ist ein Abzug des Reports zum Zeitpunkt seiner Erstellung. A4, einspaltig, gestaltet für das Lesen am Handy.

- **Reihenfolge:** Kopf, Gesamtbild (ohne eigene Überschrift), Erklärung der Ampel mit Legende aller vier Stufen, bewertete Merkmale nach Merkmalsgruppe, Fehler in Rangfolge, Korrekturmaßnahmen, am Ende die Zeile zum Katalog. Ein gewähltes, aber unbewertetes Merkmal erscheint nicht.
- **Schrift:** Bricolage Grotesque SemiBold für Titel und Abschnitte, Hanken Grotesk Regular und SemiBold für Text und Merkmale, JetBrains Mono für Labels, Datum und Seitenzahl. jsPDF braucht statische TTF-Schnitte, die App liefert vier TTF-Dateien (zusammen rund 300 KB) mit OFL-Text aus. Größen: Titel 24 pt, Abschnitt 14 pt, Merkmal 11 pt SemiBold, Text 10,5 bis 11 pt, Labels 7,5 pt Mono in Versalien.
- **Ampel:** ein Feld rechts neben dem Merkmal, 24 × 7,5 mm, in der Ampelfarbe mit dem Namen der Stufe (grün und rot mit weißer, gelb und orange mit Tinte-Schrift und dunklerer Kante). In Graustufen trägt der Name die Stufe.
- **Je Merkmal:** Merkmalstext links, Ampelfeld rechts, darunter der Hinweis, darunter die Standbilder. Merkmale trennt eine Haarlinie, jede Merkmalsgruppe beginnt mit ihrem Namen als Label über einer dunklen Linie.
- **Standbilder:** quer gefilmt bis zu zwei nebeneinander, je 85 mm breit, unter dem Hinweis. Hoch gefilmt bis zu zwei nebeneinander links, je 40 mm breit, der Hinweis rechts daneben. Sind die zwei Standbilder eines Merkmals verschieden ausgerichtet, stehen beide unter dem Hinweis, das hohe mit 40 mm Breite, das quere mit 85 mm. Keine Zeitangabe. Ein Standbild ist im PDF höchstens 72 mm hoch; wäre es bei seiner Breite höher, verkleinert das PDF es im Seitenverhältnis. Ein hoch gefilmtes Bild in 9:16 ist bei 40 mm Breite 71 mm hoch und bleibt unverändert.
- **Lange Zeichenfolgen** ohne Trennstelle bricht das PDF mitten im Wort an der Zeilenbreite um.
- **Seitenumbruch:** Ein Merkmal wird nicht geteilt, mit einer Ausnahme. Passt es auf eine leere Seite nicht, bleibt sein Text (Fassung, Ampelfeld, Hinweis) zusammen, und seine Standbilder wandern geschlossen auf die nächste Seite. Der Name einer Merkmalsgruppe bleibt bei ihrem ersten Merkmal, die Überschriften „Fehler“ und „Korrekturmaßnahmen“ bei ihrer ersten Zeile. Das Gesamtbild darf zeilenweise umbrechen. Die Seite hat im Muster 257 mm nutzbare Höhe. Mit gewöhnlichem Text braucht das längste zulässige Merkmal geschätzt 200 mm; nur ein Hinweis aus lauter breiten Buchstaben mit acht Zeilenumbrüchen und zwei verschieden ausgerichteten Standbildern erreicht die Seitenhöhe. Text allein (höchstens rund 185 mm) und Standbilder allein (72 mm) passen immer, deshalb lässt sich das PDF in jedem Fall erstellen. Die Zahlen sind mit geschätzten Zeichenbreiten gerechnet; die Tests in Abschnitt 18 belegen sie mit der echten Schrift.
- **Kopf auf Seite 1:** der Name der Instanz klein in Kupfer, rechts das Datum, darunter „Report für ‹Fahrer\*in›“ (ohne Namen nur „Report“) und vier Angaben: Fahraufgabe, Disziplin, Datum, Coach.
- **Fuß auf jeder Seite:** links Name und Adresse der Instanz, rechts „‹Fahrer\*in› · ‹Datum› · Seite n von m“. In der Testinstanz steht „Testversion“ neben der Adresse. Kein 3K-Logo, keine Lizenz der App.
- **Zeile zum Katalog am Ende:** Name und Version des Katalogs, Urheber und Lizenz, aus der Katalogkopie des Reports.
- **Eigenschaften:** Titel „Report für Jona Muster, 14.12.2026“, Thema Fahraufgabe mit Disziplin, Autor der Coach, Ersteller Name und Adresse der Instanz, Sprache de-DE.
- **Dateiname:** `Report-Jona-Muster-2026-12-14.pdf`. ASCII ohne Leerzeichen (Umlaute umschreiben, ß zu ss), Datum ISO, ohne Namen `Report-2026-12-14.pdf`.

Muster: `docs/design/entwuerfe/pdf-optik/muster/abgenommen-quer.pdf` und `abgenommen-hoch.pdf`, erzeugt aus `muster.ts`, das als Vorlage taugt.

### 7.2 Der Schritt „Weitergeben“

- Er zeigt „Report für ‹Fahrer\*in›“, eine Warnung zu offenen Merkmalen („6 Merkmale sind noch offen. Das PDF lässt sie weg.“), eine Liste, was im PDF steht, und den Satz „Das PDF ist ein Abzug von jetzt. Der Report bleibt bearbeitbar.“ Eine Vorschau gibt es nicht. Das PDF lässt sich immer erstellen, auch nur mit Kopf und Gesamtbild; der Schritt sagt dann, was fehlt. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 9 (Vorschau und Aufbau der Station „Teilen“).*
- „PDF weitergeben“ steht fest unten in Kupfer und zeigt beim Erstellen „PDF wird erstellt“.
- Darunter der Abschnitt „Auf einem anderen Gerät weiterarbeiten“ mit der Report-Datei (Abschnitt 8).

### 7.3 Weg aus der App

Derselbe Weg gilt für PDF und Report-Datei.

- **Am Handy** (iPhone und Android) teilt die App die Datei. **Am PC** speichert sie sie als Download. Die Knöpfe heißen überall „… weitergeben“, am PC tragen sie das Symbol für Speichern. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 9 (Namen der Knöpfe am PC).*
- Den Weg bestimmen die Art des Geräts und ob der Browser das Teilen von Dateien kennt. Fehlt Teilen am Handy, speichert die App; auf dem iPhone unter der Bedingung aus dem übernächsten Punkt. `canShare` allein entscheidet nicht, weil Chrome dort für jede Datei ja sagt.
- Die Datei entsteht auf Tipp, nichts wird vorab erzeugt. Dauert es am Handy länger als die Frist der Nutzergeste, zeigt die App „PDF ist fertig“ mit einem zweiten Tipp zum Teilen. Im Test auf Android entstanden PDF und Report-Datei in rund 0,1 s. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 9 (was eine Änderung am Report mit einer fertigen Datei macht).*
- Ein abgebrochenes Teilen-Menü (`AbortError`) ist kein Fehler und bleibt ohne Meldung. Derselbe Fehler kann aber auch heißen, dass es kein Ziel zum Teilen gibt. Endet ein Teilen ohne Erfolg, gleich aus welchem Grund, erscheint deshalb unter dem Knopf der leise Ausweg „Stattdessen speichern“.
- Scheitert das Teilen aus anderem Grund als einem Abbruch: „Teilen ging nicht. Du kannst die Datei stattdessen speichern.“ mit dem Knopf „Speichern“.
- **iPhone:** Jeder Weg, der am iPhone speichert statt teilt (der leise Ausweg, der Knopf „Speichern“ nach einem Fehler und das Speichern bei fehlendem Teilen), gilt nur, wenn Runde A zeigt, dass Speichern in der Web-App nicht in eine Sackgasse führt (19.2). Sonst bleibt dort nur der erneute Versuch, und die Meldung nach einem Fehler nennt kein Speichern.
- Scheitert das Erzeugen, bleibt der Report unberührt, und die Meldung sagt das.
- Am PC steht nach dem Anstoßen des Downloads: „Download gestartet: ‹Dateiname›. Du findest die Datei bei den Downloads des Browsers.“ Die App erfährt weder den Ordner noch, ob der Download ankam.

Tickets: 08, 18, 19, 20, 23, 24, 50, 71, 72, 77.

## 8. Report-Datei

### 8.1 Format

- Eine JSON-Datei in UTF-8 ohne BOM mit eingebetteten Standbildern, als Text ausgewiesen (`text/plain`), mit dem Namen `Report-Name-JJJJ-MM-TT.coachreport.txt`. Begründung der Dateiform in `docs/adr/0001-report-datei-als-textdatei.md`. Den genauen Aufbau nennt 8.6.
- Die Datei darf höchstens 25 MB groß sein. Gemessen sind 7,7 bis 7,8 MB mit dem mitgelieferten Katalog und 34 Standbildern; rechnerisch möglich sind damit rund 14 MB. Mit einem größeren Katalog begrenzen die 50 Standbilder je Report (4.2) die Datei: 50 Standbilder zu 300 KB sind als Base64 rund 20 MB, Katalogkopie und Texte bleiben unter 1 MB. Ein Report, der sich speichern ließ, lässt sich so immer weitergeben und wieder laden; weggelassen wird nichts.
- Das erste Feld `info` ist ein lesbarer Satz, was die Datei ist und wo man sie öffnet. Er nennt das Format und die Adresse der Instanz, die sie erzeugt hat.
- **Inhalt:** alle Felder des Reports aus 4.2 samt Katalogkopie und Kennung, außer den zwei Feldern, die nur auf dem Gerät liegen (Verweis auf das Video, Zähler), die Standbilder, die Angaben zum Video, die Formatnummer, die Version der App und der Zeitpunkt der Erstellung. Kein Video, keine Geräteeinstellungen.
- Das Format behält in jeder Instanz seinen Namen und die Endung. „Coachreport“ bezeichnet dort das Format, nicht die Instanz. Die Testinstanz kennzeichnet die Datei nicht.
- `file_handlers` und das Öffnen per Doppelklick gibt es nicht.

### 8.2 Weitergeben

- Im Schritt „Weitergeben“, mit dem Satz „Die Datei enthält Namen, Texte und Standbilder dieses Reports, aber kein Video.“ und dem leisen Knopf „Report-Datei weitergeben“. Ohne Abfrage und ohne Häkchen.
- Weitergegeben wird nur ein einzelner Report. Die Report-Datei dient der Weitergabe an ein anderes Gerät, nicht der Sicherung.
- Der Weg ist der aus 7.3.

### 8.3 Laden

- In der Übersicht über „Report-Datei laden“, am PC auch durch Ablegen. Für den Dateiwähler hat sich im Test auf Android `accept=".txt,text/plain"` bewährt (er zeigt dann Textdateien; ohne `accept` fragt Android erst nach der Aktion), das iPhone prüft Runde A. Schließt der Dateiwähler ohne Auswahl, erscheint unter dem Knopf der Link „Datei nicht dabei? Alle Dateien zeigen“; er öffnet den Dateiwähler ohne Filter, damit auch eine umbenannte Report-Datei wählbar ist. Auf der Installationsseite gibt es kein Laden.
- Die App prüft den Inhalt, nicht die Endung.
- Die Datei gilt als fremde Eingabe. Geprüft wird vollständig, bevor etwas gespeichert wird: Aufbau, Grenzen (Standbilder, Fehler, Korrekturmaßnahmen, Textlängen, Zeilenumbrüche), jedes Standbild muss sich als JPEG öffnen lassen, und die Katalogkopie besteht dieselbe Prüfung wie beim Bauen. Es gilt ganz oder gar nicht.
- Reihenfolge der Prüfung: Dateigröße gegen 25 MB, bevor die App etwas einliest; als JSON lesen; Formatnummer (neuer wird abgewiesen, älter wird angehoben); Aufbau, Typen, Grenzen und unbekannte Felder; Beziehungen (IDs gegen die Katalogkopie, die Regeln der Rangfolge aus 4.11, Zahl der Standbilder je Merkmal und je Report, jede Standbild-Kennung nur einmal); zuletzt jedes Standbild öffnen.
- Breite und Höhe eines Standbilds liest die App aus dem Kopf des JPEG, bevor sie es dekodiert, und weist es ab, wenn sie die Grenzen überschreiten oder nicht zu `breite` und `hoehe` passen. Sie dekodiert die Standbilder nacheinander, nie alle zugleich.
- Doppelte Schlüssel im JSON nimmt die App hin: Geprüft und gespeichert wird genau das, was `JSON.parse` liefert. Was dabei verschwindet, kommt nie auf das Gerät. Nachgeschlagen am 2026-12-16: Bei doppelten Namen in einem Objekt überschreibt der spätere Wert den früheren (ECMAScript-Spezifikation, Abschnitt 25.5.2.1 „ParseJSON“, Anmerkung 2, und das Beispiel in 25.5.2.3, https://tc39.es/ecma262/multipage/structured-data.html); in Node 22 ausprobiert, auch für verschachtelte Objekte.
- Gespeichert wird in einer einzigen Transaktion von IndexedDB: der Report, die neuen Standbilder und beim Ersetzen das Entfernen der alten. Bricht sie ab, ist nichts geschrieben.
- Bereinigt wird nichts. Verborgene Daten nach 4.11 sind gültig und reisen mit.
- Alles aus der Datei bleibt Daten: Texte, auch die der Katalogkopie, zeigt die App nur als Text und nie als Markup. Links aus der Katalogkopie (Lizenz, Quelle) folgt sie nur, wenn sie mit `https://` beginnen, und nur auf Tipp. Beim Laden und Anzeigen eines Reports ruft die App nichts aus dem Netz ab. Ein Standbild, dessen lange Kante 960 px übersteigt, gilt als ungültig. Auch die Anhebe-Kette behandelt ihre Eingabe als ungeprüft.
- Eine Datei mit unbekanntem Feld wird abgewiesen (siehe 10.5).
- Nach dem Laden öffnet die App den Report. Er behält „angelegt“ und „geändert“ aus der Datei. Ein neu entstandener Report und eine Kopie haben kein Video; beim Ersetzen bleibt das Video auf dem Gerät (8.4). Ohne Video nennt er Dateiname und Dauer als Suchhilfe („Video fehlt: `IMG_2041.MOV`, 0:42“).

### 8.4 Der Report existiert schon

- Derselbe Report ist der mit derselben Kennung. Bei unbekannter Kennung entsteht er ohne Nachfrage und ohne Sperre, geschrieben mit „anlegen, wenn nicht vorhanden“. Gibt es ihn inzwischen doch, etwa weil ein zweites Fenster dieselbe Datei geladen hat, erscheint der Bogen aus dem nächsten Punkt.
- Bei gleicher Kennung fragt ein Bogen „Diesen Report gibt es schon“ mit beiden Änderungsdaten: „Als Kopie anlegen“, „Ersetzen“ (mit roter Kante), „Abbrechen“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 8.3.* Ist die Datei älter als der Report auf dem Gerät, sagt die Nachfrage das ausdrücklich.
- Beim Ersetzen bleibt ein auf dem Gerät vorhandenes Video am Report, und es gelten die Angaben des Geräts: Dateiname, Größe, Dauer und letzte Videoposition. Die Angaben zum Video aus der Datei werden verworfen. Weicht die Dauer aus der Datei um mehr als eine halbe Sekunde ab, zeigt die App einmal die Warnung, dass die Standbilder aus einem anderen Video stammen könnten.
- Eine Kopie bekommt eine neue Kennung und behält die Kennungen ihrer Standbilder.
- Die App nimmt die Sperre des Reports erst beim Bestätigen und liest ihn dann neu. Hat sich sein Zähler (4.2) seit dem Anzeigen der Rückfrage bewegt, zeigt sie die Rückfrage noch einmal mit den neuen Daten. Gibt es den Report nicht mehr, legt sie ihn neu an. Der Zähler ersetzt hier „geändert“, weil ein geladener Report diesen Wert aus der Datei übernimmt.
- Ist der Report gerade in einem anderen Fenster offen oder wird für ihn in einem anderen Fenster ein Video gespeichert (4.8), lässt er sich nicht ersetzen, nur als Kopie anlegen.

### 8.5 Fehlerfälle

| Fall | Meldung |
|---|---|
| beschädigt, keine Report-Datei, unbekanntes Feld, Anheben misslungen | „Das ist keine Report-Datei von Coachreport.“ |
| Formatnummer neuer als die App | „Diese Datei stammt aus einer neueren Version. Aktualisiere ‹Name der Instanz›.“ |
| Speicher voll | die Meldung wie beim Video, das nicht passt (4.5), mit dem Weg zum Bogen „Speicher“ und seiner Liste der Videos nach Größe |

In allen drei Fällen entsteht nichts.

### 8.6 Format 1

Grundsätze: Feldnamen sind deutsch, in den Begriffen des Glossars, ohne Umlaute und Sternchen. Jedes Feld ist immer da; ein leerer Text ist `""`, ein fehlendes Video `null`. Ein fehlendes Feld ist ein Fehler, ein unbekanntes auch, auf jeder Ebene. Das Datum der Fahrt steht als `JJJJ-MM-TT`, Zeitpunkte als ISO 8601 in UTC, Stellen im Video in Sekunden als Zahl. Steuerzeichen außer dem Zeilenumbruch in Gesamtbild und Hinweis sind nicht erlaubt. Eine Prüffunktion für Format 1 nutzen Eingabe, Laden und die Beispieldatei gemeinsam.

Einheiten: Ein Zeichen ist eine UTF-16-Einheit, wie das Eingabefeld zählt. 1 KB sind 1000 Bytes, 1 MB sind 1 000 000 Bytes. Jede Zahl ist endlich. Nachgeschlagen am 2026-12-16: `maxlength` zählt bei `<input>` und `<textarea>` UTF-16-Einheiten (MDN, „HTML attribute: maxlength“, https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/maxlength).

Oberste Ebene:

| Feld | Typ | Inhalt |
|---|---|---|
| `info` | Text | der lesbare Satz, bis 300 Zeichen; die App wertet ihn nicht aus |
| `format` | Zahl | `1` |
| `app` | Text | Version der App, die die Datei erzeugt hat, bis 40 Zeichen |
| `instanz` | Text | Adresse der Instanz, beginnt mit `https://`, bis 300 Zeichen |
| `erstellt` | Zeitpunkt | Erstellung der Datei |
| `report` | Objekt | siehe unten |
| `standbilder` | Liste | höchstens 50 Einträge, siehe unten |

`report`:

| Feld | Typ | Grenze und Regel |
|---|---|---|
| `kennung` | Text | UUID |
| `angelegt`, `geaendert` | Zeitpunkt | |
| `fahrerin`, `coach` | Text | je bis 80 Zeichen |
| `datum` | Datum | `JJJJ-MM-TT` |
| `disziplin` | Text | Schlüssel einer Disziplin der Katalogkopie |
| `fahraufgabe` | Text | bis 120 Zeichen |
| `gesamtbild` | Text | bis 1500 Zeichen, höchstens 20 Zeilenumbrüche |
| `auswahl` | Liste von Merkmals-IDs | jede höchstens einmal, jede aus der Katalogkopie |
| `bewertungen` | Liste von Objekten | je Merkmal höchstens ein Eintrag aus `merkmal`, `ampel` (`"gruen"`, `"gelb"`, `"orange"`, `"rot"` oder `null`) und `hinweis` (bis 600 Zeichen, höchstens 8 Zeilenumbrüche) |
| `rangfolge` | Liste von Merkmals-IDs | höchstens 3, jede höchstens einmal, jede nach den Regeln aus 4.11 |
| `korrekturmassnahmen` | Liste von Texten | höchstens 6, je bis 200 Zeichen |
| `videoposition` | Zahl | Sekunden, 0 bis 86 400 |
| `video` | Objekt oder `null` | `dateiname` (bis 255 Zeichen), `groesse` in Bytes (ganze Zahl ab 1), `dauer` in Sekunden (größer als 0, höchstens 86 400) |
| `katalog` | Objekt | die Katalogkopie |

Ein Eintrag in `standbilder`:

| Feld | Typ | Grenze und Regel |
|---|---|---|
| `kennung` | Text | UUID, in der Datei jede nur einmal |
| `merkmal` | Text | ID aus der Katalogkopie; höchstens 2 Standbilder je Merkmal |
| `zeit` | Zahl | Sekunden, 0 bis 86 400; die Stelle im Video, aus dem das Standbild stammt, ohne Bezug zur Dauer des jetzigen Videos |
| `breite`, `hoehe` | Zahl | Pixel, ganze Zahlen von 16 bis 960; müssen zum Bild passen |
| `jpeg` | Text | das JPEG als Base64, keine Data-URL; entpackt höchstens 300 KB |

`katalog`: `name`, `version` (ganze Zahl ab 1), `urheber`, `einrichtung`, `jahr` (ganze Zahl von 2000 bis 2100), `lizenz` aus `name` und `link`, `quelle`, `disziplinen` als Liste aus `name` und `schluessel` (jeder Schlüssel nur einmal), `merkmale` als Liste. Ein Merkmal hat `id`, `gruppe` und `fassungen`. `fassungen` ist ein Objekt mit einem Eintrag je Disziplinschlüssel, darin `fassung`, `kurz` und `fehler`; jeder Schlüssel aus `disziplinen` kommt genau einmal vor, kein anderer. Eine leere `fassung` heißt: Das Merkmal gibt es in dieser Disziplin nicht. `Anmerkung` steht nicht in der Kopie. Es gelten die Grenzen aus 3.1.

Der Datensatz in IndexedDB trägt dieselben Felder des Reports und dieselbe Formatnummer, dazu die zwei Felder, die nur auf dem Gerät liegen: den Verweis auf das Video und den Zähler (4.2). Standbilder liegen dort als eigene Datensätze mit dem JPEG als Blob.

Tickets: 03, 10, 18, 23, 65, 66, 70, 71, 72, 74, 75, 76, 77, 81.

## 9. Installation und Offline

### 9.1 iPhone und iPad

- Reports gibt es dort nur in der installierten Web-App. Im Tab zeigt die App ausschließlich die Installationsseite, ohne Übersicht und ohne Report. Einen Weg daran vorbei gibt es in einer Instanz nicht, nur in der Entwicklungsversion.
- „Installiert“ erkennt die App an `display-mode: standalone` oder `navigator.standalone`. Das iPad meldet sich als Mac und wird über Berührungspunkte unterschieden.
- In der Web-App steht unter dem Titel „Reports“: „Wer ‹Name der Instanz› vom Home-Bildschirm entfernt, löscht alle Reports.“
- Preis: Wer auf dem iPhone nicht installieren kann oder will, nutzt die App dort nicht.

### 9.2 Die Installationsseite

- Oben zwei Sätze, was die App ist und warum sie installiert werden muss (Reports bleiben nur so erhalten, und sie läuft dann offline), dazu der Satz, dass der erste Start der Web-App Netz braucht.
- Darunter nummerierte Schritte als Text, mit dem Teilen-Symbol als kleine Zeichnung im Satz. Keine Bildschirmfotos.
- Der Browser wird am User-Agent erkannt: Chrome (`CriOS`) bekommt den Chrome-Weg, alles andere den Safari-Weg. Die iOS-Version wird nicht erkannt. Ein einziger Text der Schritte deckt iOS 17 bis 27 mit bedingten Sätzen: „Erscheint ‚Als Web-App öffnen‘, bleibt der Schalter an.“ und „Teilen, bei kompakter Leiste vorher ‚…‘“.
- **Safari-Weg** (nach der Hilfe von Apple für iOS 27): „Seitenmenü“, dann „Teilen“ (bei Tablayout „Unten“ oder „Oben“ direkt „Teilen“), dann „Zu Home-Bildschirm hinzufügen“, „Als Web-App öffnen“ an, „Hinzufügen“. Unter iOS 17 und 18 gibt es den Schalter nicht.
- **Chrome-Weg** (nach der Hilfe von Google): „Teilen“ rechts in der Adressleiste, dann „Zum Startbildschirm hinzufügen“, „Hinzufügen“.
- Die Beschriftungen sind aus den Hilfeseiten übernommen und am Gerät noch nicht geprüft.
- Wer in Safari den Schalter „Als Web-App öffnen“ ausschaltet, bekommt ein Lesezeichen. Es öffnet im Tab und landet wieder auf der Installationsseite. Die App erkennt es nicht eigens.
- Darunter steht immer: „Kein ‚Zum Home-Bildschirm‘ im Menü? Dann läuft die Seite in einer anderen App. Öffne sie in Safari.“ mit dem Knopf „Adresse kopieren“.
- Im Fuß: Impressum, Datenschutz, „Über“, Drittlizenzen, Zusatzerlaubnis und „Feedback geben“.
- Den genauen Wortlaut der Schritte prüft Runde B am Gerät.

### 9.3 Android und PC

- Der Tab arbeitet voll. Tab und installierte App teilen sich auf Android den Speicher (im Test bestätigt).
- Die Übersicht zeigt einen leisen Knopf „Installieren“, wo der Browser es anbietet: `<install>` und `navigator.install()` ab Chrome und Edge 158, sonst `beforeinstallprompt`. Er lässt sich nicht wegklicken und verschwindet, sobald die App installiert läuft. Ein Banner gibt es nicht. Browser ohne diese Möglichkeit sehen nichts. Bricht man den Dialog des Browsers ab, bleibt der Knopf. Lehnt der Browser das Installieren selbst ab, weicht der Knopf dem Satz „Der Browser lässt die App von hier aus nicht installieren. Über das Menü des Browsers geht es meist trotzdem.“ (Wortlaut vorläufig, Ticket 97). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.2 (Ort des Knopfs).*
- Safari am Mac arbeitet im Tab. Der Hinweis zum Speicher nennt dort in einem Satz, dass Safari die Daten einer Seite löschen kann, wenn man sie sieben Tage lang nicht nutzt, in denen Safari in Gebrauch war, und dass „Zum Dock hinzufügen“ davor schützt. Der genaue Wortlaut folgt der Beschreibung von WebKit und ist vor der Veröffentlichung nachzuschlagen.

### 9.4 Offline

- Der Service Worker hält beim ersten Laden die ganze App vor: alle Seiten samt Pflichtangaben, die Schriften für Oberfläche und PDF, den Worker für das Video und die Symbole. Der Katalog ist eingebaut.
- Im Fuß der Übersicht steht eine Zeile mit drei möglichen Zuständen: „Wird für offline vorbereitet …“, „Offline bereit · Version x.y.z“, „Offline in diesem Browser nicht verfügbar“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.2 (Ort der Zeile).*

### 9.5 Neue Version der App

- Eine neue Version lädt im Hintergrund und wartet. Sie greift, wenn alle Fenster der App geschlossen waren oder jemand „Jetzt aktualisieren“ tippt. Neuladen eines Fensters allein reicht nicht, solange ein zweites offen ist.
- Die Übersicht jedes Fensters zeigt „Neue Version bereit“ mit „Jetzt aktualisieren“, solange eine wartet. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 11.2 (Ort der Meldung; nicht, solange dieses Fenster ein Video speichert).*
- Die App lädt sich mit offenem Report nie von selbst neu. Die eine Ausnahme ist das Weichen aus 10.4, und sie setzt voraus, dass jemand in einem anderen Fenster die neue Version gestartet hat.
- Der Service Worker legt den Vorrat je Version in einem eigenen Cache an, ganz oder gar nicht. Der Name des Vorrats trägt die App-Version mit Commit-Stand, in jeder Instanz; zwei Stände mit derselben App-Version teilen so nie einen Vorrat. Scheitert eine Datei, bleibt die alte Version aktiv, und die neue wird später erneut versucht.

Nachgeschlagen am 2026-12-16: Ein neuer Service Worker wartet, bis der alte kein Fenster mehr steuert; `skipWaiting()` lässt ihn sofort übernehmen, offene Fenster laufen dann mit altem Code weiter; scheitert die Installation eines Updates, bleibt der alte aktiv (web.dev, „The service worker lifecycle“, https://web.dev/articles/service-worker-lifecycle).

Tickets: 05, 12, 18, 22, 73, 80.

## 10. Versionen und alte Reports

### 10.1 Die vier Nummern

| Nummer | Wo sichtbar |
|---|---|
| App-Version, dreistellig aus `package.json` | Fuß der Übersicht, „Über“, Feedback, Report-Datei |
| Katalogversion | „Über“, PDF, am Report bei abweichendem Katalog |
| Formatnummer in jedem Report und jeder Report-Datei | nirgends in der Oberfläche |
| Schema-Version der IndexedDB | nirgends in der Oberfläche |

Jede Änderung der Form eines Reports, auch ein neues freiwilliges Feld, erhöht die Formatnummer und die Schema-Version. Eine einmal veröffentlichte Formatnummer oder Schema-Version wird nie neu belegt: Eine Berichtigung bekommt immer die nächste Nummer und hebt auch die Reports an, die eine fehlerhafte Version schon angehoben hat. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.2 (die App-Version steht im Menü statt im Fuß der Übersicht).*

### 10.2 Anheben beim Start

- Die neue Version hebt alle gespeicherten Reports bei ihrem ersten Start an, in der einen Umbau-Transaktion der Datenbank. Die Übersicht liest nie alte Formen.
- Das Anheben ist eine Kette kleiner Schritte von Formatnummer n auf n+1. Dieselbe Kette hebt geladene Report-Dateien an.
- Standbilder und Videos fasst das Anheben nicht an. Die Ablage der Videos in OPFS ändert sich nie.
- **Scheitert es,** gilt ganz oder gar nicht: Die Transaktion bricht ab, alle Reports bleiben in alter Form, und die App endet auf einer Fehlerseite: „‹Name der Instanz› konnte deine Reports nicht auf die neue Version umstellen. Sie sind unverändert gespeichert.“ Darunter „Erneut versuchen“, die App-Version und der Feedback-Knopf, sofern eingerichtet. Auf diesem Gerät bleibt die Datenbank auf dem alten Stand; die vorige Version der App könnte dort weiterarbeiten (10.3). Scheitert das Anheben an vollem Speicher (`QuotaExceededError`), sagt die Seite in einem zweiten Satz, dass auf dem Gerät zu wenig Platz frei ist, und rät, Speicher freizugeben und es dann erneut zu versuchen; der Wortlaut entsteht mit der Seite. Das Anlegen der Datenbank beim allerersten Start ist kein Anheben (4.10).

Nachgeschlagen am 2026-12-16: Eine abgebrochene Transaktion macht alle ihre Änderungen rückgängig, auch das Anlegen und Entfernen von Objektspeichern und Indizes, und nach einem abgebrochenen Umbau gilt wieder die vorige Version (IndexedDB-Spezifikation, Abschnitte 2.1.1 und 2.7.1, https://w3c.github.io/IndexedDB/).

### 10.3 Ältere Version trifft neuere Daten

- Öffnet älterer Code eine Datenbank mit höherer Schema-Version, scheitert das mit `VersionError`. Die App erkennt das und weigert sich: Sie liest und schreibt nichts. Code zum Herabstufen gibt es nicht.
- Die Weigerungsseite: „Deine Reports stammen aus einer neueren Version von ‹Name der Instanz› und sind unverändert gespeichert. Diese Version kann sie nicht öffnen. Lade neu. Bleibt diese Meldung, versuche es später noch einmal.“ Dazu „Neu laden“ und die App-Version. Der Wortlaut verspricht bewusst kein Update, weil die Seite praktisch nur nach einem Zurückrollen erscheint.
- **Zurückrollen:** Der Normalfall nach einer fehlerhaften Version ist die berichtigte Version. Zurückrollen über eine höhere Schema-Version hinweg ist ein Notausgang, nur wenn die neue Version unbrauchbar ist. Die Folge: Geräte, deren Anheben schon gelang, sehen die Weigerungsseite, bis eine berichtigte Version kommt; verloren geht nichts. Geräte, bei denen es scheiterte, arbeiten sofort weiter. Welche Gruppe größer ist, weiß der Betreiber nicht.
- Das Deploy-Skript verlangt dafür eine ausdrückliche Bestätigung und nennt die Folge. Es hört auf die Schema-Version, nicht auf die Formatnummer, weil auch eine erhöhte Schema-Version ohne neue Formatnummer älteren Code aussperrt. Der Build schreibt App-Version, Schema-Version und Formatnummer in eine kleine Datei im Release-Ordner, das Skript vergleicht Ziel und laufenden Stand.

### 10.4 Zwei Fenster, zwei Versionen

- Will ein Fenster mit der neuen Version die Datenbank umbauen, bekommen offene Verbindungen in anderen Fenstern das Ereignis `versionchange`, und der Umbau wartet (`blocked`), bis sie schließen.
- Jedes Fenster weicht, sobald eine andere Version übernimmt, mit oder ohne Änderung der Datenform, auch mit offenem Report und auch nach einem Zurückrollen. Es erkennt das an `versionchange` der Datenbank oder an `controllerchange` des Service Workers. Es zeigt über allem „Hier läuft jetzt eine andere Version von ‹Name der Instanz›. Lade neu, um weiterzuarbeiten.“ mit „Neu laden“. So arbeitet kein Fenster mit altem Code und neuem Vorrat.
- Vor dem Weichen versucht das Fenster zu sichern, höchstens zwei Sekunden lang, und schließt dann seine Datenbankverbindung. Eine Transaktion, die dann schon läuft, wird nicht abgebrochen; die Verbindung schließt nach ihrem Ende. Jedes Feld, das sich nicht sichern ließ, zeigt die Seite einzeln an: „Diese Eingabe wurde nicht mehr gespeichert:“ mit dem Namen des Feldes, dem Text und einem eigenen Knopf „Kopieren“.
- Das weichende Fenster gibt alle Sperren frei, auch die des Reports. Seine Seite bleibt stehen und nimmt keine Eingabe mehr an.
- Eine laufende Videokopie bricht ab. Der Rest wird aufgeräumt, beim Ersetzen bleibt das alte Video am Report (5.3).
- Reagiert ein altes Fenster nicht, wartet das neue und zeigt nach drei Sekunden: „‹Name der Instanz› ist noch in einem anderen Fenster geöffnet. Schließe es oder lade es dort neu.“ Es geht von selbst weiter, sobald der Weg frei ist. Einen Abbruch nach Zeit gibt es nicht.

Nachgeschlagen am 2026-12-16: MDN, „Using IndexedDB“, Abschnitt „Version changes while a web app is open in another tab“ und der Absatz zu `VersionError` (https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB). `controllerchange` feuert, wenn die Registrierung des Dokuments einen neuen aktiven Service Worker bekommt (MDN, https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/controllerchange_event). `close()` kehrt sofort zurück; die Verbindung schließt erst, wenn alle über sie angelegten Transaktionen beendet sind, und neue Transaktionen lassen sich danach nicht mehr anlegen (MDN, „IDBDatabase: close() method“, https://developer.mozilla.org/en-US/docs/Web/API/IDBDatabase/close).

### 10.5 Alte Report-Dateien

- Die App liest alte Report-Dateien unbegrenzt, jede Formatnummer ab 1.
- Eine alte Datei wird erst angehoben und dann einmal gegen die aktuellen Regeln geprüft. Die Prüfregeln alter Formatnummern führt die App nicht mit.
- Ein Anhebe-Schritt reicht Felder, die er nicht kennt, unverändert weiter und verwirft nichts. So fällt ein unbekanntes Feld auch in einer alten Datei bei der Prüfung am Ende auf. Damit das auch gilt, wenn ein späteres Format ein Feld dieses Namens einführt, weist jeder Anhebe-Schritt eine Eingabe ab, die ein Feld schon trägt, das erst er einführt.
- Eine Datei mit der Formatnummer der App und einem unbekannten Feld wird abgewiesen. So geht nie still etwas verloren. Preis: Eine App liest keine Datei mit höherer Formatnummer als ihrer eigenen, auch wenn nur ein Feld dazukam. Maßgeblich ist die Formatnummer, nicht die App-Version.
- Im Repo liegt je Formatnummer eine Beispieldatei, die der Test bei jedem Build lädt.

### 10.6 Was die erste Fassung davon schon enthält

Das Verhalten beim Eintreffen der zweiten Version bestimmt der Code der ersten.

1. Formatnummer 1 in jedem Report und jeder Datei, Schema-Version 1.
2. Das Weichen des alten Fensters bei `versionchange` und bei jeder Übernahme durch eine neue Version, samt seiner Seite und der Anzeige eines nicht gesicherten Texts.
3. Die Weigerungsseite bei höherer Schema-Version.
4. Die Fehlerseite für ein gescheitertes Anheben.
5. Die Anhebe-Kette mit null Schritten, die Beispieldatei für Formatnummer 1 und die Tests aus Abschnitt 18.
6. Die strenge Prüfung auf unbekannte Felder, die Datei mit den drei Nummern im Release-Ordner und die Bestätigung im Deploy-Skript.
7. Die Meldung des wartenden Fensters bei blockiertem Umbau.

Tickets: 09, 10, 12, 49, 66, 73, 80, 81, 87.

## 11. Pflichtangaben und Feedback

### 11.1 Seiten

Fünf Seiten gehören zur App und sind offline lesbar: Impressum, Datenschutz, „Über“, Drittlizenzen und die Zusatzerlaubnis im deutschen Wortlaut. PolyForm Noncommercial und CC BY-NC-SA bleiben Links nach außen. Die Seiten sind Fließtext in einer Spalte mit Zurück-Pfeil.

Impressum, Datenschutz und „Über“ stehen im Fuß der Übersicht und der Report-Seite, auf der Installationsseite alle fünf. Aus jedem Schritt sind es zwei Tipps. Auf den Bewertungsseiten steht kein Link. Drittlizenzen und Zusatzerlaubnis hängen an „Über“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.2 und 8.1.*

- **Impressum:** die Angaben des Betreibers aus der Konfiguration. Betreiber der Instanz von 3K ist nur einer der beiden Rechteinhaber, mit denselben Angaben wie auf der Seite von 3K. Der Autor des Katalogs erscheint nur auf „Über“. Eine Kontaktadresse von 3K gilt für Impressum, Datenschutz und Lizenzanfragen.
- **Datenschutz:** Feste Bausteine im Code beschreiben, was die App tut, die Teile zum Betreiber kommen aus der Konfiguration, der Abschnitt zum Feedback erscheint nur mit eingerichtetem Feedback-Knopf. Inhalt: Kurzfassung (keine Anmeldung, keine Cookies, keine Statistik); wer verarbeitet; was auf dem Gerät bleibt (Reports, Videos, Standbilder; das PDF entsteht auf dem Gerät) und wie man löscht (Report löschen, Websitedaten löschen, App entfernen); gefilmte Personen (wer filmt und das PDF weitergibt, verantwortet das selbst); Hoster, kein Zugriffsprotokoll, Vertrag zur Auftragsverarbeitung; Feedback (was gesendet wird, wo es liegt, Löschung zwölf Monate nach Eingang; Rückmeldungen liest nur der Betreiber, Inhalte gibt er bei Bedarf ohne Namen an den Autor des Katalogs weiter); ein Absatz zur Report-Datei; Rechtsgrundlagen, Rechte der Betroffenen, Aufsichtsbehörde. Vorlage ist der Text der Workshop-App.
- **„Über“:** was die App ist, ihre Version, die Rechteinhaber, die drei Lizenzen (Code, Katalog, Zusatzerlaubnis) je mit Verweis auf den Volltext, der volle Hinweis zum Katalog (Urheber mit Einrichtung, Copyright, Lizenz mit Link, Gewährleistungsausschluss, Link zur Quelle), der Link zum Quelltext, die Kontaktadresse, der Verweis auf „Drittlizenzen“ und fest „Beruht auf Coachreport“ mit Link samt der Copyright-Zeile der Rechteinhaber.
- **Drittlizenzen:** Die Liste entsteht beim Bauen aus dem, was wirklich im Bündel landet, je Bibliothek und Schrift mit Urheberhinweis und Lizenztext. Für Code unter MPL-2.0 nennt sie, wo der Quelltext liegt.

### 11.2 Feedback-Knopf

- „Feedback geben“ steht im Fuß der Übersicht, der Report-Seite und der Installationsseite, nicht in den Schritten. Es öffnet einen Bogen mit Textfeld, freiwilligem Namen und „Senden“. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 5.2 (Ort des Knopfs; auf der Installationsseite bleibt er).*
- **Gesendet werden:** der Text, der freiwillige Name, ein leeres Honeypot-Feld, `source` mit dem festen Wert `coachreport` und ein Abschnitt aus Version und Seite. Die Seite geht als Muster ohne Kennung des Reports hinaus; mit der Kennung im Fragment (6.9) lautet es etwa `coachreport 1.0.0:/report`. Nichts aus einem Report verlässt das Gerät, einen Gerätetyp sendet die App nicht.
- Direkt über „Senden“ steht: „Gesendet werden dein Text, dein Name (falls du ihn einträgst), die Seite und die Version der App. Nichts aus deinen Reports, kein Video.“ mit Verweis auf die Datenschutzerklärung.
- **Konfiguration:** Adresse, Schlüssel und Ziel des Feedback-Dienstes sind drei öffentliche Werte beim Bauen. Fehlt einer, gibt es keinen Knopf und keinen Abschnitt in der Datenschutzerklärung. Das Repo enthält keine Werte. Der Schlüssel ist öffentlich, er darf nur einfügen.
- **Ohne Netz:** Der Knopf bleibt, das Formular öffnet. Die App prüft die Verbindung nicht vorab, sondern versucht zu senden. Scheitert es: „Senden ging nicht. Bist du offline?“ Der Text bleibt im Feld, solange die App offen ist. Eine Warteschlange gibt es nicht.
- Am Feedback-Dienst von 3K ist keine Änderung nötig. Grenzen dort: Text nicht leer und bis 4000 Zeichen; Name, Abschnitt und Honeypot je bis 200 Zeichen; `source` bis 120 Zeichen. Ein gefülltes Honeypot-Feld weist der Dienst ab.

Tickets: 08, 13, 14, 18, 65.

## 12. Instanz und Konfiguration

### 12.1 Werte beim Bauen

Alle Werte liegen in einer nicht eingecheckten Datei auf dem Rechner, der baut. Im Repo liegt eine Vorlage ohne Werte. Der Server bekommt nur fertige Dateien.

| Wert | Pflicht | Wirkung |
|---|---|---|
| Name der Instanz | ja | Kopfzeile, Titel, Manifest, Fuß, PDF, alle Sätze, die die App meinen |
| Kurzname | nein | Name auf dem Startbildschirm, falls der Name dort zu lang ist |
| Zusatz für den Fuß | nein | Die Instanz von 3K setzt „ein Projekt von 3K“ |
| Adresse der Instanz | ja | PDF-Fuß, erster Satz der Report-Datei. Kein Ticket nennt diesen Wert ausdrücklich; er folgt aus dem PDF-Fuß (Ticket 20) und daraus, dass der Name Konfiguration ist (Ticket 65). |
| Angaben des Betreibers: Name, Anschrift, Kontakt, Hoster, Aufsichtsbehörde | ja | Impressum, Datenschutz |
| Feedback: Adresse, Schlüssel, Ziel | nein | Feedback-Knopf, nur wenn alle drei gesetzt sind |
| Testinstanz | nein | siehe 12.2 |

- Ein Produktions-Build ohne einen Pflichtwert bricht ab, auch ohne die Adresse der Instanz. Lokal stehen Platzhalter. Einen Vorgabewert für den Namen gibt es nicht, damit keine unachtsam gebaute fremde Instanz „Coachreport“ heißt.
- Die Symbole liegen in einem Ordner zum Ersetzen.
- Fest im Code bleiben: der Name des Formats der Report-Datei samt Endung und Meldung, `source` und das Präfix des Abschnitts im Feedback, „Beruht auf Coachreport“ auf „Über“.

### 12.2 Testinstanz

Die Instanz von 3K hat genau eine Testinstanz unter `test.coachreport.3k-digital.de`, mit eigenem Gerätespeicher. Sie läuft mit demselben Build, die Unterschiede kommen allein aus der Konfiguration.

Der Wert „Testinstanz“ schaltet ein:

- ein schmales, festes Band oben auf jeder Seite, auch auf der Installationsseite: „Testinstanz · Reports hier sind nur zum Ausprobieren“, dunkelneutral,
- „Test ·“ vor dem Seitentitel,
- im Manifest den Namen „Coachreport Test“, kurz „CR Test“,
- den zweiten Satz Symbole (13.2) samt Favicon und `apple-touch-icon`,
- `theme_color` und das Meta-Tag `theme-color` in Tinte,
- „Testversion“ im Fuß des PDF,
- das Meta-Tag `noindex`,
- die Version mit Commit in der Zeile zum Offline-Stand, etwa `1.2.0+a1b2c3d`.

Dazu gilt: dieselben Angaben des Betreibers, kein Feedback-Knopf, offen für alle mit dem Link, nirgends verlinkt. Der Server sendet zusätzlich `X-Robots-Tag: noindex`; ein `Disallow` in `robots.txt` gibt es nicht. Report-Dateien gehen in beide Richtungen.

Die Testinstanz steht schon und zeigt bis zur App die Probeseite der Gerätetests. Vor jedem Wechsel zwischen Probeseite und App werden auf den Testgeräten die Websitedaten der Testinstanz gelöscht.

Tickets: 13, 14, 43, 49, 50, 59, 60, 61, 65.

## 13. Symbol und Manifest

### 13.1 Symbol

Das Spur-C: ein Schwung aus zwei Spuren, der das „C“ bildet, weiß auf Kupfer `#b65c25`. Quelldateien, beide nur aus Pfaden:

- `docs/design/entwuerfe/app-symbol/symbole/e-spur-c.svg`: Grundform mit deckendem Grund bis zum Rand, Zeichnung in der sicheren Zone.
- `docs/design/entwuerfe/app-symbol/symbole/e-spur-c-favicon.svg`: Variante für den Browser-Tab mit kräftigeren Spuren und der Fase unten rechts.

| Ort | Datei | Quelle |
|---|---|---|
| Manifest, `purpose` „any“ | PNG 192 × 192 und 512 × 512 | Grundform |
| Manifest, `purpose` „maskable“, eigener Eintrag | PNG 512 × 512 | Grundform |
| `<link rel="apple-touch-icon">` | PNG 180 × 180, deckend, ohne eigene Rundung | Grundform |
| `<link rel="icon" type="image/svg+xml">` | SVG | Variante für den Browser-Tab |
| Wurzelordner | `favicon.ico` (Safari kennt SVG-Favicons erst ab 26) | Variante für den Browser-Tab |

Alle Symbole sind nicht mitlizenziert.

### 13.2 Symbol der Testinstanz

Dasselbe Zeichen in Weiß auf Tinte `#14181c`, ohne Zusatz, auch als Favicon. Quelldateien: `docs/design/entwuerfe/symbol-testinstanz/symbole/t1-tinte.svg` und `t1-tinte-favicon.svg`. Es entsteht derselbe Satz Dateien ein zweites Mal.

### 13.3 Manifest

- `display: standalone`, keine `orientation`, keine `file_handlers`.
- `id: "/"`, gleich der Kennung, die der Browser ohne `id` aus `start_url` ableitet. `navigator.install()` ohne Argumente verlangt ein `id` (Ticket 97).
- Echte Instanz: `theme_color` und `background_color` Weiß `#ffffff`, dazu `<meta name="theme-color">` in Weiß, fest für alle Seiten. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.3.*
- Testinstanz: `theme_color` und Meta-Tag Tinte `#14181c`, `background_color` Weiß. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.3 (`background_color` ist auch hier Tinte).*

Tickets: 34, 51, 60, 61, 97.

## 14. Design

Das Design steht in `DESIGN.md` im Repo-Root, vom Betreiber am 2026-12-17 abgenommen (Ticket 69), und in den abgenommenen Entwürfen. Wo `DESIGN.md` genauer ist als dieser Abschnitt, gilt `DESIGN.md`.

| Entwurf | Pfad unter `docs/design/entwuerfe/` |
|---|---|
| Richtung, Farben, Schrift, Bausteine | `design-richtung/index.html`, dazu `PRODUCT.md` und `brief.md` |
| Handy | `handy-oberflaeche/index.html` |
| PC | `pc-oberflaeche/index.html`, Screenshots daneben |
| PDF | `pdf-optik/muster/` |
| Symbole | `app-symbol/`, `symbol-testinstanz/` |

Die Entwürfe sind Wegwerf-Code und kein Ausgangspunkt für den Code der App. Wo dieser Spec von einem Entwurf abweicht, gilt der Spec (Abschnitt 20).

Kernregeln, die der Code einhalten muss:

- **Farben:** helles Schema der 3K-Marke. Grund `#ffffff`, Flächen `#faf6f2` und `#f3ebe4`, Kante `#939393`, Zeilentrenner `#efe6de`, Text `#2a3138`, stark (Tinte) `#14181c`, gedämpft `#56606b`, leise `#626c77`. Videoflächen `#0d1013`. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.1.*
- **Ampel:** grün `#157f3b` und rot `#d0281c` mit weißer Schrift, gelb `#ffcc00` und orange `#f5820a` mit Tinte und dunklerer Kante (`#a88600`, `#a35500`). Unbewertet im Streifen `#ddd3c9`. Jede Stufe trägt ihren Namen. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.1 (wo eine Stufe ihren Namen trägt).*
- **Kupfer** `#b65c25` (als Schrift `#a65422`) nur an der Marke und an der Hauptaktion außerhalb der Bewertung. Auf Bewertungsseiten trägt Tinte die Hauptaktion, dort gibt es nur Neutrale und die Ampel. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.1 (Farbwerte; Kupfer als Schrift gibt es nur noch im PDF).*
- **Stahlblau** für Fokus `#527fa5` und Links `#3e678a`. Status nur als Schrift, Kante und zarte Tönung: Erfolg `#2f7048`, Warnung `#7d5d10`, Fehler `#b3323f`. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.1 (Farbwerte).*
- **Schrift:** Bricolage Grotesque für Titel und Knöpfe, Hanken Grotesk für Text, Merkmale und Freitext, JetBrains Mono für Labels, Zahlen, Datum und Zeitcode. Titel 25 px, Merkmal 16 bis 18 px, Text 16 px, Label 12 px, Knopf 15 px.
- **Maße:** Knöpfe mindestens 48 px hoch, Ampelstufen 64 px (48 px in der Spalte neben hoch gefilmtem Video), Knöpfe der Videoleiste mindestens 44 px, Listenzeilen mindestens 72 px. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 3.2.*
- **Kontrast:** Text mindestens 4,5:1, Kanten von Bedienelementen mindestens 3:1. Die Kante `#939393` erreicht das auf Weiß (3,07:1). Auf den getönten Flächen liegt sie darunter (2,86:1 und 2,61:1). Bedienelemente mit Kante stehen deshalb auf Weiß; wo eines auf einer Tönung steht, nimmt es die Kante `#878787` (3,34:1 und 3,05:1, Ticket 69). *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 4.1 (eine Kante für alle Gründe).*
- **Ampelwahl:** vier Stufen flach mit Rahmen, die gewählte mit dickem Tinte-Rahmen und Haken, ohne Schatten.
- **Zerstörende Knöpfe:** rote Schrift und Kante, nie gefüllt.
- **Marke:** in der Kopfzeile nur der Name in Bricolage. Kein 3K-Logo in der App.

Tickets: 17, 18, 19, 20, 34, 69.

## 15. Auslieferung

- **Hoster:** der eigene Server von 3K, nach dem Muster seiner anderen statischen Seiten: ein eigener kleiner Container, der nur Dateien ausliefert, davor der Haupt-Proxy. Kein Zugriffsprotokoll für die Seite.
- **Deploy-Skript im Repo:** Es baut und lädt nur aus einem sauberen, getaggten Stand von `master` und bricht sonst ab. Es lädt in einen neuen Release-Ordner und setzt den Verweis `current` um, die Ordner der letzten drei Versionen bleiben. Ein Push allein bringt nichts live.
- **Schalter für die Testinstanz:** nimmt jeden sauberen, committeten Stand, auch von einem Zweig und ohne Tag.
- **Version:** aus `package.json`, beim Freigeben erhöht und als Tag gesetzt. Der Build setzt sie samt kurzem Commit-Stand in die App ein.
- **Zurückrollen:** `current` auf den vorigen Release-Ordner setzen. Über eine höhere Schema-Version hinweg nur als Notausgang und mit Bestätigung (10.3).
- **Vollständigkeit:** Jeder Release-Ordner hält alle Dateien seiner Version vor, dazu die Datei mit App-Version, Schema-Version und Formatnummer. Scheitert das Laden eines Programmteils, lädt die Seite einmal neu, statt halb zu laufen. Das gilt immer, beim ersten Besuch ohne Service Worker wie nach dem Umsetzen von `current` während eines Besuchs.
- **Zwischenspeicherung:** Dateien mit Prüfsumme im Namen dauerhaft, Startseite und Service Worker nie.
- **DNS:** ein Eintrag je Subdomain auf den Server.

Für die Inbetriebnahme der echten Instanz: Container, Proxy-Eintrag und DNS anlegen; nachweisen, dass für den Server ein Vertrag zur Auftragsverarbeitung besteht; Coachreport bei 3K als Absender des Feedback-Dienstes eintragen; das Löschen der Rückmeldungen nach zwölf Monaten einrichten.

Tickets: 13, 14, 49, 50, 59, 73, 80.

## 16. Repo, README und Lizenzen

### 16.1 Dateien im Root

- Von Hand gepflegt: `README.md`, `LICENSE.md` (Lizenzvermerk, zweisprachig), `ZUSATZERLAUBNIS.md` (Deutsch maßgeblich, englische Übersetzung), `CONTRIBUTING.md`, `GLOSSARY.md`, `DESIGN.md`.
- Ein Ordner `LICENSES/` mit den Volltexten von PolyForm Noncommercial 1.0.0, CC BY-NC-SA 4.0 und SIL OFL 1.1. Neben den Schriftdateien liegen OFL-Text und Urheberhinweis.
- Die Entwürfe für die drei Lizenzdateien liegen unter `.scratch/erste-fassung/prototype/lizenz/`. Offen ist darin nur der Platzhalter für die Kontaktangabe von 3K.
- PolyForm-Zeile: `Required Notice: Copyright 2026 ‹Rechteinhaber› (https://coachreport.3k-digital.de)`. Die Namen stehen in `LICENSE.md`.
- Den Katalog nennt der Vermerk mit „‹Urheber des Katalogs›, © 2026 ‹Rechteinhaber›, CC BY-NC-SA 4.0“; die volle Nennung mit Titel und Einrichtung steht auf „Über“ und im Kopfblock des Katalogs.
- Der Lizenzvermerk nimmt die Schriftdateien (SIL OFL 1.1) und fremden Code ausdrücklich aus, auch im ausgelieferten Bündel, und verweist dafür auf die Seite „Drittlizenzen“ der App. Eine von Hand gepflegte Datei mit Drittlizenzen gibt es nicht.
- „Coachreport“, „3K“, Logos und Symbole sind nicht mitlizenziert. Farben, Schriftwahl und Gestaltung sind Teil des Codes und stehen unter PolyForm. „Beruht auf Coachreport“ mit Link ist erlaubt.

### 16.2 Zusatzerlaubnis

- Eine eigene Erklärung beider Rechteinhaber für Code und Katalog, neben den unveränderten Lizenzen.
- **Erlaubt:** der Einsatz im Unterricht und in der Ausbildung im Schneesport, auch gegen Entgelt für den Unterricht und auch in gewerblichen Skischulen, Vereinen und Verbänden; dazu eine eigene Instanz und eigene Anpassungen für den Unterricht der eigenen Einrichtung.
- **Nicht erlaubt ohne Lizenz auf Anfrage:** Reports, Videoanalysen oder PDF als eigene Leistung mit eigenem Preis anzubieten; Coachreport, eine Instanz oder angepasste Versionen Dritten gegen Entgelt bereitzustellen. Maßstab ist, ob der Report gesondert berechnet wird.
- Sie gilt für den Code und den Katalog der Rechteinhaber, auch in Kopien und Bearbeitungen anderer. Für Änderungen Dritter gilt sie nur, wenn deren Urheber sie ebenso erteilen.
- Zur Haftung steht nur ein Verweis: „Gewährleistung und Haftung richten sich nach den Lizenzen“.
- Deutsch ist maßgeblich, bei Abweichungen der englischen Übersetzung gilt der deutsche Text.
- Unwiderruflich für jede Version, mit der sie veröffentlicht wurde. Anfragen beantwortet 3K.
- Pull Requests werden in der ersten Fassung nicht angenommen, weil die Lizenz auf Anfrage volle Rechte an jedem Teil voraussetzt.

### 16.3 README

Deutsch, eine Datei, oben für alle, darunter für Betreiber.

1. Zwei Sätze, was Coachreport ist, ein Bild vom Handy, der Link zur Instanz von 3K.
2. Ein englischer Absatz: was es ist, dass die App nur Deutsch spricht, dass der Quelltext offen liegt, aber nicht Open Source ist, Verweis auf `LICENSE.md`.
3. **„Was darf ich damit?“** Der Satz „quelloffen, aber nicht Open Source im Sinn der Open Source Initiative“, dann vier Fälle: privat, an Hochschule, Schule, im Verein erlaubt; im Unterricht einer gewerblichen Skischule ohne eigenen Preis für den Report erlaubt durch die Zusatzerlaubnis; Reports oder Videoanalysen mit eigenem Preis verkaufen nur mit Lizenz auf Anfrage; Dritten gegen Entgelt bereitstellen nur mit Lizenz auf Anfrage. Darunter: „Maßgeblich ist der Wortlaut der Lizenzen und der Zusatzerlaubnis.“, die Verweise auf `LICENSE.md` und `ZUSATZERLAUBNIS.md` und die Kontaktangabe von 3K für Anfragen.
4. **„Eigene Instanz“** mit den Schritten: eigener Name und eigene Symbole (Pflicht), Adresse der Instanz und Angaben des Betreibers (Pflicht), Datenschutztext für die eigene Instanz prüfen (Pflicht), Ausliefern über HTTPS als statischer Ordner mit Startseite und Service Worker ohne Zwischenspeicherung (Pflicht), Feedback-Knopf mit eigenem Dienst mit denselben Feldern (freiwillig), Deploy-Skript von 3K (nur ein Beispiel). Dazu der Satz, dass eine fremde Instanz nicht den Eindruck erwecken darf, von den Rechteinhabern oder 3K betrieben zu werden.
5. **„Eigener Katalog“:** Datei ersetzen, Kopfblock ausfüllen, bauen. Ganz eigener Katalog: Urheber und Lizenz bestimmt man selbst. Bearbeitung des mitgelieferten: bleibt unter CC BY-NC-SA 4.0, nennt Urheber und Quelle des Originals, sagt, dass sie verändert wurde, und trägt einen eigenen Namen.
6. **„Entwickeln“:** Bauen und Testen lokal; die Zeile zu den Browsern mit drei getrennten Angaben (siehe 17.1).
7. **„Mitmachen“:** keine Pull Requests, mit Grund; Fehler und Wünsche als Issue auf GitHub, Deutsch oder Englisch, ohne zugesagte Antwortzeit. Keine Issue-Vorlagen, kein Verhaltenskodex, keine `SECURITY.md`.
8. **„Aufbau des Repos“:** ein Satz, dass unter `.scratch/` und `docs/` Planungsnotizen und Entscheidungen liegen und `CLAUDE.md` für die Arbeit mit einem KI-Assistenten da ist. Dazu die bekannten Grenzen aus den Gerätetests.

Tickets: 15, 16, 25, 65, 67.

## 17. Geräte und Prüfung

### 17.1 Stufen

| Stufe | Was |
|---|---|
| Vor jeder Veröffentlichung geprüft | Android (Chrome) und Windows (Chrome und Edge), in der Version des Testgeräts |
| Vollständig geprüft mit Version 1.0.0, seither in Stichproben | iPhone mit iOS 26 oder neuer (Safari und Chrome), Mac (Safari) |
| Sollte laufen | iOS 17 und 18; Chrome und Edge ab 109 auf Android und am PC |
| Geduldet, ohne Zusage | Firefox, Edge auf iOS, Samsung Internet, iPad, Android-Tablets |

Das README nennt die ersten drei Zeilen getrennt. Die Mindestversionen ergeben sich aus den Funktionen: iOS 17 wegen der Speicherpolitik und `estimate()`, Chrome 109 wegen OPFS auf Android.

### 17.2 Zwei Runden mit Leihgeräten

- **Runde A, Annahmen:** mit der Probeseite auf der Testinstanz, als erster Schritt der Umsetzung, bevor Speicher- und Videoschicht gebaut werden. Sie prüft, was das Speichermodell kippen könnte. Danach schließen die Geräte-Tickets 22, 23, 26, 32, 47 und 56.
- **Runde B, Erfolgskriterium:** mit der fertigen App, erst auf der Testinstanz, dann kurz auf der echten Instanz, vor der ersten Veröffentlichung.
- Geräte: ein iPhone mit iOS 26 oder neuer, ein Mac (dazu der iOS-Simulator, wenn Xcode darauf ist), der Windows-PC, das Android-Handy (einmal mit Samsung Internet).

### 17.3 Prüfblätter

Sie gehören zum Lieferumfang.

- **`docs/pruefblatt.md`:** das dauerhafte Blatt. Markdown, in der Reihenfolge der Handgriffe am Gerät, je Zeile Handgriff, erwartetes Ergebnis, Ergebnis (passt, weicht ab, nicht geprüft), Ticket. Es entsteht aus dem Erfolgskriterium und den Punkten, die erst die App zeigen kann, und läuft vor jeder Veröffentlichung auf Android und Windows.
- **`docs/pruefblatt-kurz.md`:** in zehn Minuten durch und ohne Erklärung verständlich, für das Durchklicken durch Freunde und Kollegen auf iOS: installieren, Report mit eigenem Video anlegen, ein Merkmal bewerten, ein Standbild übernehmen, PDF teilen, Flugmodus an und App neu öffnen, Report-Datei teilen. Je Schritt nur „ging“ oder „ging nicht, und zwar …“.
- **Wann iOS nach 1.0.0 geprüft wird:** nur, wenn eine Version Speicher, Video, Installation, Teilen oder die Formatnummer anfasst. Im Vermerk zur Veröffentlichung stehen Gerät, iOS-Version und Ergebnis, ohne Namen.
- Die Blätter für Runde A sind einmalig und bleiben unter `.scratch/`: ein Blatt je Gerät, aus den Listen „Offen“ und den Prüfpunkten der Tickets 22, 23, 26, 32, 47 und 56. Sie entstehen nach diesem Spec als Teil der Umsetzung; der Spec zählt die Prüfpunkte nicht einzeln auf. Punkte, die erst die App zeigen kann, wandern als Zeilen ins dauerhafte Blatt. Jeder Befund steht im Blatt und als Kommentar im Geräte-Ticket, Ausgelassenes als `skipped` mit Grund.
- Mit dem vorgesehenen Leihgerät (iOS 26 oder neuer) sind iOS 17 und 18 nicht geprüft.

### 17.4 Abweichende Befunde

- **Hält die Veröffentlichung auf:** Das Erfolgskriterium scheitert auf einem geprüften Gerät, oder es gehen Daten verloren. Der Offline-Betrieb gehört auf den Geräten der ersten beiden Stufen aus 17.1 zum Erfolgskriterium; auf allen anderen ist sein Fehlen eine bekannte Grenze.
- **Bekannte Grenze:** alles andere. Sie kommt ins README.

Die Einordnung entscheidet der Betreiber. Echte Kameradateien für die Tests nimmt er selbst auf, ohne Personen im Bild; sie liegen in einem gitignorierten Ordner, ins Repo kommt nur die Liste mit Gerät, Einstellung, Codec und Größe.

Tickets: 21, 22, 23, 26, 31, 32, 47, 56, 67, 82.

## 18. Geforderte Tests

Die Tickets verlangen diese Tests ausdrücklich. Der Umsetzungsplan ergänzt die üblichen.

- Ohne einen der drei Feedback-Werte erscheint kein Feedback-Knopf, und der Abschnitt des Feedbacks enthält nie die Kennung eines Reports.
- Ohne den Wert „Testinstanz“ erscheint nichts aus 12.2 in der echten Instanz.
- Ein Produktions-Build ohne Namen, ohne Adresse der Instanz oder ohne Angaben des Betreibers bricht ab.
- Der Build bricht bei fehlerhaftem Katalog ab (Pflichtfeld, doppelte ID, Kopfblock) und bei einer Bibliothek außerhalb der Erlaubt-Liste.
- Klick auf „Standbild“, dann Leertaste: Das Video läuft, und es gibt genau ein Standbild.
- Die Beispieldatei je Formatnummer lässt sich laden.
- Mit künstlich erhöhter Schema-Version: Das alte Fenster weicht, und älterer Code zeigt die Weigerungsseite.
- Eine Report-Datei mit unbekanntem Feld, mit zu vielen Standbildern oder mit kaputtem JPEG wird ganz abgewiesen.
- Ein Rest in OPFS wird beim Start gelöscht, auch wenn der erste Löschversuch scheitert.
- Die App startet in einem zweiten Fenster, während im ersten eine Kopie läuft: Die Kopie überlebt.
- Das Ersetzen bricht mitten in der Kopie ab: Das alte Video bleibt am Report.
- Mit offenem Report trägt keine ausgehende Anfrage die Kennung.
- Je Auslöser (abwählen, Ampel aufheben, auf grün setzen, Disziplin wechseln) fällt der Fehler aus der Rangfolge, und die Zähler stimmen. Abwählen und erneutes Wählen bringt Ampel, Hinweis und Standbilder zurück.
- Je Grenze von Format 1 ein Test: zu langer Text, zu viele Standbilder, zu großes Bild, falsche Maße, unbekanntes Feld, fehlendes Feld, zu große Datei.
- Ein PDF mit dem längsten zulässigen Merkmal und eines mit zwei verschieden ausgerichteten Standbildern. Dazu die Grenzfälle: ein Hinweis mit 8 Zeilenumbrüchen und 600 breiten Zeichen, ein Standbild mit 96 × 960 px, eine Zeichenfolge von 600 Zeichen ohne Leerzeichen.
- Ein PDF, das die Ausnahme beim Seitenumbruch erzwingt: Der Text des Merkmals bleibt zusammen, die Standbilder stehen auf der Folgeseite.
- Der 9. Zeilenumbruch im Hinweis und der 21. im Gesamtbild, bei der Eingabe und in einer Report-Datei.
- Ein Report wird nach dem Wechsel auf ein kürzeres Video weitergegeben und wieder geladen. Ein Tipp auf ein Standbild, dessen Zeit hinter dem Ende des Videos liegt, springt nicht.
- Mit einem Katalog aus 60 Merkmalen: ein Report mit 50 Standbildern zu je 300 KB lässt sich weitergeben und laden, die Datei liegt unter 25 MB. Das 51. Standbild wird bei der Eingabe gesperrt, eine Datei mit 51 Standbildern abgewiesen.
- Zwei Fenster, im ersten läuft eine Kopie und es steht auf der Übersicht: Das zweite kann den Report nur lesen und weder das Video entfernen noch den Report löschen oder ersetzen.
- Wird eine Kopie zwischen dem Feststellen eines Rests und dem Löschen fertig, bleibt die Datei.
- Zwei Fenster laden zugleich dieselbe Report-Datei mit unbekannter Kennung: Es entsteht ein Report, das zweite Fenster bekommt die Rückfrage.
- Eine Report-Datei mit doppelter Standbild-Kennung wird abgewiesen. Eine Standbild-Kennung, die ein anderer Report auf dem Gerät schon trägt, stört nicht.
- Bricht das Laden einer Report-Datei mitten in den Standbildern ab, sind Report und alte Standbilder unverändert.
- „Neuer Report“ und zurück: Die Übersicht bleibt leer. Beim allerersten Report gibt es vor der Wahl der Disziplin keinen Datensatz, danach einen mit allen Merkmalen gewählt und dem heutigen Datum. Ein Video, das ohne vorbelegte Disziplin auf der Übersicht abgelegt wird, wartet bis zur Wahl. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 5.3 und 16.*
- Mit gesetzter Speichergrenze: Der Verweis lässt sich nach fertiger Kopie nicht speichern, und die Datei wird aufgeräumt; „Video entfernen“ scheitert beim Schreiben und gelingt über die Ausnahme aus 4.5; nach dem Freigeben sind die ungesicherten Eingaben gespeichert, und der Streifen ist weg.
- Zwei Fenster und eine Übernahme ohne Änderung der Datenform: Das alte Fenster weicht auf `controllerchange`, gibt die Sperre des Reports frei und zeigt zwei ungesicherte Felder einzeln. Zwei Stände mit derselben App-Version haben je einen eigenen Vorrat.
- Je neuer Grenze von Format 1 ein Test: Zahl außerhalb des Bereichs, nicht ganze Zahl, zu langer Wert in `app` und `info`, fehlender oder überzähliger Schlüssel in `fassungen`. Dazu ein JPEG, dessen Kopf andere Maße nennt als das JSON.
- Der Leerzustand der Rangfolge mit nur grünen Bewertungen zeigt den eigenen Satz.
- Eine Datei außerhalb von `reports/` in OPFS übersteht das Aufräumen.
- Zwei Fenster, eines wird aktualisiert: Das andere weicht, auch ohne Änderung der Datenform, und zeigt einen nicht gesicherten Text.
- Das Deploy-Skript verlangt beim Zurückrollen über eine niedrigere Schema-Version die Bestätigung.

Tickets: 08, 09, 10, 13, 14, 47, 50, 62, 65, 66, 70 bis 82.

## 19. Annahmen und bekannte Grenzen

### 19.1 Im Gerätetest schon bestätigt

Je Punkt steht, wo und womit geprüft wurde. Mehr ist nicht belegt.

- **OPFS, Android und Windows:** Schreiben über den Worker mit künstlichen Daten, auf Android 500 MB und Füllen bis 2 048 MB, am PC 100 MB und Füllen bis 1 024 MB. Abgespielt wurde nur ein Testvideo von rund 4 MB.
- **`estimate()`, Android und Windows:** `usage` folgt dem Geschriebenen, hinkte direkt nach einem Löschen aber kurz nach; `quota` taugt nicht.
- **Hartes Beenden, nur Android:** Daten und Video überleben es. Die unvollständige Datei blieb liegen und ließ sich danach löschen.
- **Speicher von Tab und App, nur Android:** Sie teilen ihn.
- **Video, Android und Windows:** Alle synthetischen Testvideos außer `.mts` zeigen ein Bild, am PC auch HEVC (dort mit HEVC-Erweiterung und aktueller Grafikkarte).
- **Teilen, nur Android:** Für `.coachreport.txt` und PDF öffnet sich das Teilen-Menü; verschickt wurde nichts. `.json` und `.coachreport` lehnt `share()` ab.
- **Download, Android und Windows:** Die Dateien kommen mit richtigem Namen an, am PC im gesteuerten Lauf ohne die Dialoge des Browsers.
- **Service Worker, Android und Windows:** Er steuert die Seite, sie lädt ohne Netz.

### 19.2 Offen bis Runde A oder B

Kippt eine Annahme, wird das genannte Ticket wieder aufgemacht.

- **iPhone, Speicher (09, 47):** Schreiben von 500 MB über `createSyncAccessHandle()` und Abspielen aus OPFS, geprüft auf dem Leihgerät mit iOS 26 oder neuer; für iOS 17 und 18 bleibt es Annahme. Kippt das, steht das Speichermodell neu zur Entscheidung.
- **iPhone, Installation (12):** Erkennung der Web-App; die bedingten Sätze der Installationsseite; das iPad lässt sich vom Mac unterscheiden; Entfernen vom Home-Bildschirm löscht die Reports; Start im Flugmodus.
- **iPhone, Dateien (10, 24):** Teilen aus der Web-App, Dateiwähler, Name in „Dateien“. „Stattdessen speichern“ kann in der Web-App auf dem iPhone in eine Sackgasse ohne Rückweg führen (offener WebKit-Fehler 290847, Ticket 03); zeigt Runde A das, entfällt der Ausweg dort.
- **Sperren (70):** Was mit den Sperren einer eingefrorenen Seite im Hintergrund geschieht, sagt die Spezifikation nicht. Hält eine solche Seite die Sperre eines Reports, lässt er sich im anderen Fenster nur lesen, bis sie endet.
- **Versand (10):** Mail und Messenger reichen die Report-Datei unverändert durch. Auch auf Android noch nicht geprüft.
- **Speicher am PC (09):** ob die Installation `persist()` auf „ja“ setzt; das Verhalten an einer echten Speichergrenze.
- **Löschen bei vollem Speicher (79):** ob „Video entfernen“ und „Report löschen“ an einer echten oder gesetzten Speichergrenze gelingen, auf jedem Gerät. Ein Fehlerbericht zu Firefox zeigt ein Löschen in IndexedDB, das selbst mit `QuotaExceededError` abbricht (https://bugzilla.mozilla.org/show_bug.cgi?id=1182987, nachgeschlagen am 2026-12-16); für Chrome und Safari fand sich kein Beleg in die eine oder andere Richtung. Die Ausnahme aus 4.5 fängt den Fall ab.
- **Großes echtes Video (47):** rund 500 MB schreiben, abspielen und springen, an Handy und PC.
- **Video (11, 26):** echte Kameradateien (iPhone H.264, HEVC, HDR, 4K60, Android HEVC, Actioncam); Farben eines HDR-Standbilds; Speicherverbrauch bei 500 MB; Windows ohne HEVC-Erweiterung.
- **Oberfläche (18, 19, 51):** offene Tastatur am Handy, Zeitleiste mit dem Finger, Videoleiste bei 320 px; quer gehaltene Handys bleiben unter 500 px Höhe und melden `pointer: coarse`; der Browser nennt beim Ziehen Art und Anzahl der Dateien.
- **Symbol und Farben (34, 60, 61):** Darstellung auf dem Startbildschirm, Unterschied der Testinstanz, Statusleiste auf dem iPhone.
- **Testinstanz (50):** beide Instanzen nebeneinander installierbar ohne geteilten Speicher; nach dem Löschen der Websitedaten bleibt nichts zurück.

### 19.3 Bekannte Grenzen der ersten Fassung

- Der Einzelbildschritt trifft nicht jedes Bild: Im Test gab es bei fester Bildrate höchstens eine Wiederholung in 150 Schritten, bei wechselnder Bildrate drei Fehlschritte.
- Ein Standbild von einem HDR-Video kann blasser wirken als das Video.
- Camcorder-Dateien (`.mts`) spielen nicht ab.
- Die Kürzel S und Z lassen sich nicht abschalten oder umlegen. Das berührt eine Anforderung der Richtlinien für barrierefreie Webinhalte an Kürzel aus einem Buchstaben; ihr Wortlaut ist vor einer Aussage nach außen nachzuschlagen. *Gilt weiter, seit 1.1.0 auch für H und die Ziffern 1 bis 4, siehe `2026-12-23-bedienung-neu.md`, Abschnitt 14.*
- Wer auf dem iPhone nicht installiert, kann die App dort nicht nutzen.
- Eine App liest keine Report-Datei mit höherer Formatnummer als ihrer eigenen.
- Zurückrollen über eine höhere Schema-Version hinweg sperrt Geräte aus, die schon angehoben haben, bis eine berichtigte Version kommt.
- Beim Ersetzen eines Videos braucht es während der Kopie Platz für das alte und das neue.
- Die Rangfolge nimmt nur gewählte Merkmale mit Ampel, die nicht grün sind.
- Am Handy mit 360 × 680 px und quer gefilmtem Video rollen die drei längsten Fassungen des mitgelieferten Katalogs (gb4, gb5, rgp3) ein Stück, bevor die Ampel ganz zu sehen ist. Die großen Ziele aus dem Design (Knöpfe 48 px, Ampelstufen 64 px) gehen vor. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 6.3 (die Grenze entfällt).*
- Ein Report hat höchstens 50 Standbilder, verborgene mitgezählt. Mit dem mitgelieferten Katalog sind es höchstens 34.
- Während ein Fenster ein Video speichert, lässt sich der Report in anderen Fenstern nur lesen.
- Nach einem Videowechsel kann ein Standbild auf eine Stelle zeigen, die es im jetzigen Video nicht gibt. Die App weiß nicht, aus welchem Video ein Standbild stammt.
- Im PDF kann ein Merkmal mit sehr langem Hinweis und zwei Standbildern über zwei Seiten gehen: Text auf der einen, Standbilder auf der nächsten.
- Der Feedback-Dienst hat keine Mengengrenze. Das ist eine Aufgabe von 3K außerhalb dieses Specs.

Tickets: 03, 09, 10, 11, 12, 13, 18, 19, 22, 23, 24, 26, 34, 47, 50, 51, 60, 61, 62, 66, 70 bis 77, 79.

## 20. Wo eine spätere Entscheidung eine frühere überholt

| Früher | Gilt jetzt | Aus |
|---|---|---|
| Ticket 21: iPhone und Mac „geprüft vor jeder Veröffentlichung“ | vollständig mit 1.0.0, seither Stichproben; iOS 17 und 18 „sollte laufen“ | 67 |
| Ticket 18: Umbruch bei rund 960 px | 1024 px Breite und 500 px Höhe | 19 |
| Ticket 17: Rückfragen als Bogen von unten | im breiten Layout mittig, höchstens 520 px | 19 |
| Entwurf PC: Leertaste gehört beim Bewerten immer dem Video | Das Bedienelement mit Fokus gewinnt | 62 |
| Entwurf PC: Video auf der Übersicht wird abgewiesen | Es legt einen neuen Report an | 64 |
| Entwurf PC: Ersetzen ohne Rückfrage | Rückfrage auf beiden Wegen, auch am Handy | 64 |
| Tickets 10, 12, 14, 17, 20: fest „Coachreport“ in Fuß, Sätzen, PDF | Name der Instanz aus der Konfiguration; nur das Format heißt überall Coachreport | 65 |
| Ticket 23: `file_handlers` und Doppelklick als Prüfpunkt | entfällt, Ticket 10 schließt beides aus | 10 |
| Ticket 03: Report-Datei auf Android speichern, weil sich kein Format teilen lässt | Teilen als Textdatei ist am Handy der Hauptweg | 10, 24 |
| Ticket 17: Knöpfe mindestens 48 px; Video am Handy über die volle Breite | Videoleiste 44 px; hoch gefilmtes Video links neben der Ampel | 18 |
| Ticket 08: Kopfblock ohne `einrichtung`, Lizenz und Disziplin als einfache Werte | Feld `einrichtung`, `lizenz` und `disziplinen` als Blöcke | 46 |
| Ticket 15: Datei mit Drittlizenzen im Repo | Seite der App, beim Bauen erzeugt | 14, 65 |
| Ticket 21: Safari am Mac zugleich „geprüft“ und „geduldet“ | vollständig geprüft mit 1.0.0, seither Stichproben | 67 |
| Tickets 50, 60: Liste dessen, was der Wert „Testinstanz“ schaltet | dazu `theme_color` und Meta-Tag | 61 |
| Ticket 19: „PDF gespeichert. …“ als Bestätigung am PC | „Download gestartet: …“ | 72 |
| Ticket 09: Web Locks als weiche Voraussetzung, sonst „gilt die letzte Speicherung“ | harte Voraussetzung | 70 |
| Tickets 09, 47: halbe Datei, erkannt an einer Abschlussmarke | Rest ist, worauf kein Report zeigt | 70 |
| Ticket 09: Schreibprobe scheitert, App endet auf der Hinweisseite | bei vollem Speicher startet sie mit dem Streifen | 70 |
| Ticket 64: das alte Video verschwindet mit dem Ersetzen | erst, wenn das neue vollständig gespeichert ist | 70 |
| Ticket 13: Abschnitt im Feedback nach dem Muster `/report/[id]` | Kennung im Fragment, Muster ohne sie | 70 |
| Ticket 10: Angaben zum Video aus der Datei | beim Ersetzen gelten die des Geräts | 70 |
| Workshop-App: jedes Merkmal kann Fehler sein | nur gewählte mit Ampel, nicht grün | 71 |
| Ticket 12: neue Version „greift beim nächsten Start“ | wenn alle Fenster zu waren oder nach „Jetzt aktualisieren“ | 73 |
| Ticket 66: Weichen nur beim Umbau der Datenbank | bei jeder Übernahme durch eine neue Version | 73 |
| Ticket 66: Zurückrollen zugleich erlaubt und verboten; Warnung bei Formatänderung | Notausgang mit Bestätigung; Warnung hört auf die Schema-Version | 73 |
| Ticket 08: Katalogname „Merkmale guter Kurven“, Urheber ohne Titel | „Merkmale hochwertiger Kurven“, „Dr. Arno Krombholz“ mit Einrichtung | 16, 46 |
| Ticket 50: Symbol der Testinstanz bei Ticket 34 | bei Ticket 60 | 60 |
| Rahmen der Karte: Auslieferung über Vercel | eigener Server von 3K | 49 |
| Ticket 10: Report-Datei höchstens rund 7 MB | Grenze 25 MB; gemessen 7,7 bis 7,8 MB mit 34 Standbildern | 23, 72 |
| Ticket 24: abgebrochenes Teilen bleibt ohne Meldung und ohne Ausweg | leiser Ausweg „Stattdessen speichern“, auf dem iPhone nur nach Runde A | 72 |
| Ticket 72: `zeit` höchstens die Dauer des Videos plus eine halbe Sekunde | nur nicht negativ; die Zeit gehört zum Ursprungsvideo | 74 |
| Ticket 70: aus einem anderen Fenster wird während einer Kopie nur „Video entfernen“ abgewiesen | Der Report ist dort nur lesbar | 75 |
| Ticket 70: Aufräumen löscht, sobald es die Sperre der Kopie bekommt | erst nach erneutem Lesen der Verweise | 75 |
| Ticket 70: Rückfrage beim Ersetzen hört auf „geändert“ | auf einen Zähler, der nur auf dem Gerät liegt | 75 |
| Ticket 72: Grenzen für Standbilder nur je Merkmal und je Bild | dazu höchstens 50 je Report | 76 |
| Tickets 20, 72: ein Merkmal wird nie geteilt und passt immer auf eine Seite | eine Ausnahme: Standbilder auf die nächste Seite; Standbild höchstens 72 mm hoch | 77 |
| Tickets 18, 19: Gesamtbild als fünfter Schritt; Video nur beim Bewerten | Gesamtbild als zweiter Schritt; Video auch bei Gesamtbild, Fehlern in Rangfolge und Korrekturmaßnahmen | Betreiber, 2026-12-23 |
| Ticket 72: Zeilenumbrüche in Gesamtbild und Hinweis ohne Grenze | höchstens 20 und 8 | 77 |
| Tickets 09, 64: ein neuer Report entsteht mit dem Tipp oder dem Ablegen | erst mit der ersten Eingabe und mit feststehender Disziplin | 78 |
| Ticket 09: Löschen und „Video entfernen“ gehen bei vollem Speicher immer | Annahme; bei vollem Speicher darf die Datei zuerst gelöscht werden | 79 |
| Ticket 73: „In einem anderen Fenster läuft eine neuere Version.“ | „Hier läuft jetzt eine andere Version von ‹Name der Instanz›. …“ | 80 |
| Ticket 73: beim Weichen wird ein nicht gesicherter Text gezeigt | jedes Feld einzeln; alle Sperren werden frei | 80 |
| Ticket 49: einmaliges Neuladen nur beim ersten Besuch ohne Service Worker | bei jedem gescheiterten Programmteil | 80 |
| Ticket 72: Fassungen eines Merkmals direkt unter dem Disziplinschlüssel | unter dem Feld `fassungen` | 81 |
| Ticket 71: „Noch kein Merkmal bewertet.“ auch bei nur grünen Bewertungen | eigener Satz für diesen Fall | 81 |
| Ticket 70: Ordner eines Reports direkt in OPFS | unter `reports/`; aufgeräumt wird nur dort | 82 |
| Ticket 21: Offline im Erfolgskriterium ohne Zuordnung zu Geräten | aufhaltend auf den ersten beiden Stufen, sonst bekannte Grenze | 82 |

## 21. Nicht im Umfang

- Umwandeln oder Umpacken von Videos im Browser.
- Zeichnen auf Standbildern.
- Video-Check, Übungskarten und Grundlagen der Workshop-App; Übernahme von Reports aus der Workshop-App.
- Einen Katalog am Gerät laden, mehrere Kataloge je Instanz, einen Report auf den aktuellen Katalog heben.
- Alle Reports auf einmal als Datei weitergeben; Report-Dateien am PC per Doppelklick öffnen.
- Server, Konto, Bezahlfunktion, technische Sperre gegen fremde Instanzen.
- Eigenes Programm mit Installer, Querformat-Layout am Handy (auch der Kinomodus beim quer gehaltenen Handy), dunkles Schema, weitere Sprachen. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitte 4 und 6.4 (dunkles Schema und Querformat beim Bewerten).*
- Weitere Tasten am PC, etwa 1 bis 4 für die Ampelstufen. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 7.5.*
- Papierkorb, Vorschau des PDF in der App, Warteschlange für Feedback, automatische Vorschauen je Zweig. *Ersetzt durch `2026-12-23-bedienung-neu.md`, Abschnitt 9 (Vorschau des PDF).*

Tickets: Karte („Out of scope“), 08, 10, 11, 12, 24, 50, 51, 63, 66.

## 22. Vor der Veröffentlichung, außerhalb dieses Specs

- Rechtliches Gegenlesen von Zusatzerlaubnis, Impressum, Datenschutzerklärung und „Was darf ich damit?“ in einem Durchgang.
- Wiederholung der Markensuche nach `coachreport` und `coach report` bei DPMAregister, EUIPO eSearch plus und TMview.
- Die Zusage des Mitinhabers zu beiden Lizenzen (Ticket 16).
- Inbetriebnahme der echten Instanz (Abschnitt 15) und Veröffentlichung des Repos.

Tickets: 07, 14, 15, 16, 49.

## 23. Was noch aussteht

Die Fragen aus beiden Audits sind entschieden und oben eingearbeitet (Tickets 70 bis 82). Der Betreiber hat den Spec am 2026-12-16 abgenommen, darin ausdrücklich:

- **Die Rangfolge** (4.11, 6.2), ohne Rückfrage bei Arno Krombholz. Sie ist enger als in der Workshop-App: Dort kann jedes Merkmal Fehler sein, auch ein nicht bewertetes. Zeigt der Unterricht, dass das fehlt, wird Ticket 71 an dieser Stelle wieder aufgemacht.
- **Die Feldtabelle in 8.6.**
- **Kein weiteres Audit des Specs.** Zwei Audits liegen vor; was offen ist, hängt am Verhalten der Geräte und klärt sich in Runde A. Ein Audit folgt wieder am ersten Diff der Speicherschicht.

Offen bleibt:
- **Der Kontrast der Kante auf getönten Flächen** (Abschnitt 14) gehört zu Ticket 69, `DESIGN.md`.
- **Nicht nachgetragen aus dem zweiten Audit:** Die Prüfpunkte der Geräterunden zählt der Spec weiterhin nicht einzeln auf (Befund M8); das hat Ticket 67 so entschieden (17.3).
Tickets: 67, 68, 69, 70 bis 82.
