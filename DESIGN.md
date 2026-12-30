---
name: Coachreport
description: Video, Ampel, Report. Bedien-App für Schneesport-Coaches in den Farben der 3K-Marke, hell und dunkel.
# Helles Schema, und alles, was in beiden Schemata gleich ist.
colors:
  page: "#f3ebe4"
  ground: "#ffffff"
  surface: "#faf6f2"
  surface-2: "#f3ebe4"
  border: "#878787"
  border-soft: "#e2d8ce"
  divider: "#cfc4b9"
  text: "#2a3138"
  text-strong: "#14181c"
  text-muted: "#56606b"
  text-faint: "#626c77"
  offen: "#ddd3c9"
  signal: "#b65c25"
  on-signal: "#ffffff"
  pulse: "#527fa5"
  pulse-text: "#3e678a"
  pulse-weak: "#527fa51f"
  state-success: "#2f7048"
  state-warning: "#7d5d10"
  state-error: "#b3323f"
  scrim: "#14181c73"
  drop-veil: "#ffffffe6"
  ampel-gruen: "#157f3b"
  ampel-gelb: "#ffcc00"
  ampel-gelb-kante: "#a88600"
  ampel-orange: "#f5820a"
  ampel-rot: "#d0281c"
  weiss: "#ffffff"
  tinte: "#14181c"
  footage: "#0d1013"
  footage-text: "#d5dae0"
  footage-control: "#e9ecef"
  footage-muted: "#aab3bd"
  footage-edge: "#6b7681"
  footage-linie: "#3a434c"
  footage-focus: "#9dc0e0"
  footage-press: "#1f262d"
# Dunkles Schema: nur, was sich ändert.
colors-dunkel:
  page: "#090b0c"
  ground: "#14181c"
  surface: "#1b2127"
  surface-2: "#232a31"
  border: "#6f7a85"
  border-soft: "#2c343c"
  divider: "#3a434c"
  text: "#b9c0c8"
  text-strong: "#e5e7eb"
  text-muted: "#9aa2ac"
  text-faint: "#8b949f"
  offen: "#3f4953"
  signal: "#c47d52"
  on-signal: "#090b0c"
  pulse: "#80a5c7"
  pulse-text: "#9dc0e0"
  pulse-weak: "#80a5c726"
  state-success: "#7dbb8f"
  state-warning: "#d9b65c"
  state-error: "#e07a84"
  scrim: "#000000a6"
  drop-veil: "#14181ce6"
# Nur im PDF, das immer hell ist (src/lib/pdf/render.ts).
colors-pdf:
  kupfer-schrift: "#a65422"
  haarlinie: "#efe6de"
  ampel-gelb-kante: "#a88600"
  ampel-orange-kante: "#a35500"
typography:
  title:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "25px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  wortmarke:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "24px"
    letterSpacing: "-0.01em"
  bogen-titel:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.1
  teil:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: "22px"
  kurztitel-pc:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "24px"
    letterSpacing: "-0.01em"
  station:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1
  knopf:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "0.01em"
  knopf-gross:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.15
  titelzeile:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "18px"
  stufe:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1
  item:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  klein:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  bogen-text:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  zeile:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "21px"
  feldname:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "18px"
  werkzeug:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: "13px"
  meta:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
    letterSpacing: "0.04em"
    fontFeature: "\"tnum\""
  zeit:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: 1
    fontFeature: "\"tnum\""
  taste:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1
rounded:
  none: "0px"
  micro: "2px"
# Ohne Zusatz der Wert für den Finger, „-maus“ gilt am PC mit Maus.
sizes:
  ziel: "44px"
  ziel-maus: "32px"
  ziel-klein: "40px"
  ziel-klein-maus: "32px"
  ziel-haupt: "56px"
  feld: "16px"
  rand: "16px"
  zeile: "48px"
  zeile-zwei: "60px"
  fase: "8px"
durations:
  druck: "100ms"
  zustand: "160ms"
  abgang: "200ms"
  auftritt: "280ms"
components:
  knopf-marke:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.on-signal}"
    typography: "{typography.knopf}"
    rounded: "{rounded.micro}"
    padding: "0 18px"
    height: "{sizes.ziel}"
  knopf-tinte:
    backgroundColor: "{colors.text-strong}"
    textColor: "{colors.ground}"
    typography: "{typography.knopf}"
    rounded: "{rounded.micro}"
    padding: "0 18px"
    height: "{sizes.ziel}"
  knopf-leise:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.text-strong}"
    borderColor: "{colors.border}"
    typography: "{typography.knopf}"
    rounded: "{rounded.micro}"
    padding: "0 18px"
    height: "{sizes.ziel}"
  knopf-weg:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.state-error}"
    borderColor: "{colors.state-error}"
    typography: "{typography.knopf}"
    rounded: "{rounded.micro}"
    padding: "0 18px"
    height: "{sizes.ziel}"
  knopf-gross:
    typography: "{typography.knopf-gross}"
    height: "48px"
  kopf:
    backgroundColor: "{colors.ground}"
    height: "44px"
  kopf-pc:
    height: "48px"
  zeitleiste:
    backgroundColor: "{colors.ground}"
    height: "36px"
  titelzeile:
    backgroundColor: "{colors.ground}"
    typography: "{typography.titelzeile}"
    height: "40px"
  werkzeugleiste:
    backgroundColor: "{colors.ground}"
    typography: "{typography.werkzeug}"
    height: "44px"
  ampel-reihe:
    height: "60px"
  ampel-feld:
    typography: "{typography.stufe}"
    rounded: "{rounded.micro}"
  ampel-feld-gruen:
    backgroundColor: "{colors.ampel-gruen}"
    textColor: "{colors.weiss}"
  ampel-feld-gelb:
    backgroundColor: "{colors.ampel-gelb}"
    textColor: "{colors.tinte}"
  ampel-feld-orange:
    backgroundColor: "{colors.ampel-orange}"
    textColor: "{colors.tinte}"
  ampel-feld-rot:
    backgroundColor: "{colors.ampel-rot}"
    textColor: "{colors.weiss}"
  streifen:
    backgroundColor: "{colors.offen}"
    height: "8px"
  textfeld:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-strong}"
    borderColor: "{colors.border}"
    rounded: "{rounded.micro}"
    padding: "0 10px"
    height: "44px"
  bogen:
    backgroundColor: "{colors.ground}"
    padding: "4px 16px 16px"
    width: "640px"
  bogen-pc:
    padding: "4px 24px 24px"
    width: "520px"
  meldung:
    typography: "{typography.bogen-text}"
    rounded: "{rounded.micro}"
    padding: "10px 12px"
  band:
    backgroundColor: "{colors.surface-2}"
    height: "40px"
  taste:
    typography: "{typography.taste}"
    rounded: "{rounded.micro}"
    padding: "0 5px"
    height: "20px"
---

# Design System: Coachreport

