# Referenzen: das Original statt einer Kopie

**Hören:** Es ist wieder still. Diesmal liegt die Phase außerhalb, aber die Funktion bekommt nur eine Kopie davon.

Übergibst du eine Variable an eine Funktion, erhält diese normalerweise eine **Kopie**. Änderungen daran verpuffen. Mit `&` hinter dem Typ bekommt sie das **Original**, eine Referenz. Auch der Audiopuffer auf dem Seed3 wird so übergeben.

## Aufgabe

Ein einziges Zeichen fehlt, damit weiter() die echten Phasen verändert.

**Erwartung:** Zwei Töne im Quintabstand: 110 und 165 Hz.

**Typischer Fehler:** Das & beim Aufruf schreiben. Es gehört in die Kopfzeile der Funktion.

## Hinweise

1. Schau auf den ersten Parameter von weiter.
2. Das Zeichen heißt & und steht zwischen Typ und Name.
3. void weiter(float& phase, float hz) {

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 14-referenzen-das-original-statt-einer-kopie/uebung.cpp
```
