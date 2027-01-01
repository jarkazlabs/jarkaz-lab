#!/usr/bin/env python3
"""Bedient JARKAZ LAB wie ein Mensch: Maus, Touch, Tastatur, Neuladen, defekte Dateien.
Aufruf:  python3 tests/test_browser.py [adresse]      Braucht: pip install playwright, playwright install chromium
Ohne Adresse wird der eigene Server gestartet."""
import json, pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright
W = pathlib.Path(__file__).resolve().parent.parent; n = 0; fehler = []
def pruefe(t, ok, i=''):
    global n; n += 1
    if not ok: fehler.append(t)
    print(('OK     ' if ok else 'FEHLER ') + t, i, flush=True)
server = None
if len(sys.argv) > 1: U = sys.argv[1]
else:
    server = subprocess.Popen([sys.executable, str(W / 'server.py'), '--kein-browser', '--port', '8841'], stdout=subprocess.PIPE, text=True); time.sleep(1.5); U = 'http://localhost:8841/'
HTTP = U.startswith('http')
with sync_playwright() as pw:
    b = pw.chromium.launch(); STD = 8000; print('Browser: Chromium', b.version, 'Adresse:', U); meld = []
    def seite(**k):
        c = b.new_context(**k); g = c.new_page(); g.set_default_timeout(STD); g.on('pageerror', lambda e: meld.append(str(e))); g.on('console', lambda m: meld.append(m.text) if m.type == 'error' else None); return g
    g = seite(viewport={'width': 1440, 'height': 900}); w = lambda t=250: g.wait_for_timeout(t); ev = g.evaluate
    ok_i = lambda: ev("[...document.querySelectorAll('.schritte li')].map(l=>l.classList.contains('ok'))"); fertig = lambda: g.locator('#lektion .fertig').is_visible()
    def los(l): g.goto('about:blank'); g.goto(U + '#' + l); g.wait_for_function("window.App?0:1") if False else w(500)
    mitte = lambda s: (lambda r: (r['x'] + r['width'] / 2, r['y'] + r['height'] / 2))(g.locator(s).first.bounding_box())
    def zieh(a, c): x, y = mitte(a); u, v = mitte(c); g.mouse.move(x, y); g.mouse.down(); g.mouse.move((x + u) / 2, (y + v) / 2, steps=4); g.mouse.move(u, v, steps=4); g.mouse.up()
    laut = lambda: ev("Werk.bericht?.spitze||0"); warte = lambda js, t=6000: g.wait_for_function(js, timeout=t)
    def bis(f, t=5):
        e = time.time() + t
        while time.time() < e:
            if f(): return True
            w(80)
        return False
    B = lambda i, e=None: f'.buchse[data-b="{i}"]' + (f'[data-ein="{e}"]' if e else '[data-aus="aus"]')
    # ---- Start
    g.goto(U); w(600); pruefe('Startseite zeigt Einstieg', g.get_by_role('button', name='Ersten Ton bauen').is_visible()); g.click('#los'); w(400)
    # ---- Lektion 1 mit der Maus
    pruefe('Lektion 1 beginnt mit leerer Fläche', ev("Editor.patch.bausteine.length") == 0 and g.locator('#leer').is_visible())
    x, y = mitte('.palette [data-typ=oszillator]'); r = g.locator('.flaeche').bounding_box(); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(r['x'] + 140, r['y'] + 60, steps=6); g.mouse.up(); w(); pruefe('Baustein auf die Fläche gezogen', ev("Editor.patch.bausteine[0]?.typ") == 'oszillator')
    g.click('.palette [data-typ=lautstaerke]'); g.click('.palette [data-typ=ausgang]'); w(); zieh(B('oszillator1'), B('lautstaerke1', 'audio')); w(); pruefe('Kabel gezogen', ev("Editor.patch.kabel.length") == 1)
    pruefe('Hinweis erklärt die Stille', 'kein Kabel' in g.inner_text('.hinweis'), g.inner_text('.hinweis')); g.click(B('lautstaerke1')); g.click(B('ausgang1', 'audio')); w(); pruefe('Kabel durch Antippen zweier Buchsen', ev("Editor.patch.kabel.length") == 2)
    pruefe('Vor „Ton an“ läuft nichts', not ev("TonMotor.laeuft")); g.click('#ton'); pruefe('Ton läuft, Lektion 1 geschafft', bis(fertig), f"Spitze {laut():.3f}"); art = ev("TonMotor.art"); print('       Audioweg:', art, ev("TonMotor.abtastrate")); pruefe('Startpegel ist leise', laut() < 0.1, round(laut(), 3))
    g.click('#ton'); w(500); pruefe('Stopp: Zustand aus, Kontext angehalten', not ev("TonMotor.laeuft"))
    # ---- 110 auf 220
    los('p2'); g.click('#ton'); bis(lambda: ok_i()[0]); g.click('.kasten[data-id=oszillator1] .kopf'); w(100); g.select_option('select[aria-label="Regler für Frequenz"]', '1'); g.click('.kasten[data-id=lautstaerke1] .kopf'); w(100); g.select_option('select[aria-label="Regler für Pegel"]', '2'); w(200); pruefe('VR1 und VR2 zugeordnet', bis(lambda: ok_i()[1]))
    k = g.locator('#leiste .knopf').first; k.focus(); [g.keyboard.press('ArrowUp') for _ in range(30)]; w(300); hz = ev("Editor.patch.bausteine[0].werte.frequenz"); pruefe('VR1 mit Pfeiltasten auf 220 Hz', abs(hz - 220) < 3, hz); w(400); x, y = mitte(B('oszillator1')); u, v = mitte(B('lautstaerke1', 'audio')); m = ev("(()=>{const p=document.querySelector('.kabel .greif'),q=p.getPointAtLength(p.getTotalLength()/2),m=p.getScreenCTM();return [q.x*m.a+m.e,q.y*m.d+m.f]})()"); g.mouse.click(*m); pruefe('Kabel antippen misst 220 Hz', bis(fertig), g.inner_text('.signal .mess'))
    # ---- Kabel weg, Stille
    los('p3'); g.click('#ton'); bis(lambda: ok_i()[0]); g.locator('.kabel').nth(1).focus(); g.keyboard.press('Delete'); w(700); s = laut(); pruefe('Kabel mit Tastatur entfernt: Stille', s == 0, s); g.click('.kasten[data-id=oszillator1] .kopf'); w(400); pruefe('Oszillator schwingt weiter', 'Hz' in g.inner_text('.signal .mess'), g.inner_text('.signal .mess')); g.locator(B('lautstaerke1')).focus(); g.keyboard.press('Enter'); g.locator(B('ausgang1', 'audio')).focus(); g.keyboard.press('Enter'); pruefe('Kabel nur mit Tastatur gesteckt, Lektion geschafft', bis(fertig)); g.click('#rueck'); w(); pruefe('Rückgängig', ev("Editor.patch.kabel.length") == 1); g.click('#vor'); w(); pruefe('Wiederholen', ev("Editor.patch.kabel.length") == 2)
    # ---- Taster
    los('p4'); g.click('#ton'); g.click('.kasten[data-id=lautstaerke1] .kopf'); w(100); g.select_option('select[aria-label="Taster für Ton"]', '1'); g.select_option('select[aria-label="Leuchtdiode für Ton"]', '1'); x, y = mitte('#leiste .taste'); g.mouse.move(x, y); g.mouse.down(); w(200); pruefe('S1 gedrückt, Zustand an, D1 an', ev("[Werk.gedrueckt.has(1),Werk.gespeichert(1),Werk.led(1)]") == [True, True, 1]); g.mouse.up(); w(500); pruefe('S1 los, Zustand bleibt', ev("[Werk.gedrueckt.has(1),Werk.gespeichert(1),Werk.led(1)]") == [False, True, 1]); g.mouse.click(x, y); pruefe('Zweiter Druck: aus, geschafft', bis(fertig)); w(600); pruefe('Danach exakt still', laut() == 0, laut())
    # ---- unzulässig
    los('p5'); g.click('.palette [data-typ=lfo]'); w(); g.click(B('lfo1')); g.click(B('ausgang1', 'audio')); w(); pruefe('LFO in Audio wird mit Grund abgewiesen', 'kein hörbarer Klang' in g.inner_text('#meldung')); g.click(B('lfo1')); g.click(B('oszillator1', 'tonhoehe')); g.click('.kasten[data-id=lfo1] .kopf'); f = g.locator('[data-zahl=tempo]'); f.fill('5,5'); f.press('Enter'); g.click('#ton'); w(500); g.click(B('lfo1')); g.click(B('ausgang1', 'audio')); pruefe('Vibrato geschafft', bis(fertig))
    los('p6'); g.click('#ton'); g.locator('.kabel').first.focus(); g.keyboard.press('Delete'); g.click('.palette [data-typ=filter]'); g.click('.palette [data-typ=lfo]'); w(); [(g.locator(a).focus(), g.keyboard.press('Enter')) for a in (B('oszillator1'), B('filter1', 'audio'), B('filter1'), B('lautstaerke1', 'audio'), B('lfo1'), B('filter1', 'steuerung'))]; g.locator('.kasten[data-id=filter1] .kopf').focus(); w(150); f = g.locator('[data-zahl=grenzfrequenz]'); f.fill('300'); f.press('Enter'); g.locator('.kasten[data-id=lfo1] .kopf').focus(); w(150); f = g.locator('[data-zahl=tempo]'); f.fill('0,3'); f.press('Enter'); pruefe('Filterlektion geschafft', bis(fertig), ok_i())
    los('p7'); g.click('#ton'); x, y = mitte('#leiste .taste'); g.mouse.move(x, y); g.mouse.down(); w(900); g.mouse.up(); w(300); ev("(()=>{const b=Editor.patch.bausteine.find(b=>b.typ=='huellkurve');b.werte.release=3.5;Editor.geaendert()})()"); w(300); g.mouse.click(x, y); pruefe('Hüllkurvenlektion geschafft', bis(fertig), ok_i())
    los('p8'); g.click('#ton'); bis(lambda: ok_i()[0]); g.click('.palette [data-typ=oszillator]'); w(); g.locator(B('oszillator3')).focus(); g.keyboard.press('Enter'); g.locator(B('mixer1', 'ein3')).focus(); g.keyboard.press('Enter'); g.locator('.kasten[data-id=oszillator3] .kopf').focus(); w(150); f = g.locator('[data-zahl=frequenz]'); f.fill('219,3'); f.press('Enter'); w(200); g.fill('#patchname', 'Mein erster Drone'); g.locator('#patchname').press('Tab'); g.click('#v-patch .voll:has-text("Sichern")'); pruefe('Drone gebaut und gesichert', bis(fertig), ok_i())
    vor = ev("Patch.schreibe(Editor.patch)")
    los('p9'); w(200); r = g.locator('.flaeche').bounding_box(); g.mouse.dblclick(r['x'] + 60, r['y'] + 330); g.keyboard.type('knob'); g.keyboard.press('Enter'); w(200); zieh(B('knob1'), B('ladder1', 'grenzfrequenz')); g.click('#ton'); w(500); x, y = mitte('#leiste .knopf'); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y - 30, steps=4); g.mouse.up(); w(400); g.mouse.dblclick(r['x'] + 290, r['y'] + 330); g.keyboard.type('button'); g.keyboard.press('Enter'); w(200); g.click(B('taster1')); g.click(B('lautstaerke1', 'steuerung')); g.select_option('.kasten[data-id=taster1] [data-w=nummer]', '-1'); g.locator('#leiste .taste').nth(4).click(); pruefe('Lektion Knob und Button geschafft', bis(fertig), ok_i())
    ev("Editor.oeffne(" + json.dumps(vor) + ",{still:true})"); w(200)
    # ---- Speichern über Neuladen
    los('patch'); pruefe('Nach Neuladen ist der Patch wieder da', ev("Patch.schreibe(Editor.patch)") == vor); g.locator('#v-patch .mehr summary').click(); g.click('#v-patch .mehr button:has-text("Leerer Patch")'); w(); pruefe('Leerer Patch', ev("Editor.patch.bausteine.length") == 0); g.select_option('select[aria-label="Patch öffnen"]', label='Mein erster Drone'); w(); pruefe('Gesicherten Patch wieder geöffnet', ev("Patch.schreibe(Editor.patch)") == vor)
    g.goto(U); w(500); pruefe('Fortschritt überlebt Neuladen', ev("Object.values(Speicher.lies('fortschritt')).filter(x=>x.s=='fertig').length") == 9, g.inner_text('#gesamt'))
    # ---- Dateien
    los('patch'); g.locator('#v-patch .mehr summary').click()
    with g.expect_download() as d: g.click('#v-patch .mehr button:has-text("Als Datei sichern")')
    pfad = d.value.path(); inhalt = pathlib.Path(pfad).read_text('utf-8'); pruefe('Datei gesichert', json.loads(inhalt)['format'] == 'jarkaz-patch', d.value.suggested_filename); ein = g.locator('#v-patch input[type=file]')
    for name, t in (('kaputt', inhalt[:200]), ('fremd', '{"a":1}'), ('Version 9', inhalt.replace('"version": 3', '"version": 9')), ('Schleife', json.dumps({'format': 'jarkaz-patch', 'version': 1, 'name': 'x', 'bausteine': [{'id': 'mixer1', 'typ': 'mixer'}, {'id': 'filter1', 'typ': 'filter'}], 'kabel': [{'von': 'mixer1', 'nach': 'filter1', 'ein': 'audio'}, {'von': 'filter1', 'nach': 'mixer1', 'ein': 'ein1'}]}))):
        ein.set_input_files({'name': 'x.json', 'mimeType': 'application/json', 'buffer': t.encode()}); w(300); pruefe(f'Defekte Datei ({name}) abgewiesen, Patch unverändert', ev("Patch.schreibe(Editor.patch)") == vor and 'unverändert' in g.inner_text('#meldung'))
    ein.set_input_files({'name': 'x.json', 'mimeType': 'application/json', 'buffer': inhalt.encode()}); w(300); pruefe('Gute Datei geöffnet', ev("Patch.schreibe(Editor.patch)") == vor)
    ev("localStorage.setItem('jarkaz-patch-letzter','{\"format\":\"jarkaz-patch\",\"version\":1,\"bausteine\":[{}]}')"); los('patch'); pruefe('Beschädigter Browserspeicher: Start mit Beispiel', ev("Editor.patch.name") == 'Erster Ton' and 'beschädigt' in g.inner_text('#meldung'))
    # ---- alle Lektionen mit Frage oder Zeigen
    # ---- Effekte
    setz = lambda i, **w: [ev("([i,k,v])=>{const e=document.querySelector(`.kasten[data-id=${i}] [data-w=${k}]`),b=Patch.finde(Editor.patch,i);if(e.tagName=='SELECT')e.value=v;else e.value=Patch.zuRegler(Patch.info(b.typ,k),v);e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}", [i, k, v]) for k, v in w.items()] and w_()
    def w_(): w(250)
    halte = lambda i, ja: (g.mouse.move(*mitte(f'.kasten[data-id={i}] .druck')), g.mouse.down()) if ja else g.mouse.up()
    los('e1'); g.click('.palette [data-typ=eingang]'); g.click('.palette [data-typ=ausgang]'); w(); zieh(B('eingang1'), B('ausgang1', 'audio')); w(); pruefe('Audioeingang: Stille vor „Ton an“', 'vollständig' in g.inner_text('.hinweis')); g.click('#ton'); pruefe('Testklang ist zu hören', bis(lambda: laut() > 0.02), laut()); g.select_option('.kasten [data-w=quelle]', '1'); pruefe('Lektion Klang hereinholen', bis(fertig), ok_i())
    los('e2'); zieh(B('eingang1'), B('delay1', 'audio')); zieh(B('delay1'), B('ausgang1', 'audio')); g.click('#ton'); w(900); setz('delay1', zeit=0.05); setz('delay1', zeit=0.5, feedback=0.8, ton=1000); pruefe('Lektion Delay', bis(fertig), ok_i())
    los('e3'); g.click('#ton'); w(900); setz('microloop1', laenge=0.05); setz('microloop1', laenge=0.25, richtung=1, tonhoehe=12); ev("Editor.geaendert()"); g.mouse.dblclick(*(lambda r: (r['x'] + 60, r['y'] + 420))(g.locator('.flaeche').bounding_box())); g.keyboard.type('button'); g.keyboard.press('Enter'); w(200); g.click(B('taster1')); g.click(B('microloop1', 'halten')); w(600); g.locator('.druck').scroll_into_view_if_needed(); halte('taster1', True); pruefe('Lektion Micro-Loop', bis(fertig), ok_i()); halte('taster1', False)
    los('e4'); g.click('#ton'); w(900); setz('granular1', dichte=30, streuung=1.5, oktaven=0.5); g.mouse.dblclick(*(lambda r: (r['x'] + 60, r['y'] + 420))(g.locator('.flaeche').bounding_box())); g.keyboard.type('button'); g.keyboard.press('Enter'); w(200); g.click(B('taster1')); g.click(B('granular1', 'einfrieren')); w(1500); g.locator('.druck').scroll_into_view_if_needed(); halte('taster1', True); pruefe('Lektion Granular', bis(fertig), ok_i()); ev("TonMotor.setEingang(null)"); w(2500); pruefe('Eingefroren klingt ohne Eingang weiter', bis(lambda: laut() > 0.005), laut()); halte('taster1', False)
    los('e5'); g.click('.palette [data-typ=hall]'); w(); [(g.locator(a).focus(), g.keyboard.press('Enter')) for a in (B('granular1'), B('hall1', 'audio'), B('granular1').replace('"aus"', '"rechts"'), B('hall1', 'audio2'), B('hall1'), B('ausgang1', 'audio'), B('hall1').replace('"aus"', '"rechts"'), B('ausgang1', 'audio2'))]; g.click('#ton'); w(1200); setz('hall1', laenge=12, mix=0.6); g.locator('.quiz button').nth(1).click(); pruefe('Lektion Hall', bis(fertig), ok_i())
    los('e6'); g.click('#ton'); w(900)
    for n_ in range(1, 4): x, y = mitte(f'#leiste .kf:nth-child({n_}) .knopf'); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y - 20, steps=3); g.mouse.up(); w(120)
    g.locator('#leiste .taste').first.click(); ev("(()=>{Patch.finde(Editor.patch,'hall1').vr.laenge=4;Editor.geaendert()})()"); w(200); g.fill('#patchname', 'Mein Gerät'); g.locator('#patchname').press('Tab'); g.click('#v-patch .voll:has-text("Sichern")'); pruefe('Lektion Effektgerät', bis(fertig), ok_i())
    # eigene Datei und Mikrofon
    import io, wave, math, struct
    f = io.BytesIO(); wv = wave.open(f, 'wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(44100); wv.writeframes(b''.join(struct.pack('<hh', int(9000 * math.sin(2 * math.pi * 330 * i / 44100)), 0) for i in range(44100))); wv.close()
    los('patch'); ev("(()=>{const q=Patch.leer();Patch.neu(q,'eingang',40,40,{quelle:3});Patch.neu(q,'ausgang',285,40);Patch.verbinde(q,'eingang1','ausgang1','audio');Patch.verbinde(q,'eingang1','ausgang1','audio2','rechts');Editor.oeffne(q,{still:true})})()"); g.click('#ton'); w(300); s0 = laut(); g.locator('.einzeile input[type=file]').set_input_files({'name': 'ton.wav', 'mimeType': 'audio/wav', 'buffer': f.getvalue()}); pruefe('Eigene Datei läuft im Kreis, 330 Hz', bis(lambda: abs(ev("Editor.messung.hz") - 330) < 1.5) and s0 == 0, ev("Editor.messung.hz")); g.locator(B('eingang1').replace('"aus"', '"rechts"')).click(); w(300); pruefe('Kanal 2 der Datei ist getrennt', ev("Messen.spitze(Werk.bericht.welle)") < 1e-4); g.keyboard.press('Escape')
    g.locator('.einzeile input[type=file]').set_input_files({'name': 'x.wav', 'mimeType': 'audio/wav', 'buffer': b'kein klang'}); w(300); pruefe('Kaputte Audiodatei wird erklärt', 'nicht lesen' in g.inner_text('#meldung')); meld[:] = [m for m in meld if 'decode' not in m.lower()]
    ev("void(navigator.mediaDevices.getUserMedia=async(c)=>{window.__c=c;const a=new AudioContext(),o=a.createOscillator(),d=a.createMediaStreamDestination();o.frequency.value=500;const v=a.createGain();v.gain.value=.3;o.connect(v).connect(d);o.start();window.__s=d.stream;return d.stream})"); g.select_option('.kasten [data-w=quelle]', '4'); w(300); pruefe('Mikrofon fragt nicht von selbst', ev("!window.__c") and g.locator('.mikroan').count() == 1); g.click('.mikroan'); pruefe('Mikrofon kommt an, ohne Echofilter', bis(lambda: laut() > 0.05) and ev("__c.audio.echoCancellation===false"), laut()); g.click('#ton'); w(400); pruefe('Ton aus gibt das Mikrofon frei', ev("__s.getTracks().every(t=>t.readyState=='ended')"))
    ev("void(navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('nein','NotAllowedError')})"); g.click('#ton'); pruefe('Abgelehntes Mikrofon wird erklärt', bis(lambda: 'nicht erlaubt' in g.inner_text('#meldung')) and g.locator('.mikroan').count() == 1)
    ids = ev("Kurs.ALLE.map(l=>l.id)"); offen = []
    for i in ids:
        if i[0] in 'pce' and i[1:].isdigit(): continue
        los(i); l = ev("(()=>{const l=Kurs.offen;return {q:l.quiz?l.quiz.r:-1,z:l.ansicht,s:l.schritte.length}})()")
        if i[0] == 'b':
            if ev("Board.modus") == 'erklaeren':
                for t in ev("[...document.querySelectorAll('.schritte li')].length") and {'b9': ['J3-audio', 'J4-audio'], 'b20': ['usb-c', 'seed3-usb'], 'b21': ['seed3-reset', 'seed3-boot']}.get(i) or [ev("Kurs.offen.ziel")]:
                    q = ev("id=>{Board.ziel(id);const r=document.getElementById(id).querySelector('[data-hit]')||document.getElementById(id);const b=r.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}", t)
                    if t in ('seed3-reset', 'seed3-boot'): q = ev("y=>{const m=document.querySelector('.lage>svg').getScreenCTM(),p=new DOMPoint(146,y).matrixTransform(m);return [p.x,p.y]}", 540 if 'reset' in t else 586)
                    if t == 'seed3-module': q = ev("(()=>{const m=document.querySelector('.lage>svg').getScreenCTM(),p=new DOMPoint(292,560).matrixTransform(m);return [p.x,p.y]})()")
                    vorher = ev("[Werk.gedrueckt.size,Werk.sw17,Werk.sw18]"); g.mouse.click(*q); w(120)
                    if ev("[Werk.gedrueckt.size,Werk.sw17,Werk.sw18]") != vorher: offen.append(i + ' löste etwas aus')
            else:
                g.click('#ton'); z = ev("Kurs.offen.ziel"); x, y = mitte(f'#{z} [data-hit]')
                if z.startswith('VR') or z == 'VOL': g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y - 90, steps=5); g.mouse.up()
                else: [(g.mouse.click(x, y), w(220)) for _ in range(1 if z == 'S1' else 3)]
                w(500)
                if i == 'b4' and not fertig(): g.mouse.click(x, y); w(500)
        if i == 'd1': g.click('#ton'); ev("Drift.setze('verstimmung',0)"); x, y = mitte('#v-drift .taste'); g.mouse.click(x, y); bis(lambda: ok_i()[0]); w(300); ev("Drift.setze('verstimmung',12);Drift.setze('filter',250);Werk.neu()"); w(400)
        if i == 'd2': ev("Drift.setze('farbe',.9)"); g.fill('#presetname', 'Test'); g.click('#v-drift .voll:has-text("Sichern")'); g.click('#v-drift button:has-text("Startwerte")'); w(200); z0 = ev("Drift.wert('farbe')"); g.select_option('select[aria-label="Gesicherte Presets"]', label='Test'); w(200); pruefe('DRIFT-Preset: Startwerte und Wiederöffnen', abs(z0 - .6) < 1e-3 and abs(ev("Drift.wert('farbe')") - .9) < 1e-3)
        if i == 'v2': r = g.locator('.rechner input'); ev("(e)=>{const i=document.querySelector('.rechner input');for(const v of [2,7/12]){i.value=v;i.dispatchEvent(new Event('input'))}}"); w(200)
        if i == 'g2': g.click('#reiter [data-r=cpp]'); g.locator('.kasten[data-id=filter1] .kopf').click(); w(200); pruefe('Baustein hebt seine C++-Zeilen hervor', ev("document.querySelectorAll('.cpp span.an').length") >= 4)
        if i == 's6':
            with g.expect_download() as d: g.click('.inhalt button:has-text("mein_patch.hpp")')
            pruefe('mein_patch.hpp gesichert', 'class MeinPatch' in pathlib.Path(d.value.path()).read_text('utf-8'))
        if l['q'] >= 0: g.locator('.quiz button').nth(l['q']).click(); w(120)
        if not bis(fertig, 2): offen.append(i)
    pruefe('Alle übrigen Lektionen lösbar, Erklären löst nichts aus', not offen, offen)
    # ---- C++ in der Oberfläche
    offen = []
    for i in [x for x in ids if x[0] == 'c' and x[1:].isdigit()]:
        los(i); g.click('.coderechts button:has-text("Ausführen")'); w(150); a = fertig(); ev("(()=>{const f=document.querySelector('#cfeld');f.value=CodeSicht.lektion.loesung;f.dispatchEvent(new Event('input'))})()"); g.click('.coderechts button:has-text("Ausführen")')
        if a or not bis(fertig, 4): offen.append(i)
    pruefe('19 C++-Lektionen: Start falsch, Lösung richtig (Simulation)', not offen, offen)
    los('c03'); ev("localStorage.removeItem('jarkaz-code')"); los('c03'); g.click('.coderechts button:has-text("Ausführen")'); w(200); pruefe('Fehlermeldung nennt Zeile 4', ':4:' in g.inner_text('.ausgabe') and 'Semikolon' in g.inner_text('.ausgabe'))
    if HTTP and ev("CodeSicht.compiler"):
        pruefe('Compiler erkannt', True, ev("CodeSicht.compiler")); g.click('.coderechts button:has-text("Echt übersetzen")'); warte("document.querySelector('.stempel.echt')", 30000); pruefe('Echte Compilermeldung mit deutscher Hilfe', 'error' in g.inner_text('.ausgabe') and 'Auf Deutsch' in g.inner_text('.ausgabe')); los('c13'); ev("(()=>{const f=document.querySelector('#cfeld');f.value=CodeSicht.lektion.loesung;f.dispatchEvent(new Event('input'))})()"); g.click('.coderechts button:has-text("Echt übersetzen")'); pruefe('Echter Compiler: Lösung besteht, Klang da', bis(fertig, 30) and ev("!document.querySelector('.coderechts canvas').hidden"))
        los('patch'); g.select_option('select[aria-label="Patch öffnen"]', label='Sägezahn pur'); g.click('#reiter [data-r=cpp]'); g.click('text=Echt übersetzen und hören'); pruefe('Patch als C++ echt übersetzt und gespielt', bis(lambda: g.locator('.inhalt .richtig').count() > 0, 30), g.inner_text('.inhalt p') if g.locator('.inhalt p').count() else '')
        r = ev("fetch('api/uebersetze',{method:'POST',headers:{'Content-Type':'application/json','X-Jarkaz':'falsch'},body:'{}'}).then(r=>r.status)"); pruefe('Server lehnt fremde Aufträge ab', r == 403, r); meld[:] = [m for m in meld if '403' not in m]
    # ---- Board
    los('board'); g.mouse.move(*mitte('#VR3 [data-hit]')); w(700); pruefe('Tooltip beim Überfahren', g.locator('.karte').is_visible() and 'Rohwert' in g.inner_text('.karte')); g.click('[data-m=erklaeren]'); g.mouse.click(*mitte('#S5 [data-hit]')); w(); pruefe('Erklären: festgehalten, S5 nicht ausgelöst', g.locator('.karte.fest').is_visible() and not ev("Werk.gedrueckt.size") and 'losgelassen' in g.inner_text('.karte')); g.keyboard.press('Escape'); pruefe('Escape schließt', not g.locator('.karte').is_visible()); g.click('#bschilder'); w(); pruefe('Beschriftung an', ev("document.querySelectorAll('#schilder rect').length") > 50); g.screenshot(path='/tmp/jl-schilder.png'); g.click('#bschilder'); g.fill('#bsuche', 'midi in'); g.locator('#bsuche').press('Enter'); w(300); pruefe('Suche zoomt zu MIDI In', 'MIDI In' in g.inner_text('.karte') and ev("document.querySelector('.lage>svg').viewBox.baseVal.width") < 800); g.keyboard.press('Escape'); g.click('#v-board button:has-text("Nur Board")'); w(200); pruefe('Reine Board-Ansicht', not g.locator('header').is_visible()); g.keyboard.press('Escape'); w(200); pruefe('Escape führt zurück', g.locator('header').is_visible())
    g.keyboard.press('Tab'); pruefe('Tastaturfokus erreichbar', ev("document.activeElement!==document.body"))
    # ---- Startseite und Tipps
    g.goto('about:blank'); g.goto(U); w(600); ev("Speicher.setze('probier-zu',{})"); x, y = mitte('#miniklav .weiss'); g.mouse.move(x, y + 40); g.mouse.down(); pruefe('Startseite: Taste klingt ohne „Ton an“', bis(lambda: laut() > 0.01), (laut(), ev("JSON.stringify(Drift.schreibe())+document.querySelector('#laut').value+TonMotor.laeuft+Werk.quelle"))); ha = ev("Messen.frequenz(Werk.bericht?.welle||new Float32Array(9),TonMotor.abtastrate)"); g.mouse.up(); w(600); pruefe('Startseite: Loslassen macht still', laut() == 0, laut()); g.click('#ton')
    ohne = []
    for v in ('start', 'drift', 'patch', 'projekte', 'code', 'board', 'p2', 'c03'):
        g.goto('about:blank'); g.goto(U + '#' + v); w(350)
        if v == 'patch': ev("(Editor.oeffne(BEISPIELE.huellkurve,{still:true}),Editor.zeigeReiter('cpp'))"); g.click('.kasten[data-id=filter1] .kopf, .kasten[data-id=oszillator1] .kopf'); w(100)
        ohne += [v + ' ' + o for o in ev("[...document.querySelectorAll('header :is(button,input,a),main :is(button,input:not([type=file]),select,textarea,summary,[role=slider],[role=button],.kabel),#lektion :is(button,summary)')].filter(e=>e.getClientRects().length&&!e.closest('.lage,.quiz,dialog')&&!Tipps.suche(e)).map(e=>e.id||e.className?.baseVal||e.className||e.textContent.slice(0,30))")]
    los('patch'); ev("(()=>{const q=Patch.leer();Object.keys(TYPEN).forEach((t,i)=>Patch.neu(q,t,40+i%4*245,40+(i>>2)*400));Editor.oeffne(q,{still:true})})()"); g.click('#plus'); w(100)
    ohne += ['alle ' + o for o in ev("[...document.querySelectorAll('#v-patch :is(button,input:not([type=file]),select,[role=slider],[role=button],li[data-m])')].filter(e=>e.getClientRects().length&&!Tipps.suche(e)).map(e=>e.closest('.kasten')?.dataset.id+' '+(e.className||e.dataset.w||e.textContent.slice(0,30)))")]
    leer = ev("[...document.querySelectorAll('.flaeche .buchse,.flaeche [data-w]')].filter(e=>{const t=Tipps.suche(e);return !t||/undefined/.test(JSON.stringify(t.x||t))}).length"); pruefe('Tipps aller Buchsen und Werte sind vollständig', leer == 0, leer); g.keyboard.press('Escape')
    pruefe('Jedes Bedienelement hat einen Tipp', not ohne, ohne[:12])
    los('patch'); g.mouse.move(5, 5); g.hover('.kasten [data-w=frequenz]'); w(700); pruefe('Tipp beim Stehenbleiben', g.locator('#tipp').is_visible() and 'Oktave' in g.inner_text('#tipp'), g.inner_text('#tipp') if g.locator('#tipp').is_visible() else ''); g.keyboard.press('Escape'); pruefe('Escape schließt den Tipp', not g.locator('#tipp').is_visible()); g.mouse.move(5, 300); g.click('#ton'); w(900); pruefe('Nach einem Klick springt der Tipp nicht wieder auf', not g.locator('#tipp').is_visible()); g.click('#ton'); w(200)
    n0 = ev("Editor.patch.bausteine.length"); g.click('#hilfeknopf'); g.click('.palette [data-typ=lfo]'); w(100); pruefe('Hilfe erklärt, ohne auszulösen', 'LFO' in g.inner_text('#tipp') and ev("Editor.patch.bausteine.length") == n0); g.click('#ton'); w(200); pruefe('Hilfe: Ton an bleibt aus', not ev("TonMotor.laeuft")); g.keyboard.press('Escape'); g.keyboard.press('Escape'); pruefe('Escape beendet die Hilfe', not ev("Tipps.modus")); g.click('.palette [data-typ=lfo]'); w(100); pruefe('Danach geht alles wieder', ev("Editor.patch.bausteine.length") == n0 + 1)
    los('p1'); pruefe('Fachwörter in Lektionen markiert', ev("KAPITEL.flatMap(k=>k.lektionen).length") > 0 and sum(ev("async()=>{const r=[];for(const i of ['p2','p5','c10','s1']){Kurs.oeffne(i);r.push(document.querySelectorAll('.begriff').length)}return r}")) > 4)
    los('drift'); x, y = mitte('#v-drift .weiss'); g.mouse.move(x, y + 30); g.mouse.down(); w(400); g.mouse.up(); w(200); pruefe('Vorschlag „Probier mal“ hakt ab', g.locator('#probier li.ok').count() == 1, g.locator('#probier li.ok').count())
    # ---- Auswahlmenü, Knob und Button
    los('patch'); ev("Editor.oeffne(Patch.leer(),{still:true})"); r = g.locator('.flaeche').bounding_box(); P = lambda x, y: (r['x'] + x, r['y'] + y)
    g.mouse.dblclick(*P(300, 60)); w(150); pruefe('Doppelklick öffnet das Auswahlmenü', g.locator('.wahlmenue input').is_visible()); g.keyboard.type('saw'); g.keyboard.press('Enter'); w(150); pruefe('Suchen und Enter fügt Sawtooth ein', ev("[Editor.patch.bausteine[0]?.typ,Editor.patch.bausteine[0]?.werte.form]") == ['oszillator', 2])
    x, y = mitte(B('oszillator1')); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(*P(600, 90), steps=6); g.mouse.up(); w(200); anz = g.locator('.wahlmenue li[data-m]').count(); namen = g.locator('.wahlmenue ul').inner_text(); pruefe('Kabel ins Leere: Menü zeigt nur Passendes', g.locator('.wahlmenue').is_visible() and 'Audio Out' in namen and 'Knob' not in namen, anz); g.keyboard.type('audio out'); g.keyboard.press('Enter'); w(200); pruefe('Neuer Baustein ist gleich verbunden', ev("Editor.patch.kabel.map(k=>k.von+k.nach+k.ein).join()") == 'oszillator1ausgang1audio')
    g.mouse.dblclick(*P(40, 330)); g.keyboard.type('knob'); g.keyboard.press('ArrowDown'); g.keyboard.press('ArrowUp'); g.keyboard.press('Enter'); w(200); pruefe('Knob bekommt VR1', ev("Patch.finde(Editor.patch,'knob1')?.werte.pin") == 1); zieh(B('knob1'), B('oszillator1', 'frequenz')); w(200); m = ev("(()=>{const k=Patch.finde(Editor.patch,'knob1');return [k.werte.min,k.werte.max,Patch.knobWert(k)]})()"); pruefe('Knob übernimmt den Bereich, nichts springt', m[:2] == [20, 2000] and abs(m[2] - 110) < 0.5, m)
    ev("Werk.lautstaerke(0.05)"); g.click('#ton'); g.click('.kasten[data-id=oszillator1] .kopf'); hz = lambda: ev("Editor.messung.hz"); pruefe('Knob bestimmt den Ton', bis(lambda: abs(hz() - 110) < 1), hz())
    x, y = mitte('#leiste .knopf'); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y - 300, steps=5); g.mouse.up(); pruefe('VR1 in der Leiste dreht den Knob', bis(lambda: abs(hz() - 2000) < 5), hz()); x, y = mitte('.kasten[data-id=knob1] .dreh'); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y + 300, steps=5); g.mouse.up(); w(200); pruefe('Knob im Kasten dreht VR1', ev("Werk.vr[1]") == 0 and g.locator('.kasten[data-id=oszillator1] .fern output').first.inner_text() == '20,0 Hz', g.locator('.kasten[data-id=oszillator1] .fern output').first.inner_text())
    g.locator('.kasten[data-id=knob1] [data-w=max]').fill('330'); g.keyboard.press('Enter'); g.select_option('.kasten[data-id=knob1] [data-w=pin]', '-1'); x, y = mitte('#leiste .kf:nth-child(5) .knopf'); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y - 400, steps=5); g.mouse.up(); w(200); pruefe('Pin durch Bewegen am Board zugewiesen', ev("Patch.finde(Editor.patch,'knob1').werte.pin") == 5); g.click('.kasten[data-id=oszillator1] .kopf'); pruefe('Max 330 wirkt', bis(lambda: abs(hz() - 330) < 1), hz()); g.click('.kasten[data-id=knob1] .pinweg'); w(100); pruefe('Pin lösen', ev("Patch.finde(Editor.patch,'knob1').werte.pin") == 0 and g.locator('.pin.leer').count() == 1)
    g.click('#ton'); ev("Editor.oeffne(BEISPIELE.knobs,{still:true})"); ev("Werk.lautstaerke(0.05)"); g.click('#ton'); w(600); s0 = laut(); g.locator('.druck').scroll_into_view_if_needed(); x, y = mitte('.druck'); g.mouse.move(x, y); g.mouse.down(); an = bis(lambda: laut() > 0.003); s1 = laut(); g.mouse.up(); w(1500); pruefe('Button im Kasten spielt den Ton und lässt ihn ausklingen', s0 < 1e-4 and an and laut() < 1e-3, (s0, s1, laut()))
    x, y = mitte('#leiste .taste'); g.mouse.move(x, y); g.mouse.down(); pruefe('S1 spielt denselben Ton', bis(lambda: laut() > 0.003)); pruefe('Button leuchtet mit', g.locator('.druck.an').count() == 1); g.mouse.up(); g.click('.kasten[data-id=huellkurve1] .klapp'); w(150); pruefe('Einklappen lässt die Kabel stehen', g.locator('.kabel').count() == 9 and g.locator('.kasten.zu').count() == 1); g.click('.kasten[data-id=ladder1] .kopf'); g.keyboard.press('Control+d'); w(150); pruefe('Verdoppeln', ev("Editor.patch.bausteine.filter(b=>b.typ=='ladder').length") == 2); g.keyboard.press('Control+z'); w(100); g.keyboard.press('n'); w(100); pruefe('Taste N öffnet das Menü, Escape schließt', g.locator('.wahlmenue').count() == 1); g.keyboard.press('Escape'); pruefe('Menü zu', g.locator('.wahlmenue').count() == 0)
    ev("(()=>{const q=Patch.leer(),l=Patch.neu(q,'lautstaerke',60,40),k=Patch.neu(q,'knob',60,235);Patch.verbinde(q,k.id,l.id,'pegel');Editor.oeffne(q,{still:true})})()"); w(150); r = g.locator('.flaeche').bounding_box(); pruefe('Kabel läuft hinter den Karten', ev("([x,y])=>{const s=document.querySelector('.kabel .mantel'),n=s.getTotalLength(),m=s.getScreenCTM();let auf=0,drueber=0;for(let i=0;i<=60;i++){const q=s.getPointAtLength(n*i/60).matrixTransform(m);for(const e of document.elementsFromPoint(q.x,q.y)){if(e.closest('.kabel')){if(document.elementsFromPoint(q.x,q.y).some(z=>z.closest('.kasten')))drueber++;break}if(e.closest('.kasten')){auf++;break}}}return auf>20&&drueber===0}", [0, 0])); g.screenshot(path='/tmp/kabel.png')
    ev("Editor.oeffne(BEISPIELE.knobs,{still:true})")
    v = ev("Patch.schreibe(Editor.patch)"); los('patch'); pruefe('Patch mit Knobs überlebt Neuladen', ev("Patch.schreibe(Editor.patch)") == v)
    # ---- Projekte
    los('projekte'); anz = ev("PROJEKTE.length"); pruefe("Projekte werden gezeigt", anz >= 7 and g.locator(".projekt").count() == anz, anz); stumm = []
    for i in ev("PROJEKTE.map(p=>p.id)"):
        los('projekte'); g.click(f'[data-p={i}]'); w(150)
        if i in ('taste-und-huellkurve', 'bass-mit-knobs-und-button'): x, y = mitte('#leiste .taste'); g.mouse.move(x, y); g.mouse.down()
        if not bis(lambda: laut() > 0.01, 4): stumm.append(i)
        g.mouse.up()
    pruefe('Jedes Projekt öffnet sich und klingt', not stumm, stumm); los('projekt-vibrato'); pruefe('Projektlink öffnet den Klang', ev("Editor.patch.name") == 'Vibrato' and ev("location.hash") == '#projekt-vibrato', ev("location.hash")); los('projekt-gibtsnicht'); pruefe('Unbekannter Projektlink zeigt die Liste', ev("App.ansicht") == 'projekte')
    g.fill('#pname', 'Mein Tëst & Klang'); g.fill('#ptext', '<b>fett</b> "x"')
    with g.expect_download() as d: g.click('#psichern')
    j = json.loads(pathlib.Path(d.value.path()).read_text('utf-8')); pruefe('Projektdatei mit Titel und Beschreibung', j['format'] == 'jarkaz-patch' and j['name'] == 'Mein Tëst & Klang' and j['beschreibung'].startswith('<b>'), d.value.suggested_filename)
    # ---- Smartphone
    for name, k in (('iPhone hoch', dict(viewport={'width': 390, 'height': 844})), ('iPhone quer', dict(viewport={'width': 844, 'height': 390}))):
        g = seite(**k, has_touch=True, is_mobile=True, device_scale_factor=2); ev = g.evaluate; w = lambda t=250: g.wait_for_timeout(t); g.goto(U + '#p1'); w(700); g.screenshot(path=f"/tmp/jl-{name.split()[1]}.png"); breit = []
        for v in ('p1', 'patch', 'projekte', 'board', 'drift', 'code', 'hilfe', 'b5', 'c13', 's3'):
            g.goto('about:blank'); g.goto(U + '#' + v); w(350)
            if ev("document.documentElement.scrollWidth>innerWidth+1"): breit.append(v)
        pruefe(f'{name}: nichts ragt über den Rand', not breit, breit); g.goto('about:blank'); g.goto(U + '#p1'); w(500)
        for t in ('oszillator', 'lautstaerke', 'ausgang'): g.locator(f'.palette [data-typ={t}]').tap(); w(120)
        for a, c in ((B('oszillator1'), B('lautstaerke1', 'audio')), (B('lautstaerke1'), B('ausgang1', 'audio'))): g.locator(a).tap(); w(100); g.locator(c).tap(); w(150)
        pruefe(f'{name}: Kabel per Antippen', ev("Editor.patch.kabel.length") == 2); g.locator('#ton').tap(); pruefe(f'{name}: erste Lektion geschafft', bis(fertig, 6)); g.goto('about:blank'); g.goto(U + '#drift'); w(500); g.screenshot(path=f"/tmp/jl-drift-{name.split()[1]}.png")
        g.goto('about:blank'); g.goto(U); w(500); g.locator('#miniklav .weiss').nth(2).tap(); pruefe(f'{name}: erster Antipper auf der Startseite klingt', bis(lambda: laut() > 0.01, 3)); g.screenshot(path=f"/tmp/jl-start-{name.split()[1]}.png"); g.goto(U + '#patch'); w(400); g.locator('#hilfeknopf').tap(); g.locator('.palette [data-typ=filter]').tap(); w(200); pruefe(f'{name}: Hilfe per Antippen', g.locator('#tipp').is_visible() and 'Tiefpass' in g.inner_text('#tipp')); g.screenshot(path=f"/tmp/jl-hilfe-{name.split()[1]}.png")
    # ---- ohne AudioWorklet (http im WLAN)
    g = seite(viewport={'width': 1200, 'height': 800}); ev = g.evaluate; g.add_init_script("Object.defineProperty(BaseAudioContext.prototype,'audioWorklet',{value:undefined})"); g.goto(U + '#drift'); w(600); g.click('#ton'); g.locator('#v-drift .taste').first.click(); pruefe('Ersatzweg ohne AudioWorklet klingt', bis(lambda: ev("TonMotor.art==='ScriptProcessor'&&(Werk.bericht?.spitze||0)>0.01")), ev("TonMotor.art"))
    g = seite(viewport={'width': 1200, 'height': 800}); ev = g.evaluate; g.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('gesperrt')}})"); g.goto(U + '#p1'); w(600); pruefe('Ohne Browserspeicher bedienbar', g.locator('.palette').is_visible())
    pruefe('Keine Fehler in der Konsole', not meld, meld[:5]); b.close()
if server: server.terminate()
print(f'\n{n} Prüfungen, {len(fehler)} Fehler'); [print('  ' + f) for f in fehler]; sys.exit(bool(fehler))
