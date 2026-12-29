// Prüft Patchmodell, Motor (WebAssembly) und erzeugtes C++ gegeneinander.
// Aufruf: node tests/test_patch.js
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const W = path.join(__dirname, '..'), { Patch, TYPEN } = require(W + '/app/js/modell.js'), { kernHost, Messen } = require(W + '/app/js/audio.js'), { BEISPIELE } = require(W + '/app/js/beispiele.js');
let fehler = 0, n = 0; const pruefe = (t, ok, i = '') => { n++; if (!ok) fehler++; console.log((ok ? 'OK     ' : 'FEHLER ') + t, i); };
const wirft = (f) => { try { f(); return null; } catch (e) { return e.message; } };
const modul = new WebAssembly.Module(fs.readFileSync(W + '/kern/wasm/kern.wasm'));
function spiele(p, sr, sek, taster) { const h = kernHost(new WebAssembly.Instance(modul, {}), sr); h.nachricht({ t: 'patch', ...Patch.fuerMotor(p, () => taster) }); h.nachricht({ t: 'quelle', q: 1 }); h.nachricht({ t: 'meister', v: 1 }); const x = new Float32Array(Math.round(sr * sek)); h.rechne([x]); return { x, h }; }

for (const [k, b] of Object.entries(BEISPIELE)) {
  const p = Patch.lies(b); pruefe('Beispiel ' + k + ' gültig und unverändert nach Sichern und Laden', JSON.stringify(Patch.lies(Patch.schreibe(p))) === JSON.stringify(p));
  for (const v of p.bausteine) if (v.typ === 'lautstaerke') v.werte.an = 1; const { x } = spiele(p, 48000, 1, 1); const s = Messen.spitze(x); pruefe('  hörbar und unter 1', s > 0.02 && s <= 1, s.toFixed(3));
}
{ const p = Patch.lies(BEISPIELE.ersterton), v = Patch.finde(p, 'lautstaerke1'); v.werte.an = 0; pruefe('Ton aus: exakt still', Messen.spitze(spiele(p, 48000, 0.5).x) === 0); v.werte.an = 1;
  for (const sr of [44100, 48000, 96000]) for (const hz of [110, 220]) { Patch.finde(p, 'oszillator1').werte.frequenz = hz; const f = Messen.frequenz(spiele(p, sr, 1).x.subarray(sr >> 2), sr); pruefe(`WebAssembly ${hz} Hz bei ${sr}`, Math.abs(f - hz) < 0.1, f.toFixed(3)); }
  Patch.trenne(p, 'ausgang1', 'audio'); pruefe('Kabel gezogen: exakt still', Messen.spitze(spiele(p, 48000, 0.5).x) === 0); pruefe('Erklärung nennt das fehlende Kabel', /kein Kabel/.test(Patch.stille(p))); }
{ const p = Patch.lies(BEISPIELE.huellkurve);
  pruefe('Audio in Steuereingang verboten', /Audio passt nicht/.test(Patch.warumNicht({ ...p, kabel: [] }, 'oszillator1', 'lautstaerke1', 'steuerung')));
  pruefe('Steuersignal in Audioeingang verboten', /kein hörbarer/.test(Patch.warumNicht({ ...p, kabel: [] }, 'huellkurve1', 'ausgang1', 'audio')));
  pruefe('Steuersignal in Gate verboten', /An oder Aus/.test(Patch.warumNicht((() => { const q = Patch.leer(); Patch.neu(q, 'lfo'); Patch.neu(q, 'huellkurve'); return q; })(), 'lfo1', 'huellkurve1', 'gate')));
  pruefe('Belegter Eingang verboten', /belegt/.test((() => { const q = Patch.kopie(p); Patch.neu(q, 'oszillator'); return Patch.warumNicht(q, 'oszillator2', 'lautstaerke1', 'audio'); })()));
  const q = Patch.leer(); Patch.neu(q, 'mixer'); Patch.neu(q, 'filter'); Patch.verbinde(q, 'mixer1', 'filter1', 'audio'); pruefe('Schleife verboten', /Schleife/.test(Patch.warumNicht(q, 'filter1', 'mixer1', 'ein1'))); pruefe('Selbstverbindung verboten', /sich selbst/.test(Patch.warumNicht(q, 'mixer1', 'mixer1', 'ein2'))); }
{ const gut = BEISPIELE.ersterton, mit = (f) => { const d = Patch.kopie(gut); f(d); return wirft(() => Patch.lies(JSON.stringify(d))); };
  pruefe('Defekt: kein JSON', /gültige JSON/.test(wirft(() => Patch.lies('{"format":')))); pruefe('Defekt: fremde Datei', /kein JARKAZ/.test(wirft(() => Patch.lies('{"a":1}')))); pruefe('Defekt: null', /kein JARKAZ/.test(wirft(() => Patch.lies('null'))));
  pruefe('Defekt: neuere Version', /neuere/.test(mit((d) => { d.version = 9; }))); pruefe('Defekt: unbekannter Baustein', /Unbekannter/.test(mit((d) => { d.bausteine[0].typ = 'constructor'; }))); pruefe('Defekt: Wert außerhalb', /außerhalb/.test(mit((d) => { d.bausteine[0].werte.frequenz = 1e9; })));
  pruefe('Defekt: Text statt Zahl', /keine Zahl/.test(mit((d) => { d.bausteine[0].werte.frequenz = '110'; }))); pruefe('Defekt: doppelter Name', /doppelt/.test(mit((d) => { d.bausteine[1].id = 'oszillator1'; }))); pruefe('Defekt: Kabel ins Leere', /Kabel 1/.test(mit((d) => { d.kabel[0].nach = 'weg'; }))); pruefe('Defekt: Schadcode im Namen', /Ungültiger Name/.test(mit((d) => { d.bausteine[0].id = 'x;system()'; })));
  pruefe('Defekt: Schleife in Datei', /Schleife/.test(wirft(() => Patch.lies({ format: 'jarkaz-patch', version: 1, name: 'x', bausteine: [{ id: 'mixer1', typ: 'mixer' }, { id: 'filter1', typ: 'filter' }], kabel: [{ von: 'mixer1', nach: 'filter1', ein: 'audio' }, { von: 'filter1', nach: 'mixer1', ein: 'ein1' }] })))); }
