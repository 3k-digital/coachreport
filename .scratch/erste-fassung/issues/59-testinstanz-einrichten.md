# Testinstanz einrichten

Type: task
Mode: HITL (die Session bereitet vor, Arbeiten am Server nur mit Kilians Go)
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 50
Part of: ../map.md

## Question

„Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`) legt fest, dass die Probeseite der Gerätetests auf der Testinstanz liegt, solange es die App noch nicht gibt. Die Gerätetests laufen vor der Umsetzung. Deshalb muss die Testinstanz früher stehen als die Instanz unter `coachreport.3k-digital.de`, deren Inbetriebnahme erst nach dem Spec folgt.

Zu tun:

- Container, Proxy-Eintrag und DNS-Eintrag für die Adresse der Testinstanz anlegen, nach dem Muster der statischen 3K-Seite aus `49-auslieferung.md` (Release-Ordner mit `current`, kein Zugriffsprotokoll).
- Der Server sendet für die Testinstanz den Header `X-Robots-Tag: noindex`.
- Ein vorläufiger Weg, die Probeseite unter `.scratch/erste-fassung/prototype/geraetetest/` als Release auf die Testinstanz zu laden, solange das Deploy-Skript der App nicht existiert. Er darf Wegwerf-Code sein, später übernimmt das Deploy-Skript mit seinem Schalter für die Testinstanz.
- Die Probeseite trägt bis zur App ein Impressum mit den Angaben des Betreibers und `noindex` als Meta-Tag, weil die Adresse öffentlich erreichbar ist.
- Nachweis: Die Adresse ist per HTTPS vom Handy im Mobilnetz erreichbar, ein Service Worker lässt sich registrieren, der Header `X-Robots-Tag` kommt an.

Servernamen und Zugangsdaten gehören nicht in dieses Ticket, das Repo wird öffentlich.

Die Gerätetests 22, 23, 26, 32 und 47 brauchen diese Adresse.

## Comments

**2026-12-16, Vorbereitung ohne Arbeiten am Server:**

- Die Probeseite trägt im Fuß Verweise auf Impressum und Datenschutz der Seite von 3K statt einer eigenen Impressumsseite. So stehen die Angaben des Betreibers nicht im Repo, und es gibt sie nur an einer Stelle. Das Meta-Tag `noindex` war schon vorhanden. Kilian bestätigt oder verlangt eine eigene Seite.
- `prototype/geraetetest/hochladen.sh` ist der vorläufige Weg: Es baut das Release aus dem Stand `HEAD`, jsPDF und den Testvideos und lädt es nach dem Muster aus `49-auslieferung.md` (Release-Ordner, `current`, drei Releases bleiben). Ziel und Zugang kommen aus einer nicht eingecheckten Datei. Der Trockenlauf ergibt 21 Dateien, rund 23 MB.
- `prototype/geraetetest/pruef-live.sh` prüft den Nachweis von außen, soweit er ohne Gerät geht.
- Die Vorlage für Container und Proxy-Eintrag (mit `X-Robots-Tag: noindex`, ohne Zugriffsprotokoll) liegt uncommittet im privaten Repo der Server-Konfiguration.
- Als Adresse ist `test.coachreport.3k-digital.de` angenommen, das Beispiel aus `50-vorschau-adressen.md`.

Offen, jeweils mit Kilians Go: Adresse bestätigen, DNS-Eintrag, Container starten, Proxy-Eintrag einspielen, erstes Release laden, `pruef-live.sh` und der Blick vom Handy im Mobilnetz.

**2026-12-16, Kilian:** Die Adresse `test.coachreport.3k-digital.de` gilt. Impressum und Datenschutz per Verweis auf die Seite von 3K sind in Ordnung.

**2026-12-16, erster Teil eingerichtet:** Der DNS-Eintrag für `test.coachreport.3k-digital.de` steht und löst öffentlich auf. Der Container der Testinstanz läuft, das erste Release der Probeseite (21 Dateien) ist per `hochladen.sh` geladen. Von innen geprüft: Startseite, Service Worker, Manifest und Videoliste antworten mit 200 und den richtigen Typen, `X-Robots-Tag: noindex` und `Cache-Control: no-cache` kommen an, ein Teilabruf eines Videos liefert 206. Offen: der Proxy-Eintrag samt Zertifikat, danach `pruef-live.sh` von außen und der Blick vom Handy im Mobilnetz.

**2026-12-16, Proxy-Eintrag eingespielt:** `https://test.coachreport.3k-digital.de/` antwortet. `pruef-live.sh` meldet „OK“: Antwort per HTTPS mit gültigem Zertifikat, `X-Robots-Tag: noindex`, Meta-Tag, Typen von Service Worker und Manifest, Teilabruf eines Videos mit 206, Umleitung von HTTP. In Chrome am PC registriert sich der Service Worker, wird aktiv, steuert die Seite und hält elf Dateien vor. Der Proxy wurde ohne Unterbrechung neu geladen, die übrigen Seiten antworten weiter.

