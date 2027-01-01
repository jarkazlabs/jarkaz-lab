'use strict';
/* ------------------------------------------------------------------
 * Tonmotor: verbindet die Oberfläche mit dem C++-Klangkern (WebAssembly).
 * Normalfall AudioWorklet. Ohne sicheren Kontext (http im WLAN) oder bei
 * strengen Browserregeln springt ScriptProcessor ein. Der Klangkern ist derselbe.
 * ------------------------------------------------------------------ */
function kernHost(instanz, sr) {
  const k = instanz.exports;
  if (k._initialize) k._initialize();
  k.init(sr);
  const N = 2048, ring = new Float32Array(N);
  let pos = 0, knoten = 0, seit = 0, spitze = 0;
  return {
    k,
    nachricht(m) {
      if (m.t === 'patch') {
        k.patch_neu();
        m.knoten.forEach((n) => { const i = k.patch_knoten(n.typ); n.werte.forEach((w, p) => k.patch_wert(i, p, w)); });
        for (const [z, e, q, a = 0] of m.kabel) if (!k.patch_kabel(z, e, q, a)) return 'Kabel abgewiesen';
        k.patch_fertig(); knoten = m.knoten.length;
      } else if (m.t === 'live') k.patch_live(m.k, m.p, m.w);
      else if (m.t === 'quelle') k.set_quelle(m.q);
      else if (m.t === 'meister') k.set_meister(m.v);
      else if (m.t === 'abgriff') k.set_abgriff(m.k, m.a || 0);
      else if (m.t === 'drift') k.drift_wert(m.p, m.w);
      else if (m.t === 'driftan') k.drift_an(m.an ? 1 : 0);
      else if (m.t === 'tonhoehe') k.drift_tonhoehe(m.o);
      else if (m.t === 'neustart') k.drift_neustart();
      return null;
    },
    rechne(ziel, ein) {                  // ziel und ein: Listen gleich langer Float32Arrays
      const n = ziel[0].length, da = ein && ein.length;
      for (let ab = 0; ab < n; ab += 1024) {
        const c = Math.min(1024, n - ab);
        for (let i = 0; i < 2; i++) { const e = new Float32Array(k.memory.buffer, k.ein_adresse(i), c); if (da) e.set((ein[i] || ein[0]).subarray(ab, ab + c)); else e.fill(0); }
        k.rechne(c);
        const p = new Float32Array(k.memory.buffer, k.puffer_adresse(), c), r = new Float32Array(k.memory.buffer, k.rechts_adresse(), c), a = new Float32Array(k.memory.buffer, k.abgriff_adresse(), c);
        ziel.forEach((z, i) => z.set(i === 1 ? r : p, ab));    // Kanal 1 links, Kanal 2 rechts
        for (let i = 0; i < c; i++) { ring[pos] = a[i]; pos = (pos + 1) % N; const v = Math.max(Math.abs(p[i]), Math.abs(r[i])); if (v > spitze) spitze = v; }
      }
      seit += n;
    },
    bericht(immer) {                     // etwa 30-mal pro Sekunde
      if (!immer && seit < sr / 30) return null;
      seit = 0;
      const welle = new Float32Array(N); welle.set(ring.subarray(pos)); welle.set(ring.subarray(0, pos), N - pos);
      const werte = new Float32Array(knoten * 4); for (let i = 0; i < knoten * 4; i++) werte[i] = k.knoten_wert(i >> 2, i & 3);    // vier Ausgänge je Baustein
      const b = { t: 'bericht', welle, werte, spitze, drift: k.drift_bewegung() }; spitze = 0; return b;
    },
  };
}

