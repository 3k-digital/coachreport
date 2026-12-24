# Vertragen sich die Lizenzen mitgelieferter Bibliotheken mit PolyForm Noncommercial?

Type: research
Mode: AFK
Status: resolved
Assignee: Research-Subagent (2026-12-15)
Blocked by: —
Part of: ../map.md

## Question

Der Code von Coachreport steht unter PolyForm Noncommercial 1.0.0 und wird als statische Web-App ausgeliefert, zusammen mit Bibliotheken und Schriften unter anderen Lizenzen. Aufgetaucht in „Welche Videos spielen die Browser ab, und wie genau geht der Einzelbildschritt?“ (`04-videoformate.md`): Ein eingebautes Umwandeln von Videos hieße ffmpeg.wasm unter GPL-2.0-or-later, ein Demuxer wie Mediabunny steht unter MPL-2.0.

- Was verlangt jede dieser Lizenzen beim Ausliefern im Bündel einer Web-App (Hinweis, Lizenztext, Quelltext): MIT (jsPDF, Icons), SIL OFL 1.1 (Schriften), MPL-2.0, GPL-2.0-or-later?
- Darf ein Projekt unter PolyForm Noncommercial eine GPL-Bibliothek mitliefern oder zur Laufzeit als eigenes Modul nachladen? Was sagen die FSF (GPL-FAQ zu zusätzlichen Beschränkungen, zu getrennten Programmen und zu Aggregaten) und PolyForm dazu?
- MPL-2.0 wirkt je Datei. Was heißt das für ein gebündeltes, verkleinertes Skript?
- Unter welchen Lizenzen stehen die drei Schriften der 3K-Marke (Bricolage Grotesque, Hanken Grotesk, JetBrains Mono) wirklich, und was verlangt das beim Ausliefern als Webschrift und beim Einbetten in ein PDF?
- Welche Pflichtangaben folgen daraus für die App (Seite „Über“) und für das Repo (Hinweisdatei)?

Keine rechtliche Bewertung des Einzelfalls, nur was Lizenztexte und die Erläuterungen der Herausgeber sagen. Jede Aussage mit Quelle.

## Answer

Befunde: [research/25-lizenzen-bibliotheken.md](../research/25-lizenzen-bibliotheken.md)

- Am Repository geprüft: jsPDF und phosphor-svelte stehen unter MIT, Mediabunny unter MPL-2.0 (ohne Vermerk „Incompatible With Secondary Licenses“). Bei ffmpeg.wasm sind nur die JavaScript-Hüllen MIT; der WebAssembly-Kern `@ffmpeg/core` steht unter GPL-2.0-or-later, weil er mit `--enable-gpl`, x264 und x265 gebaut ist.
- Bricolage Grotesque, Hanken Grotesk und JetBrains Mono stehen unter SIL OFL 1.1, alle drei ohne Reserved Font Name.
- MIT und OFL verlangen nur Urheberhinweis und Lizenztext bei jeder Kopie. Die OFL erlaubt ausdrücklich das Bündeln mit Software unter einschränkender Lizenz, als Webschrift und als eingebettete Schrift im PDF; die Schriften selbst müssen unter OFL bleiben, auch im Repo.
- MPL-2.0: Laut Mozilla-FAQ ist verkleinertes JavaScript ausführbare Form und darf mit anderem Code in einer Datei stehen, ohne dass dieser unter die MPL fällt. Pflicht ist ein Verweis, wo der Quelltext liegt.
- GPL: Als Teil eines gemeinsamen Programms verträgt sich der GPL-Kern nicht mit PolyForm Noncommercial (keine weiteren Beschränkungen erlaubt). Als getrenntes Programm im Aggregat ist er zulässig, mit Lizenztext und vollständigem Quelltext samt Build-Skripten.
- Von den Quellen nicht beantwortet: ob ein WebAssembly-Modul im Worker, gesteuert per `postMessage`, ein getrenntes Programm ist, und ob Nachladen von einem fremden CDN als Weitergabe zählt. PolyForm hat keine FAQ und verweist Fragen der Verträglichkeit an eigene Rechtsberatung.
- Pflichtangaben: Seite „Über“ bzw. Hinweise im Bündel mit MIT- und OFL-Texten und Urhebern, Quelltext-Verweis für Mediabunny, bei ffmpeg.wasm GPL-Text und Quelltextzugang; dazu die PolyForm-Bedingungen oder ihre URL. Im Repo: `OFL.txt` neben den Schriftdateien und eine Lizenzangabe, die Drittbestandteile ausnimmt.

Folgefragen aus den Befunden:

- Ob die erste Fassung wegen der GPL auf das Umwandeln verzichtet, steht jetzt in [Was tut die App mit Videos, die der Browser nicht abspielt, und wie steuert man das Video?](11-video-am-pc.md). Ein lizenzverträglicher Weg zum Umwandeln steht in der Karte unter „Not yet specified“.
- Die Liste der Drittlizenzen in der App steht jetzt in [Welche Pflichtangaben braucht die Instanz, und wo stehen sie?](14-pflichtangaben.md).
- Der Lizenzvermerk des Repos, der Schriften und fremden Code ausnimmt, steht jetzt in [Wie lautet die Zusatzerlaubnis, und was gilt für Marke und Logo im öffentlichen Repo?](15-zusatzerlaubnis-und-marke.md).
