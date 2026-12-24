# Wie speichert die App mehrere Reports mit je eigenem Video?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: 02, 08, 21 (Sperre durch 22 und 32 von Kilian am 2026-12-15 aufgehoben, Gerätebefunde gehen als Annahmen ein)
Part of: ../map.md

## Question

Der übernommene Code kennt genau einen Report je Gerät: Texte und Ampelwerte in `localStorage`, Video und Standbilder unter festen Schlüsseln in IndexedDB. Die erste Fassung braucht mehrere Reports mit Übersicht, je Report ein eigenes Video und eine Anzeige des belegten Speichers.

- Was ist ein Report im Speicher: welche Felder, welche Kennung, welche Zeitstempel (angelegt, geändert)? Was davon zeigt die Übersicht?
- Wo liegt was: alles in IndexedDB, oder Texte weiter getrennt von Video und Standbildern? Blob in IndexedDB oder Origin Private File System für das Video?
- Speicher voll: Was passiert, wenn das Video nicht mehr passt, und was, wenn nur ein Standbild nicht mehr passt? Welche Meldung, welcher Ausweg (Video eines alten Reports entfernen)?
- Fragt die App nach dauerhaftem Speicher (`navigator.storage.persist()`), und wann?
- Löschen: Report ganz löschen, nur das Video entfernen. Was bleibt vom Report ohne Video nutzbar (Standbilder, PDF)?
- Speicheranzeige: je Report, gesamt oder beides? Was, wenn der Browser keine verlässliche Zahl liefert?
- Disziplin je Report ohne Rückfall auf den Video-Check: Was ist vorbelegt? Die Fahraufgabe ist mit der zuletzt genutzten vorbelegt: Wo liegt dieser Wert?
- Bleiben die Grenzen (2 Standbilder je Merkmal, 3 Fehler, 6 Korrekturmaßnahmen, 960 px)?
- Trägt der Speicher eine Versionsnummer, damit spätere Versionen der App alte Reports lesen können?
- Mehrere Tabs oder Fenster derselben App am PC: Muss das Modell damit umgehen?

## Answer

Entschieden mit Kilian am 2026-12-15. Die Gerätetests „Wie geht Android mit dem Speicher der App um?“ (`22-geraetetest.md`) und „Was zeigt das iPhone bei Speicher und Installation?“ (`32-geraetetest-ios.md`) lagen noch nicht vor. Kilian hat ihre Sperre aufgehoben. Was sie prüfen sollten, geht hier als Annahme ein und wird in „Trägt OPFS das Video auf allen Geräten?“ (`47-opfs-video-pruefen.md`) nachgeprüft.

**Ausgangslage, nachgeschlagen:** Die Workshop-App hält Texte und Ampelwerte als ein JSON in `localStorage`, Video und Standbilder in einem IndexedDB-Speicher unter den festen Schlüsseln `video` und `bilder`. Standbilder sind JPEG als Data-URL. Schreibfehler kommen nur als `false` zurück. Laut den Befunden zu Speichergrenzen (`02-speichergrenzen.md`) hat Blob in IndexedDB in WebKit eine Fehlergeschichte bis iOS 26, `quota` aus `estimate()` ist in Chrome ein Kunstwert, und ein voller Speicher meldet sich mit `QuotaExceededError` ohne Nachfrage. Die Mindestversion Chrome 109 aus „Welche Geräte- und Browserversionen trägt die erste Fassung mindestens?“ (`21-mindestfassungen.md`) ist die, ab der Chrome auf Android OPFS kann.

### Wo liegt was

- **Video:** eine Datei je Report im Origin Private File System (OPFS), geschrieben über `createSyncAccessHandle()` in einem Worker, auf allen Browsern derselbe Weg. Abgespielt wird über `getFile()`, also aus der Datei auf dem Datenträger, ohne das Video im Arbeitsspeicher zusammenzusetzen. Nicht über `createWritable()`, das Safari erst ab 26 kann.
- **Alles andere** in einer IndexedDB:
  - ein Datensatz je Report mit allen Eingaben und der Katalogkopie,
  - die Standbilder als JPEG-Blob, ein Datensatz je Bild mit Verweis auf seinen Report,
  - ein kleiner Speicher für Geräteeinstellungen (zuletzt genutzte Disziplin und Fahraufgabe).
- `localStorage` entfällt.
- Verworfen: das Video gestückelt als ArrayBuffer in IndexedDB. Das meidet zwar den WebKit-Blob-Fehler, aber zum Abspielen müsste ein Video von 500 MB im Arbeitsspeicher zusammengesetzt werden.

### Der Report im Speicher

Felder:

- Kennung (zufällige UUID), angelegt, geändert
- Fahrer\*in, Coach, Datum (das Datum der Fahrt, frei änderbar, nicht dasselbe wie „angelegt“), Disziplin, Fahraufgabe, Gesamtbild
- Auswahl, Bewertungen mit Ampel und Hinweis, Rangfolge, Korrekturmaßnahmen
- Katalogkopie (siehe „Welche Form hat der Katalog als austauschbare Datei?“, `08-katalog-als-datei.md`)
- letzte Videoposition
- falls vorhanden die Angaben zum Video: Dateiname, Größe, Dauer
- eine Formatnummer, die auch die Report-Datei verwendet

