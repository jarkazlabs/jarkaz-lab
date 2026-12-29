# Abtastrate: wer sie fest einbaut, verstimmt

**Hören:** Der Ton in dieser Übung soll 220 Hz haben, klingt aber zu hoch. Vergleiche ihn mit dem Patch bei 220 Hz.

Die **Abtastrate** sagt, wie viele Samples pro Sekunde gespielt werden. Dein Seed3 läuft meist mit 48000, Rack oft mit 44100, beides ist einstellbar. Wer eine feste Zahl in die Rechnung schreibt, baut ein Instrument, das nur auf einem Gerät stimmt.

## Aufgabe

Ersetze die feste Zahl durch die Variable abtastrate. Die Prüfung spielt dein Programm mit 48000 und mit 44100 Samples.

**Erwartung:** 220 Hz bei beiden Abtastraten.

**Typischer Fehler:** 44100 durch 48000 ersetzen. Das stimmt dann hier, aber nicht mehr in Rack.

## Hinweise

1. Du brauchst einen Namen statt einer Zahl.
2. abtastrate ist schon vorhanden, du musst sie nicht anlegen.
3. phase += frequenz / abtastrate;

## Im Terminal

```bash
cd ~/Documents/jarkaz-lab/uebungen
./ausfuehren.sh 11-abtastrate-wer-sie-fest-einbaut-verstimmt/uebung.cpp
```
