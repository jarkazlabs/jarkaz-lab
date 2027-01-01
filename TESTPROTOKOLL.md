# Testprotokoll

Stand 01.01.2027. Alle Prüfungen liefen automatisch unter Ubuntu Linux, arm64. **Kein Mac, kein iPhone, kein Seed3, kein Bell-Konto.** „Im Browser gehört“ heißt hier: Das Signal wurde gemessen (Frequenz, Pegel, Stille). Ein Mensch hat noch nicht zugehört.

## Übersicht

| Teil | Kompiliert | Im Browser gemessen | In Rack geladen | Echte Hardware |
|---|---|---|---|---|
| Klangkern DRIFT 01 | ja | ja | ja | **nein** |
| Patch-Editor und Beispiele | ja, auch das erzeugte C++ | ja | nicht umgesetzt | **nein** |
| 19 C++-Übungen mit Lösungen | ja | ja, in der Simulation | entfällt | entfällt |
| Firmware DRIFT 01 | ja | entfällt | entfällt | **nein** |
| Firmware eigener Patch, Desktop, Pedal, Eurorack | ja, je mit Körnerwolke und Drone | entfällt | entfällt | **nein** |
| Offizielle Testfirmware | ja | entfällt | entfällt | **nein** |
| Rack-Plugin, Linux arm64 | ja | entfällt | ja | entfällt |
| Rack-Plugin, macOS arm64 und Intel | nur Übersetzungsprobe mit Zig, nicht mit Apples Werkzeugen | entfällt | **nein** | entfällt |
| Rack-Patch aus fertigen Modulen | entfällt | entfällt | ja | entfällt |

## Werkzeuge

| Werkzeug | Version |
|---|---|
| Browser | Chromium 159.0.8154.112 |
| Compiler | g++ (Ubuntu) und Clang 18.1.3 |
| ARM-Compiler | arm-none-eabi-g++ 13.2.1 |
| WebAssembly, macOS-Probe | Zig 0.17.1 |
| libDaisy | Commit d74d16d vom 14.12.2026 |
| VCV Rack | 2.6.6, selbst aus dem Quelltext gebaut (Commit 061ccf6), Audiotreiber stillgelegt |
| VCV Fundamental | 2.6.5.rc1, Commit ce33264, selbst gebaut |

## Neue Installation

Archiv in einen leeren Ordner entpackt, dort `tests/alles_pruefen.sh`, beide Firmwares und das Plugin gebaut. Alles bestanden. `firmware/einrichten.sh` lief mit frischem Download von libDaisy durch. Dieser libDaisy-Stand wurde für den Bau aus dem Archiv wiederverwendet.

## Klangkern, 99 Prüfungen, 0 Fehler

- 44,1, 48, 96 und 192 kHz, Töne von 55 bis 440 Hz, Abweichung unter 0,05 %
- Pegel bleibt bei extremen Einstellungen innerhalb von -1 bis +1
- Aus bedeutet exakt 0
- Keine Speicheranforderung im Audioweg
- Effekte bei 44,1, 48 und 96 kHz: Echozeit auf ein Sample genau, Wiederholungen gleich, +12 Halbtöne verdoppeln die Frequenz, Einfrieren, keine Sprünge, Hall und Feedback bleiben begrenzt

## Patchmodell, 125 Prüfungen, 0 Fehler

Frequenzen der Beispiele, defekte Dateien, verbotene Verbindungen, Rückkopplungen, Knob, Button, Ladder Filter, Stereo, Suche im Auswahlmenü. Das erzeugte C++ weicht höchstens 0,00001 vom Browser ab. Für alle drei Boards: Nummern eindeutig, jedes Teil in Zeichnung und Hardwaredaten, fehlende Teile werden erkannt, Schalter, LED und CV-Ausgang im erzeugten C++. Die Pins von Pedal und Eurorack wurden mit der Netzliste der KiCad-Dateien verglichen.

## Übungen, 95 Prüfungen, 0 Fehler

Jede Lösung läuft in der Simulation und mit dem echten Compiler. `uebungen/ausfuehren.sh` wurde mit allen 19 Lösungen ausgeführt.

## Bedienung im Browser

`tests/test_browser.py` über `server.py`: 147 Prüfungen, 0 Fehler (Chromium 159.0.8154.112).

Enthalten: Startseite klingt beim ersten Tastendruck, Auswahlmenü, Pin zuweisen, Effekte, eigene Audiodatei, Mikrofon (nachgestellt, kein echtes Gerät), Knob und Button, alle 74 Lektionen lösbar, Wechsel zwischen drei Boards, Lektion 1 mit Maus, Touch und Tastatur, Sichern und Neuladen, defekte Patches, schwebende Fenster, Tipp für jedes Bedienelement, Hilfemodus, jedes Projekt öffnet sich und klingt, Projektlinks, Projektdatei, iPhone-Größe hoch und quer (nachgestellt), Ersatzweg ohne AudioWorklet, Betrieb ohne lokalen Speicher, Sperre fremder Zugriffe auf den Compiler. Keine Fehler in der Konsole.

## VCV Rack

| Prüfung | Ergebnis |
|---|---|
| Gate aus | 0,0000 V |
| Gate an, 0 V, 44,1 kHz | 110,000 Hz |
| +1 V | 219,960 Hz |
| 48 kHz | 110,021 Hz |
| 96 kHz | 110,022 Hz |
| Höchster Pegel bei diesen Einstellungen | 0,664 V |
| Reset | Regler zurück auf Startwert |
| Speichern und Laden des Modulzustands | Reglerwert erhalten |
| Gate wieder aus | 0,0000 V |
| Patch aus fertigen Modulen | lädt, Signal mit 3,1 V Spitze |

Speichern und Laden wurde mit den Rack-Funktionen für den Modulzustand geprüft, nicht über das Dateimenü. Installation und Deinstallation am Mac sind nicht geprüft.

## Firmware, nur übersetzt

| Programm | Größe | SRAM |
|---|---|---|
| JarkazDrift01.bin | 104984 Byte | 21,36 % |
| MeinPatch.bin, Drone | 102380 Byte | 20,83 % |
| MeinPatch.bin, Körnerwolke | 100980 Byte | 20,54 %, dazu 1,3 MB SDRAM |
| Desktop-DevKit-UI-Template.bin | 115272 Byte | 23,45 % |

## Nicht geprüft

Echte Hardware, Flashen, CPU-Last auf dem Seed3, Latenz, macOS, Safari, Firefox, echtes iPhone, Bell, plugdata, Klangurteil durch einen Menschen.

## Selbst nachprüfen

```bash
cd ~/Documents/jarkaz-lab
tests/alles_pruefen.sh
```
Fehlende Werkzeuge werden übersprungen und genannt. `tests/rack-pruefer` enthält das Messmodul für Rack.

## Echte Hardware

Noch leer. Datum, Board-Revision, Ergebnis hier eintragen.