Die **Übersicht** zeigt je Report Fahrer\*in, Datum, Disziplin, Fahraufgabe, ob ein Video dabei ist, und den belegten Speicher. Sortiert ist sie nach „geändert“, neueste oben. Die Gestaltung bleibt bei „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`).

**Gespeichert** wird jede Änderung sofort, ohne Knopf. Freitexte werden kurz nach der letzten Taste und beim Verlassen des Feldes gesichert. „Geändert“ steigt nur bei echten Eingaben, nicht beim Abspielen oder durch die Videoposition.

**Vorbelegung:** Disziplin und Fahraufgabe übernehmen beim Anlegen den zuletzt genutzten Wert. Beim allerersten Report muss man die Disziplin wählen, die Fahraufgabe bleibt leer. Hat der Katalog nur eine Disziplin, entfällt die Wahl.

**Grenzen** bleiben: 2 Standbilder je Merkmal, 3 Fehler, 6 Korrekturmaßnahmen, 960 px an der langen Kante. Als JPEG-Blob statt Data-URL belegen Standbilder rund ein Viertel weniger Platz.

### Video laden

Das Video spielt sofort aus der gewählten Datei. Die Kopie nach OPFS läuft im Hintergrund mit Fortschrittsanzeige, Bewerten und Standbilder gehen währenddessen schon. Scheitert die Kopie, bleibt das Video nur für diese Sitzung, mit der Meldung wie bei vollem Speicher. Wird die App während der Kopie geschlossen, löscht sie die halbe Datei beim nächsten Start, und der Report steht ohne Video da.

### Speicher voll

Die App prüft vorher nichts, weil die Zahlen des Browsers nicht taugen. Sie versucht es und fängt den Fehler ab:

- **Video passt nicht:** Die angefangene Datei wird gelöscht, der Report bleibt ohne Video. Die Meldung nennt die Größe des Videos und bietet an, Videos älterer Reports zu entfernen, mit einer Liste nach Größe.
- **Standbild passt nicht:** Es wird nicht übernommen. Die Meldung nennt denselben Ausweg.
- **Eingaben lassen sich nicht speichern:** Ein bleibender Hinweis sagt, dass Änderungen verloren gehen, bis wieder Platz ist.

Still scheitern darf nichts.

### Dauerhafter Speicher

Die App ruft `navigator.storage.persist()` still beim Anlegen des ersten Reports auf und danach bei jedem Start, solange die Antwort „nein“ ist. Chrome fragt den Nutzer nicht, Safari entscheidet nach eigener Heuristik. Bleibt es bei „nein“, zeigt die Übersicht einen leisen Hinweis: Der Browser kann Reports bei Platzmangel löschen, die Installation schützt sie. Der Hinweis verweist auf den Installationshinweis aus „Wann und wie fordert die App zur Installation auf, und was gilt offline?“ (`12-installation-und-offline.md`).

### Löschen

Beide Wege fragen nach, einen Papierkorb gibt es nicht.

- **Video entfernen:** Alles andere bleibt, auch Standbilder und PDF. Neue Standbilder gehen erst wieder mit Video. Ein Video lässt sich jederzeit neu laden. Weicht seine Dauer von der gespeicherten ab, warnt die App, dass die Standbilder aus einem anderen Video stammen könnten.
- **Report löschen:** entfernt Report, Standbilder und Video.

### Speicheranzeige

Je Report und gesamt, beides aus den eigenen Byte-Zahlen: Größe des Videos plus Summe der Standbilder plus Report. Freien Platz zeigt die App nicht, `estimate()` wird dafür nicht genutzt.

### Versionen

Die Datenbank trägt eine Schema-Version, über die eine neue App-Version alte Daten beim Öffnen umbaut. Jeder Report trägt eine Formatnummer. Wie alte Reports bei einem Update umgebaut werden, bleibt in der Fog „Neue Versionen der App auf Geräten mit gespeicherten Reports“.

### Mehrere Fenster

Ein Report lässt sich nur in einem Fenster zugleich bearbeiten. Das regelt die Web Locks API (ab Safari 15.4, Chrome 69). Ein zweites Fenster zeigt den Report nur zum Lesen, mit dem Hinweis „in einem anderen Fenster geöffnet“. Die Übersicht aktualisiert sich fensterübergreifend über `BroadcastChannel`. Ohne Web Locks fällt der Schutz weg, dann gilt die letzte Speicherung.

### Harte Startvoraussetzungen

Diese Liste ist der Auftrag aus Ticket 21.

- **Hart:** Die IndexedDB lässt sich öffnen und beschreiben, das prüft eine Probe beim Start. OPFS lässt sich über `createSyncAccessHandle()` in einem Worker beschreiben.
- Fehlt eines davon, erscheint die Hinweisseite. Sie nennt den privaten Modus als häufigste Ursache, und die App endet dort. Einen abgespeckten Betrieb ohne Video gibt es nicht.
- **Weich:** `persist()`, Web Locks und `BroadcastChannel`. Fehlt eines, entfällt nur die jeweilige Hilfe.

### Annahmen bis zu den Gerätetests

Ungeprüft sind:

- Abspielen und Springen eines Videos aus einer OPFS-Datei auf dem iPhone,
- das Schreiben von 500 MB über `createSyncAccessHandle()` auf iOS 17 bis 26,
- das Verhalten von `persist()` je Umfeld,
- der getrennte Speicher von Chrome-Tab und installierter App auf Android.

Kippt der OPFS-Weg auf dem iPhone, muss dieses Ticket wieder aufgemacht werden.
