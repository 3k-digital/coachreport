# Werden Standbilder kleiner Videos auf 960 px hochgerechnet?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Entstanden beim Review von Task 15 des Plans (Video annehmen, Einzelbild und Standbild).

Spec 4.2 und 5.5 sagen: Standbilder haben „960 px an der langen Kante“ und höchstens 300 KB. Eine Ausnahme für Videos, deren lange Kante kürzer ist, nennt der Spec nicht. Der Code folgt heute dem Wortlaut: Ein Video mit 854 × 480 ergibt ein Standbild mit 960 × 540, hochgerechnet.

Hochrechnen bringt keine Einzelheit dazu, kostet aber Bytes in IndexedDB und in der Report-Datei und kann leicht weichgezeichnet wirken. Das Format der Report-Datei erlaubt schon heute Kanten von 16 bis 960 px, und die Schleife, die zu große Bilder verkleinert, erzeugt ohnehin kleinere Kanten.

Betroffen sind nur Videos mit einer langen Kante unter 960 px: ältere oder stark komprimierte Aufnahmen, Bildschirmaufnahmen, weitergeleitete Clips aus Messengern. Handyvideos haben heute mindestens 1280 px.

Zu entscheiden:

- **Vorschlag:** höchstens 960 px, nie größer als das Video selbst. Kürzere Videos behalten ihre eigene Kante. Spec 4.2 und 5.5 bekommen den Zusatz „höchstens“.
- **Alternative:** beim Wortlaut bleiben und immer auf 960 px rechnen. Preis: größere Dateien ohne Gewinn. Für das PDF macht es keinen Unterschied: Es setzt jedes Standbild nach seinem Seitenverhältnis auf eine feste Breite (`stillSize` in `src/lib/pdf/layout.ts`), unabhängig von der Pixelzahl; ein kleines Bild wirkt dort nur etwas weicher.

Betroffen: Spec 4.2 und 5.5, `src/lib/video/still.ts`.

## Answer

Entschieden von Kilian am 2026-12-17: wie vorgeschlagen. Standbilder haben höchstens 960 px an der langen Kante und werden nie größer als das Video selbst. Spec 4.2 und 5.5 sagen jetzt „höchstens“. Der Code in `src/lib/video/still.ts` folgt mit einem eigenen Commit.
