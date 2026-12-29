#!/usr/bin/env python3
"""Zeichnet die Frontplatte von DRIFT 01 (16 HP, 81,28 x 128,5 mm).

Rack kann keinen SVG-Text darstellen, deshalb wird Schrift hier in Pfade umgewandelt.
Aufruf:  python3 werkzeuge/frontplatte.py [schrift.ttf]
Braucht: python3 -m pip install fonttools
"""
import sys, pathlib
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

schrift = sys.argv[1] if len(sys.argv) > 1 else '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf'
font = TTFont(schrift); glyphen = font.getGlyphSet(); karte = font.getBestCmap(); em = font['head'].unitsPerEm
aus = []
def text(x, y, s, groesse, farbe, anker='m', sperr=0.0):
    k = groesse / em
    breite = sum(glyphen[karte[ord(c)]].width * k + sperr for c in s) - sperr
    if anker == 'm': x -= breite / 2
    if anker == 'r': x -= breite
    d = ''
    for c in s:
        g = glyphen[karte[ord(c)]]; stift = SVGPathPen(glyphen, lambda v: ('%.3f' % v).rstrip('0').rstrip('.'))
        g.draw(TransformPen(stift, (k, 0, 0, -k, x, y))); d += stift.getCommands(); x += g.width * k + sperr
    aus.append(f'<path d="{d}" fill="{farbe}"/>')
def rechteck(x, y, b, h, farbe): aus.append(f'<rect x="{x}" y="{y}" width="{b}" height="{h}" fill="{farbe}"/>')

B, H = 81.28, 128.5
PCB, HELL, GELB, ORANGE = '#17181b', '#e4e5e6', '#d9dc32', '#e0501f'
rechteck(0, 0, B, H, PCB)
rechteck(0, 95.5, B, 33, HELL)                       # Buchsenfeld
for i in range(5): aus.append(f'<path d="M{6 + i * 1.7:.2f} 17.6L{7.4 + i * 1.7:.2f} 11.4H{8.4 + i * 1.7:.2f}L{7.0 + i * 1.7:.2f} 17.6Z" fill="{ORANGE}"/>')
text(16.6, 17.6, 'DRIFT 01', 8.4, HELL, 'l', .1)
text(75.3, 17.6, 'JARKAZ', 3.1, HELL, 'r', .25)
X = [11.64, 30.97, 50.31, 69.64]
for i, n in enumerate(['GRUNDTON', 'PEGEL', 'VERSTIMM.', 'FARBE', 'DRIFT', 'TEMPO', 'FILTER', 'RESONANZ']):
    y = 34 if i < 4 else 57
    aus.append(f'<circle cx="{X[i % 4]}" cy="{y}" r="6.9" fill="none" stroke="#55585e" stroke-width=".35"/>')
    text(X[i % 4], y + 11.2, n, 2.5, HELL)
for i, n in enumerate(['TON', 'OSZ 1', 'OSZ 2', 'OSZ 3']): text(9.6 + 12.4 * i, 90.2, n, 2.5, GELB if i == 0 else HELL)
text(69.64, 91.2, 'OKTAVE', 2.5, HELL); text(74.6, 79.4, '+1', 2.2, HELL, 'l'); text(74.6, 82.8, '0', 2.2, HELL, 'l'); text(74.6, 86.2, '-1', 2.2, HELL, 'l')
for x, n in ((9.6, 'V/OKT'), (23.6, 'GATE'), (37.6, 'FILTER')): text(x, 101.4, n, 2.5, PCB)
rechteck(48.6, 98, 28.8, 17.4, PCB)
for x, n in ((56, 'DRIFT'), (70, 'AUDIO')): text(x, 101.6, n, 2.5, HELL)
ziel = pathlib.Path(__file__).resolve().parent.parent / 'rack/JarkazLab/res/JarkazDrift01.svg'
ziel.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{B}mm" height="{H}mm" viewBox="0 0 {B} {H}">\n' + '\n'.join(aus) + '\n</svg>\n')
print(ziel, ziel.stat().st_size, 'Bytes')
