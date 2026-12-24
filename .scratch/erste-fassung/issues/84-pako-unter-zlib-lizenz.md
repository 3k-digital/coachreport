# Darf `pako` unter MIT und Zlib ins Bündel, oder fällt der PNG-Weg von jsPDF heraus?

Type: grilling
Status: resolved
Assignee: Kilian (Session 2026-12-17)
Blocked by: —
Part of: ../map.md

## Question

Beim Umsetzen von Task 8 des Plans (PDF) fiel auf: jsPDF bindet über `fast-png` (MIT) die Bibliothek `pako` ein. `pako` steht unter `(MIT AND Zlib)`. Spec 2 erlaubt im Bündel nur MIT, ISC, BSD, Apache-2.0, MPL-2.0 und SIL OFL, und der Build bricht bei einer anderen Lizenz ab. Sobald eine Seite das PDF erzeugt (Task 23), bricht der Build deshalb ab. Geprüft mit einem vorläufigen Import, der wieder entfernt ist.

`fast-png` braucht jsPDF nur für PNG-Bilder. Coachreport bettet ausschließlich JPEG ein (Standbilder, Spec 5.5).

Zu entscheiden:

- **Vorschlag:** `fast-png` beim Bauen durch einen leeren Stellvertreter ersetzen (Alias in `vite.config.ts`). `pako` landet dann nicht im Bündel, die Erlaubt-Liste bleibt wie im Spec. Preis: jsPDF kann in Coachreport keine PNG einbetten, was die App nicht braucht; ein Test hält fest, dass das PDF mit Standbildern weiter entsteht.
- **Alternative:** Zlib in die Erlaubt-Liste aufnehmen. Die Zlib-Lizenz ist freizügig und verlangt nur, dass Hinweise nicht entfernt und veränderte Fassungen gekennzeichnet werden. Das ändert Spec 2 und den Lizenzvermerk, der fremden Code ausnimmt, und geht ins rechtliche Gegenlesen (Spec 22).

Bis zur Antwort bleibt der Code unverändert; Task 23 wartet auf dieses Ticket.

## Answer

Entschieden von Kilian am 2026-12-17: wie vorgeschlagen.

- `fast-png` wird beim Bauen durch einen leeren Stellvertreter ersetzt, `pako` kommt nicht ins Bündel.
- Die Erlaubt-Liste aus Spec 2 bleibt unverändert.
- Ein Test hält fest, dass das PDF mit Standbildern weiter entsteht und der Build mit einer Seite, die das PDF erzeugt, die Lizenzprüfung besteht.
- Umgesetzt im Anschluss an Task 8 des Plans; Task 23 ist damit frei.
