# Fortsetzungsstand

Offene Punkte mit dem jeweils nächsten Schritt.

| Offen | Warum | Nächster Schritt |
|---|---|---|
| Firmware auf echtem Board | Kein Board vorhanden | `docs/SEED3.md` Schritt 1 bis 4, danach Belegung Zeile für Zeile prüfen |
| Schaltrichtung SW17, SW18 | Nur aus dem Quelltext | Am Board schalten. Falls verkehrt: Zuordnung in `firmware/drift01-seed3/src/main.cpp` tauschen |
| CV Out 1 und 2 | Pinout-PDF widerspricht Platine und Code | Testfirmware: steigende Rampe muss an CV Out 1 liegen |
| Maximale Gate-Spannung | Nicht dokumentiert | Im Daisy-Forum oder beim Support fragen |
| Gesamtlatenz | Nicht gemessen | Klick in Audio In, Ein- und Ausgang gemeinsam aufnehmen, Abstand messen |
| Rack-Plugin am Mac | Kein Mac verfügbar | `docs/VCV-RACK.md`, Abschnitt Prüfen |
| Safari, Firefox, echtes iPhone | Nur Chromium verfügbar | Lektion 1 auf dem iPhone, Ergebnis ins Testprotokoll |
| Bell | Geschlossene Beta | `docs/BELL.md`, Erster Versuch |
| plugdata | Nicht ausprobiert | In plugdata unter Compile, Daisy nachsehen, ob Desktop Dev Kit in der Liste steht |
| Editor-Patch nach Rack | Nicht umgesetzt | Zweites Rack-Modul um `mein_patch.hpp`, Vorlage ist `firmware/patch-seed3/src/main.cpp` |
| Aufnahme auf microSD | Nicht umgesetzt | Erst wenn Audio auf dem Board läuft |

## Nach dem ersten Flashen notieren

Datum, Board-Revision (Aufdruck), Mac-Modell, `arm-none-eabi-gcc --version`, was ging, was nicht. In `TESTPROTOKOLL.md` unter „Echte Hardware“.
