# VCV Rack am Mac

Das Plugin wurde unter Linux übersetzt, geladen und gemessen. Auf dem Mac ist es **noch nicht geladen** worden.

## Erst ohne Code

VCV Rack 2 Free von https://vcvrack.com installieren. `rack/beispiele/drone-aus-rack-modulen.vcv` öffnen. Im Audio-Modul LEVEL herunterdrehen, Gerät wählen, langsam aufdrehen.

## Plugin übersetzen

1. Unter https://vcvrack.com/downloads das SDK laden: **mac-arm64** für Apple Silicon, **mac-x64** für Intel. Entpackt nach `~/Documents/Rack-SDK`.
2. Terminal:
```bash
brew install git wget cmake autoconf automake libtool jq python zstd pkg-config
cd ~/Documents/jarkaz-lab/rack/JarkazLab
export RACK_DIR=~/Documents/Rack-SDK
make
make install
```
Erwartet: `plugin.dylib` und danach ein Paket in `dist`. Rack neu starten, `DRIFT 01` suchen oder `rack/beispiele/drift01-start.vcv` öffnen.

## Prüfen

1. Schalter TON an: 110 Hz bei Grundton 110 (Oktave 0).
2. +1 V an V/OCT: eine Oktave höher.
3. Rechtsklick, Initialize: Startwerte.
4. Patch sichern, Rack neu starten, Patch öffnen: Regler wie vorher.
5. Engine, Sample rate ändern: Tonhöhe bleibt.

## Entfernen

```bash
rm -r ~/Library/Application\ Support/Rack2/plugins-mac-arm64/JarkazLab
```
Auf Intel heißt der Ordner `plugins-mac-x64`. Rack vorher beenden.

## Lizenz

Siehe `LIZENZEN.md`. Vor einem Verkauf mit VCV klären.
