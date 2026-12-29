# Zahlen bekommen Namen

**Hören:** Starte den Patch „Erster Ton“ und drehe an der Frequenz. Der Baustein merkt sich dabei nur eine Zahl.

Eine **Variable** ist ein Name für eine Zahl. `float` bedeutet Zahl mit Nachkommastellen. Das `f` am Ende von `110.f` sagt dasselbe über die Zahl selbst. `zeige` ist eine Hilfsfunktion dieses Kurses und schreibt einen Wert in die Ausgabe. Jede Anweisung endet mit einem Semikolon.

## Aufgabe

Ändere eine Zeile, sodass die Frequenz 220 beträgt. Führe aus.

**Erwartung:** In der Ausgabe steht frequenz = 220. Der Pegel bleibt 0,2.

**Typischer Fehler:** Ein Komma statt eines Punkts: 0,2f versteht C++ nicht. Kommazahlen brauchen einen Punkt.

## Hinweise

1. Suche die Zeile, in der die Zahl 110 steht.
2. Der Name links vom = bleibt, nur die Zahl rechts ändert sich.
3. float frequenz = 220.f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 01-zahlen-bekommen-namen/uebung.cpp
```
