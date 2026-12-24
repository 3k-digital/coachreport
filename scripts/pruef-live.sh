#!/usr/bin/env bash
# Prueft von aussen, ob die App so ankommt, wie deploy/site.conf und spec 6.9, 9, 12.2 und 15 es verlangen.
# Nur lesende Abrufe (GET), keine Umleitungen folgen. Laeuft nach scripts/deploy.sh.
#
#   bash scripts/pruef-live.sh [--test] https://ADRESSE [ERWARTETER_COMMIT]
#     --test   Testinstanz: X-Robots-Tag: noindex muss da sein; ohne den Schalter darf er fehlen.
#     ERWARTETER_COMMIT  wenn angegeben, muss release.json ihn tragen.
# Je Pruefung eine Zeile "OK: ..." oder "FEHLT: ...". Ende 0, wenn nichts fehlt, sonst 1; 2 bei falschem Aufruf.
# Ausser https nimmt es nur http://localhost und http://127.0.0.1 (fuer scripts/pruef-live.test.ts).
set -uo pipefail
cd "$(dirname "$0")/.."

aufruf() { echo "Aufruf: bash scripts/pruef-live.sh [--test] https://ADRESSE [ERWARTETER_COMMIT]"; exit 2; }

test=0
if [ "${1:-}" = --test ]; then test=1; shift; fi
basis="${1:-}"
commit="${2:-}"
[ $# -le 2 ] || aufruf
case "$basis" in
  https://*|http://localhost:*|http://localhost|http://127.0.0.1:*|http://127.0.0.1) basis="${basis%/}" ;;
  *) aufruf ;;
esac

fehler=0
ok() { echo "OK: $1"; }
fehlt() { echo "FEHLT: $1"; fehler=1; }
# pruefe BEDINGUNG-ERFUELLT TEXT
pruefe() { if [ "$1" = 0 ]; then ok "$2"; else fehlt "$2"; fi; }

arbeit=$(mktemp -d)
trap 'rm -rf "$arbeit"' EXIT

# hole PFAD: Inhalt nach $arbeit/inhalt, Kopfzeilen klein geschrieben und ohne CR nach $arbeit/kopf,
# Status nach $status. Folgt keiner Umleitung.
hole() {
  status=$(curl -sS -m 20 -o "$arbeit/inhalt" -D "$arbeit/kopf.roh" -w '%{http_code}' "$basis$1" 2>"$arbeit/curl.err") || status="000"
  tr -d '\r' < "$arbeit/kopf.roh" 2>/dev/null | tr 'A-Z' 'a-z' > "$arbeit/kopf" || : > "$arbeit/kopf"
}
# kopf NAME: Wert der Kopfzeile, leer wenn sie fehlt.
kopf() { sed -n "s/^$1: *//p" "$arbeit/kopf" | head -n 1; }
enthaelt() { case "$1" in *"$2"*) return 0 ;; *) return 1 ;; esac; }

# Startseite
hole /
[ "$status" = 200 ]; pruefe $? "/ antwortet mit 200 (war $status)"
enthaelt "$(kopf referrer-policy)" no-referrer; pruefe $? "/ sendet Referrer-Policy: no-referrer"
enthaelt "$(kopf cache-control)" no-cache; pruefe $? "/ sendet Cache-Control: no-cache"
robots=$(kopf x-robots-tag)
if [ "$test" = 1 ]; then
  enthaelt "$robots" noindex; pruefe $? "/ sendet X-Robots-Tag: noindex (Testinstanz)"
else
  [ -z "$robots" ]; pruefe $? "/ sendet kein X-Robots-Tag (echte Instanz, war: ${robots:-keins})"
fi

# Eine Datei mit Pruefsumme im Namen, aus der ausgelieferten Startseite genommen.
asset=$(grep -o '_app/immutable/[^"'"'"' >]*' "$arbeit/inhalt" 2>/dev/null | head -n 1)
if [ -n "$asset" ]; then
  hole "/$asset"
  cc=$(kopf cache-control)
  [ "$status" = 200 ] && enthaelt "$cc" immutable && enthaelt "$cc" max-age=31536000
  pruefe $? "/$asset mit 200 und Cache-Control immutable, max-age=31536000 (war $status, ${cc:-ohne})"
else
  fehlt "/_app/immutable/: kein Verweis in der Startseite gefunden"
fi

# Eine fehlende Datei unter /_app/immutable/ darf nicht ein Jahr lang im Zwischenspeicher bleiben.
hole "/_app/immutable/pruef-live-fehlt-$$.js"
cc=$(kopf cache-control)
[ "$status" = 404 ] && ! enthaelt "$cc" immutable
pruefe $? "fehlende Datei unter /_app/immutable/ mit 404 und ohne Cache-Control immutable (war $status, ${cc:-ohne})"

hole /service-worker.js
cc=$(kopf cache-control)
[ "$status" = 200 ] && enthaelt "$cc" no-cache && enthaelt "$(kopf content-type)" javascript
pruefe $? "/service-worker.js mit 200, JavaScript-Typ und Cache-Control: no-cache (war $status, ${cc:-ohne})"

hole /datenschutz
[ "$status" = 200 ]; pruefe $? "/datenschutz antwortet mit 200 ohne Umleitung (war $status)"

# /report ist Ordner und Datei zugleich (deploy/site.conf, try_files); beide Ebenen ohne Umleitung.
for seite in /report /report/fahrt /report/angaben; do
  hole "$seite"
  [ "$status" = 200 ]; pruefe $? "$seite antwortet mit 200 ohne Umleitung (war $status)"
done

hole /manifest.webmanifest
typ=$(kopf content-type)
[ "$status" = 200 ] && enthaelt "$typ" application/manifest+json
pruefe $? "/manifest.webmanifest mit 200 und Typ application/manifest+json (war $status, ${typ:-ohne})"

hole /release.json
if [ "$status" = 200 ] && info=$(bun -e '
const { parseReleaseInfo } = await import("./scripts/release-check.ts");
const r = parseReleaseInfo(await Bun.file(process.argv[1]).text());
console.log(`${r.app}+${r.commit} schema ${r.schema} format ${r.format}`);
console.log(r.commit);
' "$arbeit/inhalt" 2>"$arbeit/bun.err"); then
  ok "/release.json gueltig: $(echo "$info" | head -n 1)"
  if [ -n "$commit" ]; then
    [ "$(echo "$info" | tail -n 1)" = "$commit" ]; pruefe $? "/release.json traegt den Commit $commit"
  fi
else
  fehlt "/release.json fehlt oder ist ungueltig (Status $status: $(head -n 1 "$arbeit/bun.err" 2>/dev/null))"
fi

if [ "$fehler" = 0 ]; then echo "OK"; fi
exit "$fehler"
