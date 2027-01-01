import sys
import math,html
o=[];ind=0
def a(s): o.append('  '*ind+s)
def f(v): return ('%.2f'%v).rstrip('0').rstrip('.') if isinstance(v,(int,float)) else str(v)
def at(k): return ' '.join(f'{n.replace("_","-")}="{html.escape(f(v))}"' for n,v in k.items() if v is not None)
class G:
    def __init__(s,id=None,**k): s.k=dict(id=id,**k)
    def __enter__(s):
        global ind; a(f'<g {at(s.k)}>'.replace('<g >','<g>')); ind+=1
    def __exit__(s,*_):
        global ind; ind-=1; a('</g>')
def R(x,y,w,h,fill,rx=None,**k): a(f'<rect {at(dict(x=x,y=y,width=w,height=h,rx=rx,fill=fill,**k))}/>')
def C(x,y,r,fill,**k): a(f'<circle {at(dict(cx=x,cy=y,r=r,fill=fill,**k))}/>')
def P(d,fill='none',**k): a(f'<path {at(dict(d=d,fill=fill,**k))}/>')
SILK='#e4e5e6';FONT="'DejaVu Sans Mono', Menlo, Consolas, 'Droid Sans Mono', monospace"
def T(x,y,s,size=10.6,rot=0,anchor='middle',fill=None,weight=None,**k):
    dy=.365*size
    tr=f'translate({f(x)} {f(y)}) rotate({rot})' if rot else None
    kk=dict(x=0 if rot else x,y=dy if rot else y+dy,font_size=size,text_anchor=anchor if anchor!='start' else None,fill=fill,font_weight=weight,transform=tr,**k)
    a(f'<text {at(kk)}>{html.escape(s)}</text>')
def V(x,y,s,size=10.6,**k): T(x,y,s,size,-90,**k)
def L(d,w=1.3,c=SILK,**k): P(d,stroke=c,stroke_width=w,**k)
def box(x0,y0,x1,y1): R(x0,y0,x1-x0,y1-y0,'none',stroke=SILK,stroke_width=1.3)

def pad(cx,cy,w,h,g='url(#gSolder)'): R(cx-w/2,cy-h/2,w,h,g,rx=min(w,h)*.22)
CAPC={'r':'#2a2c30','b':'#a5806f','t':'#b7a37f','g':'#a9a7a2'}
def smd(cx,cy,v=False,t='r',L_=19,W=7.6):
    e=L_*.29
    with G(transform=f'translate({f(cx)} {f(cy)})'+(' rotate(90)' if v else '')):
        pad(-L_/2+e/2,0,e,W);pad(L_/2-e/2,0,e,W)
        R(-L_*.24,-W*.46,L_*.48,W*.92,CAPC[t],rx=.6)
        if t=='r': P(f'M-2,-1.6V1.6M0,-1.6V1.6M2,-1.6V1.6',stroke='#777a7f',stroke_width=.7)
        else: P(f'M{f(-L_*.24)},{f(-W*.3)}H{f(L_*.24)}',stroke='#fff',stroke_opacity=.25,stroke_width=.8)
def bigres(cx,cy,v=True):
    with G(transform=f'translate({cx} {cy})'+(' rotate(90)' if v else '')):
        pad(-11.5,0,7,13);pad(11.5,0,7,13);R(-8.5,-6.5,17,13,'#1f2124',rx=.8,stroke='#45484d',stroke_width=.6)
        T(0,0,'3R30',5.8,fill='#aeb1b5')
def ic(x0,y0,x1,y1,side,pos,plen=11,pw=4.6,dot=None):
    for p in pos:
        if side=='lr':
            for x,s in((x0,-1),(x1,1)):
                pad(x+s*plen/2,p,plen,pw);R(x+s*plen*.42-.6,p-pw/2,1.2,pw,'#4a4c50')
        else:
            for y,s in((y0,-1),(y1,1)):
                pad(p,y+s*plen/2,pw,plen);R(p-pw/2,y+s*plen*.42-.6,pw,1.2,'#4a4c50')
    R(x0,y0,x1-x0,y1-y0,'url(#gIC)',rx=1,stroke='#3b3d42',stroke_width=.7)
    if side=='lr': L(f'M{x0},{y0-1.6}H{x1}M{x0},{y1+1.6}H{x1}',1.1)
    else: L(f'M{x0-1.8},{y0}V{y1}M{x1+1.8},{y0}V{y1}',1.1)
    if dot: C(*dot,1.5,'#54575c')
def ecap(name,cx,cy,rot=0,big=True):
    r=23.5 if big else 14.5
    with G(name,transform=f'translate({cx} {cy})'+(f' rotate({rot})' if rot else '')):
        if big:
            pad(-28,2,8,11);pad(30,2,10,12)
            L('M-22,-23H19L28,-14V19L19,28H-22Z',1.2)
            C(1.5,2,24,'#050506',fill_opacity=.7);P('M27,16h6M30,13v6',stroke=SILK,stroke_width=1.1)
        else:
            pad(-18.5,2,7,11);pad(20.5,2,8,11)
            L('M-15,-16.5H9L15,-10.5V10.5L9,16.5H-15Z',1.1)
            P('M20,13.5h4M22,11.5v4',stroke=SILK,stroke_width=1)
        C(0,0,r,'url(#gRim)');C(0,0,r*.93,'url(#gCan)')
        x=-r*.45;h=math.sqrt((r*.93)**2-x*x)
        P(f'M{f(x)},{f(-h)}A{f(r*.93)},{f(r*.93)} 0 0 0 {f(x)},{f(h)}Z','#121315')
        for i,t in enumerate(('100','35V','RVT') if big else ('10','CFK','ASS')):
            T(r*.2,(i-1)*(11.6 if big else 7),t,10.6 if big else 6.6,fill='#24262a',weight='bold' if big else None)

# ---------- Controls ----------
VX=[473.5+112.8*i for i in range(8)];VY=434
SX=[544.5+90.7*i for i in range(8)];SY=[650,767]
VOL=(1447,698);SW=[('SW18',269,731,3),('SW17',370,731,2)]
def knurl(n,r1,r2):
    p=[]
    for i in range(n):
        t=2*math.pi*i/n;w=2*math.pi/n
        for d,r in((-.3,r2),(-.17,r1),(.17,r1),(.3,r2)): p.append(f'{f(r*math.sin(t+d*w))},{f(-r*math.cos(t+d*w))}')
    return 'M'+'L'.join(p)+'Z'
