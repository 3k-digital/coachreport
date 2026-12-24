# Wie verlässt das PDF die App?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Sperre aufgehoben: 23 (Kilian, 2026-12-15). Die Gerätebefunde gehen als Annahmen ein, ein abweichender Befund macht das Ticket wieder auf.
Part of: ../map.md

## Question

Das PDF ist das Ergebnis, das Lehrer\*innen weitergeben. Aufgetaucht in „Wie kommt eine Report-Datei aus der App heraus und wieder hinein?“ (`03-dateien-teilen-und-laden.md`): In der installierten Web-App auf iOS endet ein Download nach einem offenen WebKit-Fehler in einer Sackgasse, und Teilen verlangt, dass die Datei binnen fünf Sekunden nach dem Tipp übergeben wird.

- Welcher Weg gilt je Umfeld: Teilen in der installierten Web-App auf iOS, Speichern auf Android und am PC, oder überall beides zur Wahl?
- Woran entscheidet die App den Weg, wenn `canShare` in Chrome nichts über den Dateityp sagt?
- Wird das PDF vorab erzeugt (beim Öffnen der Seite, nach jeder Änderung), damit Teilen in die Frist passt, oder erst auf Tipp mit einem zweiten Tipp zum Teilen?
- Gibt es eine Vorschau des PDF in der App, und wie kommt man aus ihr zurück?
- Was sieht man, wenn der Weg scheitert (Teilen abgebrochen, Frist verpasst, Speicher voll)?
- Wie heißt die Datei?

Die Report-Datei folgt in „Wie sieht die Report-Datei aus, und was passiert beim Import?“ (`10-export-und-import.md`) demselben Muster und baut auf dieser Entscheidung auf.

## Answer

Entschieden im Grilling mit Kilian am 2026-12-15. Der Gerätetest „Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?“ (`23-geraetetest-dateien.md`) lag nicht vor, seine Befunde gehen als Annahmen ein.

**Ausgangslage, nachgeschlagen:** Die Workshop-App erzeugt das PDF auf Tipp, teilt es, wenn `canShare` ja sagt, und speichert es sonst als Download. Laut `03-dateien-teilen-und-laden.md` lässt sich ein PDF in allen Zielbrowsern teilen, Speichern scheitert in der installierten Web-App auf iOS. Das Muster-PDF aus `20-pdf-optik.md` entsteht am PC in 20 bis 50 ms.

- **Weg:** Am Handy (iPhone und Android) teilt die App das PDF. Am PC speichert sie es als Download.
- **Maßstab:** Den Weg bestimmen die Art des Geräts und ob der Browser das Teilen von Dateien kennt. Fehlt Teilen am Handy, speichert die App. `canShare` allein entscheidet nicht, weil Chrome dort für jede Datei ja sagt.
- **Zeitpunkt:** Das PDF entsteht auf Tipp. Dauert es am Handy länger als die Frist der Nutzergeste, zeigt die App „PDF ist fertig“ mit einem zweiten Tipp zum Teilen. Vorab im Hintergrund wird nichts erzeugt.
- **Vorschau:** keine in der App. Der letzte Schritt des Reports zeigt, was im PDF stehen wird.
- **Scheitern:** Ein abgebrochenes Teilen-Menü ist kein Fehler und bleibt ohne Meldung. Scheitert das Teilen aus anderem Grund, bietet die App Speichern als Ausweg an, mit einer Meldung in einem Satz. Scheitert das Erzeugen, bleibt der Report unberührt, und die Meldung sagt das.
- **Dateiname:** wie in `20-pdf-optik.md` festgelegt.

### Annahmen für den Gerätetest

Weicht ein Befund ab, wird dieses Ticket wieder aufgemacht.

- Teilen eines PDF geht in der installierten Web-App auf iOS, und die App kehrt danach normal zurück.
- Das PDF entsteht am Handy in unter fünf Sekunden.
- Speichern als Download geht in Chrome und Edge am PC ohne Warnung.

Die Report-Datei folgt in `10-export-und-import.md` demselben Muster. Neue Tickets sind keine entstanden.
