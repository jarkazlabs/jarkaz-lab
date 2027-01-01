#!/bin/sh
# Erzeugt alle abgeleiteten Dateien neu: Board-SVG, Hardwaredaten, Übungsordner, Einzeldatei.
set -e
cd "$(dirname "$0")/.."
python3 werkzeuge/board/zeichne_board.py app/daten/Seed3.svg
python3 - <<'PY'
import json
s = open('app/daten/Seed3.svg', encoding='utf-8').read().split('?>\n', 1)[1]
open('app/js/board-svg.js', 'w', encoding='utf-8').write('// Erzeugt aus app/daten/Seed3.svg durch werkzeuge/daten_bauen.sh\nconst SEED3_SVG=' + json.dumps(s) + ';\n')
PY
python3 werkzeuge/hardware_daten.py
for k in pedal eurorack; do python3 werkzeuge/board/zeichne_kits.py $k app/daten/$k.svg; done
python3 werkzeuge/hardware_kits.py
node werkzeuge/uebungen_schreiben.js
node werkzeuge/projekte_bauen.js
python3 werkzeuge/einzeldatei.py
