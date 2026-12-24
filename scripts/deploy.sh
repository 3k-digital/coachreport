#!/usr/bin/env bash
# Liefert Coachreport aus (spec 15): baut, laedt den Inhalt von dist/ als neuen Release-Ordner auf den
# Server, setzt den Verweis current um und behaelt die letzten drei Releases. Der Server
# liefert /srv/current mit deploy/site.conf aus.
#
# Aufruf im Repo in Git Bash oder bash unter Linux:
#   bash scripts/deploy.sh [--test] [--trocken] [--zurueck ORDNER]
#     ohne --test   echte Instanz: nur ein sauberer Stand von master mit dem Tag v<Version aus package.json>
#     --test        Testinstanz: jeder saubere, committete Stand, gebaut mit PUBLIC_TESTINSTANZ=1
#     --trocken     baut und zeigt, was geladen und geprueft wuerde. Kein Kontakt zum Server, .env.deploy
#                   wird nicht gelesen. Fehlt .env.instanz, baut der Trockenlauf mit den Platzhaltern aus
#                   .env.test. Den Vergleich mit dem laufenden Stand gibt es nur mit
#                   DEPLOY_LAUFEND_JSON=PFAD (eine lokale release.json, die fuer den laufenden Stand steht).
#     --zurueck ORDNER  setzt current auf releases/ORDNER (Stempel JJJJMMTT-HHMMSS), ohne zu bauen.
#
# Ziel und Zugang stehen nicht im Repo, sondern in .env.deploy (Vorlage .env.deploy.beispiel).
# Vor dem Umsetzen liest das Skript release.json des laufenden Stands. Liegt die Schema-Version des
# Ziels darunter, zeigt es die Folge (spec 10.3) und verlangt die Eingabe ZURUECKROLLEN.
set -euo pipefail
cd "$(dirname "$0")/.."

aufruf() { echo "Aufruf: bash scripts/deploy.sh [--test] [--trocken] [--zurueck ORDNER]"; exit 2; }
abbruch() { echo "Abbruch: $*"; exit 1; }

test=0
trocken=0
zurueck=""
while [ $# -gt 0 ]; do
  case "$1" in
    --test) test=1 ;;
    --trocken) trocken=1 ;;
    --zurueck) [ $# -ge 2 ] || aufruf; zurueck="$2"; shift ;;
    *) aufruf ;;
  esac
  shift
done
if [ -n "$zurueck" ] && ! [[ "$zurueck" =~ ^[0-9]{8}-[0-9]{6}$ ]]; then
  abbruch "--zurueck erwartet den Namen eines Release-Ordners wie 20261217-093000"
fi

if [ "$test" = 1 ]; then instanz="Testinstanz"; pfad_name=DEPLOY_PFAD_TEST; else instanz="echte Instanz"; pfad_name=DEPLOY_PFAD; fi

arbeit=$(mktemp -d)
trap 'rm -rf "$arbeit"' EXIT

# pruefe_rueckschritt LAUFEND.json ZIEL.json: bricht ab, wenn das Ziel unter die Schema-Version des laufenden
# Stands geht und niemand ZURUECKROLLEN eingibt. Im Trockenlauf nur die Anzeige.
pruefe_rueckschritt() {
  local rc=0
  bun scripts/release-check.ts "$1" "$2" || rc=$?
  case "$rc" in
    0) ;;
    3)
      if [ "$trocken" = 1 ]; then
        echo "Der echte Lauf verlangt hier die Eingabe ZURUECKROLLEN."
      else
        local antwort=""
        printf 'Zum Fortfahren ZURUECKROLLEN eingeben: '
        read -r antwort || antwort=""
        [ "$antwort" = ZURUECKROLLEN ] || abbruch "nicht bestaetigt, current unveraendert"
      fi
      ;;
    *) abbruch "release.json nicht lesbar, current unveraendert" ;;
  esac
}

# Ziel und Zugang, nur im echten Lauf.
lade_ziel() {
  if [ -f .env.deploy ]; then
    set -a
    . ./.env.deploy
    set +a
  fi
  [ -n "${DEPLOY_SSH:-}" ] || abbruch "DEPLOY_SSH fehlt (Umgebung oder .env.deploy, Vorlage .env.deploy.beispiel)"
  P="${!pfad_name:-}"
  [ -n "$P" ] || abbruch "$pfad_name fehlt (Umgebung oder .env.deploy)"
  [[ "$P" =~ ^[A-Za-z0-9._/~-]+$ ]] || abbruch "$pfad_name darf nur Buchstaben, Ziffern und . _ / ~ - enthalten"
  SSH_PROGRAMM="${DEPLOY_SSH_PROGRAMM:-ssh}"
}