def hit(id,x,y,w,h,rx=8): R(x,y,w,h,'none',rx=rx,id=id+'-hit',class_=None,pointer_events='all',data_hit='')
def pot(i,cx,VY=VY,text=(None,508)):
    id=f'VR{i+1}'
    with G(id,data_control='knob',transform=f'translate({f(cx)} {VY})'):
        with G(id+'-base'):
            for s in(-1,1):
                R(-47 if s<0 else 33,-9,14,23,'url(#gGold)',rx=1);C(s*41,3,4,'url(#gSolder)')
            for x in(-18,0,18):
                R(x-6,46,12,14,'url(#gGold)',rx=1.5 if x<0 else 5);R(x-5,45,10,8,'url(#gSolder)',rx=1)
            R(-33,38,66,11,'#1763ad',rx=2);R(-33,38,66,4,'#0d4880')
            P('M-32,-39H32L36,-34V36L33,41H-33L-36,36V-34Z','url(#gPlate)',stroke='#77797b',stroke_width=.8)
            P('M-31,-37.5H31',stroke='#fff',stroke_opacity=.7,stroke_width=1)
            for s in(-1,1): R(-36 if s<0 else 32,-12,4,24,'#26282b',rx=1)
            C(-23,-30,5.4,'#0f58a3',stroke='#0a3d73',stroke_width=.7);C(22,32,5.4,'#0f58a3',stroke='#0a3d73',stroke_width=.7)
            C(1,3,25.5,'#000',fill_opacity=.22);C(0,0,25,'url(#gRim)',stroke='#4c4e51',stroke_width=1);C(0,0,23,'#1a1b1d')
        with G(id+'-rotor',data_rotor='',transform='rotate(0)'):
            P(knurl(40,22.4,20.8),'#0c0d0e');C(0,0,18.6,'#191a1c')
            P('M0,-6V-17.6',stroke='#f3f2ec',stroke_width=3,stroke_linecap='round')
        P('M-16.4,-8.8A18.6,18.6 0 0 1 8.8,-16.4',id=id+'-shine',stroke='#fff',stroke_opacity=.2,stroke_width=1.2,pointer_events='none')
        hit(id,-55,-42,110,98)
    T(text[0] or cx,text[1],id,10.8)
def vol():
    with G('VOL',data_control='knob',transform=f'translate({VOL[0]} {VOL[1]})'):
        with G('VOL-base'):
            P('M-49,-44H-22V36H-49V25H-56V-35H-49Z','#b9bbbd',stroke='#6d6f72',stroke_width=.8)
            for i in range(5):
                y=-30+15*i;R(-75,y-3.4,24,6.8,'url(#gSolder)',rx=1);R(-63,y-3.4,1.5,6.8,'#55575b')
                C(-49,y,5,'#b58a52');C(-49,y,2.6,'#17181a')
            L('M-38,-37A53,53 0 0 1 12,-51.6M-38,37A53,53 0 0 0 12,51.6',1.1)
            pad(16,-51,9,5);pad(16,51,9,5)
            C(2,4,50,'#000',fill_opacity=.35)
        with G('VOL-rotor',data_rotor='',transform='rotate(0)'):
            P(knurl(84,50,48.3),'#0a0b0c');C(0,0,45.5,'#141517',stroke='#232528',stroke_width=1)
            P('M0,-27V-41',stroke='#f3f2ec',stroke_width=3.4,stroke_linecap='round')
            R(-10,-8.6,20,17.2,'url(#gPlate)',rx=7.5,stroke='#55585b',stroke_width=.8);C(0,0,3.6,'#1b1c1e')
        P('M-40,-21.7A45.5,45.5 0 0 1 21.7,-40',id='VOL-shine',stroke='#fff',stroke_opacity=.16,stroke_width=1.6,pointer_events='none')
        hit('VOL',-59,-56,118,112)
def tact(n,cx,cy,id=None,text=True):
    led_=None if id else f'LED{n}';id=id or f'S{n}'
    with G(id,data_control='button',data_led=led_,transform=f'translate({f(cx)} {cy})'):
        with G(id+'-base'):
            for x in(-26.5,26.5):
                for y in(-16.5,16.5): C(x,y,6,'url(#gGold)');C(x*.93,y,4.2,'url(#gSolder)')
            R(-22,-23,44,46,'url(#gTact)',rx=2,stroke='#808285',stroke_width=.7)
            for x in(-16,16):
                for y in(-16.3,16.3): C(x,y,5,'#151618');C(x-1.2,y-1.4,1.4,'#4d4f53')
            C(0,0,15.2,'#77784f',fill_opacity=.75)
        with G(id+'-cap',data_cap='',transform='scale(1)'):
            C(0,0,13.8,'url(#gCap)',stroke='#8d8f16',stroke_width=.8)
            P('M9.6,-9V9',stroke='#f3f38f',stroke_width=1.2,stroke_opacity=.8)
        C(0,0,14.2,'#2f3000',id=id+'-shade',data_shade='',fill_opacity=.34,opacity=0,pointer_events='none')
        hit(id,-44,-45,88,90)
    if text: T(cx-2,cy-33,id,12)
def led(n,cx,cy):
    with G(f'LED{n}',data_led_for=f'S{n}',transform=f'translate({f(cx)} {cy})'):
        L('M-7,-5.8H10.5V5.8H-7',1.2)
        pad(-6.3,0,5,6);pad(5.7,0,5,6);R(-4.6,-3.2,9,6.4,'#d9d8cf',rx=.8);R(-1.5,-1.6,3,3.2,'#a9a68c',rx=.5)
        with G(f'LED{n}-glow',data_glow='',opacity=0,pointer_events='none'):
            C(0,0,24,'url(#gGlow)');R(-7,-3.6,13.6,7.2,'#ffd36b',rx=1.5);R(-4,-2.2,7.6,4.4,'#fffbe6',rx=1.2)
