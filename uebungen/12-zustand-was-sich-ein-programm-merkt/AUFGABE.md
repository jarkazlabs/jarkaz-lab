# Zustand: was sich ein Programm merkt

**Hören:** Führe das Programm aus. Du hörst nichts, obwohl jede Zeile richtig aussieht.

Eine Variable **in** einer Funktion entsteht bei jedem Aufruf neu und verschwindet am Ende. Hier beginnt die Phase deshalb 48000-mal pro Sekunde wieder bei 0, und der Sinus von 0 ist 0. Was erhalten bleiben soll, der **Zustand**, muss außerhalb stehen.

## Aufgabe

Verschiebe eine Zeile, damit die Phase erhalten bleibt.

**Erwartung:** Ein ruhiger Ton mit 165 Hz.

**Typischer Fehler:** Die Zeile kopieren statt verschieben. Dann verdeckt die innere Variable die äußere und es bleibt still.

## Hinweise

1. Welche Variable muss sich über Aufrufe hinweg etwas merken?
2. Sie gehört neben frequenz, vor die Funktion.
3. Schneide float phase = 0.f; aus klang() aus und setze sie unter float frequenz = 165.f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 12-zustand-was-sich-ein-programm-merkt/uebung.cpp
```
