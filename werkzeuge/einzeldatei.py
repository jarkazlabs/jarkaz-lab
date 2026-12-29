#!/usr/bin/env python3
"""Packt app/ in eine einzige HTML-Datei: jarkaz-lab.html. Gut für iPhone, Weitergabe und Archiv."""
import pathlib, re
W = pathlib.Path(__file__).resolve().parent.parent; A = W / 'app'
t = (A / 'index.html').read_text('utf-8')
t = re.sub(r'<link rel="stylesheet" href="([^"]+)">', lambda m: '<style>\n' + (A / m[1]).read_text('utf-8') + '</style>', t)
t = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + (A / m[1]).read_text('utf-8').replace('</script', '<\\/script') + '</script>', t)
(W / 'jarkaz-lab.html').write_text(t, 'utf-8'); print('jarkaz-lab.html', len(t.encode()) // 1024, 'KB')