// Erzeugtes C++ übersetzen und mit dem Browserklang vergleichen
const tmp = fs.mkdtempSync(os.tmpdir() + '/jl-'), cxx = process.env.CXX || 'c++';
for (const [k, b] of Object.entries(BEISPIELE)) {
  const p = Patch.lies(b); for (const v of p.bausteine) if (v.typ === 'lautstaerke') v.werte.an = 1;
  fs.writeFileSync(tmp + '/mein_patch.hpp', Patch.alsCpp(p).map((z) => z.text).join('\n') + '\n');
  fs.writeFileSync(tmp + '/m.cpp', '#include "mein_patch.hpp"\n#include <cstdio>\nint main(){static MeinPatch p;p.Init(48000);for(int i=1;i<=16;++i)' + (p.bausteine.some((x) => x.typ === 'taster') ? 'p.Taster(i,true);' : '(void)i;') + 'for(int i=0;i<48000;++i){float y=p.Process();fwrite(&y,4,1,stdout);}}');
  const u = cp.spawnSync(cxx, ['-std=c++11', '-O2', '-Wall', '-Wextra', '-Werror', '-I' + W + '/kern/include', tmp + '/m.cpp', '-o', tmp + '/m'], { encoding: 'utf8' }); if (u.status) { pruefe('Erzeugtes C++ übersetzt: ' + k, false, u.stderr); continue; }
  const r = cp.spawnSync(tmp + '/m', { maxBuffer: 1e7 }).stdout, a = new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length));
  // Der Browser blendet Quelle und Meisterpegel ein, deshalb erst ab 0,5 s vergleichen. Der Patchwechsel verschiebt den Start um wenige Samples.
  const w = spiele(p, 48000, 1.2, 1).x; let best = 9, um = 0; for (let v = 0; v < 2000; v++) { let m = 0; for (let i = 30000; i < 30400 && m < best; i++) m = Math.max(m, Math.abs(a[i] - w[i + v])); if (m < best) { best = m; um = v; } }
  let m = 0; for (let i = 26000; i < 47000; i++) m = Math.max(m, Math.abs(a[i] - w[i + um])); pruefe('Erzeugtes C++ klingt wie der Browser: ' + k, m < 0.002, 'größte Abweichung ' + m.toExponential(1));
}
console.log(`\n${n} Prüfungen, ${fehler} Fehler`); process.exit(fehler ? 1 : 0);
