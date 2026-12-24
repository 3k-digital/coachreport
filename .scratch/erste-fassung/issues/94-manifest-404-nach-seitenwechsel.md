# Warum holt Chrome das Manifest nach einem Seitenwechsel unter /report/ und bekommt 404?

Type: task
Status: resolved
Assignee: Claude
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde B (Android, Chrome 159), Prüfblatt `runde-b/pruefblatt-runde-b.md`, Nebenbefunde.

`src/app.html` setzt `<link rel="manifest" href="%sveltekit.assets%/manifest.webmanifest">`. Im gebauten Bündel ist das ein relativer Pfad: `./manifest.webmanifest` auf der Übersicht, `../manifest.webmanifest` auf der Bewertungsseite. Nach einem Seitenwechsel innerhalb der App (`/` zu `/report/angaben`) bleibt das Link-Element stehen, der Browser löst `./` aber gegen die neue Adresse auf und holt `https://test.coachreport.3k-digital.de/report/manifest.webmanifest`. Antwort 404, Konsole: „Manifest fetch … failed, code 404“.

Mögliche Folge: kein Installationsangebot im Chrome-Menü auf Report-Seiten; die schon installierte Web-App ist nicht betroffen.

Zu tun: Pfad zum Manifest so setzen, dass er von jeder Seite gilt (absolut ab Wurzel der Instanz, wie `MANIFEST_PATH` in `src/lib/symbole.ts`), dabei prüfen, ob Symbole und andere Verweise im Kopf dasselbe Problem haben, und mit einem E2E-Test nach Seitenwechsel absichern.

## Antwort

Behoben in 5d8f133 (Kilian 2026-12-18: fixen). `src/app.html` verweist auf Manifest, beide Favicons und das Apple-Symbol ab der Wurzel. E2E in `tests/e2e/test-instance.spec.ts`: Nach einem Seitenwechsel innerhalb der App zeigen alle vier Verweise auf die Wurzel und laden.
