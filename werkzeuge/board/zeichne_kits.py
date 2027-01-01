#!/usr/bin/env python3
"""Zeichnet Pedal und Eurorack Dev Kit im selben Stil und Massstab wie das Desktop Dev Kit.
Lage, Beschriftung und Leiterbahnen stammen aus den KiCad-Platinen (daten/*.json, siehe kicad_lesen.py).
Farben und Formen der Bauteile sind gezeichnet. Aufruf: zeichne_kits.py pedal|eurorack ziel.svg"""
import json, math, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import zeichne_board as zb
from zeichne_board import *
K = 7.32                                   # Pixel je Millimeter, wie beim Desktop
ART = sys.argv[1]; D = json.loads((pathlib.Path(__file__).parent / 'daten' / f'{ART}.json').read_text('utf-8'))
if ART == 'pedal': KX, KY, BW, BH, W, H, OX, OY = 50, 55, 197, 100, 1536, 990, 46, 40
else: KX, KY, BW, BH, W, H, OX, OY = 50, 26.5, 141.9, 128.5, 1536, 1000, 248, 30
X = lambda v: OX + (v - KX) * K
Y = lambda v: OY + (v - KY) * K
TEILE = D['teile']; REF = {t['ref']: t for t in TEILE}
def art(*n): return sorted((t for t in TEILE if any(t['art'].startswith(x) for x in n)), key=lambda t: (len(t['ref']), t['ref']))
def mitte(t): xs = [p[1] for p in t['pads']]; ys = [p[2] for p in t['pads']]; return X((min(xs) + max(xs)) / 2), Y((min(ys) + max(ys)) / 2)
def quer(t): a, b = t['pads'][0], t['pads'][1]; return abs(a[2] - b[2]) > abs(a[1] - b[1])   # steht senkrecht
def setze(s, x, y, w, g, lage, gr, zeile=12, rahmen=False, rand=0):
    """Text wie KiCad: Ausrichtung links, rechts, oben, unten. Er bleibt immer lesbar, auch gedreht."""
    w = w % 360; kopf = w in (180, 270); j = lage.split(); h = -1 if 'left' in j else 1 if 'right' in j else 0; v = -1 if 'top' in j else 1 if 'bottom' in j else 0
    if kopf: h, v = -h, -v
    z = s.split('\n'); rot = -90 if w in (90, 270) else 0; hoch = zeile * (len(z) - 1) + gr * .8; b = max(map(len, z)) * gr * .602
    with G(transform=f'translate({f(X(x))} {f(Y(y))})' + (f' rotate({rot})' if rot else '')):
        oy = -v * hoch / 2; x0 = {-1: 0, 0: -b / 2, 1: -b}[h]
        if rahmen: box(x0 - 4, oy - hoch / 2 - 3.5, x0 + b + 4, oy + hoch / 2 + 3.5)
        for i, u in enumerate(z): T(x0 + b if rahmen else {-1: 0, 0: 0, 1: 0}[h], oy + (i - (len(z) - 1) / 2) * zeile, u, gr, anchor='end' if rahmen or h == 1 else 'start' if h == -1 else 'middle')
def name(t, s=None, mn=9.6):
    if 'text' not in t: return
    x, y, w, g, j = t['text']; setze(s or t['ref'], x, y, w, g, j, max(mn, min(18.5, g * K * 1.22)))
def schiebe(dx, dy): return G(transform=f'translate({f(dx)} {f(dy)})')