Diese Datei beschreibt die Oberfläche der App nach Version 1.3.0. Wie sie sich bedient und ihre Inhalte ordnet, folgt der 3K Interaction Grammar 1.4; die begründeten Abweichungen stehen in der [README](README.md#bedienung). Was die App tut, steht in den Specs `docs/superpowers/specs/2026-12-16-erste-fassung.md` („Spec 1“) und `docs/superpowers/specs/2026-12-23-bedienung-neu.md` („Spec 2“). Im Code stehen Farben und Grundmaße in `src/app.css`, die Aufteilung des Fensters in `src/lib/report/lage.ts`, die Bausteine in `src/lib/ui/` und das PDF in `src/lib/pdf/`. Wer dort einen Wert ändert, ändert ihn auch hier.

Vorlage ist der klickbare Entwurf `docs/design/entwuerfe/bedienung-neu/`, abgenommen am 2026-12-23. Wo die App von ihm abweicht, gilt die App. Daneben liegen zum Nachlesen die Entwürfe der ersten Fassung, abgenommen am 2026-12-17: `design-richtung/`, `handy-oberflaeche/`, `pc-oberflaeche/`, `pdf-optik/`, `app-symbol/` und `symbol-testinstanz/`. Für PDF und Symbole gelten sie weiter. Alle Entwürfe sind Wegwerf-Code: Werte daraus übernehmen, Markup und Skripte nicht.

## Overview

**Creative North Star: "Das Wertungsblatt"**

Coachreport ist das Blatt, auf dem eine Kampfrichterin wertet: feine Linien, eine Marke je Zeile, Zahlen in Schreibmaschinenschrift, daneben die Aufnahme. Video und Ampel bestimmen das Bild. Alles andere ist Lineatur: ein ruhiger Grund, Tonflächen, Haarlinien statt Karten, rechte Winkel, keine Schatten. Die Marke zeigt sich im Namen in Bricolage und im Kupfer der Hauptaktion. In der Station „Bewerten“ kommt kein Kupfer vor.

Ein Report hat vier Stationen: „Fahrt“, „Bewerten“, „Fazit“ und „Teilen“. Alle vier stehen im selben Rahmen: oben das Video auf dunkler Fläche, darunter das Blatt mit dem Inhalt der Station, dazu schmale Leisten. Beim Wechsel bleibt der Rahmen stehen, nur sein Inhalt ändert sich.

Vertraute Muster haben Vorrang vor eigenen Erfindungen. Am Handy liegt alles, was man beim Bewerten braucht, in Reichweite des Daumens. Am PC steht dasselbe nebeneinander, und jede häufige Aktion hat eine Taste.

Nicht gewollt sind bunte Karten, runde Ecken und Markenfarbe auf jedem Knopf, Tasten mit Schlagschatten, ein 3K-Logo in der App und eine Ampel als Markenzeichen.

**Key Characteristics:**
- Ein helles und ein dunkles Schema mit denselben Rollen. Ampel und Videofläche sehen in beiden gleich aus.
- Die Ampel ist die lauteste Farbe, und jede Stufe ist auch ohne Farbe zu erkennen.
- Kupfer trägt höchstens ein Knopf je Seite und beim Bewerten keiner.
- Haarlinien und Tonflächen statt Karten und Schatten.
- Rechte Winkel, 2 px Radius an Bedienelementen, die Fase nur am Kupferknopf.
- Mono für alles, was man zählt oder abliest: Zähler, Zeit, Datum, Rang, Tasten.
- Ziele von 44 px für den Finger, 56 px für den Hauptknopf, 40 px in Nebenrollen, 32 px am PC mit Maus.
- Jede Schrift folgt der Schriftgröße, die am Handy eingestellt ist.

## Colors

Warme Neutrale der 3K-Marke im hellen Schema, kühle im dunklen, dazu ein Kupfer für die Marke, Stahlblau für das System und die vierstufige Ampel als einzige laute Farbe. Farben kommen nur aus den Tokens in `src/app.css`; die Palette von Tailwind ist abgeschaltet.

### Zwei Schemata

Die App folgt der Einstellung des Geräts. Im Menü kann man stattdessen „Hell“ oder „Dunkel“ fest wählen; „Gerät“ stellt zurück. Das geltende Schema steht schon vor dem ersten Bild als `data-schema` am `<html>`, damit nichts aufblitzt. Das PDF und seine Vorschau sind immer hell.

| Rolle | Token | hell | dunkel |
|---|---|---|---|
| Seite hinter der Spalte | `page` | #f3ebe4 | #090b0c |
| Blatt, Leisten, Bögen | `ground` | #ffffff | #14181c |
| Fläche: Textfelder, Hover | `surface` | #faf6f2 | #1b2127 |
| Fläche tief: Band, aktuelle Zeile | `surface-2` | #f3ebe4 | #232a31 |
| Kante der Bedienelemente | `border` | #878787 | #6f7a85 |
| Haarlinie zwischen Zeilen | `border-soft` | #e2d8ce | #2c343c |
| Linie über der Zeitleiste und unter dem Kopf | `divider` | #cfc4b9 | #3a434c |
| Text | `text` | #2a3138 | #b9c0c8 |
| Text stark | `text-strong` | #14181c | #e5e7eb |
| Text gedämpft | `text-muted` | #56606b | #9aa2ac |
| Text leise | `text-faint` | #626c77 | #8b949f |
| Unbewertet, Spur der Zeitleiste | `offen` | #ddd3c9 | #3f4953 |
| Kupfer | `signal` | #b65c25 | #c47d52 |
| Schrift auf Kupfer | `on-signal` | #ffffff | #090b0c |
| Stahlblau als Linie | `pulse` | #527fa5 | #80a5c7 |
| Stahlblau als Schrift, Fokus | `pulse-text` | #3e678a | #9dc0e0 |
| Stahlblau als Tönung | `pulse-weak` | #527fa51f | #80a5c726 |
| Erfolg | `state-success` | #2f7048 | #7dbb8f |
| Warnung | `state-warning` | #7d5d10 | #d9b65c |
| Fehler | `state-error` | #b3323f | #e07a84 |
| Vorhang hinter Bögen | `scrim` | #14181c73 | #000000a6 |
| Schleier beim Ablegen | `drop-veil` | #ffffffe6 | #14181ce6 |

### Primary
- **Kupfer** (`signal`): Fläche des einen Hauptknopfs. Das ist „Neuer Report“ auf der Startseite, „Video wählen“ im Bogen „Neuer Report“ und in „Fahrt“ ohne Video, „PDF weitergeben“ oder „PDF herunterladen“ in „Teilen“ und „Neu laden“, wenn ein Fenster einer neuen Version Platz gemacht hat.
- **Tinte** (`text-strong`): Hauptaktion in Bögen („Fertig“, „Senden“, „Wechseln“), gewählter Zustand (Ampelreihe, Ankreuzfeld, Umschalter) und starke Schrift. Im dunklen Schema ist sie hell und die Schrift darauf dunkel.

### Secondary
- **Stahlblau als Schrift** (`pulse-text`): Links, Textknöpfe, gespielter Teil der Zeitleiste, gedrückte Zeitlupe, Fokusring.
- **Stahlblau als Linie** (`pulse`): die Linie, die vor dem Wechsel zum nächsten Merkmal läuft, die Eckwinkel beim Ablegen, die Kante des leisen Knopfs unter der Maus, die Einfügemarke. Nie als Schrift, weil es auf Weiß nur 4,25:1 erreicht.
- **Stahlblau als Tönung** (`pulse-weak`): Grund der gedrückten Zeitlupe und der Textauswahl.

### Tertiary: die Ampel
Die vier Farben und die Schrift darauf sind in beiden Schemata gleich.
- **Grün** (#157f3b) und **Rot** (#d0281c) tragen Weiß (5,08:1 und 5,25:1).
- **Gelb** (#ffcc00) und **Orange** (#f5820a) tragen Tinte (11,80:1 und 6,86:1).
- **Gelb auf hellem Grund** hebt sich nur mit 1,51:1 ab. Im Streifen und in Listen bekommt es deshalb im hellen Schema innen eine Kante von 1 px in #a88600 (3,46:1 auf Weiß). Im dunklen Schema braucht es sie nicht.
- **Unbewertet** (`offen`): das leere Feld im Streifen und in Listen. Es hebt sich wenig ab (1,48:1 hell, 1,94:1 dunkel); Zähler und das Wort „offen“ sagen dasselbe.

Grün und Rot sind fast gleich hell (1,03:1 zueinander). Wer die Farben schlecht unterscheidet, erkennt die Stufe an ihrem Platz, am Haken und am Wort.

### Neutral: die Videofläche
Die Fläche um das Video ist in beiden Schemata #0d1013. Darauf stehen Schrift #d5dae0, Bedienung #e9ecef, Nebentext #aab3bd, Kante #6b7681 und Fokus #9dc0e0; unter der Maus wird der Grund #1f262d, beim Drücken liegt 16 % Weiß darüber. Was auf dieser Fläche bedient wird, trägt `data-footage`, damit der Fokusring dort hell ist.

### Status
Erfolg, Warnung und Fehler gibt es als Schrift, Kante und Symbol, nicht als Fläche.

### Farben außerhalb der Seite
- Die Farbe der Statusleiste (`theme-color`) ist Weiß im hellen und #14181c im dunklen Schema, in der Testinstanz immer #14181c.
- Das Startbild der installierten App hat in beiden Instanzen den Grund Tinte #14181c (`background_color`). Das Manifest kennt nur eine Farbe für beide Schemata, und die dunkle blendet nicht.
- Das App-Symbol steht auf Kupfer #b65c25, das der Testinstanz auf Tinte #14181c.

### Kontraste

Gerechnet nach WCAG 2 (relative Leuchtdichte) auf Seite, Blatt, Fläche und Fläche tief. Text braucht 4,5:1, Kanten und Linien brauchen 3:1. Im hellen Schema haben Seite und Fläche tief dieselbe Farbe.

| hell | #f3ebe4 | #ffffff | #faf6f2 | Vorgabe |
|---|---|---|---|---|
| Text stark #14181c | 15,13 | 17,84 | 16,59 | 4,5 |
| Text #2a3138 | 11,17 | 13,17 | 12,24 | 4,5 |
| gedämpft #56606b | 5,43 | 6,40 | 5,95 | 4,5 |
| leise #626c77 | 4,53 | 5,34 | 4,97 | 4,5 |
| Stahlblau #3e678a | 5,07 | 5,98 | 5,56 | 4,5 |
| Fehler #b3323f | 5,17 | 6,10 | 5,67 | 4,5 |
| Warnung #7d5d10 | 5,17 | 6,10 | 5,67 | 4,5 |
| Erfolg #2f7048 | 5,04 | 5,95 | 5,53 | 4,5 |
| Kante #878787 | 3,05 | 3,59 | 3,34 | 3 |
| Linie #527fa5 | 3,61 | 4,25 | 3,96 | 3 |

| dunkel | #090b0c | #14181c | #1b2127 | #232a31 | Vorgabe |
|---|---|---|---|---|---|
| Text stark #e5e7eb | 15,93 | 14,41 | 13,11 | 11,72 | 4,5 |
| Text #b9c0c8 | 10,74 | 9,72 | 8,84 | 7,90 | 4,5 |
| gedämpft #9aa2ac | 7,64 | 6,91 | 6,29 | 5,62 | 4,5 |
| leise #8b949f | 6,42 | 5,81 | 5,28 | 4,72 | 4,5 |
| Stahlblau #9dc0e0 | 10,38 | 9,39 | 8,54 | 7,64 | 4,5 |
| Fehler #e07a84 | 6,84 | 6,19 | 5,63 | 5,04 | 4,5 |
| Warnung #d9b65c | 10,14 | 9,17 | 8,35 | 7,46 | 4,5 |
| Erfolg #7dbb8f | 8,81 | 7,97 | 7,25 | 6,48 | 4,5 |
| Kante #6f7a85 | 4,51 | 4,08 | 3,71 | 3,32 | 3 |
| Linie #80a5c7 | 7,63 | 6,90 | 6,28 | 5,61 | 3 |

Schrift auf Kupfer erreicht 4,62:1 im hellen und 6,01:1 im dunklen Schema, Schrift auf Tinte 17,84:1 und 14,41:1. Auf der Videofläche erreicht die Schrift 13,57:1, die Bedienung 16,09:1, der Nebentext 8,99:1, die Kante 4,12:1 und der Fokus 10,04:1.

### Named Rules

**The Ampel-Vorrang Rule.** Die Ampel ist die lauteste Farbe. In „Bewerten“ stehen neben ihr nur Neutrale und Tinte. Stahlblau tragen dort Zeitleiste, laufende Linie, Links und Textknöpfe, die gedrückte Zeitlupe und der Fokus. Kupfer gibt es dort nicht. Einzige Ausnahme sind die Markierungen auf Standbildern in Magenta (`#d4007a`): Sie gehören zum Bild, nicht zur Oberfläche, und kein Bedienelement trägt diese Farbe außer den Griffen einer gewählten Markierung.

**The Ein-Kupfer Rule.** Kupfer trägt höchstens ein Knopf je Seite. Ein Knopf, der nur weiterführt, trägt es nicht.

**The Eine-Kante Rule.** Jedes Bedienelement mit Kante nimmt `border`. Diese eine Farbe hält in ihrem Schema auf allen vier Gründen 3:1. Eine zweite Kantenfarbe für getönte Flächen gibt es nicht.

## Typography

**Display Font:** Bricolage Grotesque (mit system-ui) für Titel, Wortmarke, Stationen und Knöpfe.
**Body Font:** Hanken Grotesk (mit system-ui) für Text, Merkmale, Freitext und die Namen der Stufen.
**Label/Mono Font:** JetBrains Mono (mit ui-monospace) für Zähler, Zeit, Datum, Rang und Tasten.

Die App liefert alle drei als variable WOFF2 selbst aus, je `latin` und `latin-ext` (Hanken 100 bis 900, Bricolage 200 bis 800, JetBrains Mono 400 bis 800), mit `font-display: swap`. Das PDF bettet feste Schnitte als TTF ein: Bricolage SemiBold, Hanken Regular und SemiBold, JetBrains Mono Regular (`src/lib/pdf/schriften/`).

### Lesegröße

Was man liest, hat mindestens 16 px, Beiwerk wie Nebenzeilen, Feldnamen und Zahlen mindestens 14 px. Kleiner sind nur die Wörter unter den Symbolen der Werkzeugleiste und des Editors (11 px, wie Namen in einer Leiste), die Kappen der Tasten am PC und die Leiste beim quer gehaltenen Handy.

Alle Größen unten gelten für die normale Einstellung. Im Code stehen sie in `rem`, und `<html>` hat keine eigene Schriftgröße: Mit der Zeile `text-scale` in `src/app.html` gibt Chrome auf Android die Schriftgröße des Handys dort hinein. Eine Schriftgröße in `px` würde ihr nicht folgen. Fest in `px` bleiben die 11 px von oben, die Zeichen „½×“ und die Leiste beim quer gehaltenen Handy, die für mehr keinen Platz hat.

### Hierarchy
- **Title** (Bricolage 500, 25px, 1.15, -0.02em): Überschrift der Seiten, die nur etwas mitteilen, und des Schleiers beim Ablegen.
- **Wortmarke** (Bricolage 700, 18px/24px, -0.01em): der Name der Instanz im Kopf der Startseite.
- **Startseite** (Bricolage 700): die Überschrift beim ersten Start 28px, die der Tafel am PC 24px.
- **Bogen und Teil** (Bricolage 700, 18px): Titel eines Bogens, Überschrift eines Teils in „Fahrt“ und „Fazit“.
- **Station** (Bricolage 700, 16px): Name der Station im Kopf am Handy. Am PC stehen die vier Stationen mit 600 und 16px, ihr Stand in Mono mit 14px.
- **Kurztitel**: am Handy Hanken 600, 16px/18px, quer 13px/15px; am PC Bricolage 700, 20px/24px.
- **Knopf** (Bricolage 500, 16px, 1.15, 0.01em): Beschriftung der Knöpfe. Der große Knopf und paarweise Knöpfe tragen 700.
- **Item** (Hanken 600, 16px, 1.35): Name in Listen, Zeile im Menü.
- **Body** (Hanken 400, 16px, 1.5): Fließtext auf ganzen Seiten.
- **Text im Bogen** (Hanken 400, 16px, 1.4): Sätze in Bögen und Meldungen. Ein Zusatz, den man nicht lesen muss, hat 14px.
- **Zeile** (Hanken 400, 16px/21px): Merkmale in Listen, das aktuelle mit 600.
- **Feldname** (Hanken 600, 14px/18px, gedämpft): Name über einem Eingabefeld.
- **Stufe** (Hanken 700, 14px): Name auf der Ampelstufe und Wort neben einem Merkmal. Auf der Ampel wächst er mit der Schrift, bis sein Feld voll ist.
- **Werkzeug** (Hanken 500, 11px/13px): das Wort unter einem Symbol der Werkzeugleiste, am PC mit 14px daneben.
- **Zahlen** (JetBrains Mono, Ziffern gleicher Breite): Zähler im Kopf, Zeit, Datum und Speichergröße 14px, Rang 700 und 16px, „½×“ 700 und 18px, Meta 14px mit 0.04em, Tasten 11px.

Eingabefelder haben mindestens 16px Schrift. Darunter vergrößert Safari auf dem iPhone beim Antippen die Seite.

Absätze brechen mit `text-wrap: pretty` um, Überschriften mit `balance`.

Das PDF (A4, für das Lesen am Handy): Titel 24 pt, Abschnitt 14 pt Bricolage SemiBold, Merkmal 11 pt Hanken SemiBold, Gesamtbild 11 pt, Text 10,5 pt, Labels 7,5 pt Mono in Versalien.

### Named Rules

**The Abzählen-in-Mono Rule.** Was man zählt, abliest oder vergleicht, steht in JetBrains Mono; was man liest, steht in Hanken. Mono nie für Sätze.

## Layout

Drei Anordnungen, die am Fenster hängen, nicht am Gerät. `lage.ts` rechnet aus Fenster, Video und Station aus, wo alles steht; die Bausteine zeichnen genau das.

- **PC** ab 900 px Breite und 500 px Höhe.
- **Handy hoch** darunter: eine Spalte von höchstens 640 px, mittig auf der Farbe der Seite.
- **Handy quer** nur in „Bewerten“, wenn ein Gerät mit Finger quer liegt und das Fenster unter 500 px hoch ist.

### Handy hoch: Bühne, Blatt und vier Leisten

Von oben nach unten:

| Teil | Höhe | Inhalt |
|---|---|---|
| Kopf | 44 px | Pfeil zur Startseite, Station, Fahrer\*in, Zähler, darunter der Streifen; steht ein Band da, unter dem Kopf |
| Bühne | der Rest | Video, daneben die Ampel als Spalte |
| Zeitleiste | 36 px | Bild zurück, Spur mit Marken, Zeit, Bild vor |
| Titelzeile | 40 px, unter 340 px Breite 56 px, mehr, wenn der längste Kurztitel es braucht | Zeichen für „Inhalt“, Kurztitel, Stufe |
| Blatt | nach Station | der Inhalt der Station |
| Werkzeugleiste | 44 px, in „Teilen“ 64 px | fünf gleich breite Felder oder der Hauptknopf |

Kopf, Zeitleiste, Titelzeile und Werkzeugleiste sind die vier Leisten. Die Werkzeugleiste wächst nach unten um den sicheren Rand des Geräts.

- **Hoch gefilmtes Video beim Bewerten**: Die Ampel steht rechts neben dem Video als Spalte. Sie ist so breit wie der Rest neben dem Video, mindestens 64 und höchstens 78 px, ihre Felder sind 44 bis 50 px hoch. Das Blatt hat zwei Größen: Klein zeigt es nur die Titelzeile, groß schrumpft das Video auf 36 % der Höhe, mindestens 188 px.
- **Quer gefilmtes Video beim Bewerten**: Das Video nimmt die volle Breite und höchstens 42 % der Höhe. Die Ampel steht als Reihe von 60 px über der Werkzeugleiste. Das Blatt hat nur eine Größe.
- **Kein Video beim Bewerten**: Die Bühne ist ein Streifen von 60 px mit einem Satz und „Video wählen“, die Ampel eine Reihe.
- **„Fahrt“ und „Fazit“**: Das Video nimmt höchstens 27 % der Höhe, beim Gesamtbild 36 %. „Fahrt“ zeigt Angaben oder Gesamtbild, „Fazit“ Fehler oder Korrekturmaßnahmen.
- **„Teilen“**: Auf 36 % der Höhe steht der Anfang der ersten PDF-Seite.
- **Offene Tastatur**: Zeitleiste, Ampelreihe und Werkzeugleiste gehen weg, das Video schrumpft auf höchstens 27 % der Höhe. Zum Schreiben bleiben mindestens 80 px. Der Name über dem Feld „Gesamtbild“ ist dann nur noch für Screenreader da.
- **Niedrige Fenster**: Reicht die Höhe nicht für die Spalte (184 px) und 80 px Blatt, wird aus der Spalte die Reihe.

- **Große Schrift**: Kopf, Titelzeile, Hauptknopf in „Teilen“ und der Streifen ohne Video wachsen mit, das Video gibt nach. Die Titelzeile misst den längsten Titel, der dort stehen kann, damit sich beim Blättern nichts verschiebt. Zeitleiste und Werkzeugleiste behalten ihre Höhe. Passt etwas nicht mehr nebeneinander, steht es untereinander: ab einer Breite von 17 rem der Wert unter seinem Namen, die Fahrer\*in unter der Station, Knöpfe und Umschalter übereinander. Bei doppelter Schrift und 320 px Breite ist nichts abgeschnitten.

### Handy quer

Das Video steht in der Mitte. Links liegen die Werkzeuge untereinander (52 px), rechts die vier Stufen (54 px), jeweils dazu der sichere Rand. Unten teilen sich Zeitleiste und Kurztitel eine Leiste von 36 px; der Kurztitel nimmt 44 % davon, mindestens 186 px. Ihre Linie läuft unter den Werkzeugen durch. Einen Kopf gibt es hier nicht. In niedrigen Fenstern fallen die Wörter unter den Symbolen weg.

Auf allen anderen Seiten bittet ein Hinweis, das Handy hochkant zu halten.

### PC

- Der Kopf ist 48 px hoch. Links stehen Pfeil, Fahrer\*in und Fahraufgabe, in der Mitte die vier Stationen als Links, die aktuelle mit einer Linie von 3 px.
- Rechts steht eine Spalte mit einem Drittel der Breite, mindestens 400 und höchstens 480 px. Links davon die Bühne mit dem Video, darunter eine Zeile von 48 px aus Zeitleiste und Werkzeugen. Die drei Werkzeuge sind zusammen 372 px breit: Abspielen 84 px, Zeitlupe 120 px, Standbild den Rest. Ist die Bühne schmaler als 760 px, stehen Zeitleiste und Werkzeuge untereinander, zusammen 88 px, und die Werkzeuge sind gleich breit.
- In „Bewerten“ steht neben hoch gefilmtem Video ab 1200 px Breite zusätzlich die Liste aller Merkmale (320 px). Die Spalte ist dann höchstens 440 px breit.
- Die Spalte beim Bewerten zeigt Stand und Streifen, Gruppe und Kurztitel (mindestens 76 px), die Ampel als Reihe mit Feldern von 44 px, die Eingaben und einen Fuß von 48 px zum Blättern.
- „Fahrt“ und „Fazit“ zeigen beide Hälften untereinander, jede mit ihrer Überschrift.

### Startseite und andere Seiten

- **Startseite am Handy**: Kopf 44 px mit Wortmarke und Menü, darunter die Reports als Liste, der zuletzt geänderte zuerst. Ab neun Reports stehen sie unter Überschriften nach Zeit: „Diese Woche“, „Letzte Woche“, „Früher im Dezember“, dann nach Monat. Unten, beim Daumen, stehen „Weiter bei …“ für den letzten offenen Report und „Neuer Report“.
- **Startseite am PC**: Kopf 48 px, eine Tafel von höchstens 1040 px mit den Spalten `minmax(0, 1.7fr) 96px 96px 92px minmax(0, 1.3fr) 76px` und Zeilen von mindestens 54 px.
- **Übrige Seiten** (Impressum, Datenschutz, Installieren): eine Spalte von höchstens 640 px, Kopf 52 px, am PC 56 px, Innenabstand 16 px, am PC oben 32 px.

Die üblichen Abstände sind 4, 8, 12, 16 und 24 px. Der seitliche Rand ist am Handy 16 px, am PC 20 px im Blatt und 24 px in Bögen.

## Elevation & Depth

Flach. Kein Schlagschatten, keine Karte, keine Hebung. Tiefe entsteht durch Ton (Seite, Blatt, Fläche, Fläche tief, dunkle Videofläche) und durch zwei Ebenen über der Seite: den Vorhang hinter Bögen und den Schleier beim Ablegen einer Datei.

`box-shadow` zeichnet nur Ringe und Kanten ohne Unschärfe:
- **Gewählte Stufe in der Spalte**: 2 px Videofläche, dann 3 px Weiß, in beiden Schemata gleich, weil die Spalte neben dem Video steht.
- **Gewählte Stufe in der Reihe**: 2 px Blatt, dann 2 px Tinte.
- **Stufe in einem Report, der nur zu lesen ist**: 2 px Kante innen in ihrer Farbe.
- **Gelbes Farbfeld im hellen Schema**: 1 px Kante innen.

### Named Rules

**The Blatt-liegt-flach Rule.** Nichts wirft Schatten. Wer etwas hervorheben will, nimmt Tinte, eine Kante oder eine Tonfläche. Ein `box-shadow` mit Unschärfe ist ein Fehler.

## Shapes

Rechte Winkel. Flächen, Leisten, Bögen und Video haben 0 px Radius, Bedienelemente und Meldungen 2 px. Der einzige Kreis der Oberfläche ist der Ladekreisel, auch Aufzählungen tragen Quadrate.

- **Fase**: Der Kupferknopf ist unten rechts um 8 px abgeschrägt, wie das App-Symbol. Kein anderer Knopf trägt eine Fase.
- **Griff**: 36 × 3 px in der Farbe der Kante. Er sagt, dass sich etwas ziehen lässt: das Blatt an der Titelzeile, ein Bogen am Kopf.
- **Eckwinkel**: Bögen am PC tragen oben links und rechts je einen Winkel aus 2 px Tinte, 14 px lang, 8 px vom Rand. Der Schleier beim Ablegen trägt vier Winkel, 32 px lang und 3 px stark. Der leere Rahmen für Standbilder besteht nur aus vier Ecken von 12 px.
- **Linien**: 1 px in `border-soft` zwischen Zeilen, 1 px in `divider` über der Zeitleiste und unter dem Kopf.
- **Symbole**: 22 px, Strich 2,25 px, eckige Enden, Gehrung. In Knöpfen und Zeilen auch 18 oder 20 px, in Tasten 12 px, Abspielen 28 px am Handy und 24 px am PC.

## Components

### Ampel (Signature)
Vier Stufen in fester Reihenfolge: Grün, Gelb, Orange, Rot. Es sind vier Knöpfe mit `aria-pressed`. Erneutes Tippen auf die gewählte Stufe hebt sie auf.
- **Als Spalte** neben hoch gefilmtem Video und quer gehalten: Farbflächen ohne Wort. Der ganze Platz nimmt den Finger an, gezeichnet ist das Feld kleiner. Das gewählte Feld trägt den weißen Rahmen und einen Haken von 22 px. Sein Wort steht in der Titelzeile.
- **Als Reihe** unter quer gefilmtem Video, ohne Video und am PC: Felder von 48 px, am PC 44 px, mit dem Namen der Stufe. Das gewählte trägt den Rahmen in Tinte und einen Haken von 18 px vor dem Namen. Am PC steht auf den übrigen Feldern ihre Taste, 1 bis 4. Unter 360 px Breite und bei großer Schrift steht der Haken über dem Namen, damit „Orange“ in sein Feld passt.
- **Ziehen**: Man kann den Finger über die Ampel ziehen und auf der richtigen Stufe loslassen. Weiter als 56 px daneben ändert nichts.
- Gedrückt schrumpft das Feld auf 96 %.

### Streifen
Je gewähltes Merkmal ein Feld in seiner Farbe. Der Streifen zeigt den Stand und ist selbst kein Knopf; am Handy öffnet der ganze Kopf, in dem er steht, den Bogen „Inhalt“. Er ist im Kopf 4 px hoch, in der Liste der Startseite, in der Spalte am PC und bei „Weiter bei …“ 6 px, in der Tafel am PC 8 px. Das aktuelle Merkmal ist 4 px höher und, solange es offen ist, gedämpft grau.

### Blatt
Es trägt den Inhalt der Station. Hat es zwei Größen, zieht man es an der Titelzeile von der einen in die andere, oder man tippt auf den Kurztitel. Ein schneller Zug (über 0,3 px je ms) entscheidet nach seiner Richtung, ein langsamer nach der näheren Größe. Waagerecht gewischt wechselt das Merkmal: ab einem Viertel der Breite, oder schnell und ab 24 px. Am ersten und letzten Merkmal gibt das Blatt höchstens 12 % nach.

### Titelzeile
Links das Zeichen für „Inhalt“ (44 px breit), dann der Kurztitel in ein oder zwei Zeilen, rechts die Stufe als Wort und, wenn das Blatt zwei Größen hat, ein Winkel. Nach einer Bewertung läuft an der unteren Kante 500 ms lang eine Linie von 2 px in Stahlblau, dann kommt das nächste offene Merkmal. Im Menü lässt sich das abschalten („Nach der Ampel weiter“: „Von selbst“ oder „Mit Tipp“). Nach dem letzten steht hier „Alle Merkmale bewertet“ mit „Zum Fazit“.

### Zeitleiste
Die Knöpfe für Bild zurück und Bild vor sind 40 px breit, am PC 60 px. Die Spur ist 4 px hoch, der gespielte Teil Stahlblau, die Marke 4 × 18 px in Tinte. Über der Spur steht je Standbild ein Strich von 2 × 6 px. Rechts steht die Zeit in Mono.

### Werkzeugleiste
Am Handy liegen fünf gleich breite Felder nebeneinander: voriges Merkmal, Zeitlupe, Abspielen, Standbild, nächstes Merkmal. Unter Zeitlupe und Standbild steht ihr Name. An den Enden der Station führen die Pfeile in die nächste Station und nennen sie. Die gedrückte Zeitlupe ist Stahlblau auf Stahlblau-Tönung. Am PC sind es Abspielen, Zeitlupe und Standbild, jeweils mit Taste. Quer gehalten liegen die Werkzeuge auf der Videofläche in deren Farben. Beim Drücken schrumpft nur das Symbol, auf 88 %.

### Knöpfe
Mindestens 44 px hoch, am PC mit Maus 32 px; der große Hauptknopf 48 px, sein Treffer 56 px. Innenabstand 18 px, Radius 2 px.
- **Kupfer** (`marke`): Fläche Kupfer mit Fase. Unter der Maus Helligkeit 1,08.
- **Tinte** (`tinte`): Fläche Tinte. Unter der Maus die Farbe des Texts.
- **Leise** (`leise`): Grund Blatt, 1 px Kante. Unter der Maus Kante Stahlblau.
- **Zerstörend** (`weg`): Grund Blatt, Kante und Schrift in Fehler-Rot, nie gefüllt, damit er nicht wie das Rot der Ampel aussieht. Unter der Maus 5 % Tönung.
- **Flach** (`flach`): ohne Kante, für Symbole und Nebenwege. Unter der Maus Fläche.
- **Zustände**: gedrückt 97 %; gesperrt Deckkraft 0,4; beschäftigt `aria-busy`, ein Kreisel von 16 px und ein eigener Wortlaut („PDF wird erstellt“). Ein gesperrter Hauptknopf sagt, was fehlt („Dein Feedback fehlt noch“).
- **Druck überall**: Jedes Ziel antwortet, solange der Finger liegt. Zeilen und Flächen bekommen einen Schleier aus 10 % Tinte, Textknöpfe und Reiter verblassen auf 55 %, Standbilder schrumpfen auf 96 %. Eine Regel in `app.css` gilt für alles, was man antippen kann; nur was anders antwortet, sagt es selbst. Das Video antwortet, indem es spielt oder anhält.
- **Links am Fuß einer Seite** (Impressum, Datenschutz, „Feedback geben“) sind keine Knöpfe, aber überall 44 px hoch.

### Bögen
Ein Bogen fragt oder zeigt etwas über der Seite. Die Zurück-Geste und Esc schließen ihn.
- **Am Handy** kommt er von unten, höchstens 640 px breit und 88 % hoch, mit einem Kopf von 48 px und Griff. Man schließt ihn, indem man den Kopf nach unten zieht (ab 80 px, mit Schwung ab 24 px), auf den Vorhang tippt oder das Kreuz nimmt.
- **Am PC** steht er mittig, 520 px breit, höchstens 88 % der Höhe und 720 px hoch, mit 1 px Kante, Eckwinkeln, einem Kopf von 64 px und 24 px Rand.
- Der Inhalt rollt innen, Kopf und Fuß bleiben stehen. Der Hauptknopf eines Formulars steht im Fuß.
- Ein Bogen fragt beim Schließen nie. Was man in „Neuer Report“ gewählt hat, steht beim nächsten Öffnen wieder da, ein angefangenes Feedback auch nach dem Neuladen.
- Rückfragen nennen, was verloren geht und was bleibt. Links steht das Verb, das alles lässt, wie es ist („Behalten“), rechts die Tat, nie „Abbrechen“ und nie „OK“.
- Mit offener Tastatur steht der Bogen auf ihr.

### Band
Eine Zeile unter dem Kopf für den Zustand des ganzen Reports: Änderungen oder das Video sind nicht gespeichert, oder der Report ist hier nur zu lesen. Es steht immer nur das wichtigste Band da. Grund Fläche tief, Haarlinie unten, Symbol 20 px, Text 16px/21px, rechts höchstens ein Textknopf von 40 px Höhe. Das Band ist mindestens 40 px hoch, mit zwei Zeilen 50 px.

Das Band der Testinstanz steht ganz oben: weiße Schrift auf Tinte, 14px mit 600, in beiden Schemata.

### Meldungen
Sie stehen dort, wo sie hingehören, im Blatt oder im Bogen. Volle Kante von 1 px in der Farbe der Art, Symbol links, Radius 2 px, keine Tönung, kein Balken an der Seite. Hinweise in Stahlblau, sonst Erfolg, Warnung oder Fehler. Auch ein einzelner Satz steht in dieser Form. Nur was zu einem Feld oder einer Auswahl gehört, steht als roter Satz gleich darunter.

### Listen
Zeilen mit Haarlinien, die ganze Zeile ist das Ziel, wird unter der Maus zur Fläche und antwortet auf den Finger mit dem Schleier.
- **Maß**: Eine Zeile ist mindestens 48 px hoch, mit einer Nebenzeile 60 px, mit Maus 34 px. Links steht, was es ist, mit höchstens einer Nebenzeile, rechts der Wert, ganz außen das Richtungszeichen. In der Zeile steht kein Knopf.
- **Reports**: Name, darunter Datum und Fahraufgabe, ohne Aufgabe die Disziplin. Rechts „11 von 17“ in Mono und darunter der Streifen, 104 px breit.
- **Speicher**: Name und Datum, rechts die Größe des Videos. Die Zeile öffnet die Rückfrage „Video entfernen?“ als Bogen darüber. Über „Neuer Report“ nimmt die Rückfrage den Platz von „Speicher“ ein, damit nie drei Bögen übereinander liegen.
- **Merkmale**: Zeilen wie oben. Links ein Farbfeld von 12 × 24 px, rechts die Stufe als Wort oder „offen“. Die aktuelle Zeile liegt auf Fläche tief.
- **Merkmale wählen**: gleiche Höhe, Ankreuzfeld 20 px, gewählt Tinte mit Haken. Im Fuß stehen „Alle“, „Keines“ und „Fertig“.
- **Korrekturmaßnahmen**: Über den Feldern steht links die Menge („2 von 6“), rechts „Hinzufügen“ als Textknopf. Ohne Maßnahme sagt ein Satz, was hier stehen wird.
- **Rangfolge der Fehler**: Zeilen von mindestens 48 px mit Rang in Mono, Griff zum Ziehen, Text, einem Pfeil nach oben (nicht in Rang 1) und einem Minus zum Herausnehmen, beide 40 px breit. Das Minus ist das Gegenstück zum Plus in der Liste darüber. Die gezogene Zeile trägt 2 px Tinte, und die Ziffern zeigen schon beim Ziehen die neue Reihenfolge. Solange man zieht, ist das Wort „Hauptfehler“ in Rang 1 nicht zu sehen, sein Platz bleibt frei.

### Eingaben
- **Textfeld**: Grund Fläche, 1 px Kante, 2 px Radius, mindestens 44 px hoch, mit Maus 36 px, mehrzeilig mindestens 88 px. Der Feldname steht darüber. Bei einem Fehler wird die Kante rot und der Satz steht darunter. In einem Report, der nur zu lesen ist, bleiben Text und Haarlinie.
- **Umschalter** (Disziplin, Hell und Dunkel): gleich breite Segmente mit gemeinsamer Kante, gewählt Tinte.
- **Zähler**: Er erscheint ab 80 % der erlaubten Länge. Nur beim Hinweis steht er ab 500 von 600 Zeichen im Feldnamen: „Hinweis, noch 100 Zeichen“.

### Standbilder
96 px hoch, quer gefilmt 63 px, daneben die Zeit und die Knöpfe zum Bearbeiten und Entfernen. Am Handy stehen sie neben einem quer gefilmten Bild übereinander und die Zeit darunter. Leere Plätze zeigen vier Ecken im selben Format.

### Richtungszeichen
Zeilen und Textknöpfe zeigen am Ende, was sie öffnen, mit einem Symbol von 18 px in der Farbe des gedämpften Texts oder des Textknopfs:
- **Winkel nach rechts** (`winkel`): eine Seite oder eine Station.
- **Winkel nach oben über einer Linie** (`bogen`): ein Bogen.
- **Winkel nach unten** (`hoch`, um 180 Grad gedreht): klappt hier auf. Offen zeigt er nach oben; die Linie unterscheidet ihn vom Bogen.
- **Pfeil schräg nach oben**: verlässt die App. Er steht hinter den Links in den Rechtstexten.

Knöpfe mit Kante oder Fläche tragen keines, ihr Wort sagt, was sie tun. In der Tafel am PC fehlt es, dort zeigt die Zeile unter der Maus, dass sie ein Ziel ist. Das „i“ öffnet immer eine Erklärung im Bogen.

Der Pfeil links oben führt eine Ebene höher, aus dem Report zur Startseite. Das Kreuz rechts oben schließt einen Bogen und tut sonst nichts. Tooltips gibt es nicht, auch nicht am PC. Entfernen trägt den Papierkorb.

### Rückgängig
Was man entfernt und zurückholen kann, hinterlässt an seinem Platz einen Satz in gedämpfter Schrift (16px) und „Rückgängig“ als Textknopf (600, Stahlblau als Schrift). Der Platz bleibt so hoch, wie er war, damit nichts verrutscht. Alles Entfernte hat seine eigene Zeile, auch wenn mehreres nacheinander geht. Sie bleibt, bis man die Station oder das Merkmal verlässt oder etwas anderes ändert, nicht nur eine Zeit lang; weiteres Entfernen beendet sie nicht. So ist es bei Standbildern und Korrekturmaßnahmen.

### Standbild bearbeiten
Ein Bogen über das ganze Fenster, am PC höchstens 1160 × 820 px. Das Bild steht auf der Videofläche mit 12 px Luft ringsum, darunter die Bedienung; ist mehr Breite als Höhe da, steht sie rechts, 208 bis 300 px breit. Von oben: ein Satz, was der Finger gerade tut, der Regler für die Vergrößerung (wie die Zeitleiste, mit dem Wert in Mono) mit Rückgängig und Löschen, vier Werkzeuge mit Namen, das gewählte in Stahlblau auf `pulse-weak`, und am unteren Rand „Übernehmen“ in Tinte. Markierungen haben eine Farbe, 0,4 % der langen Kante Strichbreite und keinen Rand; die Griffe der gewählten sind weiße Quadrate von 11 px mit magentafarbener Kante. Den Ablauf regelt Spec 3 (`docs/superpowers/specs/2026-12-27-standbild-bearbeiten.md`).

### Vorschau des PDF
Papier auf der Videofläche. Am Handy steht der Anfang der ersten Seite mit 74 % der Breite da; ein Tipp öffnet alle Seiten im Bogen. Am PC stehen die Seiten untereinander, höchstens 714 px breit. Nach einer Änderung zeichnet sich die Vorschau neu, sobald 400 ms lang nichts mehr dazukommt.

### Ablegen
Am PC kann man eine Datei an jeder Stelle des Fensters ablegen. Solange sie darüber hängt, liegt der Schleier über dem Fenster: vier Eckwinkel, 24 px vom Rand, mittig eine Tafel mit Symbol (40 px), Titel und Satz. Passt die Datei nicht, sind Winkel und Kante grau, und nach dem Loslassen bleibt der Grund vier Sekunden stehen. Was beim Ablegen geschieht, regelt Spec 2, Abschnitt 10.

### Tasten
Am PC zeigt eine Kappe, welche Taste zu einem Bedienelement gehört: Mono 11px, 20 px hoch, auf der Ampel 18 px. Solange man schreibt, ruhen die Tasten, und die Kappen sind blass (Deckkraft 0,4). Die Belegung steht in Spec 2, Abschnitt 7.5.

### Fokus
Ring von 2 px mit 2 px Abstand in `pulse-text`, auf der Videofläche #9dc0e0. In Leisten und Zeilen, die bis an den Rand reichen, liegt er 2 px innen. Er erscheint nur bei Bedienung mit der Tastatur; Textfelder zeigen ihn immer.

### Hinweis bei Querformat
Ganze Fläche in der Farbe des Blatts: „Bitte halte das Handy hochkant. Quer geht nur beim Bewerten.“ In einem Report steht darunter „Zurück zum Bewerten“.

### PDF
A4 einspaltig, Rand 18 mm, unten 22 mm für den Fuß, 257 mm nutzbare Höhe. Die Stufe steht als Feld von 24 × 7,5 mm rechts neben dem Merkmal, mit ihrem Namen; nur Gelb und Orange tragen dort eine Kante. Merkmale trennt eine Haarlinie. Kupfer erscheint nur als Schrift (#a65422, 5,37:1 auf Weiß). Inhalt und Umbruch regelt Spec 1, Abschnitt 7.

## Motion

Bewegung zeigt, woher etwas kommt und wohin es geht.

| Zeit | Token | wofür |
|---|---|---|
| 100 ms | `--dur-druck` | Drücken eines Knopfs |
| 160 ms | `--dur-zustand` | Einrasten der Ampel, Nachrücken der Ränge, Schleier |
| 200 ms | `--dur-abgang` | ein Bogen geht |
| 280 ms | `--dur-auftritt` | ein Bogen kommt, Wechsel von Seite und Merkmal, Größe des Blatts |

Wege laufen mit der Kurve `cubic-bezier(0.16, 1, 0.3, 1)` und nur über `transform`, nie über Größe oder Abstand. Unter dem Finger folgen Blatt und Bogen ohne Verzögerung.

Eine Seite, die tiefer liegt, gleitet von rechts herein, der Rückweg von links; der Kopf steht dabei still. Die vier Stationen wechseln an Ort und Stelle, weil die eine seitliche Reihe den Merkmalen gehört. Beim Zurückkommen steht jeder Ort, wie man ihn verlassen hat: die Liste der Startseite, jede Hälfte einer Station und die Rechtstexte.

Zeiten und Wege der Bedienung:
- **500 ms** von der Bewertung bis zum nächsten offenen Merkmal. Eine Korrektur in dieser Zeit startet sie neu.
- **250 ms** nach dem Wechsel gehört eine andere Stufe noch zum vorigen Merkmal; **700 ms** lang zählt ein Tipp auf „Nächstes Merkmal“ nicht noch einmal.
- **350 ms und 24 px**: Was so schnell und so nah auf einen Tipp folgt, der etwas geöffnet, geschlossen oder gewechselt hat, bewirkt nichts.
- **12 px**: So weit geht der Finger, bis eine Geste beginnt. Waagerecht ist sie, wenn der waagerechte Weg mehr als das 1,5-Fache des senkrechten ist. An den äußeren 24 px des Fensters beginnt keine seitliche Geste, dort geht Android zurück.
- **300 px** auf dem Video sind vier Sekunden.

Am Handy kommt eine kurze Vibration dazu, 8 ms beim Wählen und 14 ms beim Abschließen, sonst nie. Was wozu zählt, regelt Spec 2, Abschnitt 7.6.

Bei `prefers-reduced-motion: reduce` sind alle Übergänge und Animationen aus. Die 500 ms bis zum nächsten Merkmal bleiben.

## Zielgrößen

| | Finger | PC mit Maus |
|---|---|---|
| Ampel, Werkzeuge, Knöpfe, Zeilen | mindestens 44 px | mindestens 32 px |
| Nebenrollen, etwa Entfernen, Zeitleiste, Textknöpfe | mindestens 40 px | mindestens 32 px |
| großer Hauptknopf | 56 px, gezeichnet 48 px | 56 px, gezeichnet 48 px |

„PC mit Maus“ heißt: ein Fenster ab 900 × 500 px und ein genauer Zeiger. Ein Tablet oder Laptop, den man mit dem Finger bedient, behält die Maße des Handys. In einem niedrigen Fenster quer sind auch die Werkzeuge nur 40 px hoch.

**The Treffer-größer-als-Strich Rule.** Was man sieht, darf kleiner sein als das, was man trifft. Die Zeitleiste ist 36 px hoch und nimmt den Finger noch 8 px weiter oben an; die Felder der Ampel sind kleiner gezeichnet als ihre Fläche.

## Do's and Don'ts

### Do:
- **Do** nimm Farben nur aus den Tokens und prüfe jede Änderung in beiden Schemata.
- **Do** halte Ziele für den Finger bei 44 px, in Nebenrollen bei 40 px.
- **Do** mach jede Stufe ohne Farbe erkennbar: am Platz, am Haken und am Wort.
- **Do** setze Text mit mindestens 4,5:1 und Kanten von Bedienelementen mit mindestens 3:1 gegen ihren Grund.
- **Do** gib allem, was auf der Videofläche liegt, deren Farben und `data-footage`.
- **Do** lass `lage.ts` rechnen, wo etwas steht, statt es im Baustein zu verschieben.
- **Do** gib jeder Geste einen Weg ohne Geste.
- **Do** schreib Schriftgrößen und Zeilenhöhen in `rem` und prüfe jede Ansicht bei 320 px mit doppelter Schrift.

### Don't:
- **Don't** setze Kupfer in „Bewerten“ oder auf mehr als einen Knopf je Seite.
- **Don't** fülle einen zerstörenden Knopf rot; nur Schrift und Kante.
- **Don't** nutze Statusfarben als Fläche.
- **Don't** ändere Ampelfarben je Schema.
- **Don't** verwende Schatten mit Unschärfe, Karten oder Radien über 2 px.
- **Don't** zeige ein 3K-Logo in der App; die Marke ist der Name in Bricolage.
- **Don't** schreibe Sätze in JetBrains Mono oder Schrift in `pulse`.
