# Wie installiert man eine Web-App unter iOS, und woran erkennt die App das?

Befunde zum Ticket [05-ios-installation](../issues/05-ios-installation.md). Stand der Recherche: 15.12.2026. Aktuell ist iOS 27 (die Apple-Hilfe führt die Seiten unter „iOS 27“).

Sicherheit: **hoch** = Erstquelle sagt es wörtlich und für die aktuelle Version. **mittel** = Erstquelle sagt es, aber für eine ältere Version, nur mittelbar, oder die Quelle ist eine Kompatibilitätsdatenbank. **niedrig** = nur Sekundärquellen. **nicht belegt** = keine tragfähige Quelle gefunden, steht in der Liste „Am Gerät zu prüfen“.

## Übersicht: Browser gegen Installationsweg, Erkennung, Offline

| Umgebung | Installationsweg (deutsch, soweit belegt) | Erkennung im Code | Offline (Service Worker, Cache Storage) |
|---|---|---|---|
| Safari auf iPhone (iOS 27) | „Seitenmenü“ › „Teilen“ (bei Tablayout „Unten“/„Oben“ direkt „Teilen“) › „Zu Home-Bildschirm hinzufügen“ › „Als Web-App öffnen“ an › „Hinzufügen“. **hoch** | Kein `CriOS`/`FxiOS`/`EdgiOS` im User-Agent; im Tab `display-mode: browser`, `navigator.standalone === false`. **mittel** | Service Worker und Cache Storage ja (seit iOS 11.3). Im Tab gilt die 7-Tage-Frist ohne Nutzung. **hoch** |
| Installierte Web-App (Home-Bildschirm) | – | `display-mode: standalone` (iOS ab 12.2), `navigator.standalone === true`. **mittel** | Eigener, von Safari getrennter Datenspeicher; von der 7-Tage-Frist ausgenommen; bevorzugt für dauerhaften Speicher. **hoch** |
| Chrome auf iOS | „Teilen“ rechts in der Adressleiste › „Zum Startbildschirm hinzufügen“ › „Hinzufügen“. Seit iOS 16.4 möglich. **hoch** (Google-Hilfe, ohne Versionsangabe) | `CriOS/` im User-Agent. **hoch** | Service Worker ja (WebKit-Webview mit Browser-Berechtigung, seit iOS 14). Fristen im Tab nicht eindeutig belegt. **mittel** |
| Firefox auf iOS | Teilen-Symbol in der Adressleiste › „Add to Home Screen“ › „Add“ (deutsche Beschriftung nicht belegt). **mittel** | `FxiOS/` im User-Agent, auf dem iPad fehlt das Token. **hoch** | wie Chrome auf iOS (gleiche Bauart). **mittel** |
| Edge auf iOS | Nur Sekundärquellen: Menü › „Teilen“ › „Zum Home-Bildschirm“. **niedrig** | `EdgiOS` im User-Agent. **hoch** | wie Chrome auf iOS. **mittel** |
| In-App-Browser (Messenger u. a.) | Mit Safari View Controller seit iOS 17 möglich, mit eigener WKWebView nicht. **mittel** | Keine offizielle Erkennung; Safari View Controller ist von Safari nicht unterscheidbar. **niedrig** | nicht belegt |
| Chrome auf Android | Dreipunkt-Menü › „Installieren und Verknüpfung erstellen“ › „Installieren“; `beforeinstallprompt`, ab Chrome 158 auch `<install>` und `navigator.install()`. **hoch** | `display-mode: standalone` | Service Worker ja; Details zu Speicher im Ticket 02. |
| Chrome am PC | Dreipunkt-Menü › „Streamen, speichern und teilen“ › „Seite als App installieren…“ oder Symbol „Installieren“ in der Adressleiste. **hoch** | `display-mode: standalone` | Service Worker ja. |
| Edge am PC | Symbol „App verfügbar“ in der Adressleiste oder „Einstellungen und mehr“ › „Weitere Tools“ › „Apps“ › „Installieren Sie diese Website als App“ (auch für Seiten ohne PWA). **hoch** | `display-mode: standalone`; Token `Edg` | Service Worker ja. |

## 1. Installation auf iOS

### Safari

