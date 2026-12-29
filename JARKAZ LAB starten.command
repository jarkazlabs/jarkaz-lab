#!/bin/bash
# Doppelklick im Finder startet JARKAZ LAB.
cd "$(dirname "$0")" || exit 1
if xcode-select -p >/dev/null 2>&1 || [ "$(uname)" != "Darwin" ]; then
  if command -v python3 >/dev/null 2>&1; then exec python3 server.py; fi
fi
echo
echo "  Python 3 ist auf diesem Mac noch nicht eingerichtet."
echo "  Ich öffne JARKAZ LAB direkt im Browser. Alles außer dem echten Compiler funktioniert."
echo
echo "  Für den Compiler später einmal eingeben:  xcode-select --install"
open "app/index.html" 2>/dev/null || echo "  Öffne bitte app/index.html von Hand."
