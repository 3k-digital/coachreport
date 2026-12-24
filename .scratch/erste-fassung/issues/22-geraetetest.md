# Wie geht Android mit dem Speicher der App um?

Type: task
Mode: HITL (die Probeseite baut die Session, das Gerät bedient Kilian)
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 59
Part of: ../map.md

**Hinweis:** Die Probeseite unter `prototype/geraetetest/` war Wegwerf-Code und liegt nicht in diesem Repo. Das gilt für alle Tickets, Pläne und Prüfblätter, die sie nennen.

## Question

Einige Research-Befunde sind nur „wahrscheinlich“ oder „nicht belegt“, und Entscheidungen hängen daran. Dieses Ticket baut eine kleine Probeseite (Wegwerf-Code unter `.scratch/erste-fassung/prototype/geraetetest/`) und hält fest, was das Android-Handy wirklich tut. Die iOS-Prüfungen stehen in [Was zeigt das iPhone bei Speicher und Installation?](32-geraetetest-ios.md), weil iPhone und Mac nur für eine Testrunde ausgeliehen werden (entschieden in [Welche Geräte- und Browserversionen trägt die erste Fassung mindestens?](21-mindestfassungen.md)).

Die Probeseite braucht eine HTTPS-Adresse, die das Handy erreicht. Das ist die Testinstanz (siehe unten „Adresse der Probeseite“), ein Tunnel entfällt. Das iOS-Ticket nutzt danach dieselbe Adresse.

### Speicher (aus `02-speichergrenzen.md`)

- Android: `navigator.storage.estimate()` vor und nach dem Speichern eines Videos. Wie weit weicht `usage` von der Dateigröße ab?
- Android: Teilen sich der Chrome-Tab und die daraus installierte App denselben Speicher? Im Tab etwas speichern, installieren, in der App nachsehen, und umgekehrt. Der Befund hält das nur für wahrscheinlich.
- Android: Was liefert `navigator.storage.persist()` im Chrome-Tab vor der Installation und in der installierten App? Laut Befund gewährt Chrome es ohne Nachfrage nach der Installation, belegt nur mit einer undatierten Quelle.

Die Prüfungen zu Dateien stehen in „Was zeigen die Geräte beim Teilen, Speichern und Öffnen von Dateien?“ (`23-geraetetest-dateien.md`). Beide Aufgaben können dieselbe Probeseite nutzen.

Die Antwort hält je Punkt Gerät, Version des Betriebssystems, Browser und Ergebnis fest.

Seit dem 2026-12-15 sperrt dieses Ticket keine Entscheidung mehr. Auf seine Befunde stützt sich als Annahme „Wann und wie fordert die App zur Installation auf, und was gilt offline?“ (`12-installation-und-offline.md`). Weicht ein Befund ab, wird das Ticket wieder aufgemacht.

Zur HTTPS-Adresse: `49-auslieferung.md` legt eine feste Testadresse auf dem eigenen Server fest. Sie ist der vorgesehene Weg für die Probeseite, sobald sie eingerichtet ist.

Prüfpunkt aus `12-installation-und-offline.md` (entschieden am 2026-12-16): Das Ticket lässt den Tab auf Android voll arbeiten, weil es annimmt, dass Chrome-Tab und installierte App denselben Speicher nutzen (zweiter Punkt der Liste oben). Sind sie getrennt, wird das Ticket wieder aufgemacht.

### Prüfpunkte aus „Welches Symbol zeigt Coachreport auf dem Startbildschirm und im Browser-Tab?“ (`34-app-symbol.md`)

Das Ticket hat am 2026-12-16 das Spur-C abgenommen, beurteilt nur am Bildschirm. Die Probeseite bindet dafür das Symbol aus `.scratch/erste-fassung/prototype/app-symbol/symbole/` im Manifest ein (192 und 512 px, dazu das maskierbare mit 512 px). Zu prüfen ist:

