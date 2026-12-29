# Aliasing: Töne, die niemand bestellt hat

**Hören:** Der Grundton liegt bei 5000 Hz. Darunter hörst du trotzdem tiefere Töne, etwa bei 3000 Hz. Sie stehen nirgends im Programm.

Digital lässt sich nur darstellen, was unter der halben Abtastrate liegt, hier 24000 Hz. Höhere Teiltöne verschwinden nicht, sie **spiegeln** sich nach unten: 45000 Hz erscheinen als 3000 Hz. Das heißt **Aliasing**. Abhilfe: Teiltöne über der Grenze gar nicht erst erzeugen.

## Aufgabe

Überspringe in der Schleife alle Teiltöne, deren Frequenz n * frequenz über der halben Abtastrate liegt.

**Erwartung:** Die tiefen Fremdtöne verschwinden. Übrig bleiben 5000, 10000, 15000 und 20000 Hz.

**Typischer Fehler:** Hinterher filtern wollen. Gespiegelte Töne liegen mitten im hörbaren Bereich und lassen sich nicht mehr trennen.

## Hinweise

1. Eine Bedingung in der Schleife genügt.
2. break; beendet eine Schleife vorzeitig.
3. if (n * frequenz > abtastrate * 0.5f) break;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 18-aliasing-toene-die-niemand-bestellt-hat/uebung.cpp
```
