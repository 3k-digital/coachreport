# Welche Form hat der Katalog als austauschbare Datei?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 06
Part of: ../map.md

## Question

Der Katalog (17 Merkmale mit Fehlerfassungen, Ski und Snowboard) soll austauschbar sein, damit später andere Kataloge möglich bleiben. Heute ist er eine Markdown-Datei mit festen Feldern je Merkmal (ID, Gruppe, Fassung und Kurztitel je Disziplin, Fehlerfassung je Disziplin, Anmerkung), die beim Bauen eingelesen wird.

- Format: Bleibt es bei Markdown wie in der Quelle, oder bekommt die App eine eigene Form (etwa JSON), die aus der Quelle erzeugt wird?
- Was heißt „austauschbar“ in der ersten Fassung: eine Datei im Repo, die man vor dem Bauen ersetzt, oder ein Katalog, den man am Gerät lädt?
- Identität: Hat ein Katalog einen Namen und eine Version? Sind die IDs der Merkmale (`gb1`, `rgp1`) über Versionen hinweg stabil?
- Was hält ein Report vom Katalog fest: nur die IDs, oder auch die Texte, damit ein alter Report nach einer Katalogänderung lesbar bleibt und auf einem Gerät mit anderem Katalog importiert werden kann?
- Abgleich: Wie kommt eine neue Version des Katalogs aus dem Repo des Autors in dieses Repo (von Hand kopieren, Skript, Prüfung auf fehlende Felder)?
- Stehen Urheber und Lizenz (CC BY-NC-SA 4.0) in der Datei selbst, und wo zeigt die App sie?
- Kann ein Katalog nur eine Disziplin enthalten oder andere Disziplinen als Ski und Snowboard?
- Die Fahraufgabe ist frei wählbar. Gilt der Katalog für jede Fahraufgabe gleich?

## Answer

Entschieden mit Kilian am 2026-12-15.

**Ausgangslage, nachgeschlagen:** Die Workshop-App liest `merkmale.md` beim Bauen als Rohtext ein und zerlegt sie mit einem eigenen Parser. Fehlende Felder fallen dabei nicht auf. Der Report speichert vom Katalog nur IDs (Auswahl, Bewertung, Fehler, Merkmal eines Standbilds) und holt Fassung, Kurztitel, Fehlerfassung und Merkmalsgruppe bei jeder Anzeige frisch aus dem eingebauten Katalog. Die Kopie in der Workshop-App ist bytegleich mit der Quelle im Repo des Autors. Die Quelle nennt weder Name, Version, Urheber noch Lizenz. Ihr Kopf besteht aus internen Kommentaren, darunter Namen von Word-Dateien mit einem Personennamen.

**Austauschbar heißt: eine Datei im Repo, die man vor dem Bauen ersetzt.** Jede Instanz hat genau einen Katalog. Wer einen anderen Katalog will, ersetzt die Datei in einem Fork oder einer eigenen Instanz, ohne Code anzufassen. Einen Katalog am Gerät laden gibt es nicht.

**Format:** Markdown mit den Feldern der Quelle (`ID`, `Gruppe`, je Disziplin Fassung, `Kurz …` und `Fehler …`, dazu `Anmerkung`), beim Bauen eingelesen. Darüber steht ein YAML-Kopfblock. Der Build bricht ab, wenn ein Pflichtfeld fehlt, eine ID doppelt vorkommt oder der Kopfblock unvollständig ist. Ein fehlender Kurztitel gilt weiter als die volle Fassung, ein leeres Disziplinfeld weiter als „gibt es in dieser Disziplin nicht“. Die Merkmalsgruppen folgen der Reihenfolge der Datei.

**Kopfblock:**

- `name`: „Merkmale hochwertiger Kurven“, von Arno am 2026-12-16 festgelegt (vorher Arbeitstitel „Merkmale guter Kurven“).
- `version`: ganze Zahl, steigt bei jeder Textänderung um eins.
- `urheber`: Arno Krombholz. Die Kurztitel gelten nach Arnos Bestätigung als Teil seines Katalogs, sonst wäre die Datei der App eine zu kennzeichnende Bearbeitung.
- `jahr`: für den Copyright-Vermerk.
- `lizenz`: CC BY-NC-SA 4.0 mit Link auf den Lizenztext.
- `quelle`: Link auf die Katalogdatei im öffentlichen Coachreport-Repo, weil das Repo des Autors privat ist.
- `disziplinen`: Liste mit Anzeigename (etwa „Ski alpin“) und kurzem Schlüssel (etwa „Ski“), aus dem sich die Feldnamen je Merkmal ergeben.

