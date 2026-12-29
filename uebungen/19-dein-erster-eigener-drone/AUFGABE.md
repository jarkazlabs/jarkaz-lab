# Dein erster eigener Drone

**Hören:** Drei gleiche Töne klingen starr. Leicht verstimmt beginnen sie zu atmen.

Hier kommt alles zusammen: Klasse, Array, Schleife, Funktion, Zustand und weiche Begrenzung. Das ist die Grundform von JARKAZ DRIFT 01. Vergleiche danach mit der Datei `kern/include/jarkaz/drift01.hpp`.

## Aufgabe

Verstimme die zweite Stimme um 9 Cent nach oben und die dritte um 9 Cent nach unten. Danach darfst du frei experimentieren.

**Erwartung:** Aus dem starren Ton wird eine langsam wandernde Fläche.

**Typischer Fehler:** Hz und Cent verwechseln. 9 Hz Abstand klingen bei 110 Hz schon schief, 9 Cent nur lebendig.

## Hinweise

1. Es ändert sich nur die Zeile mit dem Array cent.
2. Nach unten heißt negatives Vorzeichen.
3. float cent[3] = {0.f, 9.f, -9.f};

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 19-dein-erster-eigener-drone/uebung.cpp
```
