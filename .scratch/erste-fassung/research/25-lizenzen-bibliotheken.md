# Lizenzen mitgelieferter Bibliotheken und Schriften neben PolyForm Noncommercial

Befunde zum Ticket [25-lizenzen-bibliotheken](../issues/25-lizenzen-bibliotheken.md). Stand der Recherche und Abrufdatum aller Quellen: 15.12.2026. Jede Aussage nennt ihre Quelle und eine Sicherheit:

- **belegt:** steht so im Lizenztext, in der FAQ des Herausgebers oder in der Lizenzdatei des Repositorys.
- **wahrscheinlich:** folgt aus diesen Quellen, ohne dass eine sie für genau diesen Fall ausspricht.
- **von den Quellen nicht beantwortet:** Lizenztexte und Herausgeber lassen die Frage offen. Das muss jemand mit Rechtskenntnis klären.

Dies ist keine rechtliche Bewertung des Einzelfalls. Es steht hier nur, was Lizenztexte und Herausgeber sagen.

Hinweis zur Quellenlage: Die Server von gnu.org waren am Abrufdatum für die GPL-FAQ nicht erreichbar (Verbindung verweigert, vorher HTTP 429). Die Lizenztexte GPL-2.0 und GPL-3.0 ließen sich abrufen. Die Aussagen aus der GPL-FAQ stützen sich auf Auszüge, die die Websuche aus der Seite `gnu.org/licenses/gpl-faq.html` geliefert hat. Ihr Wortlaut ist deshalb nicht gegen die Seite selbst geprüft und vor einer Entscheidung noch einmal nachzulesen.

## Übersicht

| Bestandteil | Lizenz (geprüft am Repository bzw. npm) | Pflichten beim Ausliefern im Bündel | Verträglich mit PolyForm Noncommercial |
|---|---|---|---|
| jsPDF 4.2.1 (dazu im Bündel fflate, fast-png, iobuffer, `@babel/runtime`, alle MIT; optional canvg, html2canvas, core-js unter MIT, DOMPurify unter MPL-2.0 oder Apache-2.0) | MIT | Urheberhinweis und Erlaubnistext „in all copies or substantial portions“ | ja, mit Auflagen (Hinweis und Lizenztext) |
| phosphor-svelte 3.1.1 | MIT, „Copyright (c) 2020 Phosphor Icons“ | wie jsPDF | ja, mit Auflagen |
| Mediabunny 1.66.8 | MPL-2.0 (ohne Vermerk „Incompatible With Secondary Licenses“) | Empfänger erfahren, wo es den Quelltext der MPL-Dateien gibt; Lizenzvermerke im Quelltext bleiben; eigene Änderungen an MPL-Dateien unter MPL | ja, mit Auflagen |
| `@ffmpeg/core` 0.12.10 (WebAssembly-Kern von ffmpeg.wasm) | GPL-2.0-or-later; gebaut mit `--enable-gpl`, x264, x265 | Lizenztext, Urheberhinweise, vollständiger Quelltext samt Build-Skripten oder Angebot dazu; keine weiteren Beschränkungen für Empfänger | strittig: als Teil eines gemeinsamen Programms nein, als getrenntes Programm im Aggregat zulässig; wo die Grenze für ein Wasm-Modul im Worker liegt, sagen die Quellen nicht |
| `@ffmpeg/ffmpeg` 0.12.15, `@ffmpeg/util` 0.12.2 (JavaScript-Hülle) | MIT | wie jsPDF | ja, mit Auflagen |
| Bricolage Grotesque | SIL OFL 1.1, kein Reserved Font Name | Urheberhinweis und OFL-Text beim Weitergeben der Schriftdateien; Schrift bleibt unter OFL; nicht allein verkaufen | ja, mit Auflagen |
| Hanken Grotesk | SIL OFL 1.1, kein Reserved Font Name | wie oben | ja, mit Auflagen |
| JetBrains Mono | SIL OFL 1.1, kein Reserved Font Name | wie oben | ja, mit Auflagen |

