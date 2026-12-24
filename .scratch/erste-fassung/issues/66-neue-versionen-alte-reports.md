# Was passiert mit gespeicherten Reports, wenn eine neue Version der App kommt?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Reports liegen dauerhaft auf den Geräten, die App bekommt neue Versionen. Wie eine neue Version auf das Gerät kommt, ist entschieden (`12-installation-und-offline.md`): Sie wartet bis zum nächsten Start oder zum Knopf in der Übersicht. Offen ist, was sie dort mit dem vorfindet, was eine ältere Version gespeichert hat.

- **Gespeicherte Reports:** Ändert eine neue Version die Form der Daten in IndexedDB oder die Ablage in OPFS (`09-speichermodell.md`), hebt sie alte Reports beim Start an. Wie stellt die App sicher, dass dabei kein Report verloren geht, und was sieht man, wenn das Anheben scheitert?
- **Zurückrollen:** `49-auslieferung.md` rollt per `current` auf das vorige Release zurück. Kann eine ältere Version Reports lesen, die eine neuere schon angehoben hat? Wenn nicht: Ist Zurückrollen nach einer Änderung der Datenform verboten, oder erkennt die ältere Version den Fall und weigert sich?
- **Zwei Fenster, zwei Versionen:** Ein Tab läuft noch mit der alten Version, ein zweiter startet mit der neuen. Was gilt, bis der alte Tab neu lädt?
- **Report-Dateien:** `10-export-und-import.md` legt fest, dass eine Datei mit neuerer Formatnummer abgewiesen wird und eine ältere beim Import angehoben wird. Wie lange liest die App alte Formatnummern, und gilt für das Anheben derselbe Code wie für gespeicherte Reports?
- **Katalog:** Ein Report behält seine Katalogkopie dauerhaft (`08-katalog-als-datei.md`). Bleibt es dabei, dass sich ein Report nicht auf eine neue Katalogversion heben lässt, auch wenn nur ein Tippfehler im Katalog berichtigt wurde? Was zeigt die App an einem Report mit älterem Katalog?
- **Versionsnummern:** Es gibt die Version der App (`49-auslieferung.md`), die Formatnummer der Report-Datei und die Version des Katalogs. Braucht die Ablage auf dem Gerät eine eigene Nummer, und wo sieht man welche?
- **Was die erste Fassung davon braucht:** Vor der ersten Veröffentlichung gibt es keine alten Daten. Was muss trotzdem von Anfang an im Format stehen, damit die zweite Version sauber anheben kann?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16, in zwei Runden.

**Ausgangslage, nachgeschlagen:** Jeder Report trägt eine Formatnummer, dieselbe wie die Report-Datei, und die Datenbank hat eine Schema-Version (`09-speichermodell.md`). Eine neue Version greift nur von der Übersicht aus, nie bei offenem Report (`12-installation-und-offline.md`). Ein Report mit anderem Katalog als die Instanz zeigt dessen Namen und Version (`08-katalog-als-datei.md`).

**Aus dem Gedächtnis, nicht nachgeschlagen:** IndexedDB baut beim Öffnen mit höherer Versionsnummer in einer einzigen Transaktion um; bricht sie ab, bleibt alles beim alten Stand. Öffnet älterer Code eine Datenbank mit höherer Nummer, scheitert das mit `VersionError`. Offene Verbindungen in anderen Fenstern bekommen vorher das Ereignis `versionchange`, und der Umbau wartet, bis sie schließen. Der Spec schlägt diese drei Punkte nach, bevor er sich auf sie stützt.

### Die Nummern

Es gibt vier Nummern, eine neue kommt nicht dazu:

- die **App-Version** (`49-auslieferung.md`), sichtbar im Fuß der Übersicht, auf „Über“ und im Feedback,
- die **Katalogversion**, sichtbar auf „Über“, im PDF und am Report, wenn sein Katalog von dem der Instanz abweicht,
- die **Formatnummer** in jedem Report und jeder Report-Datei,
- die **Schema-Version** der Datenbank, die IndexedDB ohnehin führt. Sie ist die Nummer der Ablage auf dem Gerät.

Formatnummer und Schema-Version stehen nirgends in der Oberfläche.

### Gespeicherte Reports anheben

- Die neue Version hebt alle gespeicherten Reports bei ihrem ersten Start an, in der einen Umbau-Transaktion der Datenbank. Die Übersicht muss nie alte Formen lesen.
- Jede Formatänderung erhöht deshalb auch die Schema-Version.
- Das Anheben ist eine Kette kleiner Schritte von Formatnummer n auf n+1. Dieselbe Kette hebt importierte Dateien an.
- Standbilder und Videos fasst das Anheben nicht an. Die Ablage der Videos in OPFS, eine Datei je Report unter seiner Kennung, ändert sich nie.
- Verworfen: jeden Report erst beim Öffnen anheben. Die Übersicht müsste dann alle alten Formen anzeigen können.

### Das Anheben scheitert