Die Apple-Hilfe für das iPhone (Seiten für iOS 27) beschreibt den Weg so: In Safari die Website öffnen, auf die Taste „Seitenmenü“ und dann auf „Teilen“ tippen; ist das Tablayout „Unten“ oder „Oben“ eingestellt, direkt auf die Taste „Teilen“. In der Liste nach unten scrollen und „Zu Home-Bildschirm hinzufügen“ wählen. Fehlt der Eintrag, lässt er sich am Ende der Liste über „Aktionen bearbeiten“ ergänzen. Dann „Als Web-App öffnen“ aktivieren und „Hinzufügen“ tippen. Sicherheit: **hoch**.
Quellen: https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios (Seite „Website in eine App verwandeln“, iOS 27) und https://support.apple.com/de-de/guide/iphone/iph42ab2f3a7/ios (Lesezeichen, iOS 27).

Daraus folgt: Der Weg hängt in iOS 27 vom eingestellten Tablayout ab. Ein Hinweis in der App muss also beide Varianten nennen („Teilen“ direkt oder über das Seitenmenü). Wie das Seitenmenü-Symbol genau aussieht, ist nicht belegt.

### Änderung in iOS 26: jede Seite öffnet standardmäßig als Web-App

Seit iOS 26 und iPadOS 26 öffnet jede zum Home-Bildschirm hinzugefügte Website standardmäßig als Web-App. Wer lieber ein Lesezeichen will, schaltet beim Hinzufügen „Open as Web App“ aus, auch wenn die Seite als Web-App eingerichtet ist. Ein Manifest ist dafür nicht mehr nötig, die bisherigen Funktionen (Manifest, Service Worker) bleiben aber wirksam. Sicherheit: **hoch**.
Quelle: WebKit-Blog „WebKit Features in Safari 26.0“, 15.09.2025, https://webkit.org/blog/17333/webkit-features-in-safari-26-0/

Vorher (iOS 16.4 bis iOS 18) entschied das Manifest (`display: standalone` oder `fullscreen`) oder das Meta-Tag `apple-mobile-web-app-capable`, ob das Symbol als Web-App oder im Standardbrowser öffnet. Sicherheit: **hoch** für die Regel bis iOS 18 laut WebKit-Blog 17333 (Rückblick im selben Beitrag).

Folge für die Anleitung: Auf iOS 26 und neuer muss der Schalter „Als Web-App öffnen“ an bleiben. Wer ihn ausschaltet, bekommt ein Lesezeichen, das im Browser öffnet, also ohne getrennten Web-App-Speicher.

### Drittbrowser (Chrome, Firefox, Edge) seit iOS 16.4

Seit iOS und iPadOS 16.4 dürfen Drittbrowser „Add to Home Screen“ im Teilen-Menü anbieten. Seit derselben Version öffnen Home-Bildschirm-Lesezeichen im jeweils eingestellten Standardbrowser, Web-Apps dagegen als eigenständige Web-App. Sicherheit: **hoch**.
Quellen: WebKit-Blog „Web Push for Web Apps on iOS and iPadOS“, Februar 2023, https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ ; „WebKit Features in Safari 16.4“, März 2023, https://webkit.org/blog/13966/webkit-features-in-safari-16-4/

Der Browser muss die Funktion selbst einbauen. Für Firefox wurde das 2023 in einem GitHub-Fall von WebKit-Seite so erklärt, und es gab Berichte über einen fehlenden Eintrag (Firefox 119/120, iOS 17.1). Sicherheit: **niedrig** (Issue-Tracker), https://github.com/mozilla-mobile/firefox-ios/issues/15172

**Chrome auf iOS.** Die deutsche Chrome-Hilfe: Chrome öffnen, Website aufrufen, rechts in der Adressleiste auf „Teilen“, dann „Zum Startbildschirm hinzufügen“, Angaben bestätigen oder ändern, „Hinzufügen“. Die Verknüpfung öffnet die Website als Web-App, wenn eine verfügbar ist, sonst im Standardbrowser. Entfernen: Verknüpfung gedrückt halten, „Lesezeichen löschen“. Sicherheit: **hoch** für den Wortlaut der Hilfe, die Seite nennt aber kein Datum und keine iOS-Version.
Quellen: https://support.google.com/chrome/answer/9658361?hl=de&co=GENIE.Platform%3DiOS und https://support.google.com/chrome/answer/15085120?hl=de&co=GENIE.Platform%3DiOS