## Frage 1: Was jede Lizenz beim Ausliefern verlangt, und welche Lizenz wirklich gilt

### Tatsächliche Lizenzen

**jsPDF.** Das Repository `parallax/jsPDF` führt eine MIT-Lizenz mit den Inhabern „James Hall“ und „yWorks GmbH“ (2010–2025 bzw. 2015–2025). Das npm-Paket `jspdf` 4.2.1 meldet `MIT`. Sicherheit: belegt. Quellen: https://github.com/parallax/jsPDF/blob/master/LICENSE ; https://registry.npmjs.org/jspdf/latest

Die Abhängigkeiten von jsPDF stehen laut npm unter MIT (fflate 0.8.4, fast-png 8.0.0, iobuffer 6.0.2, `@babel/runtime`). Die optionalen Abhängigkeiten canvg, html2canvas und core-js stehen unter MIT, DOMPurify 3.5.1 unter „MPL-2.0 OR Apache-2.0“. Ob die optionalen Pakete im Bündel landen, hängt davon ab, welche Funktionen von jsPDF die App nutzt (DOMPurify etwa für `html()`). Sicherheit: belegt für die npm-Angaben, nicht geprüft für den tatsächlichen Bündelinhalt. Quelle: npm-Registry, https://registry.npmjs.org/<paket>/latest

**phosphor-svelte.** Das npm-Paket `phosphor-svelte` 3.1.1 verweist auf das Repository `haruaki07/phosphor-svelte`. Dessen Lizenzdatei ist MIT mit dem Vermerk „Copyright (c) 2020 Phosphor Icons“. Sicherheit: belegt. Quelle: https://github.com/haruaki07/phosphor-svelte/blob/main/LICENSE

**Mediabunny.** Repository `Vanilagy/mediabunny` und npm-Paket 1.66.8 stehen unter MPL-2.0. Die Quelldateien tragen den Standardkopf aus Anhang A der MPL. Die Lizenzdatei ist der unveränderte MPL-Text; ein Vermerk nach Anhang B („Incompatible With Secondary Licenses“) ist nicht angebracht. Sicherheit: belegt. Quellen: https://github.com/Vanilagy/mediabunny/blob/main/LICENSE ; https://github.com/Vanilagy/mediabunny/blob/main/src/index.ts

**ffmpeg.wasm.** Die Lizenz teilt sich auf. Das Repository `ffmpegwasm/ffmpeg.wasm` hat eine MIT-Lizenzdatei, und die Pakete `@ffmpeg/ffmpeg` und `@ffmpeg/util` melden MIT. Das Paket `@ffmpeg/core` 0.12.10, also der eigentliche WebAssembly-Kern, meldet dagegen `GPL-2.0-or-later` (so auch in `packages/core/package.json`). Sicherheit: belegt. Quellen: https://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/LICENSE ; https://registry.npmjs.org/@ffmpeg/core/latest ; https://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/packages/core/package.json

Der Grund steht im Build: Das Dockerfile des Repositorys ruft den FFmpeg-Build mit `--enable-gpl`, `--enable-libx264` und `--enable-libx265` auf. FFmpeg selbst erklärt in seiner Lizenzdatei, dass FFmpeg sonst unter LGPL-2.1-or-later steht und mit `--enable-gpl` als Ganzes zu GPL-2.0-or-later wird. Sicherheit: belegt. Quellen: https://github.com/ffmpegwasm/ffmpeg.wasm/blob/main/Dockerfile ; https://github.com/FFmpeg/FFmpeg/blob/master/LICENSE.md

### Was die Lizenzen beim Ausliefern verlangen

**MIT.** Einzige Bedingung, Zitat: „The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.“ Quelltext, Kennzeichnung von Änderungen oder eine bestimmte Stelle für den Hinweis verlangt der Text nicht. Sicherheit: belegt. Quellen: https://opensource.org/license/mit ; Lizenzdateien von jsPDF und phosphor-svelte (s. o.)

Ob es reicht, den Hinweis in einer eigenen Datei oder auf einer Seite der App statt im verkleinerten Skript selbst abzulegen, sagt der MIT-Text nicht ausdrücklich. Von den Quellen nicht beantwortet.

