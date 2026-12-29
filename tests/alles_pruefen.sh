#!/bin/bash
# Führt alle Prüfungen aus, für die die Werkzeuge vorhanden sind.
cd "$(dirname "$0")/.." || exit 1
fehler=0; lauf() { echo; echo "== $1"; shift; "$@" || { echo "GESCHEITERT"; fehler=1; }; }
T="$(mktemp -d)"
lauf "Klangkern übersetzen" "${CXX:-c++}" -std=c++11 -O2 -Wall -Wextra -Ikern/include kern/tests/test_kern.cpp -o "$T/kern"
lauf "Klangkern messen" "$T/kern"
if command -v node >/dev/null; then lauf "Patchmodell" node tests/test_patch.js; lauf "Übungen und Lösungen" node tests/test_cpp.js; else echo "Übersprungen: node fehlt"; fi
if python3 -c 'import playwright' 2>/dev/null; then lauf "Bedienung im Browser" python3 tests/test_browser.py; else echo "Übersprungen: playwright fehlt"; fi
echo; [ $fehler = 0 ] && echo "Alle ausgeführten Prüfungen bestanden." || echo "Mindestens eine Prüfung ist gescheitert."; exit $fehler
