# Was gilt, wenn Samsung Internet die App abdunkelt?

Type: task
Status: resolved
Assignee: Claude
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Galaxy S21 FE, Android 16, Samsung Internet 31.0.0.81 auf Chromium 148), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Nachtrag 2026-12-19.

Läuft das Handy im dunklen Schema, dunkelt Samsung Internet helle Seiten selbst ab. Coachreport erscheint dann dunkel, obwohl die App nur ein helles Schema hat (`color-scheme: light` in `src/app.css`). Die Seite merkt davon nichts: `prefers-color-scheme: dark` trifft nicht zu.

Die Folge trifft den Kern der App. Die Ampel wird trüb: Grün wird dunkelgrün, Gelb braun, Orange und Rot rücken zusammen. Kupfer an der Hauptaktion wird dunkelrot. Das Video, die Standbilder und das PDF sind nicht betroffen. Belege: `runde-b/android-belege/samsung-internet-bewerten-abgedunkelt.png`, `samsung-internet-weitergeben-abgedunkelt.png`.

Eine Probe mit drei kleinen Seiten zeigt, dass eine Angabe zum Farbschema nichts ändert: `color-scheme: light` (wie heute), `only light` als Meta-Tag und in CSS sowie `light dark` mit festen Farben werden alle gleich abgedunkelt. Auf den Probeseiten sind Gelb und Orange kaum noch zu unterscheiden. Beleg: `runde-b/android-belege/samsung-internet-probe-farbschema.png`.

Samsung Internet steht in den Mindestfassungen ([Ticket 21](21-mindestfassungen.md)) nicht in den ersten beiden Stufen; es wird einmal je Runde geprüft.

Zu entscheiden:

1. Bekannte Grenze. README und Prüfblatt nennen sie, mit dem Weg, das Abdunkeln in Samsung Internet abzustellen (Einstellung des Browsers zum dunklen Modus für Websites). Kein Code.
2. Zusätzlich ein Hinweis in der App, wenn sie Samsung Internet am User-Agent erkennt. Ob das Abdunkeln gerade greift, kann die Seite nicht sicher feststellen, der Hinweis stünde also auch bei hellem Handy.
3. Einen Weg suchen, der das Abdunkeln für die Ampel umgeht (etwa Farbflächen als Bild oder Verlauf). Das ist eine Recherche mit offenem Ausgang und müsste auf dem Gerät belegt werden.

## Antwort

Bekannte Grenze (Kilian, 2026-12-19). Kein Code. Das README nennt sie unter „Bekannte Grenzen“ mit der Abhilfe, den dunklen Modus für Websites in Samsung Internet abzustellen oder Chrome zu nehmen; `docs/pruefblatt.md` nennt sie in der Zeile zum Bewerten in Abschnitt 2.3. Einen Hinweis in der App und die Suche nach einem Umweg gibt es nicht.
