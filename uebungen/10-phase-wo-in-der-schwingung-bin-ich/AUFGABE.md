# Phase: wo in der Schwingung bin ich?

**Hören:** Der Sinus im Patch klingt weich, das Rechteck aus der letzten Lektion schnarrt. Der Unterschied liegt im Weg zwischen oben und unten.

Die **Phase** läuft von 0 bis 1 und beginnt dann von vorn, wie der Zeiger einer Uhr. Pro Sample rückt sie um `frequenz / abtastrate` weiter. `std::sin` macht aus der Phase eine runde Schwingung. 6,2832 ist zweimal Pi, eine volle Umdrehung.

## Aufgabe

Spiele 220 Hz und halbiere den Pegel auf 0,1.

**Erwartung:** Eine Oktave höher und deutlich leiser. Gemessen: 220 Hz, Spitze 0,1.

**Typischer Fehler:** phase = 0 statt phase -= 1. Damit geht bei jeder Umdrehung ein kleiner Rest verloren und der Ton wird unsauber.

## Hinweise

1. Zwei Zahlen ändern sich.
2. Die Frequenz steht oben, der Pegel in der Zeile mit return.
3. float frequenz = 220.f;   und   return y * 0.1f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 10-phase-wo-in-der-schwingung-bin-ich/uebung.cpp
```