def toggle(id,cx,cy,n):
    with G(id,data_control='switch',data_positions=n,transform=f'translate({cx} {cy})'):
        with G(id+'-base'):
            L('M-14,-36H24V39H-14Z',1.3)
            R(-16.5,-28.5,38,60,'#8c1f33',rx=1)
            P('M-12,-28.5H17L21.5,-23V26L17,31.5H-12L-16.5,26V-23Z','url(#gPlate)',stroke='#707275',stroke_width=.7)
            C(1.5,2,21,'#000',fill_opacity=.25);C(0,0,20.5,'url(#gRim)',stroke='#5e5b55',stroke_width=.8)
            C(0,0,15.5,'#8f8c85',stroke='#4d4b47',stroke_width=.8);C(0,0,12.3,'#17181a')
        with G(id+'-lever',data_lever=''):
            with G(id+'-shaft',data_shaft='',transform='scale(1 1)'):
                P('M-4.2,0A4.2,4.2 0 0 0 4.2,0L6.6,-19H-6.6Z','url(#gLever)')
            with G(id+'-tip',data_tip='',transform='translate(0 -19)'):
                C(0,0,8,'url(#gBall)',stroke='#55575a',stroke_width=.6)
        hit(id,-46,-48,96,98)

# ---------- static parts ----------
def jack(id,x,right):
    with G(id):
        s=x+139 if right else x-5
        e=x+3 if right else x+132
        t0,t1=x+33,x+99
        L(f'M{x+(110 if right else 21)},43V29' if 1 else '',1.2)
        L(f'M{s},50V203H{t1 if right else t0-4}V224H{t0 if right else t1}V203H{e}',1.3)
        for y in(80,127,173): C(s+(-1 if right else 1),y,8,'url(#gGold)')
        R(x+27,20,82,30,'url(#gNut)',rx=4);P(f'M{x+30},23H{x+106}',stroke='#55585f',stroke_width=1,stroke_opacity=.7)
        R(x+33,194,66,28,'#17181a',rx=3,stroke='#2c2e32',stroke_width=.8);R(x+38,199,56,17,'#1d1f22',rx=2)
        R(x,46,134,152,'#101113',rx=4,stroke='#2a2c30',stroke_width=.9)
        P(f'M{x+12},56Q{x+16},43 {x+40},42H{x+96}Q{x+120},43 {x+124},56Z','#222429',stroke='#3a3d43',stroke_width=.6)
        for y in(90,138,184): R(x+13,y,112,11,'url(#gRib)',rx=3)
        for y in(60,107,153):
            with G(transform=f'translate({x+3} {y})'):
                R(0,0,128,28.5,'url(#gStrip)',rx=1.2)
                P('M42,0H96L91,8Q69,12 47,8Z','#3b3d41');P('M46,2H92L88,7Q69,10 50,7Z','#77797c')
                P('M47,20.5Q48,18 52,18H88Q92,18 92.5,20.5L94,28.5H44Z','#f7f7f5');R(52,21,37,4.6,'#2b2d30',rx=2.3)
                R(98,.8,17,27,'#9c9da0');P('M12.5,0V28.5M27,0V28.5M42,0V28.5M97,0V28.5M116,0V28.5',stroke='#3a3c40',stroke_width=.9,stroke_opacity=.75)
def mini(id,cx,cy,py):
    with G(id):
        C(cx,py,6,'url(#gGold)');R(cx-3.4,cy+22,6.8,py-cy-20,'url(#gSolder)',rx=1.5);C(cx,py,2.6,'#e9dcc6')
        R(cx-33.5,cy-41,67,82,'#111214',rx=2,stroke='#303237',stroke_width=.9)
        R(cx-14,cy-41,28,12,'#060607');P(f'M{cx-7},{cy-28}H{cx+7}',stroke='#8d8a72',stroke_width=1.4)
        P(f'M{cx-28},{cy-20}V{cy+26}M{cx+28},{cy-20}V{cy+26}',stroke='#2c2e33',stroke_width=1.2)
        R(cx-4,cy+21,8,21,'url(#gSolder)')
        R(cx-22.5,cy-22,45,45,'url(#gNutM)',rx=3,stroke='#6b6963',stroke_width=.8)
        C(cx,cy,20.5,'url(#gRim)',stroke='#56544f',stroke_width=.8);C(cx,cy,17,'none',stroke='#6f6d67',stroke_width=1);C(cx,cy,14,'#060607')
        P(f'M{cx-12.6},{cy-5.5}A13.8,13.8 0 0 1 {cx+12.6},{cy-5.5}Z','#4a4b4d');R(cx-12.8,cy-5.8,25.6,3.6,'#b9b8b3',rx=1)
def din(id,cy):
    with G(id,transform=f'translate(0 {cy})'):
        L('M1484,-73.5H1359V73.5H1484',1.4)
        for s in(-1,1):
            C(1378,s*37,7.5,'url(#gGold)');C(1378,s*37,4.6,'url(#gSolder)')
            P(f'M1378,{s*37}L1391,{s*23}H1404',stroke='#9b9a94',stroke_width=5,stroke_linejoin='round');P(f'M1378,{s*36}L1391,{s*22}H1404',stroke='#dad8d1',stroke_width=1.4)
            P(f'M1406,{s*66}H1394L1390,{s*58}L1402,{s*30}',stroke='#62656b',stroke_width=2,stroke_linejoin='round')
        P('M1400,-18Q1386,0 1400,18Z','#1c1e22',stroke='#5d6066',stroke_width=1.4)
        R(1393,-68,105,136,'#141518',rx=3,stroke='#303238',stroke_width=.8)
        R(1401,-46,16,92,'#25272c',rx=5)
        R(1412,-60,80,120,'url(#gBarrel)',rx=9);P('M1417,-48Q1412,0 1417,48',stroke='#777a82',stroke_width=1.4,stroke_opacity=.7)
        R(1422,-37,66,2,'#a99f94',rx=1,fill_opacity=.75);R(1422,-32,66,1.6,'#8d857c',rx=.8,fill_opacity=.7);R(1421,-23,69,5.4,'#b9afa3',rx=2,fill_opacity=.85)
        P('M1484,-70L1498,-75H1511V75H1498L1484,70Z','url(#gFlange)',stroke='#34363c',stroke_width=.8);P('M1498,-75V75',stroke='#3b3d44',stroke_width=1)