Auffällig: Google schreibt „Startbildschirm“, Apple „Home-Bildschirm“. Welche Beschriftung im Teilen-Blatt von Chrome unter iOS 27 tatsächlich steht und ob dort ebenfalls der Schalter „Als Web-App öffnen“ erscheint, ist **nicht belegt**. Laut Sekundärquellen kam die Funktion mit Chrome 115 (Juli 2023), **niedrig**.

**Firefox auf iOS.** Die Mozilla-Hilfe (englisch): Seite laden, Teilen-Symbol in der Adressleiste, im Teilen-Menü „Add to Home Screen“, Namen anpassen, oben rechts „Add“. Sicherheit: **mittel** (Erstquelle, aber ohne Datum und ohne deutsche Beschriftung).
Quelle: https://support.mozilla.org/en-US/kb/add-website-shortcut-your-home-screen-ios

**Edge auf iOS.** Eine Microsoft-Hilfeseite dazu wurde nicht gefunden. Sekundärquellen nennen: Menü (drei Striche unten rechts) › „Teilen“ › „Zum Home-Bildschirm“, teils mit abweichender Beschriftung oder fehlendem Eintrag je nach Version. Sicherheit: **niedrig**, Menüweg **nicht belegt**.

### Besonderheiten in der EU

Apple kündigte Anfang 2024 an, Web-Apps auf dem Home-Bildschirm in der EU mit iOS 17.4 abzuschalten (Begründung: Digital Markets Act und alternative Browser-Engines), und nahm das am 01.03.2024 zurück: Die bestehende Funktion bleibt in der EU erhalten und läuft weiter auf WebKit. Sicherheit: **mittel**. Die heutige Fassung der Apple-Seite „Update on apps distributed in the European Union“ enthält den Abschnitt nicht mehr (geprüft am 15.12.2026, deutsch und englisch); der Wortlaut ist nur über zeitgenössische Zitate belegt (9to5Mac, The Register, Apple-Entwicklerforum).
Quellen: https://developer.apple.com/support/dma-and-apps-in-the-eu/ (aktuell, ohne den Abschnitt), https://9to5mac.com/2024/03/01/apple-home-screen-web-apps-ios-17-eu/ , https://forums.developer.apple.com/forums/thread/745414?page=2

In der EU dürfen Browser seit iOS 17.4 eine eigene Engine statt WebKit verwenden. Ob ein Browser mit eigener Engine „Zum Home-Bildschirm“ anbieten kann, sagt die aktuelle Apple-Seite nicht. Eine Sekundärquelle vermutet, dass er es nicht kann. Sicherheit: **niedrig**. Für die gängigen Browser (Chrome, Firefox, Edge in ihrer WebKit-Fassung) ist keine EU-Abweichung belegt.
Quelle: https://developer.apple.com/support/alternative-browser-engines

## 2. Erkennung: installiert oder nicht, welcher Browser

### Läuft die Seite installiert?

- `@media (display-mode: standalone)` beziehungsweise `matchMedia('(display-mode: standalone)')` ist der Standardweg. Safari auf iOS unterstützt das laut MDN-Kompatibilitätsdaten seit iOS 12.2, Chrome seit 42, Firefox seit 47, Edge seit 79. Sicherheit: **hoch** für die Unterstützung, Quelle MDN (zuletzt geändert 20.04.2026), https://developer.mozilla.org/en-US/docs/Web/CSS/@media/display-mode und MDN-Kompatibilitätsdaten `css.at-rules.media.display-mode`.
- `window.navigator.standalone` ist eine ältere Apple-Eigenheit: ein schreibgeschützter Wahrheitswert, der angibt, ob die Seite im Standalone-Modus läuft. Apple dokumentiert ihn nur noch im archivierten „Safari Web Content Guide“ (Stand 2016). Sicherheit: **mittel**.
  Quelle: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html
- Gängig ist die Kombination `navigator.standalone === true || matchMedia('(display-mode: standalone)').matches`. Sicherheit: **niedrig** (Sekundärquelle progressivewebapps.com), logisch aber aus den beiden Erstquellen ableitbar.