Offen für den Nachweis: der Blick vom Handy im Mobilnetz (Seite öffnet, Karte „Service Worker und Offline-Vorrat“ zeigt die Registrierung). Danach wird das Ticket gelöst.

## Answer

Eingerichtet am 2026-12-16. Die Testinstanz läuft unter `https://test.coachreport.3k-digital.de/` und zeigt bis zur App die Probeseite der Gerätetests.

- **Adresse:** `test.coachreport.3k-digital.de`, von Kilian bestätigt. Der DNS-Eintrag zeigt auf den Server von 3K.
- **Server:** eigener kleiner Container für die Dateien hinter dem Haupt-Proxy, nach dem Muster aus `49-auslieferung.md`: Release-Ordner mit `current`, die letzten drei Releases bleiben, kein Zugriffsprotokoll. Die Vorlage liegt im privaten Repo der Server-Konfiguration.
- **Kopfzeilen:** `X-Robots-Tag: noindex` auf jeder Antwort, `Cache-Control: no-cache` für alles außer Dateien mit Prüfsumme im Namen unter `/_app/immutable/`, die dauerhaft zwischengespeichert werden dürfen. Das deckt die Regel aus `49-auslieferung.md` für die spätere App schon ab.
- **Vorläufiger Weg für die Probeseite:** `prototype/geraetetest/hochladen.sh` baut das Release aus dem Stand `HEAD`, jsPDF und den Testvideos und lädt es hoch. Ziel und Zugang stehen in einer nicht eingecheckten Datei. Das Deploy-Skript der App löst das Skript später ab.
- **Impressum:** Die Probeseite verweist im Fuß auf Impressum und Datenschutz der Seite von 3K, statt eigene Seiten zu tragen. So stehen die Angaben des Betreibers nicht im Repo. Das Meta-Tag `noindex` trägt sie ebenfalls.

### Nachweis

- Von außen (`prototype/geraetetest/pruef-live.sh`, Ergebnis „OK“): Antwort per HTTPS mit gültigem Zertifikat, `X-Robots-Tag: noindex`, Meta-Tag, Typen von Service Worker und Manifest, Teilabruf eines Videos mit 206, Umleitung von HTTP auf HTTPS.
- Am Handy (Samsung Galaxy S21 FE, Chrome 158, über USB ausgelesen), mit ausgeschaltetem WLAN im Mobilnetz: Der Browser meldet die Verbindung als `cellular`. Die Seite lädt neu mit Status 200, ein frischer Abruf der Videoliste liefert 200 mit `X-Robots-Tag: noindex`, ein Teilabruf eines Videos 206. Der Service Worker ist registriert und aktiv, steuert die Seite und hält 11 Dateien vor.
- In Chrome am PC registriert sich der Service Worker ebenso.

Nicht geprüft: iPhone und die Installation als Web-App. Beides gehört in die Gerätetests.

### Folgen für andere Tickets

- Die Gerätetests 22, 23, 26 und 47 sind nicht mehr gesperrt, `32-geraetetest-ios.md` wartet nur noch auf das iPhone.
- Für den Umsetzungsplan: Das Deploy-Skript der App übernimmt Ziel und Ablauf von `hochladen.sh`. Die echte Instanz braucht denselben Aufbau noch einmal (Container, Proxy-Eintrag, DNS), ohne `X-Robots-Tag`.
