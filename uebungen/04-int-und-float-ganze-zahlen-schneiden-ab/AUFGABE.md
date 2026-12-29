# int und float: ganze Zahlen schneiden ab

**Hören:** Stell dir vor, die Tonhöhe könnte nur ganze Oktaven springen. Genau das passiert, wenn du versehentlich mit ganzen Zahlen rechnest.

`int` speichert ganze Zahlen, gut zum Zählen. Teilst du `int` durch `int`, fallen Nachkommastellen weg: `7 / 12` ergibt **0**. Ein Halbton ist aber genau ein Zwölftel einer Oktave.

## Aufgabe

Sieben Halbtöne über 110 Hz liegt die Quinte bei etwa 164,8 Hz. Korrigiere die Zeile mit der Division.

**Erwartung:** oktaven = 0,583 und frequenz = 164,814.

**Typischer Fehler:** Nur links float zu schreiben hilft nicht. Die Division rechts ist dann schon falsch gerechnet.

## Hinweise

1. Rechne mit mindestens einer Kommazahl auf der rechten Seite.
2. 12 ist eine ganze Zahl, 12.f ist eine Kommazahl.
3. float oktaven = halbtoene / 12.f;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 04-int-und-float-ganze-zahlen-schneiden-ab/uebung.cpp
```