Ob eine unter iOS 26+ ohne Manifest hinzugefügte Seite `display-mode: standalone` meldet (oder etwa `minimal-ui`, je nach Manifest), ist **nicht belegt**. Coachreport hat voraussichtlich ein Manifest; dann richtet sich der Modus nach dessen `display`-Wert.

### Welcher Browser auf iOS?

Alle Browser auf iOS (außerhalb der EU-Ausnahme) nutzen WebKit; der User-Agent ist der von Mobile Safari plus ein eigenes Token:

- **Chrome:** `CriOS/<Version>` statt `Version/<Version>`. Seit Chrome 85 enthält auch der Desktop-Modus („Desktopwebsite anfordern“) `CriOS/`. Sicherheit: **hoch**. Quelle: Chrome-Entwicklerdoku „User-Agent Strings“, Quelltext https://github.com/GoogleChrome/developer.chrome.com/blob/main/site/en/docs/multidevice/user-agent/index.md (Stand 09.11.2021; die Live-Seite gab am 15.12.2026 404).
- **Firefox:** `FxiOS/<Version>` auf iPhone und iPod; auf dem iPad ist der User-Agent identisch mit Safari, ohne `FxiOS`. Sicherheit: **hoch**. Quelle: MDN, zuletzt geändert 13.04.2026, https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/User-Agent/Firefox
- **Edge:** `EdgiOS` auf iPhone und iPad, `EdgA` auf Android, `Edg` am PC. Microsoft empfiehlt Feature-Erkennung oder User-Agent Client Hints statt User-Agent-Auswertung, nennt aber genau den Fall „Anleitung je Browser anzeigen“ als legitimen Grund für Browser-Erkennung. Sicherheit: **hoch**. Quelle: Microsoft Learn, Stand 02.09.2026, https://learn.microsoft.com/en-us/microsoft-edge/web-platform/user-agent-guidance
- **iPad:** Safari auf dem iPad meldet sich standardmäßig wie ein Mac-Safari. Das ist hier nur über den Firefox-Hinweis und den Chrome-Desktopmodus mittelbar belegt; die Erkennung „iPad mit Safari“ (etwa über `navigator.maxTouchPoints`) ist **nicht belegt**.

### In-App-Browser

- Seit iOS 17 bietet der Safari View Controller (der von vielen Apps genutzte eingebettete Safari) „Zum Home-Bildschirm“ an. Sicherheit: **mittel** (Erstquelle WebKit-Blog, 06.06.2023, Stand Beta), https://webkit.org/blog/14205/news-from-wwdc23-webkit-features-in-safari-17-beta/
- Apps mit eigener WKWebView (laut einer Sekundärquelle etwa Telegram, Viber, Instagram) bieten den Eintrag nicht. Sicherheit: **niedrig**.
- Eine offizielle Erkennung gibt es nicht. Safari View Controller sendet den Safari-User-Agent und ist von Safari nicht unterscheidbar; WKWebViews haben oft kein `Safari` im User-Agent, manche Apps hängen eigene Kennungen an. Alles das ist Heuristik. Sicherheit: **niedrig**. Wegweiser: https://github.com/andy-isd/ios-inapp-detection-js
- Welche Messenger welche Variante nutzen (insbesondere WhatsApp, Signal, Threema, Mail), ist **nicht belegt** und muss am Gerät geprüft werden.

## 3. Android und PC

