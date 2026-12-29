# bool und if: an oder aus

**Hören:** Drücke S1 im Patch. Der Taster ändert einen gespeicherten Zustand. Der Baustein fragt ihn ab und wählt Pegel oder Stille.

`bool` kennt nur `true` und `false`. `if (bedingung)` führt den Block nur aus, wenn die Bedingung wahr ist, sonst den Block nach `else`. Verglichen wird mit `==`, denn ein einzelnes `=` speichert.

## Aufgabe

Der Regler steht auf 1,4, das würde übersteuern. Ergänze nach dem ersten if ein zweites: Ist pegel größer als 1, setze ihn auf 1.

**Erwartung:** pegel = 1.

**Typischer Fehler:** if (pegel > 1.f); mit Semikolon. Dann ist das if sofort zu Ende und der Block läuft immer.

## Hinweise

1. Größer als schreibst du mit >.
2. Der Aufbau ist derselbe wie beim ersten if.
3. 

   ```cpp
   if (pegel > 1.f) {
       pegel = 1.f;
   }
   ```

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 05-bool-und-if-an-oder-aus/uebung.cpp
```
