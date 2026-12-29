#!/bin/bash
# Lädt libDaisy in der geprüften Fassung und übersetzt sie. Einmal ausführen.
#
# Warum nicht v9.0.0? Der Stand vom 14.12.2026 enthält eine Korrektur für das Auslesen
# der Taster am Desktop Dev Kit (delay_ticks = 500), die in v9.0.0 noch fehlt.
set -e
cd "$(dirname "$0")"
FASSUNG=d74d16d43e4b3079725552ea9bbabc0114292ce7
for w in git make arm-none-eabi-gcc; do
  command -v $w >/dev/null || { echo "Es fehlt: $w. Auf dem Mac: brew install make gcc-arm-embedded dfu-util"; exit 1; }
done
arm-none-eabi-gcc --version | head -1
mkdir -p libs
if [ ! -d libs/libDaisy/.git ]; then git clone https://github.com/daisyaudio/libDaisy libs/libDaisy; fi
git -C libs/libDaisy fetch -q origin
git -C libs/libDaisy checkout -q "$FASSUNG"
git -C libs/libDaisy submodule update --init --recursive
make -C libs/libDaisy -j4 >libs/libDaisy-bau.log 2>&1 || { tail -20 libs/libDaisy-bau.log; echo "Der Bau von libDaisy ist gescheitert. Ganzes Protokoll: firmware/libs/libDaisy-bau.log"; exit 1; }
ls -l libs/libDaisy/build/libdaisy.a
echo
echo "Fertig. Weiter mit:  cd drift01-seed3 && make"
