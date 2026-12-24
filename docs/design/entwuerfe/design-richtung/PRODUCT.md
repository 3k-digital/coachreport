# Product

<!-- impeccable:product-schema 1 -->

Arbeitsstand für die Designrunde (Tickets 17 bis 20), abgeleitet aus `../../map.md`. Der Spec der ersten Fassung übernimmt, was davon gilt. Bei Widerspruch gilt die Karte.

## Platform

web

## Users

Schneesportlehrer\*innen (Ski alpin und Snowboard), die die Fahrt einer Person filmen und ihr eine schriftliche Rückmeldung geben. Gefilmt wird am Hang. Bewertet wird überwiegend danach und drinnen, am Handy oder am PC (Betreiber, 2026-12-15).

## Product Purpose

Aus dem Video einer Fahrt einen Coachreport machen: Merkmale mit der vierstufigen Ampel bewerten, Standbilder übernehmen, Fehler in Rangfolge und Korrekturmaßnahmen festhalten und das Ergebnis als PDF weitergeben. Erfolg heißt: Ein Report mit Video, Standbildern und PDF entsteht auf iPhone, Android und PC, auch offline.

## Positioning

Läuft ohne Server und ohne Konto. Videos verlassen das Gerät nie. Der Merkmalskatalog (17 Merkmale von Arno Krombholz) ist eine austauschbare Datei. Quelloffen unter PolyForm Noncommercial, betrieben unter der Marke 3K.

## Operating Context

- Mehrere Reports je Gerät mit Übersicht und belegtem Speicher.
- Handy nur hochkant. PC breit: Video links, Bewertung rechts, Video per Ziehen ablegen, Tastatur (Leertaste, Pfeiltasten für Einzelbilder).
- Weitergabe als PDF und als Report-Datei (Export und Import, ohne Video).

## Capabilities and Constraints

- Ampel mit vier Stufen: grün, gelb, orange, rot. Fest.
- Grenzen: höchstens 2 Standbilder je Merkmal, höchstens 3 Fehler in Rangfolge, höchstens 6 Korrekturmaßnahmen.
- Inhalt des PDF ist fest, seine Optik offen (Ticket 20).
- Nur Deutsch. Nur helle Darstellung.
- Technik: SvelteKit statisch, Tailwind, jsPDF, Vercel, Bun.

## Brand Commitments

- Helles Schema der 3K-Marke (Schriften, eckige Formen, Fase).
- Kupfer nur für Marke und Hauptaktion außerhalb der Bewertung.
- Auf den Bewertungsseiten nur Neutrale und die Ampel. Die Ampel bleibt die lauteste Farbe.
- Name „Coachreport“.

## Evidence on Hand

- Oberfläche und Report der Workshop-App „Korrigieren im Schneesport“ als Ausgangspunkt (nicht öffentlich).
- Merkmalskatalog mit echten Merkmalstexten.
- Keine Videos mit Personen in Entwürfen; Videoflächen bleiben Platzhalter.

## Product Principles

1. Die Bewertung gehört dem Video und der Ampel, alles andere tritt zurück.
2. Daten bleiben auf dem Gerät, und die Oberfläche sagt das, wo es zählt.
3. Wenige Eingaben je Schritt, ein Merkmal je Bildschirm.
4. Dieselbe App am Handy und am PC, jeweils in der Form, die das Gerät nahelegt.

## Accessibility & Inclusion

Text mindestens 4,5:1, Bedienelemente mindestens 3:1 gegen ihren Grund. Schaltflächen mindestens 44 px. Ampelstufen nie nur über Farbe unterscheidbar (Name auf jeder Stufe).
