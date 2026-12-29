# Glättung: Knackser vermeiden

**Hören:** Der Ton schaltet viermal pro Sekunde an und aus. Jeder Wechsel knackt.

Springt der Pegel, entsteht eine Kante im Signal. Kanten hörst du als Knacken. Lösung: Der Pegel geht in jedem Sample nur ein kleines Stück auf sein Ziel zu. `pegel += (ziel - pegel) * anteil;` Bei 0,002 dauert der Weg etwa 10 Millisekunden.

## Aufgabe

Ersetze die Zeile pegel = ziel; durch die geglättete Fassung mit dem Anteil 0,002.

**Erwartung:** Gleicher Rhythmus, weiche Ränder. Kein Sprung größer als 0,01.

**Typischer Fehler:** pegel = (ziel - pegel) * 0.002f ohne +=. Dann bleibt fast nichts übrig.

## Hinweise

1. Du brauchst +=, weil der alte Pegel die Grundlage ist.
2. Der Abstand zum Ziel ist ziel - pegel.
3. pegel += (ziel - pegel) * 0.002f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 16-glaettung-knackser-vermeiden/uebung.cpp
```
