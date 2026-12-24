# Muster-PDF (Ticket 20)

Wegwerf-Entwurf zu „Wie sieht das PDF aus?“ ([Ticket](../../../../.scratch/erste-fassung/issues/20-pdf-optik.md)). Kein Produktionscode. Alle Daten sind erfunden, die Standbilder sind gezeichnete Platzhalter ohne Personen. Die Merkmalstexte stammen aus dem Katalog von Arno Krombholz (Ski-Fassung).

## Ansehen

- `index.html` im Browser öffnen: Varianten umschalten, Graustufen und Handybreite einschalten.
- Oder direkt die Dateien unter `muster/`.

| Datei | Variante |
|---|---|
| `muster/abgenommen-quer.pdf` | abgenommen: einspaltig, Ampel als Feld, Markenschriften, quer gefilmt |
| `muster/abgenommen-hoch.pdf` | abgenommen, hoch gefilmt: Standbilder links, Hinweis daneben |
| `muster/verworfen-ampelleiste.pdf` | verworfen: Ampel als Leiste mit vier Feldern |
| `muster/verworfen-anordnung-wie-heute.pdf` | verworfen: Anordnung der Workshop-App im neuen Kleid |
| `muster/vergleich-eingebaute-schrift.pdf` | Vergleich: Helvetica und Courier aus jsPDF, nur zur Dateigröße |

## Neu erzeugen

1. Schriften als statische TTF nach `fonts/` legen (jsPDF braucht TTF, kein WOFF2): `Bricolage-SemiBold.ttf`, `Hanken-Regular.ttf`, `Hanken-SemiBold.ttf`, `JetBrainsMono-Regular.ttf`. Quelle: Google Fonts (SIL OFL 1.1). Der Ordner ist nicht eingecheckt.
2. `bun install`, dann `bun muster.ts`.
3. Platzhalter-Standbilder neu: `python standbilder.py`. Katalogtexte neu: `python katalog_ski.py PFAD/merkmale.md`.