# Liest release.json des laufenden Stands nach $arbeit/laufend.json. Leer bleibt die Datei nur, wenn es noch
# kein current gibt (erster Lauf) oder current keine release.json hat (Probeseite). Ein current, das ins Leere
# zeigt, und jeder Lesefehler brechen ab, damit der Vergleich nie still entfaellt.
lies_laufend() {
  "$SSH_PROGRAMM" "$DEPLOY_SSH" "set -e
 if [ -L $P/current ] || [ -e $P/current ]; then
   [ -d $P/current ] || { echo \"current zeigt ins Leere\" >&2; exit 1; }
   if [ -e $P/current/release.json ]; then cat $P/current/release.json; fi
 fi" > "$arbeit/laufend.json" || abbruch "release.json des laufenden Stands nicht lesbar, nichts geaendert"
}

# --- Zurueckrollen: current auf einen vorhandenen Release-Ordner setzen, nichts bauen ---------------------
if [ -n "$zurueck" ]; then
  if [ "$trocken" = 1 ]; then
    echo "Trockenlauf ($instanz): wuerde current auf releases/$zurueck setzen (Ordner aus $pfad_name in .env.deploy)."
    echo "Vergleich mit dem laufenden Stand: im Trockenlauf uebersprungen (kein Kontakt zum Server)."
    exit 0
  fi
  lade_ziel
  lies_laufend
  "$SSH_PROGRAMM" "$DEPLOY_SSH" "test -d $P/releases/$zurueck && cat $P/releases/$zurueck/release.json" > "$arbeit/ziel.json" \
    || abbruch "releases/$zurueck fehlt oder hat keine release.json, current unveraendert"
  if [ -s "$arbeit/laufend.json" ]; then
    pruefe_rueckschritt "$arbeit/laufend.json" "$arbeit/ziel.json"
  else
    echo "Kein laufender Stand oder einer ohne release.json (Probeseite): kein Vergleich."
  fi
  "$SSH_PROGRAMM" "$DEPLOY_SSH" "set -e
 cd $P && ln -sfn releases/$zurueck current.tmp && mv -T current.tmp current
 echo \"current -> \$(readlink $P/current)\""
  exit 0
fi

# --- Stand pruefen -------------------------------------------------------------------------------------------
version=$(bun -e 'console.log((await Bun.file("package.json").json()).version)')
commit=$(git rev-parse --short HEAD)

# Es geht nur, was committet ist (dist/ und die Dateien mit Werten sind git-ignoriert).
[ -z "$(git status --porcelain)" ] || abbruch "Arbeitsbaum nicht sauber (git status --porcelain), erst committen"

if [ "$test" = 0 ]; then
  zweig=$(git symbolic-ref --short -q HEAD || true)
  [ "$zweig" = master ] || abbruch "die echte Instanz bekommt nur master (jetzt: ${zweig:-kein Zweig}); fuer andere Staende --test"
  git tag --points-at HEAD | grep -qx "v$version" || abbruch "HEAD traegt nicht den Tag v$version (Version aus package.json)"
  # Ticket 90: Platzhalter der Pflichtseiten prueft der Lauf nach dem Bauen im fertigen Buendel (unten).
fi

# --- Bauen -------------------------------------------------------------------------------------------------
# Der Commit kommt aus git (vite.config.ts), der Ersatzwert der e2e-Tests gilt hier nicht.
unset COACHREPORT_COMMIT
# Eine echte Umgebungsvariable gewinnt gegen die Dateien (build/instance-env.ts); leer heisst „nicht gesetzt“.
if [ "$test" = 1 ]; then export PUBLIC_TESTINSTANZ=1; else export PUBLIC_TESTINSTANZ=; fi

if [ -f .env.instanz ]; then
  bauen=(bun run build)
elif [ "$trocken" = 1 ]; then
  echo "Hinweis: .env.instanz fehlt, der Trockenlauf baut mit den Platzhaltern aus .env.test (bun run build:test)."
  bauen=(bun run build:test)
else
  abbruch ".env.instanz fehlt (Vorlage .env.instanz.beispiel)"
fi
echo "Baue $version+$commit fuer die $instanz ..."
"${bauen[@]}" > "$arbeit/bau.log" 2>&1 || { tail -n 40 "$arbeit/bau.log"; abbruch "Build gescheitert"; }

for datei in index.html release.json drittlizenzen.json manifest.webmanifest service-worker.js; do
  [ -f "dist/$datei" ] || abbruch "dist/$datei fehlt nach dem Build"
done
bun -e '
const r = await Bun.file("dist/release.json").json();
const [app, commit] = process.argv.slice(1);
if (r.app !== app || r.commit !== commit) { console.error(`release.json passt nicht: ${r.app}+${r.commit} statt ${app}+${commit}`); process.exit(1); }
' "$version" "$commit" || abbruch "dist/release.json passt nicht zum Stand"

# Ticket 90: Die echte Instanz geht nicht live, solange eine Pflichtseite noch einen Platzhalter traegt
# (Datenschutz: Rechtsgrundlagen, Zusatzerlaubnis: Kontaktangabe). Die Testinstanz darf sie tragen.
if [ "$test" = 0 ]; then
  bun scripts/placeholder-check.ts dist || abbruch "Pflichtseiten tragen noch Platzhalter (Ticket 90), erst die Texte eintragen"
fi

# UTC, damit Sommerzeit und Zeitzone die Reihenfolge der Release-Ordner nicht umwerfen.
stamp=$(date -u +%Y%m%d-%H%M%S)
anzahl=$(find dist -type f | wc -l | tr -d ' ')
kib=$(du -sk dist | cut -f1)

# --- Trockenlauf: zeigen statt laden -----------------------------------------------------------------------
if [ "$trocken" = 1 ]; then
  (cd dist && find . -type f | LC_ALL=C sort)
  echo "release.json: $(tr -d '\n' < dist/release.json | tr -s ' ')"
  if [ -n "${DEPLOY_LAUFEND_JSON:-}" ]; then
    echo "Vergleich mit $DEPLOY_LAUFEND_JSON (steht fuer den laufenden Stand):"
    pruefe_rueckschritt "$DEPLOY_LAUFEND_JSON" dist/release.json
  else
    echo "Vergleich mit dem laufenden Stand: im Trockenlauf uebersprungen (kein Kontakt zum Server; lokal pruefbar mit DEPLOY_LAUFEND_JSON=PFAD)."
  fi
  echo "Trockenlauf $stamp ($version+$commit, $instanz): $anzahl Dateien, $kib KiB."
  echo "Der echte Lauf wuerde sie nach releases/$stamp unter $pfad_name laden, die Dateizahl pruefen, current umsetzen und die letzten drei Releases behalten."
  echo "Danach folgt die Pruefung von aussen: bash scripts/pruef-live.sh$([ "$test" = 1 ] && echo ' --test') ADRESSE $commit"
  exit 0
fi

# --- Echter Lauf ---------------------------------------------------------------------------------------------
lade_ziel

lies_laufend
if [ -s "$arbeit/laufend.json" ]; then
  pruefe_rueckschritt "$arbeit/laufend.json" dist/release.json
else
  echo "Kein laufender Stand (erster Lauf) oder einer ohne release.json (Probeseite): kein Vergleich."
fi

echo "Release $stamp ($version+$commit, $instanz): $anzahl Dateien, $kib KiB"

tar -cf - -C dist . | "$SSH_PROGRAMM" "$DEPLOY_SSH" "set -e
 d=$P/releases/$stamp
 [ ! -e \"\$d\" ] || { echo \"Abbruch: releases/$stamp gibt es schon, current unveraendert\"; exit 1; }
 trap 'rm -rf \"\$d\"; echo \"Abbruch vor dem Umschalten: Release $stamp entfernt, current unveraendert\"' EXIT
 trap 'exit 1' HUP INT TERM
 mkdir -p \"\$d\" && tar -xf - -C \"\$d\"
 n=\$(find \"\$d\" -type f | wc -l)
 [ \"\$n\" = \"$anzahl\" ] || { echo \"Abbruch: \$n statt $anzahl Dateien angekommen\"; exit 1; }
 cd $P && ln -sfn releases/$stamp current.tmp && mv -T current.tmp current
 trap - EXIT
 # Aufraeumen: die drei neuesten bleiben; der Ordner hinter current und das neue Release werden nie geloescht.
 aktiv=\$(basename \"\$(readlink $P/current)\")
 cd releases && ls -1 | sort | head -n -3 | grep -vx -e \"\$aktiv\" -e $stamp | xargs -r rm -rf
 echo \"Release $stamp, $version+$commit, current -> \$(readlink $P/current), Releases: \$(ls -1 | tr '\n' ' ')\""
echo "Als Naechstes von aussen pruefen: bash scripts/pruef-live.sh$([ "$test" = 1 ] && echo ' --test') ADRESSE $commit"
