# Recherche

Fassung 2, abgerufen am 29.12.2026. Maschinenlesbar: `quellen.json`. Bauteile, Pins, Bereiche, API und Quelle je Teil: `../app/daten/hardware.json` (67 Einträge).

## Drei Dinge, die man leicht verwechselt

| | Seed (alt) | Seed3 | Desktop Dev Kit |
|---|---|---|---|
| Was | Modul | Modul | Trägerplatine mit Seed3 darauf |
| Prozessor | Cortex-M7, 480 MHz | Cortex-M7, 480 MHz | der des Seed3 |
| Speicher | je nach Ausführung | 65 MB RAM, 8 MB Flash | dazu microSD |
| Codec | je nach Revision verschieden | TAC5242 | der des Seed3 |
| USB | Micro-USB | USB-C | zusätzlich USB-C an J7 |
| Versorgung | 5 bis 17 V an VIN | 4 bis 17 V an VIN | 5 V über USB-C |
| CV | nur 0 bis 3,3 V | nur 0 bis 3,3 V | Eingang -5 bis +5 V, Ausgang 0 bis +5 V |

Quellen: Q01, Q02, Q03, für den alten Seed dessen Datenblatt.

## Geprüfte Aussagen

| Thema | Ergebnis | Quelle | Sicherheit |
|---|---|---|---|
| Abtastraten | 8, 16, 32, 48, 96, 192 kHz. Vorgabe 48 kHz | Q06 | bestätigt |
| Blockgröße | Vorgabe 48 Samples, höchstens 256 je Kanal | Q06 | bestätigt im Quelltext |
| Latenz | 1 ms je Block bei 48/48. Gesamtwert unbekannt | berechnet | offen |
| Potis | 8 Stück über Multiplexer an D15, Auswahl D24 bis D26 | Q03, Q06 | bestätigt |
| Taster | 16 über Schieberegister, D8 bis D10 | Q03, Q06 | bestätigt |
| LEDs | 16 über PCA9685, I²C an D11 und D12 | Q03, Q06 | bestätigt |
| Gate-Eingang | Schwelle etwa 0,4 V, Höchstwert fehlt | Q03 | teilweise offen |
| Audio | Eingang 20 kΩ, Ausgang 100 Ω | Q03 | bestätigt |
| MIDI | DIN In, Out, Thru | Q03 | bestätigt |
| Bootloader | Programme bis 480 KB aus dem SRAM, Laden per USB oder SD | Q07 | bestätigt, nicht am Gerät |

## Widersprüche

**CV Out 1 und 2.** Die Pinout-PDF v1.0.0 (Q04) nennt D22 für CV Out 1 und D23 für CV Out 2. Netzliste Rev4, Siebdruck, README (Q03) und libDaisy (Q06) sagen das Gegenteil: **CV Out 1 = D23, CV Out 2 = D22**. Hier gilt die zweite Fassung. Für deine Revision mit der Testfirmware prüfen, siehe `docs/SEED3.md`.

**libDaisy-Version.** v9.0.0 fehlt eine spätere Korrektur für die Taster des Desktop Dev Kit. Deshalb ist hier Commit d74d16d festgelegt.

**Pedal und Eurorack, Widersprüche.** Pedal: Das README nennt die Taster SW3 und SW4 und den dritten Kippschalter SW6, Platine, Aufdruck und libDaisy sagen SW4, SW5 und SW3. Eurorack: Der Aufdruck nennt D22 an CV Out 1, Netzliste, README und libDaisy sagen D23. In beiden Fällen gilt die Netzliste.

**Hardwarelizenz.** Produktseite: MIT. Repository: CERN-OHL-P-2.0. Es gilt die Datei im Repository.

## Bell, C++ oder plugdata

| | Bell | C++ mit libDaisy | plugdata |
|---|---|---|---|
| Zugang | geschlossene Beta, Warteliste | frei | frei |
| Läuft auf | Browser | macOS, Linux, Windows | macOS, Linux, Windows |
| Lokal arbeiten | nicht dokumentiert | ja | ja |
| Ohne Board hören | nicht dokumentiert | nur mit eigenem Umweg, hier über den Browser | ja |
| Dieses Kit | ja | ja | Bordbeschreibung in hvcc vorhanden, in der veröffentlichten plugdata-Version nicht geprüft |
| Kosten | nicht dokumentiert | keine | keine |
| Export | auf das Board, sonst unbekannt | alles | C++, Daisy, Plugins |
| Lizenz | nicht dokumentiert | MIT, ST-Teile eigene | GPL-3.0 (hvcc) |
| Teilbar mit Browser und Rack | unbekannt | ja, siehe `docs/AUFBAU.md` | nur über den eigenen Compiler |

Empfehlung: C++ als Hauptweg, Patch-Editor als Einstieg, Bell beobachten.

## Offene Fragen

- Höchstspannung an den Gate-Eingängen
- Vollaussteuerung der Klinkenbuchsen in Volt
- Gesamtlatenz
- Schaltrichtung SW17 und SW18
- Firmware ab Werk
- Bell: Vorschau, Import, C++-Export, Preis
- Homebrew-Paket `gcc-arm-embedded` in aktueller Version zusammen mit libDaisy auf macOS
