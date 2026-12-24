# Welches Symbol zeigt Coachreport auf dem Startbildschirm und im Browser-Tab?

Type: prototype
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 07
Part of: ../map.md

## Question

Die App zeigt die Marke leise: in der Kopfzeile nur der Name „Coachreport“, 3K erscheint im Fuß (Ticket 17). Auf dem Startbildschirm, im Browser-Tab und im Installationsdialog braucht die App trotzdem ein Symbol. Wie sieht es aus? Das Ticket läuft über `design-hub:impeccable` und liefert Entwürfe zum Reagieren.

Offen:

- Eigenes Symbol für Coachreport oder das 3K-Signet?
- Was trägt es: Buchstaben, die Ampel, ein Bildmotiv aus dem Schneesport? Die Ampel ist in der App für die Bewertung reserviert, als Symbol würde sie diese Rolle mittragen.
- Welche Größen und Formate verlangen iOS, Android und die Browser (Startbildschirm, maskierbares Symbol, Favicon)?

Hängt am Namen (Ticket 07), weil ein Symbol mit Buchstaben mit ihm steht und fällt.

## Answer

Von Kilian am 2026-12-16 abgenommen: Richtung E, das Spur-C. Entwurf zum Vergleich: `../prototype/app-symbol/index.html` (lokal im Browser öffnen). Die Seite zeigt alle fünf Richtungen auf dem Startbildschirm in 60 px, unter den Masken von Android und als Favicon, jeweils hell und dunkel hinterlegt.

**Gewählt: das Spur-C.** Ein Schwung aus zwei Spuren, der das „C“ von Coachreport bildet, oben fern und schmal, unten nah und breit, weiß (`#ffffff`) auf Kupfer (`#b65c25`). Coachreport bekommt damit ein eigenes Symbol, nicht das 3K-Signet.

- Es ist Buchstabe und Motiv zugleich: In 16 px bleibt es als „C“ lesbar, ab 60 px erkennt man die Doppelspur.
- Es ist gezeichnet und hängt an keiner Schrift.
- Kupfer bleibt bei der Marke, die Ampel bleibt der Bewertung vorbehalten.
- Hingenommen ist: Wer das Motiv nicht kennt, sieht ein doppeltes „C“, und gleichlaufende Bögen erinnern entfernt an Funk- und Bezahlsymbole. Die wachsende Breite hält Abstand dazu.

**Quelldateien.**

- `../prototype/app-symbol/symbole/e-spur-c.svg`: Grundform, quadratisch, deckender Kupfergrund bis zum Rand, Zeichnung innerhalb der sicheren Zone. Aus ihr entstehen die Symbole für Startbildschirm, Installation und Masken.
- `../prototype/app-symbol/symbole/e-spur-c-favicon.svg`: Fassung für den Browser-Tab mit kräftigeren Spuren, größerer Zeichnung und der Fase der Marke unten rechts, außerhalb des Felds durchsichtig.

Beide Dateien enthalten nur Pfade, keine Schrift. Wie alle Symbole sind sie nicht mitlizenziert (Ticket 15).

**Verworfen.**

- A, Buchstabe (das „C“ aus Bricolage Grotesque auf Kupfer): in jeder Größe eindeutig, aber das unauffälligste Symbol und ohne Bezug zum Schneesport.
- B, Schwung (zwei Spuren im Hang): das einzige reine Bildmotiv, wird in 16 px aber zum Schnörkel und sagt nichts über den Namen.
- C, 3K-Signet: steht für 3K statt für Coachreport, ist in 16 px nicht lesbar und müsste für die Masken auf 80 % schrumpfen, weil die Eckmarken sonst außerhalb der sicheren Zone liegen.
- D, Ampel (Gegenbeispiel): sofort wiedererkennbar, aber die Ampel verließe damit die Bewertung und stünde für die Marke.

**Benötigte Größen und Formate.** Abgerufen am 2026-12-16.

| Ort | Datei | Quelle |
|---|---|---|
| Chrome und Edge, Installation | PNG 192 × 192 und 512 × 512 im Manifest mit `purpose` „any“. Ohne beide Größen gilt die App nicht als installierbar. | https://web.dev/articles/install-criteria |
| Android, maskiert | PNG 512 × 512 mit `purpose` „maskable“ als eigener Eintrag, deckender Grund bis zum Rand, Inhalt im Kreis mit 40 % Radius (80 % Durchmesser). Ohne ihn verkleinert Android das Symbol auf weißem Grund. Von „any maskable“ in einem Eintrag rät web.dev ab. | https://web.dev/articles/maskable-icon, https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons |
| iPhone und iPad | PNG 180 × 180 als `<link rel="apple-touch-icon">` im Kopf der Seite, quadratisch, deckend, ohne eigene Rundung. Es geht den Symbolen im Manifest vor. Durchsichtige Stellen füllt iOS mit einer Farbe, die man nicht bestimmt. | https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html, https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/, https://web.dev/learn/pwa/web-app-manifest |
| Browser-Tab | SVG als `<link rel="icon" type="image/svg+xml">` für Chrome, Edge und Firefox, dazu `favicon.ico` im Wurzelordner. Safari kennt SVG-Favicons erst ab Version 26, das unterstützte iOS 17 braucht also die ICO-Datei. | https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel#icon, https://caniuse.com/link-icon-svg, https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/Webpage_metadata |

Daraus folgt für die Umsetzung: Die drei PNG für Manifest und Masken und das PNG für iOS entstehen aus `e-spur-c.svg`, weil der Grund dort deckend ist und die Zeichnung in der sicheren Zone liegt. Das SVG-Favicon und die ICO-Datei entstehen aus `e-spur-c-favicon.svg`.

**Grenzen der Quellen.**

- Die 180 px für iOS stammen aus dem Beispiel der Apple-Seite. Die Human Interface Guidelines von Apple ließen sich per Werkzeug nicht lesen.
- Welche Größen die ICO-Datei enthält, nennt keine der Quellen als Vorgabe. Üblich sind 16, 32 und 48 px, MDN nennt nur 16 px.
- Die Maskenformen im Entwurf (Kreis, abgerundetes Quadrat mit 30 % Radius, iOS mit 22,4 % Radius) sind Näherungen.

**Annahmen, auf Geräten zu prüfen.** Das Symbol erscheint auf dem Startbildschirm von iPhone und Android so wie im Entwurf, die dünnen oberen Enden der Spuren bleiben in 60 px sichtbar, und die getönte oder dunkle Symboldarstellung neuerer iOS-Versionen lässt das Symbol erkennbar. Diese Prüfpunkte gehören in die Gerätetests (Tickets 22 und 32), die die koordinierende Session führt.

## Comments

2026-12-20: Runde A, Windows, Edge 159 (Prüfblatt-Zeile Symbol): Die installierte Testinstanz zeigt in Taskleiste und Startmenü das Spur-C in Weiß auf Tinte, also die Variante aus `60-symbol-testinstanz.md`; das kupferne Symbol selbst ist am PC damit nicht geprüft. Startmenü 48 px randlos, Kachel 150 px kleiner auf transparentem Grund. Vor der dunklen Taskleiste geht das Tinte-Feld auf, das weiße C bleibt lesbar. Kein Anlass, das Ticket wieder aufzumachen. Beleg: `runde-a/pruefblatt-windows.md`.
