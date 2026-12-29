# Funktionen: ein Baustein aus Code

**Hören:** Im Patch „Vibrato“ rechnet der Oszillator Steuerwerte in Frequenzen um. Er tut das immer nach derselben Regel.

Eine **Funktion** ist ein Kasten mit Eingängen und einem Ausgang. `float verstimme(float hz, float cent)` heißt: zwei Zahlen hinein, eine heraus. `return` ist der Ausgang. 100 Cent sind ein Halbton, 1200 eine Oktave.

## Aufgabe

Die Formel ist falsch. Richtig ist: hz mal 2 hoch (cent geteilt durch 1200). 2 hoch x schreibst du std::exp2(x).

**Erwartung:** oktave = 220 und schwebung = 110,446.

**Typischer Fehler:** return vergessen. Dann gibt die Funktion Unsinn zurück, obwohl sie rechnet.

## Hinweise

1. Nur die Zeile mit return ändert sich.
2. Achte auf 1200.f mit Punkt und f.
3. return hz * std::exp2(cent / 1200.f);

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 06-funktionen-ein-baustein-aus-code/uebung.cpp
```
