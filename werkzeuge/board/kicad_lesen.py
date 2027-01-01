#!/usr/bin/env python3
"""Liest Bauteile, Beschriftung und Leiterbahnen aus einer KiCad-Platine.
Aufruf: kicad_lesen.py platine.kicad_pcb ziel.json
Quelle der Platinen: github.com/daisyaudio (Seed3-DevKit-Pedal, Seed3-DevKit-Eurorack), CERN-OHL-P-2.0."""
import json, math, re, sys

def lies(s):
    st = [[]]
    for m in re.finditer(r'\(|\)|"((?:[^"\\]|\\.)*)"|[^\s()]+', s):
        t = m.group(0)
        if t == '(': st.append([])
        elif t == ')': x = st.pop(); st[-1].append(x)
        else: st[-1].append(m.group(1) if t[0] == '"' else t)
    return st[0][0]

def alle(n, k): return [x for x in n if isinstance(x, list) and x and x[0] == k]
def eins(n, k): r = alle(n, k); return r[0] if r else None

def drehe(x, y, w):
    w = math.radians(w); return x * math.cos(w) + y * math.sin(w), -x * math.sin(w) + y * math.cos(w)

def lage(n):
    """Ausrichtung des Textes, etwa 'left bottom'. Ohne Angabe ist er mittig."""
    j = eins(eins(n, 'effects'), 'justify'); return ' '.join(j[1:]) if j else ''

def main(quelle, ziel):
    d = lies(open(quelle, encoding='utf-8').read()); r2 = lambda v: round(v, 2); teile, texte = [], []
    for f in alle(d, 'footprint'):
        a = [float(v) for v in eins(f, 'at')[1:]]; x, y, w = a[0], a[1], a[2] if len(a) > 2 else 0
        t = dict(art=f[1].split(':')[-1], x=r2(x), y=r2(y), w=w, unten=eins(f, 'layer')[1] != 'F.Cu', pads=[])
        for p in alle(f, 'property'):
            if p[1] == 'Value': t['wert'] = p[2]
            if p[1] == 'Reference':
                t['ref'] = p[2]; h = eins(p, 'hide'); pa = [float(v) for v in eins(p, 'at')[1:]]; gr = eins(eins(eins(p, 'effects'), 'font'), 'size')
                if not (h and h[1] == 'yes') and eins(p, 'layer')[1] == 'F.SilkS': dx, dy = drehe(pa[0], pa[1], w); t['text'] = [r2(x + dx), r2(y + dy), pa[2] if len(pa) > 2 else 0, float(gr[1]), lage(p)]
        for q in alle(f, 'fp_text'):
            if eins(q, 'layer')[1] == 'F.SilkS' and not eins(q, 'hide') and '${' not in q[2]:
                pa = [float(v) for v in eins(q, 'at')[1:]]; dx, dy = drehe(pa[0], pa[1], w); texte.append([q[2], r2(x + dx), r2(y + dy), pa[2] if len(pa) > 2 else 0, float(eins(eins(eins(q, 'effects'), 'font'), 'size')[1]), lage(q)])
        for p in alle(f, 'pad'):
            pa = [float(v) for v in eins(p, 'at')[1:]]; s = [float(v) for v in eins(p, 'size')[1:]]; dx, dy = drehe(pa[0], pa[1], w); rot = pa[2] if len(pa) > 2 else 0
            if round(rot) % 180 == 90: s = s[::-1]
            t['pads'].append([p[1], r2(x + dx), r2(y + dy), r2(s[0]), r2(s[1]), p[2] == 'thru_hole', p[3]])
        teile.append(t)
    for q in alle(d, 'gr_text'):
        if eins(q, 'layer')[1] == 'F.SilkS': pa = [float(v) for v in eins(q, 'at')[1:]]; texte.append([q[1].replace('\\n', '\n').strip(), r2(pa[0]), r2(pa[1]), pa[2] if len(pa) > 2 else 0, float(eins(eins(eins(q, 'effects'), 'font'), 'size')[1]), lage(q)])
    # Leiterbahnen der Oberseite zu Linienzuegen verbinden
    seg = [(tuple(map(float, eins(s, 'start')[1:])), tuple(map(float, eins(s, 'end')[1:])), float(eins(s, 'width')[1])) for s in alle(d, 'segment') if eins(s, 'layer')[1] == 'F.Cu']
    nach = {}
    for i, (a, b, w) in enumerate(seg): nach.setdefault(a, []).append(i); nach.setdefault(b, []).append(i)
    frei, zuege = set(range(len(seg))), []
    while frei:
        i = frei.pop(); a, b, w = seg[i]; zug = [a, b]
        for ende in (1, 0):
            while True:
                p = zug[-1] if ende else zug[0]; n = next((j for j in nach[p] if j in frei), None)
                if n is None: break
                frei.discard(n); q = seg[n][1] if seg[n][0] == p else seg[n][0]
                zug.append(q) if ende else zug.insert(0, q)
        zuege.append([r2(w), [[r2(x), r2(y)] for x, y in zug]])
    vias = [[r2(float(v)) for v in eins(s, 'at')[1:]] for s in alle(d, 'via')]
    json.dump(dict(teile=teile, texte=texte, bahnen=zuege, vias=vias), open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(ziel, len(teile), 'Teile,', len(texte), 'Texte,', len(zuege), 'Bahnen,', len(seg), 'Stuecke,', len(vias), 'Vias')
main(*sys.argv[1:])
