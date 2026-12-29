# Schleifen: Obertöne aufzählen

**Hören:** Vergleiche im Patch Sinus und Sägezahn. Der Sägezahn enthält alle ganzzahligen Vielfachen des Grundtons.

`for (int n = 1; n <= 3; ++n)` wiederholt den Block: Start bei 1, solange n höchstens 3 ist, danach jeweils eins mehr. `++n` heißt: n um 1 erhöhen.

## Aufgabe

Lass die Schleife acht Teiltöne ausgeben. Der letzte liegt bei 880 Hz.

**Erwartung:** Acht Zeilen oberton von 110 bis 880, dann summe = 2,718.

**Typischer Fehler:** n < 8 liefert nur sieben Durchgänge, wenn n bei 1 beginnt.

## Hinweise

1. Welche Zahl bestimmt, wann die Schleife endet?
2. Aus <= 3 wird <= 8.
3. for (int n = 1; n <= 8; ++n) {

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 07-schleifen-obertoene-aufzaehlen/uebung.cpp
```
