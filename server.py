#!/usr/bin/env python3
"""JARKAZ LAB, lokaler Server. Braucht nur Python 3, keine weiteren Pakete.

  python3 server.py            startet auf http://localhost:8765 und öffnet den Browser
  python3 server.py --wlan     zusätzlich im eigenen WLAN erreichbar (ohne Compiler)
  python3 server.py --kein-browser

Mit einem C++-Compiler auf dem Rechner kann der Kurs echten Code übersetzen.
Übersetzter Übungscode läuft mit deinen Rechten auf deinem Rechner. Deshalb nimmt
der Server Code nur von dieser Seite auf diesem Rechner an.
"""
import argparse, base64, http.server, json, os, pathlib, platform, secrets, shutil, socket, subprocess, sys, tempfile, threading, webbrowser

WURZEL = pathlib.Path(__file__).resolve().parent
APP, WERKZEUG, KERN = WURZEL / 'app', WURZEL / 'uebungen/werkzeug', WURZEL / 'kern/include'
SCHLUESSEL = secrets.token_urlsafe(24)
SPERRE = threading.Lock()


def finde_compiler():
    if platform.system() == 'Darwin':  # sonst öffnet macOS einen Installationsdialog
        try:
            if subprocess.run(['xcode-select', '-p'], capture_output=True, timeout=5).returncode != 0:
                return None, ''
        except (OSError, subprocess.TimeoutExpired):
            return None, ''
    for name in filter(None, (os.environ.get('CXX'), 'clang++', 'g++', 'c++')):
        pfad = shutil.which(name)
        if pfad:
            try:
                r = subprocess.run([pfad, '--version'], capture_output=True, text=True, timeout=10)
            except (OSError, subprocess.TimeoutExpired):
                continue
            if r.returncode == 0:
                return pfad, r.stdout.splitlines()[0]
    return None, ''


COMPILER, COMPILER_NAME = None, ''


def uebersetze(auftrag):
    art, quelle, sr = auftrag.get('art'), auftrag.get('quelle'), auftrag.get('sr', 48000)
    if art not in ('uebung', 'patch') or not isinstance(quelle, str) or len(quelle) > 200_000 or sr not in (44100, 48000, 96000):
        return {'ok': False, 'meldungen': 'Ungültiger Auftrag.', 'phase': 'auftrag'}
    with SPERRE, tempfile.TemporaryDirectory(prefix='jarkaz-') as ordner:
        o = pathlib.Path(ordner)
        befehl = [COMPILER, '-std=c++14', '-O1', '-Wall', '-Wextra', '-fno-color-diagnostics' if 'clang' in COMPILER_NAME else '-fdiagnostics-color=never', f'-DABTASTRATE={sr}', f'-I{WERKZEUG}', f'-I{KERN}']
        if art == 'patch':
            (o / 'mein_patch.hpp').write_text(quelle, 'utf-8')
            taster = [int(n) for n in auftrag.get('taster', []) if isinstance(n, int) and 1 <= n <= 16]
            druecke = ''.join(f'patch.Taster({n}, true); ' for n in taster)
            (o / 'uebung.cpp').write_text('#include "mein_patch.hpp"\n#include "jarkaz_uebung.h"\nstatic MeinPatch patch;\nstatic float speicher[MeinPatch::kSpeicher + 1];\nvoid start() { patch.Init(abtastrate, speicher); ' + druecke + '}\nfloat klang() { return patch.Process(); }\n', 'utf-8')
            quelle = 'void start() float klang('
            befehl.append(f'-I{o}')
        else:
            (o / 'uebung.cpp').write_text(quelle, 'utf-8')
        import re
        if re.search(r'\bvoid\s+start\s*\(', quelle): befehl.append('-DMIT_START')
        if re.search(r'\bfloat\s+klang\s*\(', quelle): befehl.append('-DMIT_KLANG')
        try:
            u = subprocess.run(befehl + ['uebung.cpp', str(WERKZEUG / 'haupt.cpp'), '-o', 'uebung'], cwd=o, capture_output=True, text=True, timeout=60)
        except subprocess.TimeoutExpired:
            return {'ok': False, 'phase': 'uebersetzen', 'meldungen': 'Das Übersetzen dauerte länger als 60 Sekunden.'}
        meldungen = u.stderr.replace(str(o) + '/', '').replace(str(WERKZEUG) + '/', '')
        if u.returncode:
            return {'ok': False, 'phase': 'uebersetzen', 'meldungen': meldungen}
        try:
            l = subprocess.run([str(o / 'uebung'), str(o / 'klang.wav')], cwd=o, capture_output=True, text=True, errors='replace', timeout=8)
        except subprocess.TimeoutExpired:
            return {'ok': False, 'phase': 'lauf', 'meldungen': 'Das Programm lief länger als 8 Sekunden und wurde beendet. Endlosschleife?'}
        ausgaben = []
        for z in l.stdout.splitlines():
            t = z.split('\t')
            if len(t) == 3 and t[0] == 'ZEIGE':
                try: ausgaben.append({'name': t[1], 'wert': float(t[2])})
                except ValueError: pass
        if l.returncode:
            grund = f'Das Programm ist abgestürzt (Signal {-l.returncode}).' if l.returncode < 0 else 'Das Programm brach ab: mehr als 500 Ausgaben.' if l.returncode == 3 else f'Das Programm endete mit Fehler {l.returncode}.'
            return {'ok': False, 'phase': 'lauf', 'meldungen': meldungen + grund, 'ausgaben': ausgaben}
        wav = o / 'klang.wav'
        # 44 Byte Kopf, danach 32-Bit-Kommazahlen
        klang = base64.b64encode(wav.read_bytes()[44:]).decode() if wav.exists() else None
        for a in ausgaben:
            if a['wert'] != a['wert'] or abs(a['wert']) == float('inf'): a['wert'] = None
        return {'ok': True, 'meldungen': meldungen, 'ausgaben': ausgaben, 'klang': klang, 'sr': sr}


