# Puffer und Audio-Callback

**Hören:** Du hörst einen Ton mit Rasseln. Die Hälfte jedes Puffers bleibt leer.

Hardware holt Klang nicht Sample für Sample, sondern in Päckchen, dem **Puffer**. Auf dem Seed3 sind es üblicherweise 48 Samples, also 1000 Päckchen pro Sekunde. Die Funktion, die sie füllt, heißt **Audio-Callback**. Sie hat hier genau 1 Millisekunde Zeit. Dauert sie länger, knackt es. Darum gilt darin: nicht warten, keine Dateien, keinen Speicher anfordern, nichts ausgeben.

## Aufgabe

Lass die Schleife den ganzen Puffer füllen. Benutze dafür size statt einer Zahl.

**Erwartung:** Das Rasseln verschwindet. Sauberer Sinus mit 220 Hz.

**Typischer Fehler:** i <= size. Das schreibt ein Fach zu weit, auf echter Hardware mit unvorhersehbaren Folgen.

## Hinweise

1. Wie viele Fächer füllt die Schleife im Moment?
2. size enthält die richtige Anzahl.
3. for (int i = 0; i < size; ++i) {

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 15-puffer-und-audio-callback/uebung.cpp
```
