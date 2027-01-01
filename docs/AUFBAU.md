# Aufbau und geteilte Teile

```
kern/include/jarkaz/drift01.hpp      ein Klangkern, C++11, ohne Speicheranforderung im Audioweg
   ├─ kern/wasm        > app          Browser: AudioWorklet, 128 Samples
   ├─ firmware/drift01-seed3          Seed3: libDaisy, 48 Samples bei 48 kHz
   └─ rack/JarkazLab                  VCV Rack: 1 Sample pro Aufruf
```

| | Browser | Seed3 | Rack |
|---|---|---|---|
| Klangkern und Patchbausteine | gleich | gleich | Klangkern gleich |
| Eingaben | Maus, Touch, Tastatur | Potis, Taster, CV, MIDI | Regler, CV |
| Pegel | -1 bis +1 | -1 bis +1 an den Codec | mal 5 V |
| Patch aus dem Editor | läuft direkt | über `mein_patch.hpp` | nicht umgesetzt |

## Abweichungen der Simulation

- Zahlenbereich und Bedienlogik sind nachgebildet, **keine Elektrik**: Rauschen, Übersprechen, Kopfhörerpegel und Wandlerklang fehlen.
- Potis im Browser sind ruhig. Echte schwanken leicht.
- Ein Block mit 48 Samples dauert bei 48 kHz genau 1 ms. Die Gesamtverzögerung auf dem Board ist nicht gemessen. Im Browser hängt sie von Gerät und Lautsprecher ab, Bluetooth ist deutlich langsamer.
- Die Zeichnung des Boards ist kein Schaltplan. Beim Desktop sind LED-Farbe und Leiterbahnen angenommen. Pedal und Eurorack sind aus den KiCad-Dateien des Herstellers gezeichnet, nur die Farbe der einzelnen LED am Eurorack ist angenommen.
- Der C++-Bereich hat zwei Wege. **Simulation im Browser** versteht nur den Kurswortschatz. **Echter Compiler** ist Clang auf deinem Mac, sichtbar gekennzeichnet.

## Gegenüber deinem Prototyp

- Eigene Boardzeichnung mit bedienbaren Teilen. Herstellerlogo und QR-Code sind durch Platzhalter ersetzt.
- Die 21 Schritte sind überarbeitet und Teil von 74 Lektionen.
- CV Out: Dein Prototyp zeigt D23 an CV Out 1 und D22 an CV Out 2. Das stimmt mit Platine Rev4 überein und bleibt so. Nur die Pinout-PDF widerspricht, siehe `quellen/QUELLEN.md`.

## Effekte

`kern/include/jarkaz/effekte.hpp`: Delay, Micro-Loop, Granular, Hall und Audioeingang. Ziel ist ein eigenes Effektgerät. Die Klänge orientieren sich an der Idee granularer Pedale, es ist kein Nachbau eines bestimmten Geräts.

| Baustein | Klangspeicher |
|---|---|
| Delay | 2 s |
| Micro-Loop | 3 s, zwei Hälften im Wechsel |
| Granular | 4 s, bis zu 24 Körner zugleich |
| Hall | 1 s, acht Verzögerungen |

- Der Speicher kommt von außen über `SetSpeicher`. Auf dem Seed3 liegt er im SDRAM, siehe `firmware/patch-seed3/src/main.cpp`. Ein Patch darf höchstens 40 Sekunden belegen.
- Baust du den Patch um, beginnt der Speicher leer. Regler verändern ihn nicht.
- Datei und Mikrofon werden nur im Browser verarbeitet und nirgends hochgeladen.
- Ob der Seed3 eine ganze Kette ohne Aussetzer rechnet, ist **nicht gemessen**.

## Drei Boards

`app/js/boards.js` ist die einzige Stelle, die festlegt, welche Nummer auf welchem Board welches Teil ist. `firmware/patch-seed3/src/geraet.hpp` ist das Gegenstück in C++.

| Nummer | Desktop | Pedal | Eurorack |
|---|---|---|---|
| Regler 1 bis 8 | VR1 bis VR8 | VR1 bis VR6 | VR1 bis VR8 |
| Regler 9 | | Expression | |
| Regler 11 bis 14 | CV In 1 und 2 | | CV In 1 bis 4 |
| Taster 1 bis 16 | S1 bis S16 | FSW_1, FSW_2, SW4, SW5 | SW1, SW2 |
| Taster 17, 18 | Gate In 1, 2 | | Gate In 1, 2 |
| Taster 21 bis 24 | SW18 oben, unten, SW17 oben | SW1 links, rechts, SW2 rechts, SW3 rechts | SW3 links, rechts, SW4 rechts |
| LED 1 bis 4 | D1 bis D4, weiter bis D16 | LED1, LED2 Rot, Grün, Blau | LED2, LED1 Rot, Grün, Blau |
| CV Out 1, 2 | ja | | ja |

- Ein CV-Eingang liefert dem Patch 0 bis 1. Die Mitte 0,5 ist 0 V.
- Der Patch selbst merkt sich nur Nummern. Gesicherte Patches nennen zusätzlich ihr Board.
- Zeichnungen: `werkzeuge/board/zeichne_kits.py` aus `werkzeuge/board/daten`. Erklärungen und Pins: `werkzeuge/hardware_kits.py`.

## Neu bauen

`werkzeuge/daten_bauen.sh` erzeugt Boarddaten, Übungsordner und `jarkaz-lab.html`. `kern/wasm/bauen.sh` nur nach Änderungen am Kern.

## Sicherheit

Der Server lauscht nur auf `127.0.0.1`. Fremde Webseiten können den Compiler nicht aufrufen. Er führt deinen eigenen Code mit deinen Rechten aus. Kopiere keinen Code hinein, den du nicht verstehst.

## Webseite

Jeder Push auf `main` startet `.github/workflows/seite.yml`: Projekte prüfen und einlesen, Patchmodell testen, `app/` samt Einzeldatei auf GitHub Pages stellen. Eine kaputte Projektdatei wird übersprungen und im Lauf gemeldet.
