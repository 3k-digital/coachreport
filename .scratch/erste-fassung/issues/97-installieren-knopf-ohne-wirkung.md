# Warum löst der Knopf „Installieren“ in Edge nichts aus, und was zeigt die App, wenn der Browser nicht installieren lässt?

Type: task
Status: resolved
Assignee: Claude (Kilian 2026-12-20: go)
Blocked by: —
Part of: ../map.md

## Question

Entstanden in Runde A (Windows 11, Edge 159), Prüfblatt `runde-a/pruefblatt-windows.md` auf master, Zeile „Seite als App installieren“. Geprüft wurde am 2026-12-20 die App, die die Testinstanz inzwischen ausliefert, nicht die Probeseite.

Kilian hat in der Übersicht den leisen Knopf „Installieren“ gedrückt (Spec 9.3), und es geschah nichts: kein Dialog, keine Meldung, der Knopf blieb stehen. Über die Edge-Funktion „App installieren“ im Browsermenü ließ sich die App installieren (eigenes Fenster „Coachreport Test“).

Zwei Fragen:

1. Warum bleibt der Knopf wirkungslos?
2. Was zeigt die App, wenn der Browser das Installieren ablehnt? Heute zeigt sie nichts.

## Befund

### Ursache: Das Manifest hat kein Feld `id`

`watchInstall()` in `src/lib/app/install.ts` nimmt `navigator.install()`, sobald es die Funktion gibt, und ruft es ohne Argumente auf. Diese Form installiert das aktuelle Dokument. Laut der Web-Install-Erklärung von Microsoft Edge (`MSEdgeExplainers/WebInstall/explainer.md`) gilt dafür: Hat das Manifest kein Feld `id`, lehnt der Browser mit `DataError` ab. Die Erklärung sagt außerdem, dass die argumentlose Form ein `id` im Manifest voraussetzt.

Das Manifest der Testinstanz (`/manifest.webmanifest`, erzeugt von `build/manifest.ts`) hat `name`, `short_name`, `start_url`, `scope`, `display`, Farben und Symbole, aber kein `id`.

Den Fehler fängt `install()` in `watchInstall()` mit einem leeren `catch` ab und gibt `false` zurück, gedacht für den Abbruch durch den Nutzer (`AbortError`). `InstallButton.svelte` wertet das Ergebnis nicht aus. So endet der Klick ohne jede Spur.

Die Browsermenü-Installation braucht kein `id`, deshalb ging sie.

### Beleg (Playwright, sichtbares Fenster, frisches Profil, 2026-12-20)

Ein Skript öffnet `https://test.coachreport.3k-digital.de/` (Stand `0.1.0+e8ae43a`), hängt sich vor dem Laden um `navigator.install` und protokolliert Aufruf und Ergebnis. Dann klickt es den Knopf „Installieren“.

| Lauf | `navigator.install` | `id` im Manifest | Ergebnis nach dem Klick |
|---|---|---|---|
| Edge 159, Manifest wie ausgeliefert | Funktion | keins | `install()` mit 0 Argumenten, Nutzergeste aktiv; abgelehnt mit `DataError: The data provided does not meet requirements.` Knopf bleibt, nichts sichtbar. |
| Edge 159, Manifest per `page.route` um `"id": "/"` ergänzt | Funktion | `/` | Keine Ablehnung; der Aufruf bleibt offen (Edge zeigt seinen Installationsdialog), der Knopf steht derweil ausgegraut auf „beschäftigt“. Das passt zur Notiz in `prototype/geraetetest/README.md`, dass der Dialog von `navigator.install()` in Edge offen bleibt. |
| Chrome 159, Manifest wie ausgeliefert | Funktion | keins | wie Edge: `DataError`, Knopf bleibt. |

Damit ist auch Chrome am PC betroffen, nicht nur Edge. Ob Chrome auf Android `navigator.install` schon anbietet, ist nicht geprüft (skipped: kein Gerät in dieser Session); dort wäre derselbe Fehler zu erwarten, sonst greift `beforeinstallprompt`.

Die Unit-Tests in `src/lib/app/install.test.ts` täuschen `navigator.install` vor und decken diesen Fall nicht ab; das Manifest prüft dort niemand auf `id`.

## Fix-Vorschlag