- **`beforeinstallprompt`:** Chrome ab 61, Chrome Android ab 61, Edge ab 79; Firefox und Safari nicht. Das Ereignis ist nicht standardisiert (WICG-Entwurf). MDN rät inzwischen, für eigene Installationsknöpfe zuerst `<install>` oder `navigator.install()` zu nutzen und `beforeinstallprompt` nur als Rückfall. Sicherheit: **hoch**. Quelle: MDN, zuletzt geändert 10.12.2026, https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event und MDN-Kompatibilitätsdaten.
- **Web Install API (`<install>`, `navigator.install()`):** seit Chrome 158 (17.11.2026) und Edge 158 (19.11.2026), auch auf Android laut MDN-Kompatibilitätsdaten; nicht in Firefox und Safari. Das Element zeigt einen vom Browser gestalteten Knopf, `navigator.install()` braucht eine Berechtigung `web-app-installation` und eine Nutzeraktion. Sicherheit: **hoch** für die Versionen (MDN-Kompatibilitätsdaten), **mittel** für Details. Quellen: Edge-Blog 10.12.2026, https://blogs.windows.com/msedgedev/2026/12/10/making-the-web-a-better-place-to-discover-and-install-apps/ ; Spezifikation https://wicg.github.io/install-element/
- **Chrome auf Android, Menü:** Dreipunkt-Menü › „Installieren und Verknüpfung erstellen“ › „Installieren“. Deinstallieren über die Android-Einstellungen („Apps“ › „Alle Apps anzeigen“ › „Deinstallieren“). Sicherheit: **hoch**. Quelle: https://support.google.com/chrome/answer/9658361?hl=de&co=GENIE.Platform%3DAndroid
- **Chrome am PC:** Dreipunkt-Menü › „Streamen, speichern und teilen“ › „Seite als App installieren…“, auf manchen Seiten ein Symbol „Installieren“ rechts in der Adressleiste. Beim Deinstallieren lässt sich „Auch Daten aus Chrome löschen“ wählen, was darauf hinweist, dass Tab und installierte App am PC denselben Speicher nutzen. Sicherheit: **hoch** für den Menüweg, **mittel** für die Schlussfolgerung zum Speicher. Quelle: https://support.google.com/chrome/answer/9658361?hl=de&co=GENIE.Platform%3DDesktop
- **Edge am PC:** Bei einer installierbaren PWA erscheint das Symbol „App verfügbar“ in der Adressleiste, dann „Installieren“. Ohne Aufforderung: „Einstellungen und mehr“ › „Weitere Tools“ › „Apps“ › „Installieren Sie diese Website als App“, ausdrücklich auch für beliebige Websites. Deinstallieren über `edge://apps` › „Details“ › „Deinstallieren“, wahlweise mit Daten. Sicherheit: **hoch**. Quellen: https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/ux (Stand 02.09.2026) und https://support.microsoft.com/de-de/topic/install-manage-or-uninstall-apps-in-microsoft-edge-0c156575-a94a-45e4-a54f-3a84846f6113
- **Manifest-Voraussetzungen in Chromium:** HTTPS; `name` oder `short_name`; Icons in 192 px und 512 px; `start_url`; `display` mit `fullscreen`, `standalone`, `minimal-ui` oder `window-controls-overlay`; `prefer_related_applications` fehlt oder ist `false`; die Seite ist noch nicht installiert, und der Nutzer hat mindestens einmal geklickt und die Seite insgesamt 30 Sekunden angesehen. Ein Service Worker mit `fetch`-Handler wird nicht mehr verlangt. Für `navigator.install()` ohne Argument braucht das Manifest ein `id`. Sicherheit: **hoch** für die Liste (web.dev), **niedrig** für den genauen Wegfall der Service-Worker-Pflicht (Chrome 108/112, nur Sekundärquelle). Quelle: https://web.dev/articles/install-criteria

## 4. Offline in jeder Variante