def fuss(id, cx, cy, steck):
    """Fussschalter am Kabel. Er sitzt spaeter im Gehaeuse, nicht auf der Platine."""
    with G(id + '-kabel', fill='none', stroke_linecap='round', pointer_events='none'):
        for s in (-1, 1):
            d = f'M{f(steck[0] + s * 9)},{f(steck[1] + 14)}C{f(steck[0] + s * 9)},{f(steck[1] + 70)} {f(cx + s * 10)},{f(cy - 90)} {f(cx + s * 10)},{f(cy - 40)}'
            P(d, stroke='#0b0c0d', stroke_width=6.4); P(d, stroke='#c6392b' if s < 0 else '#3a3d43', stroke_width=4.6)
    with G(id, data_control='button', transform=f'translate({f(cx)} {f(cy)})'):
        with G(id + '-base'):
            C(4, 6, 66, '#3d332c', fill_opacity=.16)
            P('M' + 'L'.join(f'{f(62 * math.cos(math.radians(60 * i + 30)))},{f(62 * math.sin(math.radians(60 * i + 30)))}' for i in range(6)) + 'Z', 'url(#gNutM)', stroke='#6b6963', stroke_width=1.2)
            C(0, 0, 52, 'url(#gRim)', stroke='#6f6d67', stroke_width=1); C(0, 0, 45, '#8d8b85')
        with G(id + '-cap', data_cap='', transform='scale(1)'):
            C(0, 0, 42, 'url(#gBall)', stroke='#55575a', stroke_width=1); C(0, 0, 33, 'none', stroke='#fff', stroke_opacity=.35, stroke_width=1.6)
        C(0, 0, 42.5, '#101113', id=id + '-shade', data_shade='', fill_opacity=.34, opacity=0, pointer_events='none')
        hit(id, -66, -66, 132, 132, 60)
def steck(t):
    cx, cy = mitte(t)
    L(f'M{f(cx - 24)},{f(cy - 26)}H{f(cx + 24)}V{f(cy + 26)}H{f(cx - 24)}Z', 1.2)
    R(cx - 21, cy - 23, 42, 46, '#e9e6dc', rx=2, stroke='#9d998c', stroke_width=.9); R(cx - 16, cy - 16, 32, 31, '#cfcbbe', rx=1.5)
    for p in t['pads']: R(X(p[1]) - 3, cy - 8, 6, 15, 'url(#gGold)', rx=1)
    name(t)
    for s, x in (('2', cx - 31), ('1', cx + 31)): T(x, cy, s, 9.6)
def kipp(t, n):
    """Kippschalter wie beim Desktop, um 90 Grad gedreht: links ist die erste Stellung."""
    cx, cy = mitte(t); id = t['ref']
    with G(transform=f'translate({f(cx)} {f(cy)}) rotate(-90)'): toggle(id, 0, 0, n)
    x, y, w, g, j = t['text']; setze(id, x, y - .8, w, g, j, 15)
def leuchte(t, id, farbe):
    cx, cy = mitte(t)
    with G(id, transform=f'translate({f(cx)} {f(cy)})'):
        C(0, 0, 23.5, 'none', stroke=SILK, stroke_width=1.3)
        for p in t['pads']: C(X(p[1]) - cx, Y(p[2]) - cy, 5.4, 'url(#gGold)')
        C(0, 0, 20.5, farbe[0], stroke=farbe[1], stroke_width=1); C(0, 0, 17.6, farbe[2]); P('M-11.5,-7.5A13.8,13.8 0 0 1 4,-13.2', stroke='#fff', stroke_opacity=.65, stroke_width=2.4, stroke_linecap='round')
        with G(id + '-glow', data_glow='', opacity=0, pointer_events='none'):
            C(0, 0, 52, farbe[3], class_=None, fill_opacity=.25, data_farbe=''); C(0, 0, 34, farbe[3], fill_opacity=.35, data_farbe=''); C(0, 0, 19, farbe[3], data_farbe=''); C(-3, -4, 8, '#fff', fill_opacity=.75)
    name(t)