**SIL OFL 1.1.** Bedingung 2 erlaubt, die Schrift mit beliebiger Software zu bündeln und weiterzugeben, wenn jede Kopie den Urheberhinweis und die Lizenz enthält, als eigene Textdatei, lesbarer Kopf oder Metadatenfeld der Schriftdatei. Bedingung 1 verbietet, die Schrift allein zu verkaufen. Bedingung 3 sperrt Reserved Font Names für veränderte Fassungen. Bedingung 5 verlangt, dass die Schrift selbst ganz unter der OFL bleibt; das gilt nicht für Dokumente, die mit ihr erstellt werden. Sicherheit: belegt. Quelle: https://openfontlicense.org/documents/OFL.txt

Die OFL zählt auch das Ändern des Formats zu den Änderungen („by changing formats“, Definition „Modified Version“). Sicherheit: belegt. Quelle: OFL-Text, Abschnitt Definitionen.

**MPL-2.0.** Wer ausführbare Form weitergibt, muss den Quelltext der MPL-Dateien verfügbar machen und Empfängern sagen, wie sie ihn bekommen (Abschnitt 3.2 a). Die ausführbare Form darf unter anderen Bedingungen weitergegeben werden, solange diese die Rechte am Quelltext nicht einschränken (3.2 b). Lizenzvermerke im Quelltext dürfen nicht entfernt werden (3.4). Änderungen an MPL-Dateien bleiben unter MPL (3.1; FAQ Q9 und Q11). Sicherheit: belegt. Quellen: https://www.mozilla.org/MPL/2.0/ ; https://www.mozilla.org/en-US/MPL/2.0/FAQ/

**GPL-2.0-or-later.** Wer kopiert und weitergibt, muss den Urheberhinweis und den Gewährleistungsausschluss anbringen und eine Kopie der Lizenz mitgeben (GPLv2 Abschnitt 1). Für ausführbare Form verlangt Abschnitt 3 entweder den vollständigen Quelltext dazu, ein schriftliches Angebot für drei Jahre oder (nur bei nicht kommerzieller Weitergabe und nur, wenn man selbst so ein Angebot erhalten hat) die Weitergabe dieses Angebots. „Complete source code“ umfasst nach Abschnitt 3 auch die Skripte zum Bauen. Wird die ausführbare Form zum Herunterladen von einem Ort angeboten, genügt gleichwertiger Zugang zum Quelltext am selben Ort. Geänderte Dateien müssen nach Abschnitt 2 a einen deutlichen Änderungsvermerk tragen. Sicherheit: belegt. Quelle: https://www.gnu.org/licenses/old-licenses/gpl-2.0.html

Wegen „or later“ darf man stattdessen der GPLv3 folgen (GPLv2 Abschnitt 9). Die GPLv3 erlaubt in Abschnitt 6 d ausdrücklich, den Quelltext auf einem anderen Server (auch eines Dritten) bereitzuhalten, wenn neben der ausführbaren Form klar steht, wo er liegt; man bleibt aber selbst dafür verantwortlich, dass er verfügbar bleibt. Sicherheit: belegt. Quelle: https://www.gnu.org/licenses/gpl-3.0.txt

Für `@ffmpeg/core` hieße „vollständiger Quelltext“ nach diesen Definitionen der Quelltext von FFmpeg, x264, x265 und den übrigen eingebauten Bibliotheken in der verwendeten Fassung samt Dockerfile und Build-Skripten von ffmpeg.wasm. Sicherheit: wahrscheinlich (folgt aus der Definition, kein Herausgeber spricht es für ffmpeg.wasm aus).

## Frage 2: GPL-Bibliothek in einem Projekt unter PolyForm Noncommercial

### Was die Quellen sagen, nebeneinander

