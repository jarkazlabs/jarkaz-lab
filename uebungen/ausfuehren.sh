#!/bin/bash
# Übersetzt eine Übung mit dem echten Compiler, startet sie und spielt den Klang ab (macOS).
# Aufruf: ./ausfuehren.sh 10-phase-wo-in-der-schwingung-bin-ich/uebung.cpp
set -e
cd "$(dirname "$0")"
[ -f "$1" ] || { echo "Bitte eine Datei angeben, zum Beispiel:"; ls -d [0-9]*/uebung.cpp; exit 1; }
D=""
grep -qE 'void +start *\(' "$1" && D="$D -DMIT_START"
grep -qE 'float +klang *\(' "$1" && D="$D -DMIT_KLANG"
AUS="$(mktemp -d)"
"${CXX:-c++}" -std=c++14 -O1 -Wall -Wextra $D -Iwerkzeug "$1" werkzeug/haupt.cpp -o "$AUS/uebung"
"$AUS/uebung" "$AUS/klang.wav" | sed $'s/^ZEIGE\t//' | tr '\t' ' '
if [ -f "$AUS/klang.wav" ]; then echo "Klang: $AUS/klang.wav"; command -v afplay >/dev/null && afplay -v 0.3 "$AUS/klang.wav"; fi
exit 0
