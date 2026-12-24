# Wie läuft Runde A auf iPhone und Mac, ohne die Geräte einen Tag lang zu leihen?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Spec 17.2 und Ticket 67 sehen Runde A mit Leihgeräten vor, von Kilian bedient, mit je einem Prüfblatt pro Gerät. Die Blätter aus Task 1 des Plans haben 59 Zeilen für das iPhone und 39 für den Mac. Kilian hält das am 2026-12-17 für nicht machbar: Er müsste die Geräte von Freunden einen ganzen Tag leihen, und das Abarbeiten ist maschinell und lässt sich niemandem zumuten.

Nicht alle Zeilen wiegen gleich. Nur eine Annahme aus Spec 19.2 kann das Speichermodell kippen: Schreiben von 500 MB über `createSyncAccessHandle()` und Abspielen aus OPFS auf dem iPhone (Tickets 09, 47). Für die übrigen hat der Spec schon einen Ausweg oder einen sicheren Ausgangswert:

- „Stattdessen speichern“ in der Web-App auf dem iPhone (Spec 7.3): ohne Prüfung bietet das iPhone kein Speichern an.
- Löschen bei vollem Speicher (Ticket 79): die Ausnahme aus Spec 4.5 fängt den Fall ab; am Handy lässt sich der Speicher ohnehin kaum wirklich füllen.
- Symbol, Statusleiste, Wortlaut der Menüs, Name in „Dateien“: Aussehen und Text, aufhaltend nur, wenn etwas gar nicht geht.

Zu entscheiden:

- **Vorschlag: Kurzlauf mit einem Knopf.** Die Probeseite bekommt einen Knopf „Kurzlauf“, der die maschinellen Proben nacheinander von selbst fährt: Umgebung und Schnittstellen, Service Worker, `persisted()` und `estimate()`, 500 MB künstliche Daten im Worker nach OPFS schreiben und wieder löschen, ein Testvideo nach OPFS kopieren, daraus abspielen, ein Standbild nehmen und einen Einzelbildschritt machen, Blob in IndexedDB, Web Locks. Am Ende steht ein Ergebnistext mit „Ergebnis teilen“. Der Freund oder die Freundin macht in rund zehn Minuten: Link in Safari öffnen, „Kurzlauf“ tippen, zum Home-Bildschirm hinzufügen, die Web-App öffnen, noch einmal „Kurzlauf“, Ergebnis an Kilian teilen, danach das Symbol entfernen. Am Mac dasselbe in Safari, rund fünf Minuten; der iOS-Simulator entfällt.
- Alles, was Augen oder ein Urteil braucht (Symbol, Statusleiste, Menüwege, „Dateien“, Teilen-Ziele, Kameradateien), wandert in Runde B. Dort prüft Kilian einmal selbst mit einem geliehenen iPhone, rund eine halbe Stunde, entlang `docs/pruefblatt.md`.
- Bis dahin gelten die sicheren Ausgangswerte: kein Speichern auf dem iPhone, Ausnahme aus Spec 4.5 bei vollem Speicher.
- **Alternative:** Runde A auf iPhone und Mac ganz streichen und alles in Runde B prüfen. Preis: Kippt das Speichermodell auf dem iPhone, zeigt sich das erst nach dem Bau von Speicher- und Videoschicht.
- **Alternative:** echte Geräte aus einem Cloud-Dienst mieten (etwa ein Testlabor mit echten iPhones im Browser). Kostet Geld und ein Konto; ob OPFS mit 500 MB dort geht, ist nicht geprüft.

Betroffen: Spec 17.2 und 17.3 (Ablauf der Runden), Ticket 67, die Prüfblätter für iPhone und Mac aus Task 1, Task 2 des Plans.

## Answer

Entschieden von Kilian am 2026-12-17: Kurzlauf wie vorgeschlagen.

- Die Probeseite bekommt den Knopf „Kurzlauf“ mit den maschinellen Proben und „Ergebnis teilen“. Auf iPhone und Mac läuft Runde A nur noch als Kurzlauf, einmal im Tab und einmal in der Web-App, rund zehn Minuten am iPhone und fünf am Mac. Der iOS-Simulator entfällt.
- Die Prüfblätter für iPhone und Mac schrumpfen auf diese Handgriffe. Die übrigen Zeilen wandern nach `fuer-das-dauerhafte-pruefblatt.md` und damit in Runde B, die Kilian einmal selbst mit einem geliehenen iPhone fährt.
- Bis zur Prüfung in Runde B gelten die sicheren Ausgangswerte: kein „Stattdessen speichern“ auf dem iPhone (`IPHONE_SAVE_ALLOWED = false`), bei vollem Speicher die Ausnahme aus Spec 4.5.
- Windows und Android bleiben bei ihren Blättern; dort bedient Claude den PC selbst und das Handy per adb.
- Kippt im Kurzlauf das Schreiben oder Abspielen aus OPFS auf dem iPhone, werden die Tickets 09 und 47 wieder geöffnet.
