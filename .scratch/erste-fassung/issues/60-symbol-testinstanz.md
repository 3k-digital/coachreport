# Wie sieht das Symbol der Testinstanz aus?

Type: prototype
Status: resolved
Assignee: Subagent, Abnahme Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

„Was gilt für die Testadresse der App?“ (`50-vorschau-adressen.md`) verlangt für die Testinstanz eine eigene Variante des Symbols. Auf dem Home-Bildschirm soll man sie ohne Lesen des Namens vom echten Symbol unterscheiden, weil iOS den Namen kürzt. „Welches Symbol zeigt Coachreport auf dem Startbildschirm und im Browser-Tab?“ (`34-app-symbol.md`) hat das Spur-C in Weiß auf Kupfer abgenommen, eine Variante für die Testinstanz gibt es noch nicht.

- Worin unterscheidet sich die Variante: Farbe des Grunds, ein Zusatz im Symbol, beides? Kupfer steht für die Marke, die Ampelfarben sind der Bewertung vorbehalten.
- Bleibt der Unterschied in 60 px auf dem Home-Bildschirm, unter den Masken von Android und als Favicon in 16 px erkennbar?
- Gilt die Variante auch für das Favicon im Browser-Tab?

Das Ticket läuft über `design-hub:impeccable` und baut auf den Quelldateien unter `.scratch/erste-fassung/prototype/app-symbol/symbole/` auf.

## Answer

Von Kilian am 2026-12-16 abgenommen: Variante 1, Tinte. Entwurf zum Vergleich: `../prototype/symbol-testinstanz/index.html` (lokal im Browser öffnen). Die Seite zeigt fünf Varianten neben dem echten Symbol: auf dem Startbildschirm in 60 px, unter den Masken von Android, in 180 und 512 px und als Favicon in 16 und 32 px, jeweils hell und dunkel hinterlegt, dazu eine Simulation für Rot-Grün-Schwäche.

**Gewählt: das Spur-C in Weiß auf Tinte.** Die Variante unterscheidet sich allein durch den Grund: Tinte (`#14181c`) statt Kupfer (`#b65c25`). Das Zeichen bleibt Pfad für Pfad dasselbe, einen Zusatz gibt es nicht.

- Die Testinstanz trägt damit überall dieselbe Farbe: Auch das Band „Testinstanz“ in der App ist dunkelneutral. Kupfer bleibt der echten Instanz vorbehalten, die Ampel der Bewertung.
- Der Unterschied ist einer der Helligkeit, nicht nur des Farbtons: Kupfer und Tinte stehen 3,9:1 zueinander. In der Simulation für Grün- und Rotschwäche und in reiner Helligkeit bleibt er erhalten.
- Hingenommen ist: Das Kupfer fehlt im Symbol der Testinstanz ganz. Vor dunklem Hintergrund (dunkles Hintergrundbild, Tab-Leiste eines dunklen Browsers) geht das Feld im Hintergrund auf, dann steht nur das weiße C da. Vom Kupferfeld des echten Symbols unterscheidet es sich auch so.

**Erkennbarkeit.** In 60 px auf dem Startbildschirm fällt die Variante neben dem echten Symbol auf einen Blick als die andere auf, ohne dass man den gekürzten Namen liest. Unter Kreis, abgerundetem Quadrat und Squircle geht nichts verloren, weil der Unterschied den ganzen Grund betrifft und nicht an einer Ecke hängt. In 16 px bleibt ein klares weißes C lesbar, und das Favicon unterscheidet sich vom echten deutlich.

**Favicon.** Die Variante gilt auch für den Browser-Tab, damit ein Tab der Testinstanz neben einem Tab der echten Instanz auffällt. Zusammen mit „Test ·“ vor dem Seitentitel sind es zwei Kennzeichen. Das Favicon behält die kräftigeren Spuren und die Fase der Favicon-Fassung.

**Quelldateien.**

- `../prototype/symbol-testinstanz/symbole/t1-tinte.svg`: Grundform, quadratisch, deckender Grund bis zum Rand, Zeichnung in der sicheren Zone.
- `../prototype/symbol-testinstanz/symbole/t1-tinte-favicon.svg`: Fassung für den Browser-Tab mit Fase.

Beide enthalten nur Pfade und sind wie alle Symbole nicht mitlizenziert (`15-zusatzerlaubnis-und-marke.md`).

**Verworfen.**

- 2, Umgekehrt (Kupfer auf dem hellen Flächenton): ebenso deutlich und vor dunklem Hintergrund die deutlichste. Die dünnen oberen Spurenden tragen in Kupfer auf Hell aber schlechter, vor hellem Hintergrund verliert das Symbol seine Kante, und es wirkt wie eine fertige helle Fassung der Marke.
- 3, Eckband (Ecke in Tinte unten rechts): fällt erst beim zweiten Blick auf. Die Kreis-Maske schneidet etwa die Hälfte der Ecke ab, und in 16 px ist der Unterschied zum echten Favicon kaum zu sehen.
- 4, Punkt (Punkt in Tinte im Inneren des C): übersteht jede Maske, ist in 16 px aber nur ein bis zwei Pixel groß und verändert das Zeichen.
- 5, Geteilt (Grund diagonal halb Kupfer, halb Tinte): maskenfest und in jeder Größe unterscheidbar, das Kupfer bleibt im Bild. Zwei Flächen unter dem zweispurigen Zeichen sind aber unruhiger, und vor dunklem Hintergrund bleibt ein Kupferdreieck übrig.

**Benötigte Dateien.** Dieselben wie in `34-app-symbol.md`, je eine zweite Fassung für die Testinstanz: PNG 192 × 192 und 512 × 512 („any“), PNG 512 × 512 („maskable“) und PNG 180 × 180 (`apple-touch-icon`) aus `t1-tinte.svg`, SVG-Favicon und `favicon.ico` aus `t1-tinte-favicon.svg`. Der Konfigurationswert der Testinstanz wählt den Satz aus, er schaltet also auch die Einträge im Manifest und die Verweise auf Favicon und `apple-touch-icon` um.

**Annahmen für die Gerätetests.** Geprüft ist bisher nur in Chrome am PC. Auf dem Startbildschirm von iPhone und Android unterscheiden sich beide Symbole so wie im Entwurf, auch vor dunklem Hintergrundbild und in der getönten oder dunklen Symboldarstellung neuerer iOS-Versionen. Die Prüfpunkte stehen in `22-geraetetest.md` und `32-geraetetest-ios.md`. Kippt die Annahme, wird dieses Ticket wieder aufgemacht.

### Folgen für andere Tickets

- `50-vorschau-adressen.md`, Punkt 8: Die Variante legt dieses Ticket fest, nicht `34-app-symbol.md`.
- Neu: „Bekommt die Testinstanz eigene Farben im Manifest?“ (`61-manifestfarben-testinstanz.md`).
