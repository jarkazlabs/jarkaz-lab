# Arrays: viele Werte in einer Reihe

**Hören:** Im Patch „Drei Stimmen Drone“ hat jeder Oszillator eine eigene Frequenz. Drei gleiche Dinge gehören in eine Reihe.

Ein **Array** ist eine Reihe nummerierter Fächer. `float pegel[3]` hat die Fächer 0, 1 und 2. Die Zählung beginnt bei **0**. Das letzte Fach hat deshalb die Nummer Anzahl minus 1.

## Aufgabe

Führe aus: Die Schleife greift neben das Array. Korrigiere Anfang und Bedingung, damit alle drei Pegel addiert werden.

**Erwartung:** summe = 1,2.

**Typischer Fehler:** Echtes C++ meldet diesen Fehler oft nicht und liest fremden Speicher. Die Simulation hier prüft ihn für dich, am Mac hilft eine Warnung.

## Hinweise

1. Welche Nummer hat das erste Fach?
2. Bei drei Fächern muss i immer kleiner als 3 bleiben.
3. for (int i = 0; i < 3; ++i) {

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 08-arrays-viele-werte-in-einer-reihe/uebung.cpp
```
