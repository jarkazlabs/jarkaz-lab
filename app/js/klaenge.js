'use strict';
/* Drei Testklänge für den Audioeingang, im Browser berechnet. Jeder läuft nahtlos im Kreis.
 * Kennt weder DOM noch Ton und läuft deshalb auch in den Tests. */
const Klaenge = (() => {
  const SR = 48000, fertig = {}, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const zufall = (z) => () => { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; return (z >>> 0) / 2147483648 - 1; };
  const normiert = (x, soll) => { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= soll / m; return x; };
  // Gezupfte Saite: ein Rauschstoß kreist und wird bei jeder Runde weicher
  function gezupft() {
    const N = SR * 8, x = new Float32Array(N), r = zufall(77);
    for (const [t, n, v] of [[0, 57, 1], [0.5, 64, 0.7], [1, 69, 0.8], [1.75, 72, 0.6], [2.5, 67, 0.7], [3, 64, 0.5], [4, 53, 1], [4.5, 60, 0.7], [5, 69, 0.8], [5.75, 67, 0.6], [6.5, 64, 0.7], [7, 60, 0.5]]) {
      const l = Math.round(SR / hz(n)), s = new Float32Array(l); let g = 0; for (let i = 0; i < l; i++) { g += (r() - g) * 0.4; s[i] = g; }
      const ab = Math.round(t * SR), dauer = SR * 3; for (let i = 0, k = 0; i < dauer; i++) { const j = (k + 1) % l, a = s[k]; s[k] = 0.4985 * (s[k] + s[j]); x[(ab + i) % N] += a * v * Math.min(1, i / 48, (dauer - i) / 4800); k = j; }
    }
    return normiert(x, 0.6);
  }
  function flaeche() {
    const N = SR * 12, x = new Float32Array(N), ganz = (f) => Math.round(f * 12) / 12;   // ganze Schwingungen, damit der Kreis schließt
    for (const [n, v] of [[45, 1], [52, 0.7], [57, 0.6], [60, 0.5], [64, 0.5], [71, 0.3]]) for (const d of [-0.17, 0.17]) { const f = ganz(hz(n) + d); for (let i = 0; i < N; i++) { const p = 2 * Math.PI * f * i / SR; x[i] += v * (Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.15 * Math.sin(3 * p)); } }
    for (let i = 0; i < N; i++) x[i] *= 0.65 + 0.35 * Math.sin(2 * Math.PI * i / N * 3);
    return normiert(x, 0.5);
  }
  function schlagzeug() {
    const N = SR * 4, x = new Float32Array(N), r = zufall(5), lege = (t, dauer, f) => { const ab = Math.round(t * SR); for (let i = 0; i < dauer * SR; i++) x[(ab + i) % N] += f(i / SR); };
    for (const t of [0, 1.25, 2, 2.75]) { let p = 0; lege(t, 0.35, (s) => { p += 2 * Math.PI * (48 + 110 * Math.exp(-s * 38)) / SR; return Math.sin(p) * Math.exp(-s * 11); }); }
    for (const t of [0.5, 1.5, 2.5, 3.5]) { let g = 0; lege(t, 0.25, (s) => { const n = r(); g += (n - g) * 0.5; return g * 0.9 * Math.exp(-s * 22); }); }
    for (let k = 0; k < 16; k++) { let g = 0; lege(k * 0.25, 0.06, (s) => { const n = r(), y = n - g; g = n; return y * (k % 2 ? 0.12 : 0.2) * Math.exp(-s * 75); }); }
    return normiert(x, 0.7);
  }
  return { SR, NAMEN: ['Gezupfte Töne', 'Ruhige Fläche', 'Schlagzeug'], hole: (n) => fertig[n] ??= [gezupft, flaeche, schlagzeug][n]() };
})();
if (typeof module !== 'undefined') module.exports = { Klaenge };