- Android: Sitzt das Spur-C nach der Installation vollständig in der Maske des Startbildschirms (Kreis oder abgerundetes Quadrat, je nach Gerät), ohne weißen Rand und ohne angeschnittene Spuren?
- Android: Bleiben die dünnen oberen Enden der beiden Spuren in der Größe des Startbildschirms sichtbar, oder verschwimmt die Doppelspur zu einem Strich?
- Android und PC: Ist das Favicon im Tab von Chrome in 16 px als „C“ lesbar, bei hellem und bei dunklem Browser?

Weicht ein Befund ab, wird `34-app-symbol.md` wieder aufgemacht.

### Adresse der Probeseite (aus `50-vorschau-adressen.md`, entschieden am 2026-12-16)

Die Probeseite liegt auf der Testinstanz, die „Testinstanz einrichten“ (`59-testinstanz-einrichten.md`) bereitstellt. Vor jedem Wechsel zwischen Probeseite und App werden die Websitedaten der Testinstanz auf dem Gerät gelöscht. Danach ist zu prüfen, dass kein Service Worker und kein Speicher der vorigen Seite übrig ist.

### Prüfpunkte aus „Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`)

- Ist die Testinstanz per HTTPS vom Handy im Mobilnetz erreichbar, ohne Passwort und ohne Netzsperre?
- Lassen sich Testinstanz und echte Instanz auf Android nebeneinander installieren, und teilen sie keinen Speicher? Prüfbar erst, wenn es beide gibt.
- Unterscheiden sich beide auf dem Startbildschirm durch Name und Symbol?

Weicht ein Befund ab, wird `50-vorschau-adressen.md` wieder aufgemacht.

### Prüfpunkte aus „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`)

Der Entwurf unter `.scratch/erste-fassung/prototype/handy-oberflaeche/` ist nur im Browser am PC geprüft. Am Android-Handy ist zu prüfen:

- Bei offener Tastatur bleiben Video und Eingabefeld zugleich sichtbar.
- Die Zeitleiste lässt sich mit dem Finger ziehen, ohne dass die Seite rollt oder der Browser eine Wischgeste auslöst.
- Die Videoleiste passt bei 320 px Breite in eine Zeile.

Weicht ein Befund ab, wird `18-handy-oberflaeche.md` wieder aufgemacht.

### Prüfpunkte aus „Wie sieht das Symbol der Testinstanz aus?“ (`60-symbol-testinstanz.md`)

- Fällt das Symbol der Testinstanz (Spur-C auf Tinte) auf dem Startbildschirm neben dem echten als das andere auf, unter der Maske des Launchers und auch vor dunklem Hintergrundbild?
- Unterscheidet sich das Favicon im Tab vom echten, auch im dunklen Schema des Browsers?

Weicht ein Befund ab, wird `60-symbol-testinstanz.md` wieder aufgemacht.

## Comments

**2026-12-16, Befunde am Android-Handy.** Gerät: Samsung Galaxy S21 FE (SM-G990B), Android 16, Chrome 158.0.8127.107. Die Probeseite lief auf der Testinstanz, die Session hat sie über USB ferngesteuert und ausgelesen (DevTools-Protokoll per adb). Das Ticket bleibt beansprucht, weil die Prüfpunkte unten unter „Offen“ noch fehlen.

### Speicher

