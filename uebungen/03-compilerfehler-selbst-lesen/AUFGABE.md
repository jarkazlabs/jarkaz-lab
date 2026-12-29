# Compilerfehler selbst lesen

**Hören:** Kein Klang in dieser Lektion. Ein Programm mit Schreibfehler startet gar nicht erst.

Der **Compiler** übersetzt deinen Text in Maschinenbefehle. Versteht er etwas nicht, nennt er Datei, Zeile, Spalte und Grund: `uebung.cpp:4:28: error: expected ';'`. Lies immer zuerst die **erste** Meldung. Oft verschwinden die übrigen von allein. Die Ursache steht manchmal eine Zeile höher, als die Meldung sagt.

## Aufgabe

Führe zuerst aus und lies die Meldung. Im Programm stecken zwei Fehler. Behebe einen, führe wieder aus, dann den nächsten.

**Erwartung:** Nach zwei Korrekturen läuft das Programm: frequenz = 220, pegel = 0,2.

**Typischer Fehler:** Alles auf einmal reparieren wollen. Ein Fehler, ein Versuch, dann weiter.

## Hinweise

1. Die erste Meldung betrifft das Ende von Zeile 4.
2. Danach: Vergleiche die Schreibweise von frequenz in Zeile 4 und Zeile 7 genau.
3. Zeile 4 braucht ein ; am Ende. In Zeile 7 muss frequenz klein geschrieben sein.

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 03-compilerfehler-selbst-lesen/uebung.cpp
```
