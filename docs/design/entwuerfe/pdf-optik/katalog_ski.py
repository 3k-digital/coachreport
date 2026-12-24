"""Zieht die Ski-Fassungen aus der Katalogdatei der Workshop-App nach katalog-ski.json.

Wegwerf-Code. Aufruf: python katalog_ski.py PFAD/merkmale.md
"""

import json
import re
import sys

text = open(sys.argv[1], encoding="utf-8").read()
merkmale = []
for block in text.split("\n## ")[1:]:
    felder = dict(re.findall(r"- \*\*(.+?):\*\* ?(.*)", block))
    merkmale.append(
        {"id": felder["ID"], "gruppe": felder["Gruppe"], "text": felder["Ski"], "fehler": felder["Fehler Ski"]}
    )
for m in merkmale:
    print(m["id"], "|", m["gruppe"], "|", m["text"][:70])
with open("katalog-ski.json", "w", encoding="utf-8") as f:
    json.dump(merkmale, f, ensure_ascii=False, indent=1)
