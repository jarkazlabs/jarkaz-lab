# Übersteuerung: wenn es zu laut wird

**Hören:** Drei Töne addiert ergeben Werte bis 2,4. Lautsprecher und Wandler enden bei 1. Alles darüber wird abgeschnitten und kratzt. Zur Sicherheit wird die Wiedergabe hier zusätzlich leiser gestellt.

Beim Mischen addieren sich die Pegel. Hartes Abschneiden (**Clipping**) erzeugt neue, raue Obertöne. `std::tanh` biegt laute Stellen weich ab: Kleine Werte bleiben fast gleich, große nähern sich 1, erreichen es aber nie. Aus der technischen Grenze wird eine Klangfarbe.

## Aufgabe

Schicke den Mix durch std::tanh, bevor er zurückgegeben wird.

**Erwartung:** Alle Werte bleiben unter 1. Der Akkord klingt dicht statt kratzig.

**Typischer Fehler:** tanh auf jede Stimme einzeln anwenden. Die Summe kann danach trotzdem über 1 liegen.

## Hinweise

1. Nur die letzte Zeile von klang() ändert sich.
2. Der Mix gehört in die Klammern der Funktion.
3. return std::tanh(mix);

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 17-uebersteuerung-wenn-es-zu-laut-wird/uebung.cpp
```