class Antwort(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.md': 'text/markdown; charset=utf-8'}

    def __init__(self, *a, **k): super().__init__(*a, directory=str(APP), **k)
    def log_message(self, *_): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); self.send_header('X-Content-Type-Options', 'nosniff'); super().end_headers()

    def lokal(self):
        host = (self.headers.get('Host') or '').rsplit(':', 1)[0]
        return self.client_address[0] in ('127.0.0.1', '::1') and host in ('localhost', '127.0.0.1', '[::1]')

    def json(self, code, d):
        b = json.dumps(d, ensure_ascii=False, allow_nan=False).encode()
        self.send_response(code); self.send_header('Content-Type', 'application/json; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

    def do_GET(self):
        if self.path == '/api/status':
            da = bool(COMPILER) and self.lokal()
            return self.json(200, {'jarkaz': 1, 'compiler': COMPILER_NAME if da else None, 'schluessel': SCHLUESSEL if da else None})
        return super().do_GET()

    def do_POST(self):
        if self.path != '/api/uebersetze': return self.json(404, {'fehler': 'unbekannt'})
        herkunft = self.headers.get('Origin') or ''
        if not self.lokal() or not secrets.compare_digest(self.headers.get('X-Jarkaz') or '', SCHLUESSEL) or herkunft not in ('http://' + (self.headers.get('Host') or ''), ''):
            return self.json(403, {'fehler': 'Nur von der eigenen Seite auf diesem Rechner erlaubt.'})
        if not COMPILER: return self.json(503, {'fehler': 'Kein Compiler gefunden.'})
        try:
            n = int(self.headers.get('Content-Length', 0))
            if not 0 < n < 400_000: raise ValueError
            auftrag = json.loads(self.rfile.read(n))
            if not isinstance(auftrag, dict): raise ValueError
        except ValueError: return self.json(400, {'fehler': 'Ungültige Anfrage.'})
        self.json(200, uebersetze(auftrag))


def main():
    global COMPILER, COMPILER_NAME
    p = argparse.ArgumentParser(description='JARKAZ LAB lokal starten'); p.add_argument('--port', type=int, default=8765); p.add_argument('--wlan', action='store_true'); p.add_argument('--kein-browser', action='store_true'); a = p.parse_args()
    COMPILER, COMPILER_NAME = finde_compiler()
    http.server.ThreadingHTTPServer.daemon_threads = True
    server = None
    for port in range(a.port, a.port + 20):
        try: server = http.server.ThreadingHTTPServer(('0.0.0.0' if a.wlan else '127.0.0.1', port), Antwort); break
        except OSError: continue
    if not server: sys.exit(f'Kein freier Port zwischen {a.port} und {a.port + 19}.')
    adresse = f'http://localhost:{server.server_address[1]}/'
    print('\n  JARKAZ LAB läuft:  ' + adresse)
    if a.wlan:
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('192.0.2.1', 9)); print(f'  Im WLAN:           http://{s.getsockname()[0]}:{server.server_address[1]}/'); s.close()
        except OSError: print('  Im WLAN:           IP-Adresse deines Mac und Port ' + str(server.server_address[1]))
    print('  C++-Compiler:      ' + (COMPILER_NAME or 'nicht gefunden, die Browser-Simulation funktioniert trotzdem'))
    print('  Beenden:           Ctrl + C\n', flush=True)
    if not a.kein_browser: threading.Timer(0.4, lambda: webbrowser.open(adresse)).start()
    try: server.serve_forever()
    except KeyboardInterrupt: print('\n  Beendet.')


if __name__ == '__main__': main()
