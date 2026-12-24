# Was gilt für ein Video, dessen Dauer der Browser nicht als Zahl nennt?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-16)
Blocked by: —
Part of: ../map.md

## Question

Beim Schreiben des Umsetzungsplans (`docs/superpowers/plans/2026-12-16-erste-fassung.md`) fiel eine Lücke auf, die der Spec nicht schließt.

- Format 1 verlangt in `video.dauer` eine Zahl größer als 0 und höchstens 86 400 (Spec 8.6). Dieselbe Form hat der Datensatz auf dem Gerät.
- Ein Video gilt als angenommen, sobald der Browser ein Bild daraus zeigt (Spec 5.1). Ob die Dauer dann eine endliche Zahl ist, prüft der Spec nicht.
- Manche Dateien melden in `duration` den Wert `Infinity`, bis sie einmal bis zum Ende gelesen sind, etwa WebM-Aufnahmen aus `MediaRecorder` (Bildschirmaufnahmen, manche Android-Apps). Kamera-Dateien von iPhone und Android tun das nach den Gerätetests nicht.
- Kommt `Infinity` oder `NaN` in den Report, lässt sich der Report speichern, aber keine Report-Datei mehr erzeugen, die die eigene Prüfung besteht. Das widerspricht Spec 8.1: „Ein Report, der sich speichern ließ, lässt sich so immer weitergeben und wieder laden.“ Auch der Vergleich der Dauer beim Nachladen (5.3) und die Anzeige „Video fehlt: ‹Dateiname›, ‹Dauer›“ brauchen eine Zahl.

Zu entscheiden:

- **Vorschlag:** Meldet der Browser nach der Bildprobe keine endliche Dauer, springt die App einmal ans Ende (`currentTime` auf einen sehr großen Wert) und liest die Dauer danach erneut, begrenzt wie die übrigen Wartezeiten aus 5.5. Bleibt sie unbestimmt, gilt das Video als nicht abspielbar und bekommt die Meldung aus 5.1.
- **Alternative:** Das Video wird angenommen, und `video` bleibt `null`, als gäbe es keine Angaben dazu. Dann fehlen später Suchhilfe und Vergleich der Dauer.

Bis zur Antwort setzt der Plan nichts davon um; der Task „Video annehmen“ verweist auf dieses Ticket.

## Answer

Entschieden von Kilian am 2026-12-16: wie vorgeschlagen.

- Meldet der Browser nach der Bildprobe keine endliche Dauer, springt die App einmal ans Ende und liest die Dauer danach erneut, begrenzt wie die übrigen Wartezeiten aus Spec 5.5.
- Bleibt die Dauer unbestimmt, gilt das Video als nicht abspielbar und bekommt die Meldung aus Spec 5.1.
- So kommt in `video.dauer` nie ein Wert, den Format 1 abweist; jeder gespeicherte Report lässt sich weitergeben (Spec 8.1).
- Umgesetzt in Task 15 des Plans (`finiteDuration`), mit einem Test für eine WebM-Aufnahme aus `MediaRecorder` und einem für eine dauerhaft unbestimmte Dauer.