def chip(t, dot=True):
    ps = t['pads']; xs = sorted({round(p[1], 1) for p in ps}); ys = sorted({round(p[2], 1) for p in ps}); cx, cy = mitte(t)
    lr = (max(xs) - min(xs)) * .99 > 0 and sum(1 for p in ps if abs(p[1] - min(x[1] for x in ps)) < .2) > sum(1 for p in ps if abs(p[2] - min(x[2] for x in ps)) < .2)
    if lr:
        pos = sorted({round(Y(p[2]), 2) for p in ps}); b = (max(p[1] for p in ps) - min(p[1] for p in ps)) * K; h = pos[-1] - pos[0] + 9
        ic(cx - b * .38, cy - h / 2, cx + b * .38, cy + h / 2, 'lr', pos, plen=b * .2, pw=4.6)
    else:
        pos = sorted({round(X(p[1]), 2) for p in ps}); b = (max(p[2] for p in ps) - min(p[2] for p in ps)) * K; h = pos[-1] - pos[0] + 9
        ic(cx - h / 2, cy - b * .38, cx + h / 2, cy + b * .38, 'tb', pos, plen=b * .2, pw=4.6)
    a_ = ps[0]; C(cx + (X(a_[1]) - cx) * .45, cy + (Y(a_[2]) - cy) * .8, 1.5, '#54575c'); name(t, mn=10.6)
def klein(t):
    """SOT-Gehaeuse: Beinchen laut Platine, Koerper dazwischen."""
    ps = t['pads']; x0, x1, y0, y1 = min(p[1] for p in ps), max(p[1] for p in ps), min(p[2] for p in ps), max(p[2] for p in ps); lr = all(p[3] >= p[4] for p in ps)
    for p in ps: pad(X(p[1]), Y(p[2]), p[3] * K * .8, p[4] * K * .9)
    if lr: R(X(x0) + 4, Y(y0) - 4, (x1 - x0) * K - 8, (y1 - y0) * K + 8, 'url(#gIC)', stroke='#45474c', stroke_width=.6)
    else: R(X(x0) - 4, Y(y0) + 4, (x1 - x0) * K + 8, (y1 - y0) * K - 8, 'url(#gIC)', stroke='#45474c', stroke_width=.6)
    name(t)
def dip(t):
    for p in t['pads']: C(X(p[1]), Y(p[2]), 5.6, 'url(#gGold)')
    cx, cy = mitte(t); hoch = max(p[2] for p in t['pads']) - min(p[2] for p in t['pads']) < 6; b, h = (38, 48) if hoch else (48, 38)
    for p in t['pads']:
        x, y = X(p[1]), Y(p[2])
        if hoch: R(min(x, cx + math.copysign(19, x - cx)), y - 3.6, abs(x - cx) - 17, 7.2, 'url(#gSolder)', rx=1)
        else: R(x - 3.6, min(y, cy + math.copysign(19, y - cy)), 7.2, abs(y - cy) - 17, 'url(#gSolder)', rx=1)
    R(cx - b / 2, cy - h / 2, b, h, 'url(#gIC)', rx=1, stroke='#45474c', stroke_width=.8); a_ = t['pads'][0]; C(cx + math.copysign(b / 2 - 6, X(a_[1]) - cx), cy + math.copysign(h / 2 - 6, Y(a_[2]) - cy), 1.8, '#55585d'); name(t, mn=10.6)
def elko(t):
    a_, b_ = t['pads'][0], t['pads'][1]; cx, cy = mitte(t); w = round(math.degrees(math.atan2(a_[2] - b_[2], a_[1] - b_[1])))   # Plus zeigt nach rechts
    ecap(t['ref'], round(cx, 1), round(cy, 1), w, t['art'].startswith('CP_Elec_6'))
    name(t)
def diode(t):
    cx, cy = mitte(t)
    with G(transform=f'translate({f(cx)} {f(cy)})' + (' rotate(90)' if quer(t) else '')): L('M-9,-6H10V6H-9', 1.2); R(-6, -4, 12, 8, '#17181a'); pad(-8.5, 0, 4, 2.6); pad(6.5, 0, 4, 2.6)
    name(t)
