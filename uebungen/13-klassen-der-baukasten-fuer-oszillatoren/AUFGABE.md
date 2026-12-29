# Klassen: der Baukasten für Oszillatoren

**Hören:** Im Patch „Schwebung“ laufen zwei Oszillatoren mit 220 und 222 Hz. Die Lautstärke pulsiert zweimal pro Sekunde.

Eine **Klasse** ist ein Bauplan. Sie packt Zustand (`phase_`) und Funktion (`Process`) zusammen. `Oszillator eins;` baut danach ein Exemplar, ein **Objekt**. Jedes hat seine eigene Phase. `private` schützt, was außen niemand anfassen soll. Nach der letzten Klammer steht `;`.

## Aufgabe

Baue ein zweites Objekt mit dem Namen zwei und addiere es mit 222 Hz zum Mix.

**Erwartung:** Der Ton schwillt zweimal pro Sekunde an und ab. Die Spitze liegt bei 0,2.

**Typischer Fehler:** eins.Process zweimal aufrufen. Dann rückt dieselbe Phase doppelt weiter und du hörst eine Oktave höher.

## Hinweise

1. Unter Oszillator eins; kommt eine sehr ähnliche Zeile.
2. Im Mix brauchst du ein + und einen zweiten Aufruf.
3. Oszillator zwei;   und   float mix = eins.Process(220.f) + zwei.Process(222.f);

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 13-klassen-der-baukasten-fuer-oszillatoren/uebung.cpp
```
