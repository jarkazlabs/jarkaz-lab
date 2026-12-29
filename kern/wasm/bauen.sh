#!/bin/sh
# Baut den Klangkern fuer den Browser. Noetig nur, wenn du kern/ geaendert hast.
# Werkzeug: Zig bringt Clang und die C-Bibliothek fuer WebAssembly mit.
#   python3 -m pip install ziglang
set -e
cd "$(dirname "$0")"
PY="${PYTHON:-python3}"
"$PY" -m ziglang c++ -target wasm32-wasi -mexec-model=reactor -std=c++11 -O3 -fno-exceptions -fno-rtti \
  -Wall -Wextra -I../include bruecke.cpp -o kern.wasm -Wl,--strip-all
"$PY" - <<'PYEND'
import base64
b=open('kern.wasm','rb').read()
open('../../app/js/kern-wasm.js','w').write('// Erzeugt von kern/wasm/bauen.sh aus kern/include/jarkaz. Nicht von Hand aendern.\nconst KERN_WASM="'+base64.b64encode(b).decode()+'";\n')
print('kern.wasm',len(b),'Bytes')
PYEND