def dc(t):
    cx, x0 = X(160.25), 0; x0, x1, y0, y1 = X(161.9), X(171), OY - 8, Y(69.8)
    for p in t['pads']: R(X(p[1]) - p[3] * K / 2, Y(p[2]) - p[4] * K / 2, p[3] * K, p[4] * K, 'url(#gGold)', rx=5)
    with G('J8-dc'):
        R(x0, y0 + 26, x1 - x0, y1 - y0 - 30, '#131416', rx=2, stroke='#33353b', stroke_width=.9); R(x0 - 2, y0, x1 - x0 + 4, 30, '#1c1e22', rx=3, stroke='#3a3c43', stroke_width=.9)
        R(x0 + 8, y0 + 2, x1 - x0 - 16, 5, '#050506', rx=2); R((x0 + x1) / 2 - 3, y0 + 2, 6, 5, 'url(#gGold)', rx=1)
        R(x0 + 7, y0 + 38, x1 - x0 - 14, 40, '#1b1d21', rx=4); P(f'M{f(x0 + 12)},{f(y0 + 42)}V{f(y0 + 74)}', stroke='#3f4249', stroke_width=1.4)
        T((x0 + x1) / 2, y0 + 58, '9V', 11, fill='#8a8c92')
    name(t)
def wanne(t):
    """10-polige Stiftleiste fuer das Eurorack-Flachbandkabel"""
    xs = [X(p[1]) for p in t['pads']]; ys = [Y(p[2]) for p in t['pads']]; x0, x1, y0, y1 = min(xs) - 15, max(xs) + 15, min(ys) - 32, max(ys) + 32
    with G('P1-power'):
        R(x0, y0, x1 - x0, y1 - y0, '#17181b', rx=3, stroke='#3a3c42', stroke_width=1); R(x0 + 7, y0 + 7, x1 - x0 - 14, y1 - y0 - 14, '#0b0c0d', rx=2); R(x0 - 1, (y0 + y1) / 2 - 15, 9, 30, '#0b0c0d')
        for p in t['pads']: R(X(p[1]) - 3.4, Y(p[2]) - 3.4, 6.8, 6.8, 'url(#gGold)', rx=.8)
    L(f'M{f(x0)},{f(y1 + 5)}H{f(x1)}', 3); T(x1 + 5, y1 + 7, 'RED STRIPE', 9.6, anchor='start'); T(x1 + 5, y1 - 7, 'P1', 12, anchor='start')

def zahnrad(cx, cy, tx, ty):
    p = []
    def pt(r, d): t = math.radians(d); p.append(f'{f(cx + r * math.cos(t))},{f(cy + r * math.sin(t))}')
    pt(26, 114); pt(10, 112)
    for d in range(112, 429, 9): pt(9.6, min(d, 428))
    pt(26, 66)
    for k in range(7):
        c = 45 - 45 * k; s = [(34.6, 9), (34.6, -9), (26.5, -12.5)] if k < 6 else [(34.6, 9), (34.6, -9)]; pt(26.5, c + 12.5)
        for r, d in s: pt(r, c + d)
    pt(26.5, 135 - 12.5); P('M' + 'L'.join(p) + 'Z', '#c9cbd1'); T(tx, ty, 'open hardware', 11.8, fill='#c9cbd1', weight='bold', font_family="Verdana, 'DejaVu Sans', Arial, sans-serif")
GL.update({'P': 'M.5,0V-20H5.5C8.5,-20 10,-18 10,-15C10,-12 8.500,-10 5.5,-10H.5', 'E': 'M9.500,-20H.5V0H9.500M.5,-10.500H8', 'a': 'M9.500,-13.6V0M9.500,-9.6C9.200,-12.3 7.400,-13.6 5.200,-13.6C2.100,-13.6 .5,-11 .5,-6.8C.5,-2.500 2.100,0 5.200,0C7.400,0 9.200,-1.200 9.500,-4', 'l': 'M5,-20V0', 'u': 'M.800,-13.6V-4.500C.800,-1.500 2.300,0 4.600,0C7,0 9,-1.500 9.200,-4.500M9.200,-13.6V0', 'r': 'M1.500,-13.6V0M1.500,-8.500C2.200,-12 4.300,-13.6 8.500,-13.3', 'c': 'M9.200,-12C8,-13.2 6.800,-13.6 5.400,-13.6C2.200,-13.6 .5,-11 .5,-6.8C.5,-2.500 2.200,0 5.400,0C6.800,0 8,-.4 9.200,-1.600'})