Der Parser der Workshop-App überspringt alles vor dem ersten `##`, verträgt den Block also.

**Identität:** Ein Katalog hat Name und Version. Eine Merkmals-ID bleibt, solange das Merkmal dasselbe meint, auch bei geändertem Wortlaut. Meint es etwas anderes, bekommt es eine neue ID. Eine einmal vergebene ID wird nie für ein anderes Merkmal wiederverwendet.

**Was ein Report festhält:** Beim Anlegen übernimmt ein Report eine Kopie des ganzen Katalogs (alle Merkmale aller Disziplinen, mit Name und Version) und behält sie dauerhaft. So hat ein Report immer genau eine Version, auch wenn man später die Disziplin wechselt oder Merkmale nachwählt. Ein alter Report bleibt nach jeder Katalogänderung so lesbar, wie er geschrieben wurde, und ein neues PDF aus ihm gleicht dem alten. Die Report-Datei trägt dieselbe Kopie, deshalb lässt sie sich auf jedem Gerät importieren, gleich welchen Katalog die Instanz dort hat. Einen alten Report auf eine neue Katalogversion zu heben, gibt es in der ersten Fassung nicht. Neue Reports bekommen den Katalog der Instanz.

**Disziplinen:** Der Katalog nennt seine Disziplinen selbst, die App bietet genau diese zur Wahl an. Hat ein Katalog nur eine, entfällt die Wahl. Mitgeliefert werden Ski alpin und Snowboard.

**Fahraufgabe:** Sie hat keine Verbindung zum Katalog. Welche Merkmale zu ihr passen, entscheidet der Coach über die Auswahl.

**Abgleich mit der Quelle:** Die Quelle im Repo des Autors wird selbst veröffentlichungsfähig gemacht: Kopfblock rein, die internen Kommentare in eine Notiz jenes Repos. Danach wird sie bei jeder neuen Version von Hand eins zu eins kopiert, und die Gleichheit lässt sich per `diff` prüfen. Es gibt kein Skript und keine Umformung, damit keine veränderte Fassung entsteht. Die Vorarbeit steht in „Katalogquelle für die Veröffentlichung vorbereiten“ (`46-katalogquelle-vorbereiten.md`).

**`Anmerkung`:** Die App ignoriert das Feld. Es bleibt Notiz für die Pflege des Katalogs. Sollen Coaches Erläuterungen sehen, wird daraus ein eigenes Feld.

**Urheber und Lizenz in der App:** Abschnitt 3(a) der Lizenz verlangt bei jeder Weitergabe Urheber, Copyright-Vermerk, Hinweis auf Lizenz und Gewährleistungsausschluss sowie einen Link zum Material, soweit machbar, und zwar in einer zum Medium passenden Weise. Daraus folgt:

- Die Seite „Über“ trägt den vollen Hinweis: Urheber, Copyright, Lizenz mit Link, Gewährleistungsausschluss und Link zur Quelle.
- Jedes PDF gibt Fassungen und Fehlerfassungen wörtlich weiter und trägt deshalb eine Zeile mit Name und Version des Katalogs, Urheber und Lizenz.
- Nutzt ein Report einen anderen Katalog als die Instanz, zeigt die App dessen Namen und Version auch an diesem Report.

Die Gestaltung liegt bei „Pflichtangaben“ (`14-pflichtangaben.md`) und „PDF-Optik“ (`20-pdf-optik.md`).

**Folgen für andere Tickets:**

- Für „Wie speichert die App mehrere Reports mit je eigenem Video?“ (`09-speichermodell.md`): Ein Report enthält die Katalogkopie.
- Für den Export (`10-export-und-import.md`): Die Frage nach einem fehlenden Katalog beim Import erledigt sich, weil die Datei ihren Katalog mitbringt.