- **`estimate()` und Dateigröße:** Nach 500 MB in OPFS stieg `usage` um genau 500,0 MB, die Aufschlüsselung führt sie unter `fileSystem`. Nach dem Überschreiben mit 4,4 MB fiel `usage` sofort entsprechend. Für den eigenen Verbrauch ist der Wert also genau.
- **`quota` taugt nicht als freier Platz:** Chrome meldet immer `usage` plus 10 240 MB (10 240,5 MB bei 0,5 MB Verbrauch, 10 740,5 MB bei 500,5 MB), bei 25 GB freiem Gerätespeicher. Der Wert wandert mit dem Verbrauch und sagt nichts über die echte Grenze. Das bestätigt `02-speichergrenzen.md` („`estimate()` taugt nur für den eigenen Verbrauch“).
- **Tab und installierte App teilen den Speicher:** ja, in beide Richtungen und für alle vier Ablagen (IndexedDB, `localStorage`, OPFS, Cache Storage). Eine im Tab gesetzte Marke und das im Tab gespeicherte Video waren in der installierten App da, eine in der App gesetzte Marke im Tab. `estimate()` zeigt in beiden dieselben Werte. Die Annahme aus `12-installation-und-offline.md` hält.
- **`persist()`:** Im Chrome-Tab vor der Installation lieferte `persisted()` zuerst `false`, `persist()` dann sofort `true`, ohne Nachfrage. Die Adresse war zu dem Zeitpunkt wenige Minuten alt und nicht installiert. Das weicht vom Research-Befund ab, nach dem Chrome erst nach der Installation gewährt. In der installierten App stand `persisted()` danach auf `true`, weil der Speicher derselbe ist. Ob Chrome ohne den Aufruf im Tab nach der Installation von selbst gewährt, ist damit nicht geprüft. Für `09-speichermodell.md` („`persist()` läuft still“) ändert sich nichts.

### Installation und Symbol (Prüfpunkte aus `34-app-symbol.md`)

- Chrome bot die Installation an (`beforeinstallprompt`), zeigte den Dialog „App installieren“ mit Symbol, Name und Adresse und legte die App als WebAPK auf den Startbildschirm. Die App startet eigenständig, `display-mode` ist `standalone`.
- Das Spur-C sitzt vollständig in der Maske des Launchers (abgerundetes Quadrat), ohne weißen Rand und ohne angeschnittene Spuren.
- Die dünnen oberen Enden beider Spuren bleiben in der Größe des Startbildschirms sichtbar, die Doppelspur ist als zwei Linien zu erkennen. Beurteilt am Bildschirmfoto in Gerätepixeln, nicht mit dem Auge am Gerät.
- Beobachtung: Der Launcher dieses Geräts zeigt unter den Symbolen keinen Namen. Dort unterscheidet allein das Symbol, was die Entscheidung für eine eigene Variante der Testinstanz stützt (`60-symbol-testinstanz.md`).

### Prüfpunkte aus `50-vorschau-adressen.md`

- Die Testinstanz ist per HTTPS vom Handy im Mobilnetz erreichbar, ohne Passwort und ohne Netzsperre (Nachweis in `59-testinstanz-einrichten.md`).

### Offen

- Favicon im Tab von Chrome in 16 px, hell und dunkel, an Android und PC.
- Testinstanz und echte Instanz nebeneinander, Unterschied durch Name und Symbol: erst prüfbar, wenn es beide gibt und die Variante „Tinte“ eingebaut ist. Dasselbe gilt für die Prüfpunkte aus `60-symbol-testinstanz.md`.
- Prüfpunkte aus `18-handy-oberflaeche.md` (Tastatur, Zeitleiste mit dem Finger, 320 px Breite): brauchen den Entwurf auf dem Handy und eine Hand am Gerät.
- Websitedaten der Testinstanz löschen und prüfen, dass nichts übrig bleibt: steht vor dem Wechsel von der Probeseite zur App an.

Auf dem Handy bleiben die installierte Probeseite „Coachreport Gerätetest“, ein Testvideo von 4,4 MB und zwei Marken zurück. Sie dienen den Tickets 23 und 26.

### Prüfpunkte aus „Was zeigt die App, wenn das Handy quer gehalten wird?“ (`51-handy-quer-gehalten.md`)

- Wie hoch ist die Fensterfläche bei quer gehaltenem Handy, im Tab und in der installierten App? Bleibt sie unter 500 px?
- Meldet das Handy `pointer: coarse` und im Querformat die Ausrichtung des Bildschirms als quer?
- Ändert eine offene Tastatur im Hochformat die gemeldete Ausrichtung?

Weicht ein Befund ab, wird `51-handy-quer-gehalten.md` wieder aufgemacht.

### Prüfpunkte aus „Bekommt die Testinstanz eigene Farben im Manifest?“ (`61-manifestfarben-testinstanz.md`)

- Färbt Android Statusleiste und Startbild der installierten App nach `theme_color` und `background_color`, und sind die Symbole der Statusleiste auf Weiß lesbar?

