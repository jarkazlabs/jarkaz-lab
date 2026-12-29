# Übertragung nach Bell

**Konzept, nicht getestet.** Bell ist am 29.12.2026 eine geschlossene Beta. Ich hatte keinen Zugang. Es gibt keinen Export aus JARKAZ LAB nach Bell.

## Was öffentlich belegt ist

- Zugang über Warteliste: https://daisy.audio/pages/bell-beta. Eine offene Beta ist für Januar angekündigt.
- Läuft im Browser, Ziel sind die drei Seed3 Dev Kits.
- In Daisys Beitrag vom 17.12.2026 sichtbare Objekte: Sawtooth, Audio In, Audio Out, Ladder Filter, Knob, Button, ADSR, Multiply, LED, Pitch Shifter, Crossfade, Chorus, Mono Delay, Feedback, Desktop Dev Kit.

## Was offen ist

Vorschau ohne Board, lokales Arbeiten, Import, C++-Export, Preis, Lizenz der Ergebnisse, unterstützte Browser.

## Begriffe

| JARKAZ-Patch-Editor | Vermutlich in Bell | Sicherheit |
|---|---|---|
| Oszillator, Sägezahn | Sawtooth | Objekt gesehen |
| Filter | Ladder Filter | Objekt gesehen, klingt anders als unseres |
| Hüllkurve | ADSR | Objekt gesehen |
| Lautstärke | Multiply | Objekt gesehen, Zuordnung meine Annahme |
| Regler | Knob | Objekt gesehen |
| Taster | Button | Objekt gesehen |
| LED | LED | Objekt gesehen |
| Audioausgang | Audio Out | Objekt gesehen |
| LFO, Mixer | unbekannt | nicht gesehen |

## Erster Versuch, sobald du Zugang hast

1. Knob, Sawtooth, Multiply, Audio Out holen.
2. Knob in die Frequenz, Sawtooth in Multiply, Multiply in Audio Out.
3. Prüfen: Hörst du etwas ohne Board? Gibt es Speichern, Import, Export?
4. Ergebnisse hier eintragen.

Der getestete Weg bis dahin: Patch-Editor, Fenster C++, `firmware/patch-seed3`.
