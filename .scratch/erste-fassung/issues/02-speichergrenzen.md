# Wie viel Speicher bekommt die App, und wann verliert sie ihn?

Type: research
Mode: AFK
Status: resolved
Assignee: Research-Subagent (2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Coachreport hält Videos (je Fahrt etwa 50 bis 500 MB) und Standbilder nur auf dem Gerät. Was gilt dafür in iOS Safari, Chrome auf iOS, der zum Home-Bildschirm hinzugefügten Web-App auf iOS, Chrome auf Android und Chrome oder Edge am PC?

- Wie groß ist das Kontingent je Adresse, und wie verhält sich der Browser beim Überschreiten (Fehler, Nachfrage, stilles Scheitern)?
- Wann löscht der Browser die Daten von selbst: Safaris Frist für Seiten ohne Nutzung, Verdrängung bei knappem Gerätespeicher, privater Modus? Was ändert `navigator.storage.persist()`, und wo wird es gewährt?
- Teilen sich auf iOS der Safari-Tab und die installierte Web-App denselben Speicher? Was gilt, wenn die App aus Chrome auf iOS installiert wurde?
- IndexedDB mit Blob gegen das Origin Private File System für große Videodateien: Unterstützung, Grenzen, bekannte Fehler, vor allem in WebKit.
- Wie verlässlich ist `navigator.storage.estimate()` für eine Anzeige des belegten Speichers je Browser?

Jede Aussage mit Quelle und Stand (Browser- und iOS-Version, Datum). Erstquellen: WebKit-Blog, MDN, web.dev und Chrome-Doku, die Storage-Spezifikation.

## Answer

Befunde mit Quellen und Sicherheit je Aussage: [research/02-speichergrenzen.md](../research/02-speichergrenzen.md)

- Auf iOS haben Safari-Tab und Home-Bildschirm-Web-App getrennten Speicher (WebKit: „isolierte Einheiten ohne geteilten Zustand“). Ab iOS 17.2 wandern beim Hinzufügen nur die Cookies einmalig mit, auch aus anderen Browsern; IndexedDB, Cache und OPFS nicht. Ein im Tab angelegter Report fehlt also in der installierten App.
- Eine aus Chrome auf iOS installierte Web-App ist nach den Quellen ebenfalls eine eigenständige System-Web-App mit eigenem Speicher, getrennt von Chrome und Safari (wahrscheinlich, nicht ausdrücklich belegt).
- Kontingent: Safari ab 17 und installierte Web-Apps bis etwa 60 % der Gerätekapazität je Adresse, Chrome und Edge ebenfalls 60 %. Beim Überschreiten kommt `QuotaExceededError`, ohne Nachfrage.
- Safaris Sieben-Tage-Regel löscht im Tab allen skriptgeschriebenen Speicher nach sieben Nutzungstagen ohne Interaktion; Home-Bildschirm-Web-Apps sind ausgenommen. Für den Chrome-Tab auf iOS wahrscheinlich ebenso.
- `persist()`: Chrome gewährt ohne Nachfrage nach Engagement, Installation, Lesezeichen oder Benachrichtigungsrecht; Safari nach undokumentierter Heuristik, die die Home-Bildschirm-Web-App begünstigt.
- IndexedDB-Blobs laufen überall, der WebKit-Fehler „Error preparing Blob/File“ wird aber bis iOS 26.5.2 gemeldet. OPFS-`createWritable()` gibt es in Safari erst ab 26, mit Berichten Dritter über doppelte Belegung; `createSyncAccessHandle()` im Worker ab Safari 15.2.
- `estimate()`: `quota` ist in Chrome ab 133 ein Kunstwert (`usage + 10 GiB`), in Safari variabel; `usage` taugt nur als Näherung.

Folgetickets aus den Befunden:

- [Welche Geräte- und Browser-Fassungen trägt die erste Fassung mindestens?](21-mindestfassungen.md)
- [Wie geht Android mit dem Speicher der App um?](22-geraetetest.md) und [Was zeigt das iPhone bei Speicher und Installation?](32-geraetetest-ios.md)
- Die Frage, was mit Reports im Tab bei der Installation geschieht, steht jetzt in [Wann und wie fordert die App zur Installation auf, und was gilt offline?](12-installation-und-offline.md).
