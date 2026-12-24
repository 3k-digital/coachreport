# Wem gehört die Leertaste, wenn ein Knopf den Fokus hat?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Aufgetaucht in „Wie sieht die App am PC aus?“ (`19-pc-oberflaeche.md`). „Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?“ (`11-video-am-pc.md`) legt die Leertaste auf Abspielen und Anhalten und regelt nur, dass die Tasten in Textfeldern ruhen. Der Entwurf der PC-Oberfläche gibt die Leertaste in „Merkmale bewerten“ immer dem Video, auch wenn ein Knopf den Fokus hat. Knöpfe löst dort nur die Eingabetaste aus.

- Bleibt es dabei, oder löst die Leertaste einen Knopf mit Fokus aus, wie es Browser sonst tun, und das Video hört nur, wenn kein Knopf den Fokus hat?
- Was heißt das für Menschen, die die App nur mit der Tastatur bedienen, und für Bildschirmleser?
- Gilt dieselbe Regel für die anderen Tasten (Pfeile, S, Z), etwa wenn der Fokus auf der Ampel oder auf der Zeitleiste liegt?
- Wie erfährt man die Regel: nur über die Kappen an den Knöpfen oder zusätzlich an anderer Stelle?

## Answer

Entschieden im Grilling mit Kilian am 2026-12-16.

1. **Das Bedienelement mit Fokus gewinnt.** Hat ein Knopf den Fokus, löst die Leertaste ihn aus, wie in jedem Browser. Das Video hört auf die Leertaste, wenn kein Bedienelement den Fokus hat. Der Entwurf der PC-Oberfläche, der die Leertaste beim Bewerten immer dem Video gibt, wird darin nicht übernommen.
2. **Ein Klick mit der Maus lässt den Fokus nicht auf dem Knopf liegen.** Nur wer mit der Tab-Taste zu einem Knopf geht, hat dort den Fokus. Das löst den Fall, um den es dem Entwurf ging: Wer auf „Standbild“ klickt und danach die Leertaste drückt, startet das Video und nimmt kein zweites Standbild.
3. **Pfeiltasten:** dieselbe Regel. Die Zeitleiste mit Fokus verschiebt mit den Pfeilen um genau ein Bild, also dasselbe wie ohne Fokus. Die Ampel besteht aus vier einzelnen Knöpfen, zwischen denen man mit Tab wechselt, nicht aus einer Auswahlgruppe. So brauchen die Stufen die Pfeile nicht, und die Pfeile bleiben auch dort beim Video.
4. **S und Z:** gelten weiter nur in „Merkmale bewerten“ und ruhen in Textfeldern (`11-video-am-pc.md`). Einen Schalter zum Abschalten gibt es in der ersten Fassung nicht.
5. **Wie man die Regel erfährt:** über die Kappen an den Knöpfen der Videoleiste und den Satz unter dem Textfeld (`19-pc-oberflaeche.md`). Eine eigene Tastenübersicht gibt es nicht.

### Bekannte Grenze

Die Richtlinien für barrierefreie Webinhalte verlangen für Kürzel aus einem einzelnen Buchstaben (Erfolgskriterium 2.1.4), dass man sie abschalten oder umlegen kann oder dass sie nur bei Fokus auf einem Element gelten. S und Z erfüllen das in der ersten Fassung nicht. Betroffen sind vor allem Menschen, die per Spracheingabe arbeiten. Der Inhalt des Kriteriums ist aus dem Gedächtnis wiedergegeben und vor einer Aussage nach außen nachzuschlagen.

### Verworfene Alternativen

- Die Leertaste gehört beim Bewerten immer dem Video, Knöpfe löst nur die Eingabetaste aus: bricht die Erwartung aller, die mit der Tastatur oder einem Bildschirmleser bedienen.
- Ein Schalter „Tasten fürs Video“: bringt eine Einstellung in eine App ohne Einstellungsseite, für Kürzel, die nur auf einer Seite gelten.

### Für den Umsetzungsplan

- Knöpfe behalten den Fokus nach einem Mausklick nicht, der Fokusring erscheint nur bei Bedienung mit der Tastatur.
- Die Ampel sind vier Knöpfe mit Zustand „gewählt“, keine Auswahlgruppe.
- Ein Test belegt: Klick auf „Standbild“, dann Leertaste, das Video läuft und es gibt genau ein Standbild.