- **Safari-Tab:** Service Worker und Cache Storage seit iOS 11.3. Sicherheit: **hoch** (MDN-Kompatibilitätsdaten `api.ServiceWorker`, `api.CacheStorage`).
- **7-Tage-Frist:** WebKits Tracking-Schutz löscht alle per Skript schreibbaren Daten einer Website nach sieben Tagen Safari-Nutzung ohne Interaktion mit dieser Website. Ausdrücklich betroffen: IndexedDB, LocalStorage, SessionStorage, Media Keys sowie „Service Worker registrations and cache“. Der Vorrat des Service Workers fällt also unter dieselbe Frist wie der übrige Speicher. Sicherheit: **hoch**. Quelle: https://webkit.org/tracking-prevention/ (ohne Datum, gültig seit iOS 13.4 laut https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/, März 2020).
- **Installierte Web-App:** Die Erstpartei-Domain einer Home-Bildschirm-Web-App ist von der 7-Tage-Frist ausgenommen, ihre Daten sind von Safari getrennt. Sicherheit: **hoch**. Quelle: https://webkit.org/tracking-prevention/ . Damit ist nebenbei belegt, dass Safari-Tab und installierte Web-App sich den Speicher nicht teilen (Frage aus Ticket 02).
- **Kontingente:** Seit iOS 17 / Safari 17 bekommt ein Ursprung in Browser-Apps bis zu 60 % des Gerätespeichers, alle Ursprünge zusammen bis zu 80 %; andere Apps mit Webview 15 % beziehungsweise 20 %. Eine installierte Web-App hat dieselben Kontingente wie im Browser. Die Kontingente gelten für localStorage, Cache API, IndexedDB, Service Worker und File System zusammen; eine eigene Grenze nur für den Service-Worker-Vorrat nennt die Quelle nicht. Überschreiten wirft `QuotaExceededError`. Sicherheit: **hoch** (Stand August 2023, iOS 17). Quelle: WebKit-Blog „Updates to Storage Policy“, 10.08.2023, https://webkit.org/blog/14403/updates-to-storage-policy/
- **Räumung:** Bei überschrittenem Gesamtkontingent, Speicherdruck oder längerer Nichtnutzung räumt WebKit ganze Ursprünge, am längsten ungenutzte zuerst. Ursprünge im dauerhaften Modus (`navigator.storage.persist()`) oder mit offener Seite können ausgenommen werden; WebKit gewährt `persist()` nach Heuristiken, etwa ob die Seite als Home-Bildschirm-Web-App läuft. Sicherheit: **hoch**. Quelle wie oben. Details gehören zu Ticket 02.
- **Chrome, Firefox, Edge auf iOS (Tab):** Service Worker stehen in WKWebView nur Apps mit „App-Bound Domains“ oder mit der Web-Browser-Berechtigung zur Verfügung, seit iOS 14. Chrome, Firefox und Edge haben diese Berechtigung. Sicherheit: **mittel** (MDN-Kompatibilitätsdaten `api.ServiceWorker`, Eintrag `webview_ios`; Apple selbst dokumentiert das nicht). Der Tracking-Schutz ist seit iOS 14 in allen WKWebView-Apps standardmäßig aktiv; Browser-Apps mit Standardbrowser-Berechtigung bieten dafür einen Schalter in den Einstellungen. Quelle: WebKit-Blog „App-Bound Domains“, 26.06.2020, https://webkit.org/blog/10882/app-bound-domains/ . Ob dort die 7-Tage-Frist genauso greift wie in Safari, ist **nicht belegt**. Ob die Kontingentregel „Browser-Apps 60 %“ auch für Chrome auf iOS gilt (die Quelle unterscheidet nur „browser apps“ und „other apps“), ist **mittel**, nicht ausdrücklich belegt.
- **Von Chrome aus installierte Web-App:** Laut Google öffnet die Verknüpfung als Web-App, wenn eine verfügbar ist; laut WebKit (iOS 16.4) laufen auch aus Drittbrowsern hinzugefügte Web-Apps als Home-Bildschirm-Web-App, also im selben WebKit-Rahmen wie aus Safari hinzugefügte. Sicherheit: **mittel**. Ob das unter iOS 26+ in Chrome ebenfalls mit Schalter „Als Web-App öffnen“ läuft, ist **nicht belegt**.

## 5. iOS-Update, Entfernen vom Home-Bildschirm, Websitedaten löschen

- **iOS-Update:** Keine Erstquelle gefunden, die sagt, was ein iOS-Update mit einer installierten Web-App und ihren Daten macht. **nicht belegt**.
- **Entfernen vom Home-Bildschirm:** Die Chrome-Hilfe nennt als Weg „Lesezeichen löschen“ nach langem Drücken. Dass dabei auch der getrennte Speicher der Web-App gelöscht wird, sagen nur Sekundärquellen (DZone, daftplug, progressivewebapps.com). Die Apple-Hilfe sagt dazu nichts. Sicherheit: **niedrig**.
- **Websitedaten in den Safari-Einstellungen löschen:** Da der Web-App-Speicher von Safari getrennt ist (WebKit, **hoch**), liegt nahe, dass das Löschen von Safari-Websitedaten die Web-App nicht trifft. Eine Sekundärquelle sagt genau das („not necessarily“). Ob die Web-App in den Einstellungen unter Safari › „Websitedaten“ überhaupt erscheint und ob sie dort mitgelöscht wird, ist **nicht belegt**. Den genauen Menüweg in iOS 27 habe ich nicht geprüft.
- **Mac zum Vergleich:** Beim Hinzufügen zum Dock kopiert Safari auf dem Mac nur die Cookies in die Web-App, keine anderen lokalen Daten. Für iOS sagt die Quelle das nicht. Quelle: https://webkit.org/blog/14205/news-from-wwdc23-webkit-features-in-safari-17-beta/ . Für Coachreport heißt das sinngemäß (**mittel**, gestützt auf die Speichertrennung): Was im Safari-Tab eingegeben wurde, ist in der danach installierten App nicht zu sehen.