def usb(x,y,w,h):
    for px in(x+22,x+50):
        for py in(y-3,y+h+4): pad(px,py,14,15,'url(#gSolder)')
    for i in range(12): R(x+w-2,y+7+i*(h-17)/11,11,2.8,'url(#gGold)')
    R(x,y,w,h,'url(#gUsb)',rx=3,stroke='#4f4a46',stroke_width=.8)
    P(f'M{x+1},{y+6}H{x+w-1}M{x+1},{y+h-7}H{x+w-1}',stroke='#fff',stroke_opacity=.4,stroke_width=1)
    for d in(.27,.73): R(x+w*.62,y+h*d-4,6,8,'#4a4542',rx=2.5,stroke='#d6d2cc',stroke_width=.8)

GL={'S':'M10,-17C8.6,-19.4 6.8,-20 5,-20C2,-20 0,-18 0,-15.3C0,-12 2.5,-11 5,-10.2C8,-9.3 10,-8 10,-5C10,-2 8,0 5,0C2.6,0 .9,-.9 0,-3',
'e':'M.5,-7H9.5C9.5,-11.2 8,-13.6 5,-13.6C2,-13.6 .5,-11.2 .5,-7C.5,-2.5 2.2,0 5.4,0C7,0 8.3,-.4 9.2,-1.2',
'd':'M9.5,-20V0M9.5,-9.6C9.2,-12.3 7.4,-13.6 5.2,-13.6C2.1,-13.6 .5,-11 .5,-6.8C.5,-2.5 2.1,0 5.2,0C7.4,0 9.2,-1.2 9.5,-4',
'3':'M.5,-20H9.5L4.6,-12.4C8,-12.4 10,-10 10,-6.3C10,-2.5 8,0 4.7,0C2.5,0 .8,-.8 0,-2.4',
'D':'M.5,0V-20H4C8,-20 10,-16.5 10,-10C10,-3.5 8,0 4,0Z',
's':'M8.8,-12C7.6,-13.2 6.4,-13.6 5,-13.6C2.7,-13.6 1,-12.4 1,-10.3C1,-8 3,-7.3 5,-6.9C7.2,-6.4 9,-5.6 9,-3.4C9,-1.2 7.3,0 5,0C3.3,0 1.8,-.5 .8,-1.8',
'k':'M1,-20V0M9,-13.6L1,-5.5M4,-8.4L9.5,0','t':'M4,-18.5V-3.5C4,-1 5,0 7,0H8.8M.8,-13.6H8.8',
'o':'M5,-13.6C2,-13.6 .5,-11 .5,-6.8C.5,-2.5 2,0 5,0C8,0 9.5,-2.5 9.5,-6.8C9.5,-11 8,-13.6 5,-13.6Z',
'p':'M.5,-13.6V6M.5,-9.6C.8,-12.3 2.6,-13.6 4.8,-13.6C7.9,-13.6 9.5,-11 9.5,-6.8C9.5,-2.5 7.9,0 4.8,0C2.6,0 .8,-1.2 .5,-4',
'v':'M.5,-13.6L5,0L9.5,-13.6','K':'M.5,-20V0M10,-20L.5,-7.5M3.9,-12L10,0','i':'M5,-13.6V0M5,-19V-18.4'}

def defs():
    def lin(id,stops,v=True):
        a(f'<linearGradient id="{id}" x1="0" y1="0" x2="{0 if v else 1}" y2="{1 if v else 0}">'+''.join(f'<stop offset="{p}" stop-color="{c}"/>' for p,c in stops)+'</linearGradient>')
    a('<defs>')
    lin('gPcb',[(0,'#1b1c1f'),(1,'#151619')]);lin('gSolder',[(0,'#f4f3ef'),(.5,'#a9a8a4'),(1,'#d5d3cd')]);lin('gIC',[(0,'#2a2b2f'),(1,'#1f2023')])
    lin('gGold',[(0,'#d2a877'),(1,'#96714a')]);lin('gPlate',[(0,'#dfdfdd'),(1,'#bcbcba')]);lin('gRim',[(0,'#f2f1ed'),(.5,'#a3a19c'),(1,'#d8d6d0')])
    lin('gNutM',[(0,'#cfcdc7'),(1,'#96948e')]);lin('gCan',[(0,'#d6d7da'),(1,'#b9babf')]);lin('gTact',[(0,'#d3d4d6'),(1,'#b4b5b8')]);lin('gCap',[(0,'#e4e63f'),(1,'#cdd02a')])
    lin('gNut',[(0,'#101113'),(.3,'#363940'),(.65,'#1b1c1f'),(1,'#0c0d0e')],False);lin('gRib',[(0,'#2b2d31'),(1,'#0f1012')])
    lin('gStrip',[(0,'#e9e9e7'),(.09,'#ffffff'),(.11,'#8b8c8f'),(.2,'#c9c9c8'),(.26,'#6c6e72'),(.34,'#b9b9b8'),(.55,'#8f9093'),(.76,'#c9c9c8'),(.91,'#d8d8d6'),(1,'#7f8083')],False)
    lin('gBarrel',[(0,'#17181a'),(.14,'#4a4648'),(.3,'#393839'),(.55,'#232325'),(1,'#0c0c0e')]);lin('gFlange',[(0,'#23252b'),(1,'#121316')],False)
    lin('gUsb',[(0,'#a59f98'),(.12,'#6b6460'),(.6,'#7d7671'),(.88,'#a29b94'),(1,'#7b756f')]);lin('gLever',[(0,'#8d8e90'),(.4,'#f5f5f3'),(1,'#77787a')],False)
    lin('gSd',[(0,'#96979b'),(1,'#7f8084')])
    a('<radialGradient id="gBall" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#b8b9bb"/><stop offset="1" stop-color="#5d5f62"/></radialGradient>')
    a('<radialGradient id="gGlow"><stop offset="0" stop-color="#ffc94d" stop-opacity=".85"/><stop offset=".4" stop-color="#ffb52e" stop-opacity=".32"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>')
    a('</defs>')