def zeichne():
    titel = 'Seed3 Pedal Dev Kit' if ART == 'pedal' else 'Seed3 Eurorack Dev Kit'
    a(f'<svg xmlns="http://www.w3.org/2000/svg" id="{ART}" width="{W}" height="{H}" viewBox="0 0 {W} {H}" fill="none">')
    a(f'<!-- Daisy {titel}. Lage der Teile nach der KiCad-Platine von Daisy, CERN-OHL-P-2.0. -->')
    defs(); R(0, 0, W, H, '#cdc8c1', id='background')
    with G('floor-shadow'):
        for i in range(9): R(OX + 5 - i * 1.6, OY + 9 - i * 1.4, BW * K + i * 3.2 - 4, BH * K + i * 2.6 - 6, '#3d332c', rx=16 + i * 1.5, fill_opacity=.06)
    x1, y1 = OX + BW * K, OY + BH * K
    with G('board-static', font_family=FONT, fill=SILK):
        with G('pcb'):
            if ART == 'pedal': umriss = f'M{f(OX + 18)},{OY}H{f(x1 - 18)}Q{f(x1)},{OY} {f(x1)},{OY + 18}V{f(y1 - 18)}Q{f(x1)},{f(y1)} {f(x1 - 18)},{f(y1)}H{OX + 18}Q{OX},{f(y1)} {OX},{f(y1 - 18)}V{OY + 18}Q{OX},{OY} {OX + 18},{OY}Z'
            else: umriss = f'M{OX + 18},{OY}H{f(x1 - 18)}Q{f(x1)},{OY} {f(x1)},{OY + 18}V{f(y1 - 18)}Q{f(x1)},{f(y1)} {f(x1 - 18)},{f(y1)}H{OX + 18}Q{OX},{f(y1)} {OX},{f(y1 - 18)}V{f(Y(67.18))}H{f(X(58))}V{f(Y(52.48))}H{OX}V{OY + 18}Q{OX},{OY} {OX + 18},{OY}Z'
            P(umriss, 'url(#gPcb)', stroke='#3a3c41', stroke_width=1.2)
        with G('traces', fill='none', stroke='#2b2d32', stroke_linejoin='round', stroke_linecap='round'):
            nach = {}
            for w, z in D['bahnen']: nach.setdefault(w, []).append('M' + 'L'.join(f'{X(x):.1f},{Y(y):.1f}' for x, y in z))
            for w, d in sorted(nach.items()): a(f'<path d="{"".join(d)}" stroke-width="{f(max(1.1, w * K * .55))}"/>')
        with G('vias'):
            a('<path d="' + ''.join(f'M{X(v[0]):.1f},{Y(v[1]):.1f}h0' for v in D['vias']) + '" stroke="#3a3c42" stroke-width="3.6" stroke-linecap="round"/>'); a('<path d="' + ''.join(f'M{X(v[0]):.1f},{Y(v[1]):.1f}h0' for v in D['vias']) + '" stroke="#0b0c0d" stroke-width="1.5" stroke-linecap="round"/>')
        with G('mounting-holes'):
            for t in art('MountingHole'):
                x, y = X(t['x']), Y(t['y'])
                with G(t['ref']): C(x, y, 25.6, 'url(#gGold)'); C(x, y, 24.8, '#b08a5e'); C(x, y, 13.6, '#7d6040'); C(x, y, 13, '#cdc8c1'); P(f'M{f(x - 11)},{f(y - 6.5)}A12.8,12.8 0 0 1 {f(x + 11)},{f(y - 6.5)}A16,16 0 0 0 {f(x - 11)},{f(y - 6.5)}Z', '#6b6055', fill_opacity=.5)
                name(t, mn=7.4)
            for t in art('MNT_SLOT'):
                x, y = X(t['x']), Y(t['y'])
                with G(t['ref']): R(x - 25, y - 14, 50, 28, 'url(#gGold)', rx=14); R(x - 21, y - 11, 42, 22, '#cdc8c1', rx=11, stroke='#7d6040', stroke_width=1)
            for t in art('Fiducial'): C(X(t['x']), Y(t['y']), 7.2, '#3b3026'); C(X(t['x']), Y(t['y']), 3.6, '#c79a72'); name(t)
        with G('silkscreen-title', aria_label=titel, fill='none', stroke='#dcdde0', stroke_width=1.7, stroke_linecap='round', stroke_linejoin='round'):
            tx, ty = (X(169.5), Y(93) + 9) if ART == 'pedal' else (X(120.95), Y(32.03) + 9); w = 15.3 * len(titel)
            for i, c in enumerate(titel):
                if c != ' ': a(f'<path d="{GL[c]}" transform="translate({f(tx - w / 2 + i * 15.3)} {f(ty)})"/>')
        mx, my = (X(193), Y(65)) if ART == 'pedal' else (X(79), Y(135))
        with G('jarkaz-marke', fill='#d9dade'):  # Auf der echten Platine sitzt hier das Logo des Herstellers. Es ist eine Marke und fehlt deshalb.
            for i in range(4): P(f'M{f(mx - 26 + i * 13)},{f(my + 19)}L{f(mx - 14 + i * 13)},{f(my - 19)}h5L{f(mx - 21 + i * 13)},{f(my + 19)}Z', '#d9dade')
        lx, ly = X(REF['LOGO1']['x']), Y(REF['LOGO1']['y'])
        with G('open-hardware'): zahnrad(lx, ly - 8, lx, ly + 36)
        q = REF['QR1']
        with G('qr-platzhalter', aria_label='Platz des QR-Codes'):
            a(f'<rect x="{f(X(q["x"]) - 40)}" y="{f(Y(q["y"]) - 40)}" width="80" height="80" rx="3" fill="none" stroke="#4a4c52" stroke-width="1.4" stroke-dasharray="4 4"/>'); T(X(q['x']), Y(q['y']), 'QR-Code', 12, fill='#8a8c92')
        with G('beschriftung'):
            for s, x, y, w, g, j in D['texte']:
                if s.startswith(('Seed3', 'Get Started', '(C)', 'FRONT', 'STEREO', 'RED STRIPE')) or s in '12' or re.fullmatch(r'J\d', s) and s != 'J7': continue
                if s == 'J7': continue
                if re.fullmatch(r'D\d+', s): yy = Y(y) - (3 if ART == 'eurorack' and 70 < y < 120 else 0); box(X(x) - 12.5, yy - 7.2, X(x) + 12.5, yy + 7.2); T(X(x), yy, s, 10.4); continue
                if ':' in s: setze(s, x, y, w, g, j, 10.2, 11.7, True)
                else: setze(s, x, y, w, g, j, min(13.5, max(9.6, g * K * 1.3)))
        with G('usb-c'): usb(OX - 6, Y(REF['J7']['y']) - 31, 53, 62)
        sm = REF['A1']; sx, sy = X(sm['pads'][0][1]) - 51, Y(sm['pads'][0][2]) - 7.3 * 7.62 - 563.5
        u14 = REF['U14']
        alt = zb.o[:]; quelle = pathlib.Path(__file__).with_name('zeichne_board.py').read_text('utf-8'); ab = quelle.index("        with G('seed3-module'):"); bis = quelle.index("        with G('headphone-jack'):"); mod, sd = quelle[ab:bis].split("        with G('microsd'):")
        aus = lambda s: '\n'.join(z[8:] for z in s.split('\n'))
        with schiebe(sx, sy): exec(aus(mod), vars(zb))
        sd = re.sub(r"V\(169,683.*", '', sd); uy = [p[2] for p in REF['U7']['pads']]
        with schiebe(OX - 42, Y((min(uy) + max(uy)) / 2) - 706): exec(aus("        with G('microsd'):" + sd), vars(zb))
        with G('integrated-circuits'):
            for t in art('SOIC', 'SO-8', 'SO-14'):
                with G(t['ref']): chip(t)
            for t in art('SOT'):
                klein(t)
            for t in art('DIP'): dip(t)
        with G('electrolytic-capacitors'):
            for t in art('CP_Elec'): elko(t)
        with G('passives'):
            for t in art('R_0603', 'C_0603', 'C_0805'):
                if X(t['x']) < X(103) and sy + 497 < Y(t['y']) < sy + 632: continue  # liegt unter dem Seed3
                cx, cy = mitte(t); c = t['ref'][0] == 'C'; w = t.get('wert', '').upper(); farbe = 'r' if not c else 't' if 'UF' in w else 'g' if 'PF' in w or '1NF' == w else 'b'
                smd(round(cx, 1), round(cy, 1), quer(t), farbe, *((21, 10.5) if '0805' in t['art'] else ())); name(t)
            for t in art('R_1206'): cx, cy = mitte(t); bigres(round(cx, 1), round(cy, 1), quer(t)); name(t)
            for t in art('D_SOD'): diode(t)
        if ART == 'pedal':
            with G('audio-jacks'):
                for r, id in (('J5', 'J5-audio'), ('J3', 'J3-audio'), ('J4', 'J4-audio'), ('J2', 'J2-audio'), ('J6', 'J6-expression')):
                    t = REF[r]
                    with schiebe(0, Y(66) - 127): jack(id, round(X(t['x']) - 8), 0)
                    V(X(t['x']) - 26, Y(74), r)
            with G('midi-jacks'):
                for r, id in (('J11', 'J11-midi-out'), ('J1', 'J1-midi-thru'), ('J10', 'J10-midi-in')):
                    with schiebe(x1 - 1484, 0): din(id, round(Y(REF[r]['y']), 1))
                    T(X(REF[r]['x']) - 21, Y(REF[r]['y']) + 82 - 7, r, 11.5) if False else V(X(REF[r]['x']) - 42, Y(REF[r]['y']), r, 11.5)
            dc(REF['J8'])
            for r in ('FSW_1', 'FSW_2'): steck(REF[r])
        else:
            with G('cv-gate-jacks'):
                for t in art('EURO_JACK', 'STEREO_EURO'):
                    x, y = round(X(t['x']), 1), round(Y(t['y']), 1); mini(t['ref'], x, y, y + 48); st = t['art'].startswith('STEREO'); audio = 'AUDIO' in t['ref']
                    if st or audio or 'GATE' in t['ref']: name(t, mn=10.5)
                    else: T(x, y - 46.5, t['ref'], 10.8)
            wanne(REF['P1'])
    with G('controls', font_family=FONT, fill=SILK):
        with G('potentiometers'):
            for t in art('9MM_SNAP'): i = int(t['ref'][2:]) - 1; y = round(Y(t['y']) - 3, 1); pot(i, round(X(t['x']), 1), y, (None, y + 74))
        with G('switches'):
            for t in art('TOGGLE'): kipp(t, 3 if 'OFF' in t['art'] else 2)
        with G('leds'):
            rot = ('#8d2a25', '#5c1815', '#b23a33', '#ff4a3c'); klar = ('#c9cbd0', '#8f9197', '#e7e8ec', '#ffffff')
            for t in art('LED_D5.0mm'): leuchte(t, t['ref'], klar if 'RGB' in t['art'] else rot)
        with G('buttons'):
            for t in art('TL1105'): x, y = mitte(t); tact(0, round(x, 1), round(y, 1), t['ref'], False); name(t, mn=12)
            if ART == 'pedal':
                for r, x in (('FSW_1', 660), ('FSW_2', 1240)): fuss(r, x, 895, mitte(REF[r]))
    a('</svg>')
zeichne(); svg = '\n'.join(o); pathlib.Path(sys.argv[2]).write_text('<?xml version="1.0" encoding="UTF-8"?>\n' + svg + '\n', 'utf-8')
ids = [x for x in re.findall(r'(?<![\w-])id="([^"]+)"', svg)]; print(ART, len(svg), len(ids), 'doppelt:', [i for i in set(ids) if ids.count(i) > 1])
