# JARKAZ LAB

Lernumgebung für digitale Musikinstrumente: patchen, hören, C++ verstehen, später auf einem Seed3 Dev Kit und in VCV Rack spielen. Stand 01.01.2027.

Oben neben dem Namen wählst du das Board: **Desktop**, **Pedal** oder **Eurorack**. Derselbe Patch läuft auf allen dreien. Fehlt ein Regler, sagt es der Editor.

**Direkt im Browser öffnen: https://jarkazlabs.github.io/jarkaz-lab/**

Kein Konto, keine Installation, auch am iPhone. Zum Loslegen: eine Taste drücken.

Eigene Klänge hinterlegen: siehe [`projekte/README.md`](projekte/README.md).

## Am eigenen Mac starten

Das brauchst du nur für den echten C++-Compiler, das Board und das Rack-Plugin. Oben auf **Code**, **Download ZIP**, entpacken und den Ordner in `jarkaz-lab` umbenennen.

1. Lege den Ordner `jarkaz-lab` in `Dokumente`.
2. Doppelklicke `JARKAZ LAB starten.command`. Der Browser öffnet sich.
   Verweigert macOS den Start: Terminal öffnen und eingeben:
   ```bash
   cd ~/Documents/jarkaz-lab
   python3 server.py
   ```
3. Beenden: im Terminalfenster `Ctrl` und `C`.

Ohne Internet und ohne Terminal: [jarkaz-lab.html](https://jarkazlabs.github.io/jarkaz-lab/jarkaz-lab.html) sichern und doppelklicken. Dann fehlt nur der echte Compiler.

## Die ersten 15 Minuten

| Minute | Was du tust | Was passiert |
|---|---|---|
| 0 bis 2 | Lautstärke am Mac niedrig stellen. Starten. **Ersten Ton bauen** klicken. | Lektion 1 öffnet sich, rechts liegt die leere Fläche. |
| 2 bis 7 | Oszillator, Lautstärke und Audioausgang holen, zwei Kabel ziehen, **Ton an**. | Ein ruhiger Ton mit 110 Hz. Kopfhörer helfen: Kleine Lautsprecher geben ihn kaum wieder. |
| 7 bis 10 | Frequenz auf 220 stellen. Ein Kabel lösen, wieder stecken. | Eine Oktave höher, Stille, Ton. |
| 10 bis 13 | **Sichern** klicken. Seite neu laden. Unter **Öffnen**, Meine Patches, wieder holen. | Dein Patch ist wieder da. |
| 13 bis 15 | Unter **Projekte** das Instrument **DRIFT 01** öffnen und **Drift Tiefe** und **Filter** bewegen. | So klingt das Instrument, das du später selbst verstehst. |

Danach zeigt die Startseite immer deine nächste Lektion.

## Auf dem iPhone

Mac und iPhone im selben WLAN:
```bash
cd ~/Documents/jarkaz-lab
python3 server.py --wlan
```
Die angezeigte Adresse in Safari eintippen. Kein Ton? Stummschalter an der Seite prüfen. Der Fortschritt liegt getrennt auf jedem Gerät. Der Compiler ist im WLAN absichtlich gesperrt. Beende den Server, wenn du fertig bist.

## Was wo liegt

| Ordner | Inhalt |
|---|---|
| `app` | Die Lernumgebung im Browser |
| `uebungen` | 19 C++-Übungen mit Aufgabe, Startcode, Lösung |
| `kern` | Der gemeinsame Klangkern in C++ |
| `firmware` | DRIFT 01 und dein eigener Patch für den Seed3 |
| `rack` | Plugin und Beispielpatches für VCV Rack |
| `docs` | Anleitungen für Seed3, Rack, Bell, Aufbau, Fortsetzung |
| `quellen` | Recherche mit Datum, Links und offenen Fragen |
| `tests`, `TESTPROTOKOLL.md` | Prüfungen und ehrliche Ergebnisse |
| `projekte` | Klänge, die auf der Webseite unter Projekte erscheinen |

Lies vor dem ersten Kabel am Board: `docs/SEED3.md`, Abschnitt Spannung.
