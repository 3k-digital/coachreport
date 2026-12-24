# Warum bricht die Knopfreihe der Videoleiste bei 320 px Breite um?

Type: task
Status: resolved
Assignee: Claude
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Android, Chrome 159), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Abschnitt 2.1.

Spec 6.1 legt die Videoleiste auf zwei Zeilen fest: oben die Zeitleiste, unten von links Bild zurück, Abspielen, Bild vor, „Zeitlupe“, rechts „Standbild“. Jeder Knopf ist mindestens 44 px groß.

Gemessen bei 320 px Breite (per DevTools gesetzt, Schriftgröße des Geräts): Die Knöpfe stehen in zwei Reihen, „Standbild“ rutscht in eine eigene Reihe. Die Leiste ist damit 128 px hoch, es läuft nichts über. Tab und Web-App gleich.

Zu tun: Knopfreihe bei 320 px in eine Zeile bringen, ohne die 44 px zu unterschreiten (etwa engere Abstände oder kürzere Beschriftung nur bei dieser Breite), und mit einem Test bei 320 px absichern. Beleg: `runde-b/android-belege/tab-videoleiste-320px.png`.

## Antwort

Behoben in 9339b67 (Kilian 2026-12-18: fixen). Unter 360 px Breite der Leiste rücken die Knöpfe ohne Abstand zusammen und haben weniger Innenabstand; jeder bleibt mindestens 44 px. E2E in `tests/e2e/rate.spec.ts` bei 320 px mit Standardschrift. Mit der größeren Schrift des Handys noch nicht angesehen (Handy beim Fix nicht verbunden).