- Es gilt ganz oder gar nicht. Wirft ein Schritt einen Fehler oder reicht der Speicher für das Umschreiben nicht, bricht die Transaktion ab, und alle Reports bleiben in alter Form.
- Die App endet auf einer Fehlerseite: „Coachreport konnte deine Reports nicht auf die neue Version umstellen. Sie sind unverändert gespeichert.“ Darunter stehen der Knopf „Erneut versuchen“, die App-Version und der Feedback-Knopf, sofern die Instanz einen hat.
- Weil die Datenbank auf dem alten Stand bleibt, kann der Betreiber in diesem Fall zurückrollen, und die alte Version arbeitet sofort weiter.
- Preis: Bis zum Zurückrollen oder zum berichtigten Release kann man auf dem Gerät nichts tun, auch keinen neuen Report anlegen.
- Verworfen: nur den einen kaputten Report zurücklassen und mit dem Rest weiterarbeiten. Das bräuchte eine Übersicht, die alte Formen anzeigt, und einen zweiten Anhebe-Versuch bei jedem Start.

### Zurückrollen

- Eine ältere Version, die auf eine höhere Schema-Version trifft, erkennt das und weigert sich. Sie liest und schreibt nichts. Code zum Herabstufen gibt es nicht.
- Die Weigerungsseite sagt: „Deine Reports stammen aus einer neueren Version von Coachreport und sind unverändert gespeichert. Diese Version kann sie nicht öffnen. Lade neu. Bleibt diese Meldung, versuche es später noch einmal.“ Dazu der Knopf „Neu laden“ und die App-Version.
- Der Wortlaut verspricht bewusst kein Update. Die Seite erscheint praktisch nur nach einem Zurückrollen, und dann liefert „Neu laden“ wieder die alte Version, bis ein berichtigtes Release da ist.
- Für den Betrieb: Nach einem Release mit Formatänderung, das auf Geräten schon angehoben hat, wird nicht zurückgerollt, sondern mit einem neuen Release berichtigt. Das Deploy-Skript warnt beim Zurückrollen über eine Formatänderung hinweg.

### Zwei Fenster, zwei Versionen

- Das alte Fenster weicht sofort, sobald ein anderes Fenster mit der neuen Version die Datenbank umbauen will. Es sichert die letzte Eingabe, schließt seine Datenbankverbindung und zeigt über allem „In einem anderen Fenster läuft eine neuere Version.“ mit dem Knopf „Neu laden“.
- Das geht gefahrlos, weil jede Eingabe schon gespeichert ist.
- Verworfen: Das neue Fenster wartet und bittet, die anderen zu schließen. Das hängt, wenn das alte Fenster im Hintergrund vergessen ist.

### Report-Dateien

- Die App liest alte Report-Dateien unbegrenzt, jede Formatnummer ab 1.
- Im Repo liegt je Formatnummer eine Beispieldatei, die der Test bei jedem Build importiert.
- Eine alte Datei wird erst angehoben und dann einmal gegen die aktuellen Regeln geprüft. Die Prüfregeln alter Formatnummern führt die App nicht mit.
- Jeder Fehler auf diesem Weg, auch einer im Anheben, endet in der Meldung „Das ist keine Report-Datei von Coachreport.“ aus `10-export-und-import.md`, und nichts entsteht. Eine eigene Meldung für ein misslungenes Anheben gibt es nicht.
- **Unbekannte Felder:** Eine Datei mit der Formatnummer der App und einem Feld, das die App nicht kennt, wird abgewiesen. Dazu gilt die Regel: Jede Änderung der Form, auch ein neues freiwilliges Feld, erhöht die Formatnummer. So geht nie still etwas verloren.
- Preis: Eine ältere App liest keine Datei einer neueren, auch wenn nur ein Feld dazukam. Sie sagt dann „Diese Datei stammt aus einer neueren Version. Aktualisiere Coachreport.“

### Katalog

- Ein Report bleibt ohne Ausnahme auf seiner Katalogkopie, auch wenn im Katalog nur ein Tippfehler berichtigt wurde. Die App kann einen Tippfehler nicht von einer inhaltlichen Änderung unterscheiden, und ein neues PDF soll dem alten gleichen.
- Am Report stehen neutral Name und Version seines Katalogs, wie in `08-katalog-als-datei.md` entschieden, ohne „veraltet“ und ohne Knopf.
- „Report auf den aktuellen Katalog heben“ ist eine spätere Idee und steht in der Karte unter „Out of scope“.

### Was die erste Fassung schon enthalten muss

Das Verhalten beim Eintreffen der zweiten Version bestimmt der Code der ersten, er lässt sich nicht nachliefern.

1. Formatnummer 1 in jedem Report und jeder Datei, Schema-Version 1 in der Datenbank.
2. Das Weichen des alten Fensters bei `versionchange` samt seiner Seite.
3. Die Weigerungsseite bei höherer Schema-Version.
4. Die Fehlerseite für ein gescheitertes Anheben.
5. Die Anhebe-Kette mit null Schritten, die Beispieldatei für Formatnummer 1 und der Test, der sie importiert. Dazu ein Test, der das Weichen und die Weigerung mit einer künstlich erhöhten Schema-Version auslöst, weil es vor der zweiten Version keinen echten Fall gibt.
6. Die strenge Prüfung auf unbekannte Felder und die Warnung im Deploy-Skript beim Zurückrollen über eine Formatänderung.

Neue Tickets sind keine entstanden.