Weicht ein Befund ab, wird `61-manifestfarben-testinstanz.md` wieder aufgemacht.

**2026-12-16, Befunde am Windows-PC (Speicher und Service Worker).** Windows 11, Chrome 158.0.8127.108 und Edge 159.0.4402.55, je mit sichtbarem Fenster und frischem Profil, gesteuert über Playwright. Abläufe unter `../prototype/geraetetest/ergebnisse/chrome-sichtbar-ablauf.txt` und `msedge-sichtbar-ablauf.txt`. Beide Browser verhielten sich gleich. Dieses Ticket fragt nach Android, die Punkte stehen hier, weil sie dieselben Annahmen aus `09-speichermodell.md` und `12-installation-und-offline.md` betreffen.

- **`estimate()`:** `usage` folgt dem Geschriebenen genau (100,0 MB nach 100 MB in OPFS). `quota` ist wie am Handy Verbrauch plus 10 240 MB und damit unbrauchbar.
- **`persist()`:** im frischen Profil im Tab `false`, ohne Nachfrage. Am Handy war es `true`. Am PC erscheint der leise Hinweis aus `09-speichermodell.md` also zunächst, bis der Browser die Seite nach eigener Heuristik hochstuft oder sie installiert ist. Ob die Installation es auf `true` setzt, ist nicht geprüft.
- **Service Worker:** aktiv ab dem ersten Laden, steuert die Seite nach dem Neuladen, 11 Einträge im Vorrat. Neuladen ohne Netz lädt die Seite.
- **Installieren:** `navigator.install` ist in beiden vorhanden. `beforeinstallprompt` kam im Lauf nicht an (frisches Profil, `localhost`). `navigator.install()` endete in Chrome mit `AbortError`, in Edge blieb der Dialog ohne Antwort offen. Das ist ein Befund des gesteuerten Laufs, kein Befund über den Dialog selbst.

Nicht geprüft am PC: Installation von Hand, geteilter Speicher von Tab und installierter App, Favicon in 16 px.

2026-12-20: Runde A, Windows, Nachtrag (Prüfblatt-Zeile Installation): Edge 159, von Hand. Geprüft wurde die App, die die Testinstanz inzwischen ausliefert, nicht die Probeseite. Der Knopf „Installieren“ der App tat nichts; Ursache und Fix in `97-installieren-knopf-ohne-wirkung.md` (Manifest ohne `id`, `navigator.install()` lehnt mit `DataError` ab, behoben in `58ca656`, danach öffnet der Knopf den Dialog in Edge und Chrome). Über „App installieren“ im Edge-Menü ging die Installation: eigenes Fenster, Windows bot Startmenü-Eintrag und Anheften an. Edge legt die App als MSIX-Paket an, nicht als Verknüpfung wie Chrome. Beleg: `runde-a/pruefblatt-windows.md`.

## Answer

Abgeschlossen am 2026-12-17 mit Runde A (Plan, Task 2). Kilian hat am 2026-12-17 alle Abweichungen aus Runde A als bekannte Grenze eingeordnet, keine ist aufhaltend (Spec 17.4).

Auf Android und Windows hält das Speichermodell. `estimate()` folgt dem eigenen Verbrauch genau, `quota` taugt nicht als freier Platz. Tab und installierte App teilen auf Android den Speicher, der Service Worker hält die Seite offline vor. `persist()` gewährt Chrome auf Android ohne Nachfrage, am PC im frischen Profil zunächst nicht; der leise Hinweis aus `09-speichermodell.md` bleibt. Keine Annahme aus Spec 19.2 ist gekippt.

Die Punkte unter „Offen“ und die in Runde A übersprungenen Zeilen (Favicon am Handy, Querformat, Installation am PC, voller Speicher an echter Grenze, beide Instanzen nebeneinander) stehen in `runde-a/fuer-das-dauerhafte-pruefblatt.md` und werden in Runde B geprüft. Beleg: `runde-a/pruefblatt-android.md`, `runde-a/pruefblatt-windows.md`.