const TonMotor = (() => {
  const hoerer = new Set();
  let ctx = null, knoten = null, senden = null, gain = null, art = 'aus', laeuft = false, startet = null, lautstaerke = 0.3, bufferQuelle = null;
  const merker = { patch: null, quelle: 0, abgriff: -1, ausgang: 0, drift: new Map(), an: false, tonhoehe: 0 };
  const bytes = () => Uint8Array.from(atob(KERN_WASM), (c) => c.charCodeAt(0));
  const melden = (e) => hoerer.forEach((f) => f(e));
  const post = (m) => { if (senden) senden(m); };

  async function perWorklet() {
    if (!ctx.audioWorklet) throw new Error('kein AudioWorklet');
    const code = `${kernHost.toString()}
      registerProcessor('jarkaz-kern', class extends AudioWorkletProcessor {
        constructor(o) { super(); const i = new WebAssembly.Instance(new WebAssembly.Module(o.processorOptions.bytes), {});
          this.h = kernHost(i, sampleRate); this.port.onmessage = (e) => { const f = this.h.nachricht(e.data); if (f) this.port.postMessage({ t: 'fehler', text: f }); }; this.port.postMessage({ t: 'bereit' }); }
        process(ein, aus) { this.h.rechne(aus[0], ein[0]); const b = this.h.bericht(); if (b) this.port.postMessage(b, [b.welle.buffer, b.werte.buffer]); return true; }
      });`;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const n = new AudioWorkletNode(ctx, 'jarkaz-kern', { numberOfInputs: 1, outputChannelCount: [2], processorOptions: { bytes: bytes() } });
    await new Promise((ok, fehler) => {
      const zeit = setTimeout(() => fehler(new Error('Worklet antwortet nicht')), 2500);
      n.onprocessorerror = () => fehler(new Error('Worklet-Fehler'));
      n.port.onmessage = (e) => { if (e.data.t === 'bereit') { clearTimeout(zeit); n.port.onmessage = (x) => melden(x.data); ok(); } };
    });
    senden = (m) => n.port.postMessage(m); return n;
  }
  async function perScript() {
    const { instance } = await WebAssembly.instantiate(bytes(), {});
    const h = kernHost(instance, ctx.sampleRate), n = ctx.createScriptProcessor(1024, 2, 2);
    n.onaudioprocess = (e) => { h.rechne([e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)], [e.inputBuffer.getChannelData(0), e.inputBuffer.getChannelData(1)]); const b = h.bericht(); if (b) melden(b); };
    senden = (m) => h.nachricht(m); return n;
  }
  function allesSenden() {
    if (merker.patch) post(merker.patch);
    post({ t: 'abgriff', k: merker.abgriff, a: merker.ausgang });
    merker.drift.forEach((w, p) => post({ t: 'drift', p, w }));
    post({ t: 'tonhoehe', o: merker.tonhoehe }); post({ t: 'driftan', an: merker.an }); post({ t: 'quelle', q: merker.quelle });
  }
  async function aufbauen() {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    ctx.resume();                         // noch in der Nutzergeste
    gain = ctx.createGain(); gain.gain.value = 1; gain.connect(ctx.destination);
    try { knoten = await perWorklet(); art = 'AudioWorklet'; } catch (grund) { knoten = await perScript(); art = 'ScriptProcessor'; console.info('AudioWorklet nicht nutzbar:', grund.message); }
    knoten.connect(gain); allesSenden();
  }
  // Audioeingang: null, ein Puffer im Kreis oder ein Mikrofon. Läuft nur, solange der Ton an ist.
  let eingang = null, steckt = null, einNr = 0;
  async function steckeEin() {
    const nr = ++einNr, e = eingang; if (steckt) { steckt(); steckt = null; } if (!e || !laeuft || !knoten) return;
    if (e.art === 'puffer') { const k = e.kanaele(), b = ctx.createBuffer(k.length, k[0].length, e.sr), s = ctx.createBufferSource(); k.forEach((x, i) => b.getChannelData(i).set(x)); s.buffer = b; s.loop = true; s.connect(knoten); s.start(); steckt = () => { s.stop(); s.disconnect(); }; return; }
    let strom = null; try {
      if (!navigator.mediaDevices) throw Object.assign(new Error('unsicher'), { name: 'Unsicher' });
      strom = await navigator.mediaDevices.getUserMedia({ audio: { ...(e.geraet ? { deviceId: { exact: e.geraet } } : {}), channelCount: { ideal: 2 }, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const aus = () => strom.getTracks().forEach((t) => t.stop()); if (nr !== einNr || !laeuft) { aus(); return; }
      const s = ctx.createMediaStreamSource(strom); s.connect(knoten); steckt = () => { s.disconnect(); aus(); }; melden({ t: 'eingang', ok: true });
    } catch (f) { strom?.getTracks().forEach((t) => t.stop()); if (nr === einNr) { eingang = null; melden({ t: 'eingang', ok: false, grund: f.name }); } }
  }
  const motor = {
    get laeuft() { return laeuft; }, get art() { return art; }, get abtastrate() { return ctx ? ctx.sampleRate : 48000; }, get lautstaerke() { return lautstaerke; },
    hoere(f) { hoerer.add(f); return () => hoerer.delete(f); },
    async start() {
      if (laeuft) return true;
      try {
        if (!startet) startet = aufbauen().catch((e) => { startet = null; ctx = null; throw e; });
        const p = ctx && ctx.resume(); await startet; if (p) await p; if (ctx.state !== 'running') await ctx.resume();
        laeuft = true; steckeEin(); post({ t: 'meister', v: lautstaerke }); melden({ t: 'zustand', laeuft }); return true;
      } catch (e) { melden({ t: 'fehler', text: 'Der Ton konnte nicht starten: ' + e.message }); return false; }
    },
    stopp() {                             // sofort, mit 20 ms Ausblenden gegen Knackser
      motor.stoppPuffer(); post({ t: 'meister', v: 0 });
      if (laeuft) { laeuft = false; setTimeout(() => { if (!laeuft) steckeEin(); }, 120); melden({ t: 'zustand', laeuft }); }
      clearTimeout(motor.ruhe); motor.ruhe = setTimeout(() => { if (!laeuft && ctx) ctx.suspend(); }, 400);
    },
    setLautstaerke(v) { lautstaerke = Math.min(1, Math.max(0, v)); if (laeuft) post({ t: 'meister', v: lautstaerke }); if (bufferQuelle) bufferQuelle.g.gain.setTargetAtTime(lautstaerke, ctx.currentTime, 0.01); },
    setPatch(m) { merker.patch = { t: 'patch', ...m }; post(merker.patch); },
    live(k, p, w) { if (merker.patch) merker.patch.knoten[k].werte[p] = w; post({ t: 'live', k, p, w }); },
    setEingang(e) { if ((e && e.id) === (eingang && eingang.id)) return; eingang = e; steckeEin(); },
    setQuelle(q) { merker.quelle = q; post({ t: 'quelle', q }); },
    setAbgriff(k, a = 0) { merker.abgriff = k; merker.ausgang = a; post({ t: 'abgriff', k, a }); },
    drift(p, w) { merker.drift.set(p, w); post({ t: 'drift', p, w }); },
    driftAn(an) { merker.an = an; post({ t: 'driftan', an }); },
    tonhoehe(o) { merker.tonhoehe = o; post({ t: 'tonhoehe', o }); },
    neustart() { post({ t: 'neustart' }); },
    // Fertig berechnete Samples einer C++-Übung abspielen
    async spielePuffer(samples, sr) {
      const p = motor.start(); motor.setQuelle(0); if (!await p) return false;
      motor.stoppPuffer();
      const b = ctx.createBuffer(1, samples.length, sr), d = b.getChannelData(0), rand = Math.min(400, samples.length >> 2);
      for (let i = 0; i < d.length; i++) { const v = samples[i]; d[i] = Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) * Math.min(1, i / rand, (d.length - 1 - i) / rand) : 0; }
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = lautstaerke; s.connect(g).connect(gain); s.start(); bufferQuelle = { s, g };
      s.onended = () => { if (bufferQuelle && bufferQuelle.s === s) { bufferQuelle = null; melden({ t: 'pufferende' }); } }; return true;
    },
    stoppPuffer() { if (!bufferQuelle) return; const { s, g } = bufferQuelle; bufferQuelle = null; try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.005); s.stop(ctx.currentTime + 0.04); } catch { /* schon beendet */ } },
  };
  return motor;
})();

// Messwerte aus einem Stück Signal
const Messen = {
  spitze(x) { let m = 0; for (const v of x) { const a = Math.abs(v); if (a > m) m = a; } return m; },
  frequenz(x, sr) {
    let erster = -1, letzter = 0, n = 0, bereit = false; const schwelle = Messen.spitze(x) * 0.1; if (schwelle < 1e-5) return 0;
    for (let i = 1; i < x.length; i++) {
      if (x[i] < -schwelle) bereit = true;
      if (bereit && x[i - 1] < 0 && x[i] >= 0) { bereit = false; const t = i - 1 + x[i - 1] / (x[i - 1] - x[i]); if (erster < 0) erster = t; else n++; letzter = t; }
    }
    return n ? n * sr / (letzter - erster) : 0;
  },
};
if (typeof module !== 'undefined') module.exports = { kernHost, Messen };