def build():
    a('<svg xmlns="http://www.w3.org/2000/svg" id="seed3" width="1536" height="860" viewBox="0 0 1536 860" fill="none">')
    a('<title>Daisy Seed3 Desktop Dev Kit</title>' if False else '<!-- Daisy Seed3 Desktop Dev Kit: Bedienelemente VR1-VR8, VOL, S1-S16, SW17, SW18. LEDs: LED1-LED16. -->')
    defs()
    R(0,0,1536,860,'#cdc8c1',id='background')
    with G('floor-shadow'):
        for i in range(9): R(44-i*1.6+3,36-i*1.4+3,1438+i*3.2,802+i*2.6+2,'#3d332c',rx=16+i*1.5,fill_opacity=.06)
        for y in(176.5,351.5,527): 
            for i in range(4): R(1480,y-73-i,33+i*2,150+i*3,'#3d332c',rx=3+i,fill_opacity=.08)
    with G('board-static',font_family=FONT,fill=SILK):
        with G('pcb'):
            R(42,28,1442,810,'url(#gPcb)',rx=16);R(42.7,28.7,1440.6,808.6,'none',rx=15.4,stroke='#3a3c41',stroke_width=1.2)
        with G('traces',fill='none',stroke='#2b2d32',stroke_width=1.1,stroke_linejoin='round'):
            def bundle(d,n,dx,dy):
                for i in range(n): a(f'<path d="{d}" transform="translate({f(i*dx)} {f(i*dy)})"/>')
            bundle('M150,158H105V205',2,-5,-5);bundle('M152,162L172,182',3,2,-7);bundle('M150,298L190,338V356',5,7,-3);bundle('M100,322H112L126,336H134',4,-2,6)
            bundle('M340,362V400M352,392L366,378H640',4,4,6);bundle('M215,470H430L470,510H500',5,-3,6)
            bundle('M478,672L494,688V690',6,0,7);bundle('M476,700L486,710V718L498,730',5,-1,6);bundle('M476,760L484,768V778L500,794',7,-1,6)
            bundle('M300,770L322,792H350',3,-6,4);bundle('M205,810L213,818H430',3,4,-5)
            for x in(168,184): 
                for k in range(4): P(f'M{x-6},{640+k*10}h6a2.5,2.5 0 0 1 0,5h-6a2.5,2.5 0 0 0 0,5')
            bundle('M226,634V654L236,664H345',3,4,-3);bundle('M212,672L218,666H420',2,2,6)
            bundle('M112,762L126,776H200',3,5,-3)
            for i in range(8):
                x=605+90.3*i;bundle(f'M{f(x)},548V566L{f(x+10)},576V584',2,5,-3)
            bundle('M560,524H1230',6,8,4);bundle('M500,688H1210',4,6,4);bundle('M490,806H1240',4,5,5)
            bundle('M1346,626V820',5,8,0);bundle('M640,318L656,334',4,-5,3);bundle('M965,330L985,350H1130',4,4,-5);bundle('M1075,262L1095,282',3,6,-3)
            bundle('M850,180L866,196V206',1,0,0);bundle('M575,130L570,160V190L640,260',2,-4,2)
            bundle('M1240,20',0,0,0)
        with G('vias'):
            for x,y in[(340,372),(342,359),(395,369),(364,416),(690,535),(755,328),(870,540),(1050,520),(1130,535),(830,695),(945,697),(1035,694),(1130,686),(590,730),(767,727),(860,808),(1010,806),(1218,616),(1240,520),(655,320),(500,820),(1390,712),(575,95),(1330,95),(1420,630)]:
                C(x,y,1.7,'#34363b');C(x,y,.7,'#0b0c0d')
        with G('mounting-holes'):
            for n,x,y,ly in(('H1',76,64,None),('H3',1447,64,None),('H2',76,803,771),('H4',1447,803,770)):
                with G(n):
                    C(x,y,25.6,'url(#gGold)');C(x,y,24.8,'#b08a5e');C(x,y,13.6,'#7d6040');C(x,y,13,'#cdc8c1');P(f'M{x-11},{y-6.5}A12.8,12.8 0 0 1 {x+11},{y-6.5}A16,16 0 0 0 {x-11},{y-6.5}Z','#6b6055',fill_opacity=.5)
                if ly: T(x,ly+1,n,8.6)
            T(76,33.5,'H1',7.4);T(1447,33.5,'H3',7.4)
            for n,x,y in(('FD2',55,107),('FD1',147,803),('FD3',1400,804)):
                C(x,y,7.2,'#3b3026');C(x,y,3.6,'#c79a72');T(x,y-14.5,n,10.6)
        with G('silkscreen-title',aria_label='Seed3 Desktop Dev Kit',fill='none',stroke='#dcdde0',stroke_width=1.7,stroke_linecap='round',stroke_linejoin='round'):
            for i,c in enumerate('Seed3 Desktop Dev Kit'):
                if c!=' ': a(f'<path d="{GL[c]}" transform="translate({f(606+i*15.3)} 64)"/>')
        with G('jarkaz-marke',fill='#d9dade'):
            # Auf der echten Platine sitzt hier das Logo des Herstellers. Es ist eine Marke und fehlt deshalb.
            for i in range(4): P(f'M{727+i*13},158L{739+i*13},120h5L{732+i*13},158Z','#d9dade')
        with G('open-hardware'):
            cx,cy=901,345;p=[]
            def pt(r,d): t=math.radians(d);p.append(f'{f(cx+r*math.cos(t))},{f(cy+r*math.sin(t))}')
            pt(26,114);pt(10,112)
            for d in range(112,429,9): pt(9.6,min(d,428))
            pt(26,66)
            for k in range(7):
                c=45-45*k;s=[(34.6,9),(34.6,-9),(26.5,-12.5)] if k<6 else [(34.6,9),(34.6,-9)]
                pt(26.5,c+12.5)
                for r,d in s: pt(r,c+d)
            pt(26.5,135-12.5)
            P('M'+'L'.join(p)+'Z','#c9cbd1')
            T(901,387,'open hardware',11.8,fill='#c9cbd1',weight='bold',font_family="Verdana, 'DejaVu Sans', Arial, sans-serif")
        with G('qr-platzhalter',aria_label='Platz des QR-Codes'):
            a('<rect x="120" y="36" width="79" height="79" rx="3" fill="none" stroke="#4a4c52" stroke-width="1.4" stroke-dasharray="4 4"/>');T(159.5,80,'QR-Code',12,fill='#8a8c92')
        with G('audio-jacks'):
            for i,x,r in(('J4',261,1),('J3',428,1),('J2',1007,0),('J1',1172,0)): jack(i+'-audio',x,r)
            V(250,158,'J4');V(415,127,'J3');V(989,220,'J2');V(1153,128,'J1')
            for x,b in((285,'OUT RIGHT'),(558,'OUT LEFT')): T(x,234,'AUDIO',10.8);T(x,246,b,10.8)
            for x,b in((1064,'IN RIGHT'),(1234,'IN LEFT')): T(x,238,'AUDIO',10.8);T(x,250,b,10.8)
        with G('cv-gate-jacks'):
            for id,x,y,py,lab,dn in(('J_CV_OUT_1',640,133,189,84,'D23'),('J_CV_OUT_2',640,249,305,200,'D22'),('J_CV_IN_1',866,133,189,84,'D20'),('J_CV_IN_2',866,249,305,200,'D21'),('J_GATE_IN1',942,133,189,84,'D0'),('J_GATE_IN2',942,249,305,200,'D18')):
                mini(id,x,y,py);T(x,lab,id,11.6);bx=x-22;box(bx-12,py-14,bx+12,py);T(bx,py-7,dn,10.6)
        with G('midi-jacks'):
            for i,y in(('J11-midi-out',176.5),('J8-midi-thru',351.5),('J10-midi-in',527)): din(i,y)
            V(1349,184,'OUT',17,weight='bold');V(1351,405,'THRU',17,weight='bold');V(1350,576,'INPUT',15.5,weight='bold')
            T(1376,259,'J11',11.5);T(1379,434,'J8',11.5);T(1380,609,'J10',11.5)
            for x,y,s in((1326,183,'D13'),(1408,609,'D14')): box(x-11.5,y-6.8,x+11.5,y+6.8);T(x,y,s,10.4)
        with G('usb-c'): usb(36,295,53,62)
        with G('seed3-module'):
            R(42,497,379,135,'#1c1d1f',rx=2,stroke='#4b4d33',stroke_width=1.4);P('M44,633.500H420',stroke='#7d7f82',stroke_width=1)
            for y in(506.5,620.5):
                for i in range(20):
                    x=51+18.85*i;C(x,y,6.8,'#6d6d69');C(x,y,5.4,'url(#gRim)');R(x-2,y-2,4,4,'#f5f3ec',rx=.8)
            with G('seed3-usb'): usb(29,531,52,65)
            for i in range(7):
                for x in(102,111.5): C(x,535.5+9.5*i,4.6,'url(#gGold)');C(x,535.5+9.5*i,2.4,'#101113')
            for y in(518,600):
                for x in(93,109): R(x,y,14.500,9,'none',stroke=SILK,stroke_width=.9);pad(x+4,y+4.5,4,5);pad(x+10.500,y+4.5,4,5)
            for y in(531,588):
                R(118.5,y,14,9,'none',stroke=SILK,stroke_width=.9);pad(122.5,y+4.5,4,5);pad(129,y+4.5,4,5)
            for y in(544,569): R(123,y,8.5,15,'#d9dadb',rx=1);R(124.5,y+4,5.5,7,'#8c8d8f')
            for id,y in(('RESET',540),('BOOT',586)):
                with G('seed3-'+id.lower()):
                    for x in(139,154):
                        for d in(-19,19): pad(x,y+d,5,6)
                    R(134.5,y-17,24.5,34,'#a7a59d',rx=2,stroke='#5d5b55',stroke_width=.7);R(137.5,y-13.5,18.5,27,'#ecebe5',rx=7,stroke='#8b897f',stroke_width=1)
            T(176,519.5,'RESET',7.8);T(176,608,'BOOT',7.8);T(201,519.5,'32',7.8,180);T(220,608.5,'10',7.8);T(258,520,'1',7.8,180);T(413,519.5,'21',7.8,180)
            R(165,525.500,77.5,77,'url(#gIC)',stroke=SILK,stroke_width=1.3);C(172,595,2,'#3c3e43')
            R(262,514,60.5,99,'#2a282b',stroke='#8f9094',stroke_width=.9);C(268,521,1.8,'#454348')
            T(253,564,'Seed 3',12.5,90)
            R(353.5,519.5,25,15,'none',stroke=SILK,stroke_width=1);smd(366,527,0,'b',21,10);R(352.5,535,13.5,24,'none',stroke=SILK,stroke_width=1);smd(359.3,547,1,'b',21,10)
            R(368,537,14,8,'none',stroke=SILK,stroke_width=.9);smd(375,541,0,'r',11,5)
            for x in(367.5,375.500): R(x,547,7,13,'none',stroke=SILK,stroke_width=.9);smd(x+3.5,553.5,1,'r',10,4.5)
            R(347.500,581,14.500,25,'none',stroke=SILK,stroke_width=1);smd(354.700,593.5,1,'b',22,10);R(363.500,588,8,15,'none',stroke=SILK,stroke_width=.9);smd(367.5,595.5,1,'r',12,5)
            R(408.500,588,9,16,'none',stroke=SILK,stroke_width=.9);smd(413,596,1,'r',12,5)
            for i in range(7):
                for y in(565,598): R(377+i*4.4,y-1.500,2.2,3,'#d8d8d4')
                for x in(372,405): R(x-1.5,568+i*4.4,3,2.2,'#d8d8d4')
            R(374,567,29.5,29.5,'#25272c',rx=1);C(394.5,561,1.7,SILK)
        with G('microsd'):
            for x in(77,147): pad(x,647,17 if x==77 else 11,10);pad(x,760.5,17 if x==77 else 11,11)
            for i in range(9): R(149,658+i*7.6,9,4.6,'url(#gGold)')
            P('M50,652H105V657H141V652H150V753H138V759H45V741Q50,732 49,720Z','url(#gSd)',stroke='#b9babd',stroke_width=.9)
            P('M106,652.500H140V657H106Z','#1b1c1f');P('M56,747H71L77,743H87V756H57V750Z','#5d5653',stroke='#26272a',stroke_width=1.2)
            V(169,683,'MICRO_SD7');box(157,750,218,763.500);T(187.5,756.800,'Detect: D7',9.6)
        with G('headphone-jack'):
            L('M1291,712H1337M1291,712V821H1295V837',1.3)
            for x,y,w,h in((1338,723,14,21),(1276,780,20,16),(1336,794,16,19)): R(x,y,w,h,'url(#gGold)',rx=1);R(x+2,y+3,w-5,h-6,'url(#gSolder)',rx=1.5)
            R(1292,714,46,112,'#1b1c1f',rx=2,stroke='#33353a',stroke_width=.9);R(1298,825,34,16,'url(#gNut)',rx=2);R(1296,780,13,12,'url(#gSolder)',rx=1);R(1328,798,9,11,'url(#gSolder)',rx=1)
            P('M1296,719V820',stroke='#3b3d42',stroke_width=1)
        with G('info-boxes'):
            def info(x0,y0,x1,y1,ls,ty,st,sz):
                box(x0,y0,x1,y1)
                for i,s in enumerate(ls): T(x1-3,ty+i*st,s,sz,anchor='end')
            info(1313.500,33,1386,75,('Plug Detect:','Left: D16','Right: D17'),42,12,9.3)
            info(654.5,326,731,388,('Mux 4051:','ADC: D15','CTRL A: D24','CTRL B: D25','CTRL C: D26'),333.5,11.7,10.2)
            info(505.5,517,576,580,('PCA9685:','I2C1','SCL: D11','SDA: D12','ADDR: 0x00'),525.500,11.6,10.400)
            info(347,638,408,690,('CD4021','CLK: D8','LATCH: D9','DATA: D10'),646,12,10)
            T(273,788,'ON-OFF-ON',11.400);box(253.5,796.5,294.5,820);T(274,802.800,'A: D28',10);T(274,814,'B: D27',10)
            T(374,788,'ON-ON',11.400);box(362,800,386,813.500);T(374,806.800,'D19',10.4);V(241,736,'SW18',18.5);V(341,736,'SW17',18.5)
        with G('integrated-circuits'):
            r=lambda s,d,n:[s+d*i for i in range(n)]
            ic(437,291,462,328,'lr',r(296.5,9.2,4));T(433,337,'U3',11.4)
            ic(687,251,720,279,'tb',r(689.5,9.2,4),pw=4.4);T(690,234,'U6',11.4)
            ic(774,251,808,278,'tb',r(776.500,9.2,4),pw=4.4);V(817.500,286,'U2')
            ic(1144,268.5,1170,304.5,'lr',r(273,9.2,4));T(1175,262,'U15',11)
            ic(259,400,287,436,'lr',r(404.500,9.2,4));T(268,393,'U9',11.4)
            with G('U12'): ic(554,342,628,368,'tb',r(558,9.4,8));V(634.5,351,'U12')
            with G('U8'): ic(456,540,488,610,'lr',r(544,4.77,14),pw=2.8,plen=9);T(471,618.500,'U8',11.4)
            with G('U5'): ic(436,657.5,463,731,'lr',r(661.500,9.4,8));T(458,738.300,'U5',11)
            with G('U4'): ic(436,747,463,819,'lr',r(750.500,9.3,8));T(449,827.500,'U4',11)
            ic(1277,588,1298,608,'tb',r(1279.700,5,4),pw=3.2,plen=9);V(1293,567,'U1')
            for x in(224,240,257): pad(x,339,10,17)
            pad(241,384,26,17);R(230,372,22,10,'#c9c8c3');R(215,348,50,25,'url(#gIC)',rx=1,stroke='#3b3d42',stroke_width=.7);L('M227,375.500H215M255,375.500H266V349',1.1);V(274,362,'U10')
            for i in range(3): pad(132,323+i*7,7,4);pad(152,323+i*7,7,4)
            R(136,318.500,12,22,'url(#gIC)',stroke='#3b3d42',stroke_width=.7);V(120.500,330,'U14',11.400)
            for y in(331,350,368.500):
                C(1284,y,5.6,'url(#gGold)');C(1343,y,5.6,'url(#gGold)');R(1284,y-3.6,13,7.2,'url(#gSolder)',rx=1);R(1333,y-3.6,10,7.2,'url(#gSolder)',rx=1)
            R(1296,325,38,48,'url(#gIC)',rx=1,stroke='#45474c',stroke_width=.8);L('M1293,322.500H1332M1293,375V379H1305M1320,379H1332V375',1.2);T(1313,387,'U11',11.400);C(1302,367,1.8,'#55585d')
            for x in(78,85,92): pad(x,210,4,7)
            for x in(77,91): pad(x,230,4.5,7)
            R(74.5,213,20,13,'url(#gIC)',stroke='#3b3d42',stroke_width=.6);V(64,235.5,'U7',11.400)
            L('M104,190H99.500V235H103M140,190H145V235H141',1.2);R(103,192,38,41,'#8f8f8c',rx=2);R(100.500,193,36,36,'#45444a',rx=4,stroke='#5f5e64',stroke_width=.8);T(118.500,214,'6R8',11,fill='#191a1c',weight='bold');C(118.500,201,2.6,'#2c2c31');T(133,179.500,'L2',10.600,180)
            for x,n,lx,xs in((990.5,'Q2',971.500,1),(1026,'Q1',1046,1)):
                for d in(-7,7): pad(x+d,292,4.200,7)
                pad(x,309,4.200,7);R(x-11,295.500,22,10.500,'url(#gIC)',stroke='#45474c',stroke_width=.6);L(f'M{x-13.500},295V306M{x+13.500},295V306',1);V(lx,299.5,n)
        with G('electrolytic-capacitors'):
            for n,x,y,rt in(('C46',82.500,406,0),('C49',82.500,460,0),('C16',187.500,427,0),('C37',206,173,180),('C38',206,232,180),('C39',206,291,180),('C2',275,291,90),('C41',336,291,90),('C30',1255,661,-90),('C29',1311,661,-90)): ecap(n,x,y,rt)
            for n,x,y,rt in(('C11',422,256,0),('C12',482,256,180),('C42',543,293,-90),('C43',396,332,0),('C9',1096,318,0),('C10',1226,327,0)): ecap(n,x,y,rt,False)
            for n,x,y in(('C46',52.500,434),('C49',52.500,487),('C16',156,403),('C37',242,198),('C38',242,257),('C39',242,315),('C42',567,295)): V(x,y,n)
            for n,x,y in(('C2',256.5,260),('C41',314,260),('C11',423,232.5),('C12',482,232.5),('C43',397,358.500),('C9',1092,346.500),('C10',1223,355),('C30',1277,698),('C29',1332,698)): T(x,y,n)
        with G('passives'):
            H=[('R81',61,250,83,242,'r'),('R84',84,264.500,83,254,'r'),('R100',385,248,387,259,'r'),('C26',387,272.500,387,284,'g'),('R103',435,283.500,411,284,'r'),('C5',461,273,461,283.500,'g'),('R101',545,259,520,259,'r'),('R102',489,281.500,490,293,'r'),('C4',513,281.500,514,293,'g'),
            ('R1',137,300,138,310.500,'r'),('R2',138,361.500,138,349.500,'r'),('C23',208,381,183,381,'t'),('C18',208,395.500,183,395.500,'b'),('R86',233,401,233,411.500,'r'),('C31',289,381.500,289,393,'t'),
            ('R48',711,194,711,220,'r'),('R49',711,206,711,232,'r'),('R57',677,303,701,302.500,'r'),('R56',677,314.500,701,314,'r'),('R33',765,209,787,209,'r'),('C14',765,220.500,787,220.500,'t'),('R34',765,232,787,232,'r'),('R38',756,300.500,779,300.500,'r'),('C15',756,312,779,312,'t'),('R37',768,323.500,791,323.500,'r'),
            ('R67',991,245.500,991,268,'r'),('R66',991,257,991,280,'r'),('R17',1026,245.500,1026,268,'r'),('R18',1026,257,1026,280,'r'),('C3',1162,314,1142,314,'b'),('C32',442,630,442,619,'b'),('C6',640,382.500,642,372,'t')]
            W=[('C36',64,170,64,192,'b'),('R82',76,170,76,192,'r'),('R83',52,216,64,216,'r'),('R96',330.500,342,381,302,'r'),('R93',342,342,392.500,302,'r'),('R94',354,342,404,302,'r'),('C27',366,342,416,302,'g'),
            ('C17',483.500,334,483.500,311,'g'),('R63',495,334,495,311,'r'),('R62',507,334,507,311,'r'),('R61',518.500,334,518.500,311,'r'),('R87',172,342,179,364,'r'),('R88',184,342,190.500,364,'r'),('C40',196,344,208,344,'b'),
            ('R55',740,225,728,226,'r'),('C20',742.500,285,731,285,'b'),('R60',732.500,310,720,309,'r'),('R76',806,204,805.500,226,'r'),(None,0,0,817,226,'r'),('C19',764,273.500,764,252,'b'),('R8',820,313,796,307,'r'),('R7',832,313.5,808,307,'r'),
            ('R73',969,320,980,320.500,'r'),('R68',1001,341.500,1001,320.500,'r'),('R23',1026,325,1014,320.500,'r'),('R19',1049,320,1037.500,320.500,'r'),('R90',1101,265,1101,287,'r'),('C25',1113,265,1113,287,'b'),('R91',1125,265,1125,287,'r'),('R92',1124.500,333,1124.500,311,'r'),
            ('R85',1191.500,276,1191.500,298,'r'),('C13',1204,276,1204,298,'g'),('R32',1216,276,1216,298,'r'),('R89',1191.500,343,1191.500,321,'r'),('R29',1268.500,314,1268.500,336,'r'),('C1',1268.500,377,1268.500,357.500,'b'),('R3',1255,377,1255,357.500,'r'),
            ('C28',1255,543,1267,543,'t'),('R80',1255,566.500,1267,566.500,'r'),('R77',1255,590,1267,590,'r'),('C22',1255,613.500,1267,613.500,'b'),('C21',1308,564.500,1307.500,588,'t'),('C24',1331.500,564.500,1320,563.500,'t'),('R79',1331.500,588.500,1320,588,'r'),('R78',1320,612,1307.500,613,'r'),
            ('R6',1335.500,147,1348,147,'r'),('R59',1348,238.500,1348,217,'r'),('R10',1335,302,1347,302,'r'),('R4',1336,467,1348,467,'r'),('C47',1336,491,1348,491,'b'),('C34',1335,540,1347.500,540,'b'),('R74',274,652,263.500,652,'r'),('R75',296,652,285.500,652,'r'),('C7',401,722,413.500,723,'b'),('C8',402.500,810,413.500,810,'b')]
            for l,v in((H,0),(W,1)):
                for n,x,y,px,py,t in l:
                    smd(px,py,v,t)
                    if n:(V if v else T)(x,y,n)
            smd(111,180,0,'b',21,10.5);T(110,167,'C35');smd(110,247.500,0,'b',21,10.5);T(110,260,'C33')
            for n,x,y,lx,ly in(('R97',167,206,167.500,176),('R98',167,266,154,262),('R95',132,399,145.500,399),('R9',132,434,145.500,434)): bigres(x,y);V(lx,ly,n)
            bigres(306,334,False);T(307,349,'R99')
            for n,x,y,lx,ly,v in(('D19',367,484,365,470,0),('D18',396.500,484,395,470,0),('D20',593,136,579,136,1),('D25',593,175,579,175,1),('D17',89.500,190,90,166,1)):
                with G(transform=f'translate({x} {y})'+(' rotate(90)' if v else '')): L('M-9,-6H10V6H-9',1.2);R(-6,-4,12,8,'#17181a');pad(-8.500,0,4,2.600);pad(6.500,0,4,2.600)
                (V if v else T)(lx,ly,n)
            A=['R43','R35','R36','R39','R40','R41','R42','R44','R45','R46','R47','R58','R69','R70','R71','R72'];B=['R11','R12','R13','R14','R15','R16','R20','R21','R22','R25','R27','R30','R24','R26','R28','R31']
            for i in range(16):
                x=SX[i%8];y=SY[i//8];ly=(598.500,716)[i//8]
                smd(x-23,ly,0);T(x-24.500,ly-11.200,A[i],10);T(x+1.500,ly-11.700,f'D{i+1}',10)
                smd(x-47.500,y,1);V(x-36,y,B[i],10)
    with G('controls',font_family=FONT,fill=SILK):
        with G('potentiometers'):
            for i,x in enumerate(VX): pot(i,x)
        with G('volume'): vol()
        with G('switches'):
            for s in SW: toggle(*s)
        with G('leds'):
            for i in range(16): led(i+1,SX[i%8]+1.500,(598.500,716)[i//8])
        with G('buttons'):
            for i in range(16): tact(i+1,SX[i%8],SY[i//8])
    a('</svg>')
if __name__=='__main__':
    build()
    svg='\n'.join(o)
    open(sys.argv[1],'w').write('<?xml version="1.0" encoding="UTF-8"?>\n'+svg+'\n')
    import re;ids=re.findall(r' id="([^"]+)"|<g id="([^"]+)"',svg);ids=[x or y for x,y in ids];print(len(svg),len(ids),[i for i in set(ids) if ids.count(i)>1])
