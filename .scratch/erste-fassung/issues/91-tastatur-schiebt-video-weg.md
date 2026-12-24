# Warum schiebt die offene Tastatur am Android-Handy das Video aus dem Bild?

Type: task
Status: resolved
Assignee: Claude
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Android, Chrome 159, Samsung SM-G990B), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Abschnitt 2.1.

Spec 6.2 sagt zur offenen Tastatur: „Videoleiste und Fuß verschwinden, das hoch gefilmte Video schrumpft auf rund 27 % der Höhe, das Feld bleibt über der Tastatur sichtbar.“

Gemessen nach einem echten Tipp auf „Hinweis“: Das Feld ist sichtbar, aber Chrome schiebt den sichtbaren Ausschnitt nach unten. Im Tab bleiben vom Video 31 von 216 px sichtbar, in der Web-App 0 px. Das Viewport-Meta-Tag in `src/app.html` hat kein `interactive-widget`; Chrome für Android verkleinert deshalb nur den sichtbaren Ausschnitt, nicht das Layout, und das Layout für „Tastatur offen“ greift nicht.

Zu tun: Ursache bestätigen (Erkennung der offenen Tastatur und Viewport-Verhalten), dann so umsetzen, dass Spec 6.2 auf Android Chrome gilt, etwa mit `interactive-widget=resizes-content` oder über `visualViewport`. Prüfen, dass iPhone (Safari) davon nicht leidet. Belege: `runde-b/android-belege/tab-tastatur-offen.png`, `runde-b/android-belege/app-tastatur-offen.png`.

## Antwort

Behoben in c3072c3 (Kilian 2026-12-18: fixen). `interactive-widget=resizes-content` scheidet aus: Es verkleinert die Fensterhöhe, ein Tablet quer fiele beim Tippen unter 500 px und spränge ins Handy-Layout mit Querformat-Hinweis. Stattdessen legt `src/lib/app/keyboard.ts` die Tastatur über die App (VirtualKeyboard-API, `overlaysContent`), `.app` verkleinert sich um `env(keyboard-inset-height)`, und das Feld mit Fokus rollt bei jeder Änderung der Tastatur in den Blick. Browser ohne die API (Safari) bleiben bei ihrem Verhalten. E2E: `tests/e2e/keyboard.spec.ts`. Am echten Handy noch nicht angesehen (Handy beim Fix nicht verbunden); das prüft Punkt 4 der Handliste in Runde B.
