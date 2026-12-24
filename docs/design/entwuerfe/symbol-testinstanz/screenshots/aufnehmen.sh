#!/usr/bin/env bash
# Nimmt die Vergleichsseite mit Chrome ohne Fenster in echter Pixelgröße auf (Git Bash unter Windows).
# Aufruf aus dem Ordner symbol-testinstanz: bash screenshots/aufnehmen.sh
set -eu
chrome="/c/Program Files/Google/Chrome/Application/chrome.exe"
here="$(cd "$(dirname "$0")/.." && pwd -W)"
profile="$(mktemp -d)"
"$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1280,"${1:-12000}" --virtual-time-budget=4000 --user-data-dir="$(cygpath -w "$profile")" \
  --screenshot="$here/screenshots/ganze-seite.png" "file:///$here/index.html"
