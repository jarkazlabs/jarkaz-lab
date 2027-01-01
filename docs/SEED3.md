# Seed3 Dev Kit am Mac

Die Schritte gelten für das Desktop Dev Kit. Was bei Pedal und Eurorack anders ist, steht im letzten Abschnitt.

Die Firmware ist übersetzt, aber **noch nie auf echter Hardware gelaufen**. Die Anleitung zum Flashen folgt der Dokumentation von Daisy.

## Spannung zuerst

- Strom: USB-C an J7 oder am Seed3. Mehr brauchst du nicht.
- CV-Eingänge: -5 bis +5 V. CV-Ausgänge: 0 bis +5 V.
- Gate-Eingänge: Schwelle etwa 0,4 V. Die Höchstspannung ist **nicht dokumentiert**. Vor dem Anschluss eines Eurorack-Gates mit 10 V beim Hersteller nachfragen.
- Nie Eurorack-Spannung direkt an Pins des Seed3 legen. D17, D18, D21, D22 und D23 vertragen laut Datenblatt nicht einmal 5 V.
- Kopfhörer erst nach dem Einschalten aufsetzen, VOL auf Minimum.

## 1. Werkzeuge, einmalig

```bash
xcode-select --install
```
Homebrew von https://brew.sh installieren und die Zeilen unter „Next steps“ ausführen. Apple Silicon: `/opt/homebrew`. Intel: `/usr/local`. Die folgenden Befehle sind auf beiden gleich.
```bash
brew install make gcc-arm-embedded dfu-util
arm-none-eabi-gcc --version
```
Erwartet: eine Versionsnummer. Daisy nennt 10.3-2021.10 als empfohlene Version, hier geprüft wurde 13.2.1 unter Linux.

## 2. Übersetzen, ohne Board

```bash
cd ~/Documents/jarkaz-lab/firmware
./einrichten.sh
cd drift01-seed3
make
```
Erwartet: eine Speichertabelle, SRAM bei etwa 21 %, und `build/JarkazDrift01.bin`.

## 3. Bootloader, einmalig

Kabel an die Buchse **am Seed3**. BOOT halten, RESET kurz drücken, BOOT loslassen.
```bash
cd ~/Documents/jarkaz-lab/firmware/drift01-seed3
make program-boot
```

## 4. Flashen, jedes Mal

Kabel an **J7** auf der großen Platine. RESET drücken, dann BOOT. Die LED am Seed3 pulsiert.
```bash
make program-dfu
```
Erwartet: 100 %. Ein danach gemeldetes „Error during download get_status“ ist laut Hersteller meist harmlos.

## Belegung DRIFT 01

| Teil | Funktion |
|---|---|
| VR1 bis VR8 | Grundton, Lautstärke, Verstimmung, Klangfarbe, Drift Tiefe, Drift Tempo, Filter, Resonanz |
| S1, D1 | Ton an und aus |
| S2 bis S4 | Oszillatoren 1 bis 3 |
| SW18 | Oktave |
| SW17 | Tonhöhe über CV ein oder aus |
| Gate In 1, MIDI In | Ton auslösen |
| CV Out 1 | Bewegung der Drift |

Die Schaltrichtung von SW17 und SW18 ist nicht an Hardware bestätigt.

## Eigener Patch

Im Editor oben rechts **C++** öffnen, dann **Als mein_patch.hpp sichern**. Die Datei `mein_patch.hpp` nach `firmware/patch-seed3/src` legen, dann dort `make` und `make program-dfu`. Es liegt bereits ein Beispiel darin.

Dateien, die vor dem 01.01.2027 gesichert wurden, passen nicht mehr zu `main.cpp`. Öffne den Patch im Editor und sichere die Datei neu. Patches mit Audioeingang benutzen die Eingangsbuchsen des Boards, der Pegel ist Line.

## Zurück zur Testfirmware

```bash
cd ~/Documents/jarkaz-lab/firmware/libs/libDaisy/examples/devkits/Desktop-DevKit-UI-Template
make
make program-dfu
```
Das ist die offizielle Vorlage. Ob ab Werk genau diese Firmware installiert ist, nennt keine geprüfte Quelle.

**CV-Ausgänge prüfen:** CV Out 1 muss steigen, CV Out 2 fallen. Ist es umgekehrt, gilt für deine Revision die Belegung der Pinout-PDF. Dann bitte in `quellen/QUELLEN.md` notieren.

**Nichts reagiert:** BOOT halten, RESET drücken, wieder bei Schritt 3 beginnen. Dieser Modus steckt fest im Prozessor.

## Pedal und Eurorack

Dein eigener Patch läuft auf allen drei Boards, DRIFT 01 bisher nur auf dem Desktop.

1. Im Editor oben das Board wählen, dann C++ sichern. Die Datei nennt das Board, `make` richtet sich danach.
2. Kabel immer an die USB-Buchse **am Seed3**. Die Buchse J7 auf der großen Platine ist hier nicht zum Programmieren da.
3. Einmalig `make program-boot`: BOOT halten, RESET kurz drücken, BOOT loslassen.
4. Danach `make program-dfu`: RESET drücken, dann BOOT.

| | Pedal | Eurorack |
|---|---|---|
| Strom | 9 V Gleichstrom, Minus innen | Rack-Netzteil an P1, roter Streifen an RED STRIPE (-12 V) |
| Eingang | 1 MOhm, passend für Gitarre | 100 kOhm, Modularpegel |
| Achtung | Nicht jedes Expression-Pedal passt, die Polung ist nicht dokumentiert | Der Ausgang ist viel lauter als Line. Der Aufdruck D22 und D23 an CV Out ist vertauscht |

**Rechenzeit messen:** Die Firmware schreibt einmal pro Sekunde „Rechenzeit: … Prozent“ auf die USB-Buchse am Seed3, auf allen drei Boards. Bei Werten nahe 100 knackt es. Dann weniger Körner, kein zweiter Hall.