| Quelle | Aussage | Sicherheit |
|---|---|---|
| GPLv2, Abschnitt 6 | Zitat: „You may not impose any further restrictions on the recipients' exercise of the rights granted herein.“ | belegt, https://www.gnu.org/licenses/old-licenses/gpl-2.0.html |
| GPLv3, Abschnitt 10 | Gleiche Regel; als Beispiel nennt der Text Lizenzgebühren. | belegt, https://www.gnu.org/licenses/gpl-3.0.txt |
| GPLv2, Abschnitt 2 | Teile, die nicht vom Programm abgeleitet sind und als getrennte Werke gelten können, fallen nicht unter die GPL, wenn sie getrennt weitergegeben werden. Werden sie als Teil eines Ganzen weitergegeben, das auf dem Programm beruht, gilt die GPL für das Ganze. „Mere aggregation“ auf demselben Speicher- oder Vertriebsmedium zieht das andere Werk nicht unter die GPL. | belegt, ebd. |
| GPLv3, Abschnitt 5 (Schluss) | Ein „aggregate“ sind getrennte, unabhängige Werke, die keine Erweiterung des GPL-Werks sind und nicht mit ihm „to form a larger program“ verbunden sind, auf einem Medium zusammengestellt. Die GPL gilt dann nicht für die anderen Teile. | belegt, https://www.gnu.org/licenses/gpl-3.0.txt |
| GPL-FAQ #MereAggregation | Ob zwei Teile ein Programm sind, hängt vom Mechanismus (exec, Pipes, RPC, Funktionsaufrufe im selben Adressraum) und von der Semantik der Kommunikation ab. Pipes, Sockets und Kommandozeilen-Argumente sprechen normalerweise für getrennte Programme; tauschen die Teile aber komplexe interne Datenstrukturen aus, kann das ein Grund sein, sie als ein Programm zu sehen. Ein Aggregat darf auch nicht freie oder GPL-unverträgliche Programme enthalten. | belegt über Suchauszug, Seite nicht abrufbar, https://www.gnu.org/licenses/gpl-faq.html#MereAggregation |
| GPL-FAQ #GPLPlugins, #NFUseGPLPlugins | Es hängt davon ab, wie das Hauptprogramm die Plug-ins aufruft. Im selben ausführbaren File: sicher ein Programm. Dynamisches Linken mit gegenseitigen Funktionsaufrufen und geteilten Datenstrukturen: nach Ansicht der FSF ein Programm. Einfaches fork und exec ohne enge Kommunikation: getrennte Programme. Nur `main` mit Optionen aufrufen und auf Rückkehr warten: Grenzfall. Für ein nicht freies Programm, das ein GPL-Plug-in lädt, verweist die FAQ auf genau diese Abgrenzung. | belegt über Suchauszug, https://www.gnu.org/licenses/gpl-faq.html#GPLPlugins |
| GPL-FAQ #WhatIsCompatible, #WhatDoesCompatMean | Zwei getrennte Programme im selben System brauchen keine verträglichen Lizenzen, weil sie kein größeres Werk bilden. Für eine Kombination in einem größeren Programm muss die andere Lizenz erlauben, das Ganze unter der GPL weiterzugeben. | belegt über Suchauszug, https://www.gnu.org/licenses/gpl-faq.html#WhatIsCompatible |
| GPL-FAQ #LinkingWithGPL | Wer GPL-Code in sein Programm linkt, muss sein Programm unter einer GPL-verträglichen Lizenz freigeben. | belegt über Suchauszug, https://www.gnu.org/licenses/gpl-faq.html#LinkingWithGPL |
| FSF, „The JavaScript Trap“, Anhang | GPL-JavaScript in Webseiten wird weitergegeben; die FSF schlägt für verkleinerte Fassungen einen Vermerk mit Lizenzhinweis und Adresse des Quelltexts vor (als Zusatzerlaubnis nach GPLv3 Abschnitt 7). | belegt über Suchauszug, https://www.gnu.org/philosophy/javascript-trap.html |
| PolyForm Noncommercial 1.0.0 | Der Text regelt nur „the software the licensor makes available under these terms“. Andere Lizenzen erwähnt er nur in „No Other Rights“ („These terms do not imply any other licenses.“). Zu mitgelieferter fremder Software, Copyleft oder GPL sagt er nichts. | belegt, https://polyformproject.org/licenses/noncommercial/1.0.0 |
| PolyForm, Seite „About“ | PolyForm sei ausdrücklich keine Open-Source- oder Freie-Software-Lizenz. Fragen wie „compatibility with other licenses“ verweist die Seite an eigene Rechtsberatung. Eine FAQ gibt es nicht (`/faq` liefert 404). | belegt, https://polyformproject.org/about |