1. **Manifest:** `id: '/'` in `build/manifest.ts` setzen, für beide Instanzen. Ohne `id` leitet der Browser die Kennung der App aus `start_url` ab, das ist hier ebenfalls `/`. Mit `id: '/'` bleibt die Kennung also gleich, und eine schon über das Browsermenü installierte App wird nicht zu einer zweiten. Dazu ein Test, dass das erzeugte Manifest `id` enthält.
2. **Ablehnung sichtbar machen (Frage 2):** In `watchInstall()` den Abbruch durch den Nutzer (`AbortError`) von allen anderen Fehlern trennen.
   - `AbortError`: wie heute, der Knopf bleibt still stehen.
   - Jeder andere Fehler (`DataError`, `NotAllowedError`, `InvalidStateError`, Unbekanntes): Der Knopf verschwindet, und an seiner Stelle steht ein Satz wie „Der Browser lässt hier nicht direkt installieren. Im Browsermenü findest du ‚App installieren‘.“ Der Wortlaut ist erfunden und gehört vor dem Go-live noch zu Kilian.
   - Das gilt genauso für `prompt()` im Zweig `beforeinstallprompt`.
3. **Spec 9.3 ergänzen:** ein Satz, was die App zeigt, wenn der Browser das Installieren ablehnt.
4. **Prüfung:** Unit-Test für die Fehlerarten in `install.test.ts`; danach Runde A, Zeile „Seite als App installieren“, in Edge und Chrome wiederholen. Der Edge-Dialog lässt sich per Playwright nur öffnen, nicht bestätigen; das Bestätigen bleibt ein Handgriff.

Code ändern, committen und deployen erst nach Kilians Go.

## Answer

Umgesetzt nach dem Fix-Vorschlag (Kilian 2026-12-20: go), Punkte 1 bis 3; Punkt 4 bis auf den Handgriff an der Testinstanz.

1. **Ursache:** Das Manifest hatte kein `id`, deshalb lehnte `navigator.install()` in Edge und Chrome 159 mit `DataError` ab, und `watchInstall()` schluckte den Fehler. `build/manifest.ts` setzt jetzt `id: "/"` für beide Instanzen, die Kennung, die der Browser vorher aus `start_url` ableitete.
2. **Ablehnung:** `watchInstall()` nimmt einen zweiten Rückruf `onRefused`. Ein `AbortError` lässt den Knopf stehen. Jeder andere Fehler von `navigator.install()` und ein scheiternder `prompt()` von `beforeinstallprompt` nehmen das Angebot weg und melden die Ablehnung. Die Übersicht zeigt dann statt des Knopfs: „Der Browser lässt die App von hier aus nicht installieren. Über das Menü des Browsers geht es meist trotzdem.“ Den Wortlaut habe ich erfunden; er steht im Code mit diesem Vermerk und vor dem Go-live noch einmal bei Kilian.
3. **Spec:** 9.3 nennt Abbruch und Ablehnung, 13.3 das `id`.

Geprüft:

- Unit-Tests: `build/manifest.test.ts` (Manifest hat `id: "/"`), `src/lib/app/install.test.ts` (Fehlerarten, Abbruch, `prompt()`). Vor der Änderung rot, danach grün; ganze Suite 614 grün, `bun run check` ohne Fehler.
- E2E `tests/e2e/install.spec.ts`: Ablehnung ersetzt den Knopf durch den Satz, Abbruch lässt ihn stehen; mit `test-instance.spec.ts` 21 grün.
- Edge 159, sichtbar, lokaler Test-Build (`build:test`, `vite preview`): Mit dem echten `navigator.install()` kommt keine Ablehnung mehr, der Aufruf bleibt offen und der Knopf steht auf „beschäftigt“, solange der Dialog des Browsers steht. Mit vorgetäuschtem `DataError` verschwindet der Knopf und der Satz steht im Fuß der Übersicht (Bildschirmfoto gesehen).

Offen bleibt nur der Handgriff: nach dem nächsten Deploy der Testinstanz in Edge und Chrome den Knopf drücken und den Dialog bestätigen (Prüfblatt Runde A, Zeile „Seite als App installieren“). Playwright kann den Dialog öffnen, aber nicht bestätigen.

## Comments