## Am Gerät zu prüfen

1. iOS 27, Safari: Aussehen und Lage der Taste „Seitenmenü“ in der Standard-Tabansicht; Position von „Zu Home-Bildschirm hinzufügen“ im Teilen-Blatt.
2. iOS 27, Chrome: genaue deutsche Beschriftung („Zum Home-Bildschirm“ oder „Zum Startbildschirm hinzufügen“), ob der Schalter „Als Web-App öffnen“ erscheint und standardmäßig an ist, ob die Web-App danach standalone läuft.
3. iOS 27, Firefox und Edge: Menüweg und deutsche Beschriftung, ob der Eintrag überhaupt erscheint.
4. Messenger (WhatsApp, Signal, Telegram, Instagram, Mail-Apps): Öffnet ein Link im Safari View Controller, in eigener Webview oder in Safari? Gibt es „Zum Home-Bildschirm“? Was steht im User-Agent?
5. Wert von `display-mode` und `navigator.standalone` in der installierten Web-App, die aus Safari und aus Chrome hinzugefügt wurde.
6. iPad: User-Agent von Safari, Chrome und Firefox; Erkennung als iPad.
7. Chrome auf iOS im Tab: Bleibt der Offline-Vorrat nach mehr als sieben Tagen ohne Besuch erhalten?
8. Web-App vom Home-Bildschirm entfernen und neu hinzufügen: Sind die Daten weg?
9. Safari-Websitedaten löschen: Bleiben die Daten der installierten Web-App erhalten?
10. Nach einem iOS-Update (Punktversion): Bleiben Web-App und Daten erhalten?
11. Offline-Start der installierten Web-App im Flugmodus, wenn sie aus Safari und wenn sie aus Chrome hinzugefügt wurde.

## Was das für die Entscheidung heißt

- Auf iOS gibt es keinen Installations-Knopf aus der Seite heraus: kein `beforeinstallprompt`, kein `<install>`, kein `navigator.install()` in Safari. Ein Hinweis muss den Menüweg in Worten (und gegebenenfalls Bildern) zeigen. Auf Android und am PC kann die App dagegen seit Chrome und Edge 158 einen eigenen Installationsknopf anbieten, mit `beforeinstallprompt` als Rückfall.
- Der Safari-Weg hängt in iOS 27 vom Tablayout ab, und seit iOS 26 entscheidet ein Schalter beim Hinzufügen, ob eine Web-App oder ein Lesezeichen entsteht. Ein Hinweis, der den Schalter nicht erwähnt, kann zu einem Lesezeichen führen, das im Browser öffnet.
- Chrome, Firefox und Edge auf iOS lassen sich per User-Agent sicher erkennen (`CriOS`, `FxiOS` außer iPad, `EdgiOS`). In-App-Browser lassen sich nicht zuverlässig erkennen. Offen ist, ob man dort auf „In Safari öffnen“ verweist oder den Fall nicht eigens behandelt.
- Für die Offline-Tauglichkeit unterscheiden sich die Varianten deutlich: Im Safari-Tab gilt die 7-Tage-Frist auch für den Service-Worker-Vorrat, die installierte Web-App ist ausgenommen und hat eigenen Speicher. Für Chrome-Tabs auf iOS ist die Frist nicht geklärt. Das stützt eine deutliche Aufforderung zur Installation, sagt aber nichts darüber, wie aufdringlich sie sein soll.
- Weil Tab und installierte Web-App auf iOS getrennten Speicher haben, ist die Reihenfolge wichtig: Was vor der Installation im Tab angelegt wurde, fehlt danach in der App. Ob der Hinweis deshalb vor dem ersten Report kommen oder die Arbeit im Tab sperren soll, ist eine Gestaltungsfrage für Ticket 12.
- Für Android und PC verlangt Chromium ein Manifest mit Icons in 192 und 512 px, `start_url`, `display` und für die neue Install-API ein `id`. Das ist Umsetzungsdetail, kein Entscheidungspunkt.
