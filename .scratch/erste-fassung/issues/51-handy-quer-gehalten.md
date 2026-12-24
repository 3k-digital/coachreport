# Was zeigt die App, wenn das Handy quer gehalten wird?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: 19
Part of: ../map.md

## Question

Das Handy-Layout gibt es nur hochkant, ein Querformat-Layout am Handy steht in der Karte unter „Out of scope“. Aufgetaucht in „Wie sieht die App am Handy aus: Übersicht, Navigation, Bewerten?“ (`18-handy-oberflaeche.md`): Dort bleibt das Video beim Bewerten fest am oberen Rand stehen. Wird das Handy gedreht, ist der Bildschirm nur noch rund 360 px hoch, und Video samt Videoleiste füllen ihn ganz.

- Sperrt die Web-App die Ausrichtung über das Manifest? Android hält sich in der installierten Web-App daran, das iPhone und der Tab im Browser nicht.
- Was zeigt die App, wo die Sperre nicht greift: das Handy-Layout unverändert, einen Hinweis „Bitte hochkant halten“ oder beim Bewerten nur das Video groß?
- Woran erkennt die App den Fall, ohne ein quer gehaltenes Tablet oder ein kleines PC-Fenster zu treffen (Breite, Höhe, Zeigerart)?
- Passt die Antwort zum Umschaltpunkt zwischen Handy-Layout und breitem Layout aus „Wie sieht die App am PC aus?“ (`19-pc-oberflaeche.md`)?

## Comments

**2026-12-16:** `19-pc-oberflaeche.md` ist gelöst. Das breite Layout gilt ab 1024 px Breite und mindestens 500 px Höhe der Fensterfläche. Ein quer gehaltenes Handy bleibt damit beim Handy-Layout, auch wenn es breiter als 1024 px ist. Die Frage nach der Erkennung ist so weit beantwortet, wie die Annahme hält, dass kein quer gehaltenes Handy 500 px Höhe erreicht. Offen bleibt, was es zeigt: Im Entwurf füllt das Video bei 932 × 430 px die ganze Höhe (`../prototype/pc-oberflaeche/screenshots/59-handy-quer-gehalten-932x430-bleibt-handy-layout.png`).

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16.

**Ausgangslage:** Seit `19-pc-oberflaeche.md` gilt das breite Layout erst ab 1024 px Breite und 500 px Höhe. Ein quer gehaltenes Handy bleibt damit beim Handy-Layout. Das geprüfte Android-Handy hat quer 832 × 384 px, im Entwurf füllt das Video beim Bewerten dann die ganze Höhe.

1. **Keine Sperre über das Manifest.** Die Web-App legt keine Ausrichtung fest. Eine Sperre auf Hochformat griffe nur in der installierten App auf Android und zwänge dort auch Tablets ins Hochformat, die quer das breite Layout bekommen sollen. Auf dem iPhone und im Tab braucht die App ohnehin eine eigene Antwort, also gilt überall dieselbe.
2. **Ein Hinweis über der ganzen App.** Hält man das Handy quer, deckt ein Hinweis die ganze Fläche, auf jeder Seite, auch auf der Installationsseite und über dem Band der Testinstanz. Er verschwindet von selbst, sobald das Handy wieder hochkant steht.
3. **Wortlaut und Aussehen:** eine ruhige Fläche im hellen Schema mit einem Dreh-Symbol und zwei Sätzen: „Bitte halte das Handy hochkant. Coachreport gibt es am Handy nur im Hochformat.“ Es gibt keinen Knopf zum Wegtippen, weil dahinter das unbrauchbare Layout läge.
4. **Erkennung:** Der Hinweis erscheint, wenn drei Bedingungen zusammen gelten: Der Bildschirm steht im Querformat, die Fensterfläche ist unter 500 px hoch, und das Hauptzeigegerät ist der Finger (`pointer: coarse`). Das Querformat liest die App an der Ausrichtung des Bildschirms ab und nicht am Seitenverhältnis des Fensters, damit eine offene Tastatur im Hochformat den Hinweis nicht auslöst.
5. **Wen die Erkennung nicht trifft:** Ein niedriges PC-Fenster bleibt beim Handy-Layout als Spalte. Ein Tablet quer hat genug Höhe und bekommt das breite Layout oder, unter 1024 px Breite, die Spalte. Dasselbe gilt für aufgeklappte Falt-Handys.
6. **Zustand beim Drehen:** Ein laufendes Video hält an und bleibt an seiner Stelle. Nach dem Zurückdrehen steht alles wie vorher: dieselbe Seite, dasselbe Merkmal, derselbe Text, ein offener Bogen bleibt offen. Das Video bleibt angehalten. Verloren geht nichts, weil jede Änderung sofort gespeichert wird (`09-speichermodell.md`).

### Verworfene Alternativen

- Der Hinweis nur auf „Merkmale bewerten“, die übrigen Seiten rollen quer weiter: Jede Seite müsste im Querformat geprüft werden, mit rund 260 px für den Inhalt zwischen Kopf und Fuß.
- Beim Bewerten quer nur das Video groß mit der Videoleiste: nützlich für quer gefilmte Videos, aber ein Stück Querformat-Layout, das die Karte ausschließt. Als spätere Idee unter „Out of scope“ der Karte notiert.
- Das Handy-Layout unverändert: Beim Bewerten sind Ampel und Hinweis nicht mehr erreichbar.

### Annahmen für die Gerätetests

Kippt eine, wird dieses Ticket wieder aufgemacht. Die Prüfpunkte stehen in `22-geraetetest.md` und `32-geraetetest-ios.md`.

- Kein quer gehaltenes Handy erreicht 500 px Höhe der Fensterfläche, auch nicht in der installierten App ohne Adressleiste.
- Die Ausrichtung des Bildschirms lässt sich in den Zielbrowsern ablesen, und eine offene Tastatur im Hochformat ändert sie nicht.
- Handys melden `pointer: coarse`, auch mit angeschlossener Maus oder Stift nur in Ausnahmefällen etwas anderes.
- Android-Tablets halten sich in der installierten App an die Ausrichtung aus dem Manifest. Das ist nicht nachgeschlagen und spielt nur eine Rolle, falls die Sperre später doch erwogen wird.

### Für den Umsetzungsplan

- Der Hinweis ist ein Baustein über allen Seiten, kein Zustand einzelner Seiten.
- Beim Wechsel ins Querformat hält die App das Video an.
- Das Manifest nennt keine `orientation`.
