# Rechnen: eine Oktave ist mal zwei

**Hören:** Stelle im Patch 110 Hz ein, dann 220, dann 440. Jeder Schritt klingt gleich groß, obwohl die Zahl immer stärker wächst.

Rechts vom `=` darf eine Rechnung stehen. C++ rechnet sie einmal aus und speichert das Ergebnis. Das `=` ist keine Gleichung, sondern ein Pfeil nach links: Ergebnis in die Variable.

## Aufgabe

zweiOktaven zeigt 330 Hz, das ist zu tief. Ändere die Rechnung so, dass 440 herauskommt. Rechne mit mal statt mit plus.

**Erwartung:** oktave = 220, zweiOktaven = 440.

**Typischer Fehler:** Mal ist ein Stern: *. Ein x wäre für C++ ein Name.

## Hinweise

1. Zwei Oktaven sind zweimal verdoppelt.
2. oktave ist schon einmal verdoppelt. Verdopple sie noch einmal.
3. float zweiOktaven = oktave * 2.f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 02-rechnen-eine-oktave-ist-mal-zwei/uebung.cpp
```