### Was daraus folgt und was offen bleibt

1. **GPL-Code als Teil des PolyForm-Programms:** Die Nicht-Kommerziell-Klausel wäre eine weitere Beschränkung im Sinn von GPLv2 Abschnitt 6 bzw. GPLv3 Abschnitt 10, und PolyForm erlaubt nicht, das Ganze unter der GPL weiterzugeben. Nach GPL-Text und FAQ geht das nicht zusammen. Sicherheit: wahrscheinlich (die FSF nennt PolyForm nirgends, die Schlussfolgerung ergibt sich aus #WhatDoesCompatMean und Abschnitt 6).
2. **GPL-Code als getrenntes Programm im Aggregat:** Zulässig, auch neben Software unter nicht freier Lizenz (GPLv2 Abschnitt 2, GPLv3 Abschnitt 5, FAQ #MereAggregation). Der GPL-Teil bleibt dann unter GPL, mit Lizenztext und Quelltext wie in Frage 1. Sicherheit: belegt.
3. **Wo die Grenze für ffmpeg.wasm liegt:** `@ffmpeg/core` läuft als eigenes WebAssembly-Modul in einem Worker. Die MIT-Hülle `@ffmpeg/ffmpeg` schickt ihm per `postMessage` Befehlsargumente wie an der Kommandozeile und legt Dateien in einem virtuellen Dateisystem ab. Das ähnelt dem Muster „Kommandozeilen-Argumente und Dateien“, das die FAQ normalerweise getrennten Programmen zuordnet. Gleichzeitig laufen Hülle und Kern im selben Browser-Tab, werden mit derselben App ausgeliefert und vom selben Service Worker offline gehalten. Ob das ein Aggregat oder ein gemeinsames Programm ist, beantworten weder GPL-Text noch GPL-FAQ für WebAssembly, Worker oder `postMessage`. Von den Quellen nicht beantwortet; das muss jemand mit Rechtskenntnis klären.
4. **Nachladen von einem fremden CDN statt Mitliefern:** Ob die App den GPL-Teil „weitergibt“, wenn der Browser ihn von einem Server Dritter lädt, die App ihn aber anfordert und offline zwischenspeichert, sagen GPL und FAQ nicht ausdrücklich. Von den Quellen nicht beantwortet.
5. **PolyForm-Seite:** Ob die PolyForm-Lizenz des Projekts den Eindruck erwecken darf, sie gelte für die ganze ausgelieferte App einschließlich GPL-Teil, sagt PolyForm nicht. Die GPL verbietet nur, Empfängern ihre GPL-Rechte am GPL-Teil zu beschneiden. Daraus folgt, dass der GPL-Teil klar als nicht unter PolyForm stehend gekennzeichnet sein muss. Sicherheit: wahrscheinlich.

Eine Alternative nennt FFmpeg selbst: Ohne `--enable-gpl` (und ohne x264, x265) steht FFmpeg unter LGPL-2.1-or-later. Ein solcher eigener Build ist bei ffmpeg.wasm nicht als Paket veröffentlicht; ob er für den Zweck reicht und was die LGPL dann verlangt, wurde hier nicht untersucht. Quelle: https://github.com/FFmpeg/FFmpeg/blob/master/LICENSE.md

## Frage 3: MPL-2.0 je Datei in einem gebündelten, verkleinerten Skript

**Larger Work.** Abschnitt 1.7 definiert ein „Larger Work“ als Werk, das MPL-Software mit anderem Material „in a separate file or files“ verbindet. Abschnitt 3.3 erlaubt, ein Larger Work unter eigenen Bedingungen weiterzugeben, wenn man für die MPL-Teile die MPL-Pflichten erfüllt. Sicherheit: belegt. Quelle: https://www.mozilla.org/MPL/2.0/

**Verkleinertes JavaScript.** Die MPL-FAQ beantwortet genau diesen Fall (Q16): Verkleinertes JavaScript ist nicht „the preferred form for modification“ und deshalb ausführbare Form. Den MPL-Kopf muss man beim Verkleinern nicht erhalten („probably should not“). Man muss aber nach 3.2 a angeben, wo der Quelltext zu bekommen ist, zum Beispiel per Kommentar mit Link auf der einbindenden Seite oder im Skript. Die FAQ sagt ausdrücklich, dass dadurch MPL-Code mit anderem JavaScript in einer Datei zusammengeführt werden kann, ohne dass der andere Code unter die MPL fällt. Sicherheit: belegt. Quelle: https://www.mozilla.org/en-US/MPL/2.0/FAQ/ (Q16)

**Unveränderter Code.** Wer unveränderten MPL-Code kompiliert weitergibt, muss Empfängern sagen, wo der Quelltext liegt, und darf die ausführbare Form unter eigener Lizenz weitergeben, solange diese die Rechte am Quelltext nicht berührt (FAQ Q8). Sicherheit: belegt. Quelle: MPL-FAQ Q8

**Was „weitergeben“ heißt.** Laut FAQ Q17 wird Code, der an den Browser geht (HTML, CSS, JavaScript), weitergegeben, Code auf dem Server nicht. Für eine statische App über ein CDN wird Mediabunny also weitergegeben. Sicherheit: belegt. Quelle: MPL-FAQ Q17

**Im Repo.** Liegt Mediabunny nur als Abhängigkeit in `package.json` und nicht als Quelltext im Repo, gibt das Repo keinen MPL-Code weiter. Würden MPL-Dateien ins Repo kopiert, müssten ihre Köpfe erhalten bleiben (3.4) und Änderungen daran unter MPL stehen. Sicherheit: wahrscheinlich (folgt aus 3.1 und 3.4).

**Abschnitt 3.3, zweiter Satz** (Weitergabe zusätzlich unter „Secondary Licenses“, also GPL oder LGPL) betrifft nur Kombinationen mit diesen Lizenzen. Für PolyForm spielt er keine Rolle; würde Mediabunny mit `@ffmpeg/core` kombiniert, wäre er einschlägig, weil Mediabunny keinen Anhang-B-Vermerk trägt (FAQ Q14). Sicherheit: belegt.

## Frage 4: Lizenzen der drei Schriften und was die OFL verlangt

### Tatsächliche Lizenzen

| Schrift | Repository | Urheberhinweis laut OFL.txt | Reserved Font Name |
|---|---|---|---|
| Bricolage Grotesque | https://github.com/ateliertriay/bricolage | „Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)“ | keiner angegeben |
| Hanken Grotesk | https://github.com/marcologous/hanken-grotesk | „Copyright 2021 The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk)“ | keiner angegeben |
| JetBrains Mono | https://github.com/JetBrains/JetBrainsMono | „Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)“ | keiner angegeben |

Alle drei Repositories führen eine `OFL.txt` mit SIL Open Font License 1.1; GitHub erkennt jeweils `OFL-1.1`. In keiner der drei Dateien steht nach dem Urheberhinweis ein Reserved Font Name; das Wort taucht nur in der Begriffsbestimmung des Lizenztexts auf. Die Fontsource-Pakete `@fontsource/bricolage-grotesque`, `@fontsource/hanken-grotesk` und `@fontsource/jetbrains-mono` melden ebenfalls `OFL-1.1`. Sicherheit: belegt. Quellen: die drei `OFL.txt` in den Repositories (Pfad `OFL.txt` im Hauptzweig); https://registry.npmjs.org/@fontsource/bricolage-grotesque/latest (entsprechend für die beiden anderen)

Laut OFL-FAQ 5.7 sind seit OFL 1.1 keine Namen automatisch reserviert; nur nach dem Urheberhinweis genannte Namen gelten als Reserved Font Names. Sicherheit: belegt. Quelle: https://openfontlicense.org/documents/OFL-FAQ.txt (Fassung „1.1-update8, November 2026“)

### Als Webschrift ausliefern

- Webschriften per `@font-face` vom eigenen Server sind ausdrücklich erlaubt und gelten als Weitergabe (OFL-FAQ 2.1). Sicherheit: belegt.
- Webschriften sind laut FAQ 2.10 keine Einbettung, weil sie vom Dokument getrennt bleiben und leicht herunterzuladen sind. Es gelten also die Pflichten für Weitergabe (Urheberhinweis und Lizenz). Sicherheit: belegt.
- Teilmengen (Subsetting) und meist auch Formatwechsel gelten als Änderung (FAQ 2.2, 2.6). Das ist erlaubt; es berührt nur Reserved Font Names, und die drei Schriften haben keine. Sicherheit: belegt.
- Ohne OFL-Text darf eine Schrift nur weitergegeben werden, wenn sie in ein Dokument eingebettet oder „bundled within a program“ ist; in Metadaten der Schrift genügt rechtlich ein Link auf den OFL-Text, SIL rät aber davon ab (FAQ 1.10). Für eine mobile App nennt die FAQ als Mindestmaß Urheberhinweis, Lizenzhinweis und Lizenztext und empfiehlt eine Erwähnung im „About box“ mit Link zur Herkunft (FAQ 1.20). Die beiden Einträge stehen in leichter Spannung; welcher für Webschriften einer Web-App gilt, sagt die FAQ nicht eindeutig. Von den Quellen nicht ganz beantwortet; die sichere Lesart ist, den OFL-Text mitzuliefern.

### In ein PDF einbetten

- Einbetten in Dokumente ist erlaubt, ganz oder als Teilmenge; die Beschränkungen für Änderung und Weitergabe gelten dabei nicht (OFL-FAQ 1.12). Sicherheit: belegt.
- Das Dokument fällt dadurch nicht unter die OFL (OFL-FAQ 1.13; OFL-Bedingung 5, letzter Satz). Sicherheit: belegt.
- Damit jsPDF die Schrift einbetten kann, muss die App die Schriftdatei selbst mitliefern. Diese Kopie ist Weitergabe bzw. Bündelung mit einem Programm, nicht Einbettung. Sicherheit: wahrscheinlich (folgt aus FAQ 1.11, die alles außer Einbettung als Weitergabe einordnet).

### Schriftdateien im Repo unter PolyForm Noncommercial

- Die OFL erlaubt ausdrücklich, Schriften mit Software unter einschränkender Lizenz zu bündeln; nur die Schrift selbst muss unter OFL bleiben (OFL-FAQ 1.3: „aggregation or bundling with software under restricted licensing“; Bedingungen 2 und 5). Sicherheit: belegt.
- Die Schriftdateien im Repo dürfen deshalb nicht unter PolyForm gestellt werden; neben ihnen gehören Urheberhinweis und OFL-Text (Bedingung 2, FAQ 1.10). Sicherheit: belegt.
- Die Schriften dürfen nicht allein verkauft werden (Bedingung 1); für ein nicht kommerzielles Repo ohne Verkauf spielt das keine Rolle. Sicherheit: belegt.
- Wie der Lizenzvermerk des Repos formuliert sein muss, damit klar ist, dass PolyForm die Schriften nicht erfasst, sagen weder OFL noch PolyForm. Von den Quellen nicht beantwortet.

## Frage 5: Pflichtangaben für die App und für das Repo

Was die Quellen verlangen, zusammengefasst je Ort. Die Form (eine Seite „Über“, eine Datei `THIRD_PARTY_NOTICES` o. Ä.) schreibt keine der Lizenzen vor; MIT und OFL verlangen nur, dass Hinweis und Text die Kopie begleiten.

**In der ausgelieferten App** (Bündel und Seite „Über“):

- jsPDF, phosphor-svelte, `@ffmpeg/ffmpeg`, `@ffmpeg/util` und die MIT-Abhängigkeiten von jsPDF: Urheberhinweis und MIT-Erlaubnistext (MIT). Sicherheit: belegt.
- Die drei Schriften: Urheberhinweis und OFL-Text; die FAQ empfiehlt zusätzlich einen Eintrag im „About“ mit Link zur Herkunft (OFL Bedingung 2, FAQ 1.20). Sicherheit: belegt.
- Mediabunny: Hinweis, dass Mediabunny unter MPL-2.0 steht, und wo der Quelltext liegt, auf der einbindenden Seite oder im Skript (MPL 3.2 a, FAQ Q16). Sicherheit: belegt.
- `@ffmpeg/core`, falls verwendet: GPL-Lizenztext, Urheberhinweise und Gewährleistungsausschluss, dazu Zugang zum vollständigen Quelltext in der verwendeten Fassung samt Build-Skripten, am selben Ort oder mit klarem Verweis (GPLv2 Abschnitte 1 und 3, GPLv3 Abschnitt 6 d). Sicherheit: belegt.
- PolyForm für den eigenen Code: Wer einen Teil der Software erhält, muss die Bedingungen oder deren URL bekommen, dazu etwaige Zeilen „Required Notice:“ des Lizenzgebers. Das gilt auch für die ausgelieferte App, weil sie eine Kopie der Software ist. Sicherheit: belegt. Quelle: https://polyformproject.org/licenses/noncommercial/1.0.0 (Abschnitt „Notices“)

**Im Repo** (Hinweisdatei mit Drittlizenzen):

- Abhängigkeiten, die nur über `package.json` bezogen werden, gibt das Repo nicht weiter; dafür entstehen dort keine Pflichten aus MIT, MPL oder GPL. Sicherheit: wahrscheinlich.
- Liegen Schriftdateien im Repo, gehören `OFL.txt` mit dem jeweiligen Urheberhinweis daneben, und die Lizenzangabe des Repos muss sie ausnehmen. Sicherheit: belegt für die OFL-Pflicht, nicht beantwortet für die Formulierung.
- Wird verkleinerter Code ins Repo eingecheckt (etwa ein Build-Ordner), gelten dafür dieselben Pflichten wie für die App. Sicherheit: wahrscheinlich.

## Was das für die Entscheidung heißt

- MIT-Bibliotheken und die drei OFL-Schriften verlangen nur Hinweise und Lizenztexte. Mit PolyForm Noncommercial gehen sie nach den Quellen zusammen, sofern die Schriften erkennbar unter OFL bleiben.
- Mediabunny unter MPL-2.0 lässt sich laut Mozilla ausdrücklich in ein verkleinertes Bündel mit anderem Code mischen. Die zusätzliche Pflicht ist ein Verweis auf den Quelltext; der eigene Code bleibt unter PolyForm.
- `@ffmpeg/core` ist der einzige Bestandteil, bei dem die Quellen keine klare Antwort geben. Er geht nur als getrenntes Programm neben einer PolyForm-App, und ob ein WebAssembly-Modul im Worker das ist, lassen GPL und GPL-FAQ offen. Dazu kommen die Quelltextpflichten für FFmpeg und alle eingebauten Codecs. Wer das eingebaute Umwandeln will, braucht vor der Veröffentlichung eine Klärung durch jemanden mit Rechtskenntnis, oder einen anderen Weg (ohne ffmpeg.wasm, oder ein Build ohne GPL-Teile, dessen Lizenzlage eigens zu prüfen wäre).
- Ohne eingebautes Umwandeln entfällt die GPL-Frage ganz; übrig bleiben Hinweis- und Verweispflichten.
- Die Seite „Über“ und eine Hinweisdatei im Repo decken alle genannten Pflichten ab, soweit die Quellen sie nennen. Welche Bibliotheken tatsächlich im Bündel landen (etwa optionale Abhängigkeiten von jsPDF), lässt sich erst am fertigen Build feststellen.
