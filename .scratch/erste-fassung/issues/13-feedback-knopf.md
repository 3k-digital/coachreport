# Wie hängt der Feedback-Knopf am Feedback-Dienst, und was passiert in fremden Kopien?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Der Feedback-Knopf ist die einzige Stelle, an der die App etwas sendet, und nur das dort Getippte. In der Workshop-App schreibt er über eine öffentliche REST-Schnittstelle in den Feedback-Dienst von 3K, unterschieden über das Feld `source`. Der Schlüssel dafür ist öffentlich und kein Geheimnis. Dieses Ticket zieht `supabase-stack-rules` heran und liest zuerst nach, was Regeln und Herkunftsprüfung des Dienstes heute zulassen.

- Welchen Wert bekommt `source`, und nimmt der Dienst einen neuen Wert und die neue Adresse ohne Änderung an? Wenn nicht: Welche Änderung am Dienst gehört in den Umsetzungsplan?
- Was wird außer dem Text gesendet (Version der App, Seite, Gerätetyp)? Sicher nichts aus einem Report.
- Fremde Kopien: Das Repo wird öffentlich. Sind Adresse und Schlüssel Konfiguration, und verschwindet der Knopf, wenn sie fehlen? Was verhindert, dass fremde Instanzen in denselben Dienst schreiben?
- Missbrauch: Der Schlüssel steht in öffentlichem Code. Reichen die heutigen Grenzen des Dienstes (Länge, Menge)?
- Wo steht der Knopf, und sagt er vor dem Senden, was gesendet wird?

## Answer

Entschieden mit Kilian am 2026-12-15. Coachreport schreibt wie die Workshop-App in den Feedback-Dienst von 3K. Der Dienst nimmt Coachreport ohne Änderung an. Adresse, Schlüssel und Ziel des Dienstes sind reine Konfiguration beim Bauen, das öffentliche Repo enthält davon nichts.

**Was der Dienst heute zulässt** (nachgelesen am 2026-12-15 in seinen Migrationen und seiner Konfiguration):

- Für das Feld `source` gibt es keine Liste erlaubter Werte, nur eine Längengrenze von 120 Zeichen.
- Eine Herkunftsprüfung gibt es nicht. Das Gateway beantwortet CORS für jede Origin, wer Adresse und Schlüssel kennt, kann also von überall schreiben.
- Die Grenzen betreffen nur die Länge: Text nicht leer und bis 4000 Zeichen, Name, Abschnitt und Honeypot je bis 200 Zeichen. Ein gefüllter Honeypot wird abgewiesen. Der öffentliche Schlüssel darf nur einfügen, nicht lesen.
- Für die Menge gibt es keine Grenze. Mengengrenzen gelten nur für Anmeldung und Mails, nicht für die REST-Schnittstelle.

**Entscheidungen**

1. **Kennung:** `source` bekommt den Wert `coachreport`, der Abschnitt das Präfix `coachreport`. So halten es auch die anderen Absender des Dienstes, und der Dienst braucht dafür keine Änderung.
2. **Was gesendet wird:** der getippte Text, ein freiwilliger Name, das leere Honeypot-Feld und ein Abschnitt aus Version der App und Seite, etwa `coachreport 1.0.0:/report/[id]`. Die Seite geht als Muster ohne Kennung des Reports hinaus. Einen Gerätetyp sendet die App nicht von selbst, wer ihn für wichtig hält, schreibt ihn in den Text. Nichts aus einem Report verlässt das Gerät. Alles passt in die vorhandenen Felder des Dienstes.
3. **Konfiguration:** Adresse, Schlüssel und Ziel (das Profil im Dienst) sind drei öffentliche Umgebungsvariablen, die beim Bauen ins ausgelieferte JS gelangen. Das Repo enthält keine Vorgabewerte. Fehlt einer der drei Werte, gibt es keinen Feedback-Knopf, denn ein Knopf, der nichts tut, ist schlimmer als keiner.
4. **Fremde Instanzen:** keine technische Sperre. Eine fremde Kopie hat ohne eigene Werte keinen Knopf. Wer die Werte bewusst aus der Instanz von 3K übernimmt, kann in den Dienst schreiben, das fällt unter Missbrauch. Eine Herkunftsprüfung würde nur Browser aufhalten, weil sich der Origin-Header außerhalb des Browsers frei setzen lässt, und sie wäre eine Änderung am Dienst für alle Absender.
5. **Missbrauch:** Für die erste Fassung reichen die heutigen Längengrenzen und der Honeypot. Dass es keine Mengengrenze gibt, betrifft alle Absender des Dienstes und wird durch das öffentliche Repo nicht schlimmer, denn der Schlüssel ist schon im ausgelieferten JS lesbar. Eine Mengengrenze für den ganzen Dienst ist eine eigene Aufgabe von 3K außerhalb dieser Karte.
6. **Hinweis vor dem Senden:** Der Knopf öffnet ein kleines Feedback-Fenster. Direkt über dem Sende-Knopf steht ein Satz wie: „Gesendet werden dein Text, dein Name (falls du ihn einträgst), die Seite und die Version der App. Nichts aus deinen Reports, kein Video.“ Dazu kommt ein Verweis auf die Datenschutzerklärung. Wo der Knopf steht, entscheidet `18-handy-oberflaeche.md`, was er offline zeigt, entscheidet `12-installation-und-offline.md`.

**Für den Umsetzungsplan**

- Am Feedback-Dienst ist keine Änderung nötig.
- Die drei Umgebungsvariablen werden für die Instanz von 3K beim Hoster gesetzt. Eine Änderung wirkt erst nach einem neuen Build.
- Coachreport wird bei 3K als neuer Absender eingetragen, in der Liste, nach der die Rückmeldungen gelesen werden.
- Ein Test belegt, dass ohne einen der drei Werte kein Knopf erscheint und dass der Abschnitt keine Kennung eines Reports enthält.
- Für das README (Abschnitt „eigene Instanz betreiben“): Der Feedback-Knopf ist optional und braucht einen eigenen Dienst mit denselben Feldern.
