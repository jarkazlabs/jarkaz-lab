# Samples: Klang ist eine Zahlenfolge

**Hören:** Sieh dir im Patch das Signal am Oszillator an. Die Linie besteht aus einzelnen Zahlen, 48000 pro Sekunde.

Ab jetzt gibt es `klang()`. Diese Funktion wird für jedes einzelne **Sample** aufgerufen und liefert eine Zahl zwischen -1 und 1. `zaehler` steht außerhalb der Funktion und behält deshalb seinen Wert. Hier wechselt das Signal alle 200 Samples die Seite.

## Aufgabe

Eine volle Schwingung dauert 400 Samples, also 48000 / 400 = 120 Hz. Mach daraus 240 Hz.

**Erwartung:** Der Ton springt eine Oktave höher. Gemessen werden 240 Hz.

**Typischer Fehler:** Die Zahl vergrößern. Längere Schwingung heißt tieferer Ton.

## Hinweise

1. Doppelte Frequenz heißt halbe Dauer.
2. 240 Hz brauchen 200 Samples pro Schwingung, also 100 pro Seite.
3. if (zaehler >= 100) {

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 09-samples-klang-ist-eine-zahlenfolge/uebung.cpp
```
