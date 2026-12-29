// Prüft alle C++-Lektionen doppelt: in der Browser-Simulation und mit dem echten Compiler.
// Aufruf: node tests/test_cpp.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const W = path.join(__dirname, '..'), { CppSim } = require(W + '/app/js/cppsim.js'), { LEKTIONEN_CPP } = require(W + '/app/js/lektionen-cpp.js');
let n = 0, fehler = 0; const pruefe = (t, ok, i = '') => { n++; if (!ok) fehler++; console.log((ok ? 'OK     ' : 'FEHLER ') + t, i); };
const tmp = fs.mkdtempSync(os.tmpdir() + '/jl-'), cxx = process.env.CXX || 'c++', U = W + '/uebungen/werkzeug';
function echt(q, sr = 48000) {
  fs.writeFileSync(tmp + '/uebung.cpp', q); const d = []; if (/void\s+start\s*\(/.test(q)) d.push('-DMIT_START'); if (/float\s+klang\s*\(/.test(q)) d.push('-DMIT_KLANG');
  const u = cp.spawnSync(cxx, ['-std=c++14', '-O1', '-Wall', '-Wextra', '-DABTASTRATE=' + sr, ...d, '-I' + U, 'uebung.cpp', U + '/haupt.cpp', '-o', 'u'], { cwd: tmp, encoding: 'utf8' });
  if (u.status) return { ok: false, text: u.stderr, ausgaben: [] }; const l = cp.spawnSync(tmp + '/u', [tmp + '/a.wav'], { encoding: 'utf8', timeout: 9000 });
  const r = { ok: l.status === 0, text: u.stderr, sr, ausgaben: l.stdout.split('\n').filter((z) => z.startsWith('ZEIGE')).map((z) => { const [, name, w] = z.split('\t'); return { name, wert: +w }; }), samples: null };
  if (d.includes('-DMIT_KLANG')) { const b = fs.readFileSync(tmp + '/a.wav'); r.samples = new Float32Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)); } return r;
}
for (const L of LEKTIONEN_CPP) {
  const sim = (q, sr = 48000) => { const r = CppSim.lauf(q, { klang: L.klang, sr }); if (L.zweiteRate && sr === 48000 && r.ok) r.zweite = sim(q, L.zweiteRate); return r; };
  const real = (q) => { const r = echt(q); if (L.zweiteRate && r.ok) r.zweite = echt(q, L.zweiteRate); return r; };
  const t0 = Date.now(), a = sim(L.start), dt = Date.now() - t0, b = sim(L.loesung), A = real(L.start), B = real(L.loesung), ok = (r, q) => r.ok && L.pruefe(r, q).ok;
  pruefe(`${L.id} ${L.titel}: Start ist noch nicht gelöst (Simulation, Compiler)`, !ok(a, L.start) && !ok(A, L.start), `${dt} ms`);
  pruefe('     Lösung besteht in der Simulation', ok(b, L.loesung), b.fehler ? JSON.stringify(b.fehler) : ok(b, L.loesung) ? '' : L.pruefe(b, L.loesung).text);
  pruefe('     Lösung besteht mit echtem Compiler, ohne Warnung', ok(B, L.loesung) && !B.text, B.text || '');
  if (b.ok && B.ok) { let m = 0; b.ausgaben.forEach((x, i) => { m = Math.max(m, Math.abs(x.wert - B.ausgaben[i].wert)); }); if (b.samples) for (let i = 0; i < b.samples.length; i++) m = Math.max(m, Math.abs(b.samples[i] - B.samples[i])); pruefe('     Simulation und Compiler liefern dasselbe', m < 0.02 && b.ausgaben.length === B.ausgaben.length, 'Abweichung ' + m.toExponential(1)); }
  pruefe('     vollständig', L.hilfen.length === 3 && ['hoeren', 'lesen', 'aufgabe', 'erwartung', 'fehler'].every((k) => L[k]));
}
console.log(`\n${n} Prüfungen, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
