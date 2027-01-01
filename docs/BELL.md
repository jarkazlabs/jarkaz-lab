# Übertragung nach Bell

**Konzept, nicht getestet.** Bell ist am 29.12.2026 eine geschlossene Beta. Ich hatte keinen Zugang. Es gibt keinen Export aus JARKAZ LAB nach Bell.

## Was öffentlich belegt ist

- Zugang über Warteliste: https://daisy.audio/pages/bell-beta. Eine offene Beta ist für Januar angekündigt.
- Läuft im Browser, Ziel sind die drei Seed3 Dev Kits.
- In Daisys Beitrag vom 17.12.2026 sichtbare Objekte: Sawtooth, Audio In, Audio Out, Ladder Filter, Knob, Button, ADSR, Multiply, LED, Pitch Shifter, Crossfade, Chorus, Mono Delay, Feedback, Desktop Dev Kit.

## Was deine Bildschirmfotos zeigen (29.12.2026)

- Tab `main.bell`, Menüs File, Edit, View, Daisy, Help. Unter Daisy: Program, Download binary, Flash Bootloader, Erase Program Flash.
- Auswahlmenü mit Suche. Treffer zeigen Kategorie, Name und oft den Pure-Data-Namen in Klammern, zum Beispiel Metronome (metro).
- Objekte mit einklappbarem Kopf, Buchse links vor jedem Wert, Balken als Regler.
- Knob (HW): Min, Max, Curve, Load State, Pin. Button (HW): State, Rising, Falling, Time Held, Momentary, Pin.
- ADSR mit Out und Active, Ladder Filter mit Mode und Slope, Audio Out mit zwei Kanälen, Seed mit 48 kHz und Blockgröße 48.

## Was offen ist

Vorschau ohne Board, lokales Arbeiten, Import, C++-Export, Preis, Lizenz der Ergebnisse, unterstützte Browser.

## Was JARKAZ LAB nachbildet

Nur die Bedienung, kein Code und keine Grafik von Bell.

| JARKAZ LAB | Bell | Stand |
|---|---|---|
| Auswahlmenü mit Suche | gleich | Fotos. Doppelklick, Taste N und Kabel ins Leere sind meine Wahl |
| Knob (HW) | Knob (HW) | Fotos. Der genaue Verlauf von Curve ist meine Annahme |
| Button (HW) | Button (HW) | Fotos. Impulslänge 10 ms ist meine Annahme. Load State und Input State fehlen |
| Pin: Board, VR1 bis VR8, S1 bis S16 | Pin an Board oder Seed | Fotos. Direkte Seed-Pins fehlen hier |
| Sawtooth, Audio Out | gleich | Fotos. FM und Sync fehlen, dafür Tonhöhe und Hub |
| Ladder Filter | gleich | Fotos. Eigenes Filter, klingt vermutlich anders |
| Hüllkurve | ADSR | Fotos. Zeiten hier in Sekunden, dort in Millisekunden |
| Multiply | Multiply | Fotos |
| Audio In, Mono Delay | gleich | Name bei Daisy gesehen, Objekt nicht. Quelle, Ton und Mix sind meine Wahl |
| Micro-Loop, Granular, Reverb | unbekannt | eigene Bausteine |
| Number, Metronome | gleich | Name im Menü gesehen, Objekt nicht |
| Scale, Noise, Sine, Triangle, Square | unbekannt | Namen sind meine Annahme |
| Lautstärke, Mixer, LFO, Tiefpass | Lautstärke am ehesten Multiply, Mixer steht im Menü | eigene Bausteine |

## Erster Versuch, sobald du Zugang hast

1. Knob, Sawtooth, Multiply, Audio Out holen.
2. Knob in die Frequenz, Sawtooth in Multiply, Multiply in Audio Out.
3. Prüfen: Hörst du etwas ohne Board? Gibt es Speichern, Import, Export?
4. Ergebnisse hier eintragen.

Der getestete Weg bis dahin: Patch-Editor, Fenster C++, `firmware/patch-seed3`.
