'use strict';
/* JARKAZ DRIFT 01 im Browser. Parameter, Grenzen und Startwerte kommen aus dem C++-Kern. */
const Drift = (() => {
  // Reihenfolge wie enum Parameter in drift01.hpp. Zahlen werden beim Start aus dem Kern gelesen.
  const NAMEN = [['grundton', 'Grundton', 'Hz'], ['verstimmung', 'Verstimmung', 'Cent'], ['pegel1', 'Pegel Osz. 1', ''], ['pegel2', 'Pegel Osz. 2', ''], ['pegel3', 'Pegel Osz. 3', ''], ['drift', 'Drift Tiefe', 'Cent'], ['tempo', 'Drift Tempo', 'Hz'], ['farbe', 'Klangfarbe', ''], ['filter', 'Filter', 'Hz'], ['resonanz', 'Resonanz', ''], ['lautstaerke', 'Lautstärke', '']];
  const BELEGUNG = [0, 10, 1, 7, 5, 6, 8, 9], KURZ = { 0: 'Grundton', 10: 'Pegel', 1: 'Verstimmung', 7: 'Farbe', 5: 'Drift', 6: 'Tempo', 8: 'Filter', 9: 'Resonanz' };
  let info = [], werte = [], an = false, osz = [true, true, true], note = null, noteAn = false, bereit = null;
  const nr = (id) => NAMEN.findIndex((n) => n[0] === id);
  const text = (p, w) => { const a = Math.abs(w); return w.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : 2).replace('.', ',') + (NAMEN[p][2] ? ' ' + NAMEN[p][2] : ''); };
  const senden = (p) => TonMotor.drift(p, p >= 2 && p <= 4 && !osz[p - 2] ? 0 : werte[p]);
  const setAn = () => TonMotor.driftAn(an || noteAn);
  const hoehe = () => TonMotor.tonhoehe((note === null ? 0 : note / 12) + (Werk.quelle === 'drift' ? [1, 0, -1][Werk.sw18] : 0));
  const setze = (p, w) => { werte[p] = Math.min(info[p].max, Math.max(info[p].min, w)); senden(p); };
  const D = {
    NAMEN, FORMAT: 'jarkaz-drift01',
    lade() { bereit ??= WebAssembly.instantiate(Uint8Array.from(atob(KERN_WASM), (c) => c.charCodeAt(0)), {}).then(({ instance: { exports: k } }) => { k._initialize?.(); info = NAMEN.map((n, p) => ({ id: n[0], name: n[1], einheit: n[2], min: k.drift_info(p, 0), max: k.drift_info(p, 1), start: k.drift_info(p, 2), art: k.drift_info(p, 3) ? 'log' : 'linear' })); werte = info.map((i) => i.start); const alt = Speicher.lies('drift-letzter', null); if (alt) try { D.setzeAlle(D.lies(alt)); } catch { /* unbrauchbar, Startwerte bleiben */ } info.forEach((_, p) => senden(p)); if (Werk.quelle === 'drift') D.reglerAbgleichen(); Werk.neu(); }); return bereit; },
    wert: (id) => werte[nr(id)] ?? 0, info: (id) => info[nr(id)],
    setze(id, w) { setze(nr(id), w); D.reglerAbgleichen(); D.merke(); Werk.neu(); },
    reglerAbgleichen() { if (info.length) BELEGUNG.forEach((p, i) => { Werk.vr[i + 1] = Patch.zuRegler(info[p], werte[p]); }); },
    startRegler: (n) => info.length ? Patch.zuRegler(info[BELEGUNG[n - 1]], info[BELEGUNG[n - 1]].start) : 0.5,
    vonRegler(n, r) { if (!info.length || n > 8) return; const p = BELEGUNG[n - 1]; setze(p, Patch.ausRegler(info[p], r)); D.merke(); },
    vonTaster(n, druck) { if (!druck) return; if (n === 1) { an = !an; if (!an) { noteAn = false; note = null; hoehe(); } setAn(); } else if (n <= 4) { osz[n - 2] = !osz[n - 2]; senden(n); } D.merke(); },
    vonSchalter() { hoehe(); }, hoehe,
    spiele(halbton, haelt) { if (haelt) { note = halbton; noteAn = true; hoehe(); } else noteAn = false; setAn(); Werk.neu('regler'); },
    get an() { return an || noteAn; }, get note() { return noteAn ? note : null; },
    led: (n) => n === 1 ? (an || noteAn ? 1 : 0) : n <= 4 ? (osz[n - 2] ? 0.6 : 0) : 0,
    gespeichert: (n) => n === 1 ? an : n <= 4 ? osz[n - 2] : null,
    funktion(id) {
      const m = /^(VR|S|LED)(\d+)$/.exec(id); if (!info.length) return null; const n = m && +m[2];
      if (m && m[1] === 'VR') { const p = BELEGUNG[n - 1]; return { name: info[p].name, wert: text(p, werte[p]), kurz: KURZ[p] + ' ' + text(p, werte[p]) }; }
      if (m && m[1] === 'S') return n === 1 ? { name: 'Ton an oder aus' } : n <= 4 ? { name: `Oszillator ${n - 1} an oder aus` } : null;
      if (m && m[1] === 'LED') return n === 1 ? { name: 'zeigt, ob der Ton läuft' } : n <= 4 ? { name: `zeigt Oszillator ${n - 1}` } : null;
      return { SW18: { name: 'Oktave', wert: ['+1', '0', '-1'][Werk.sw18] }, SW17: { name: 'CV In 1 für Tonhöhe (nur Firmware)', wert: Werk.sw17 ? 'aus' : 'an' }, J_CV_IN_1: { name: 'Tonhöhe, 1 V/Oktave' }, J_GATE_IN1: { name: 'hält den Ton' }, J_CV_OUT_1: { name: 'Driftbewegung' }, 'J10-midi-in': { name: 'Noten spielen' } }[id] || null;
    },
    startwerte() { info.forEach((i, p) => { werte[p] = i.start; }); osz = [true, true, true]; note = null; noteAn = false; an = false; Werk.sw18 = 1; info.forEach((_, p) => senden(p)); hoehe(); setAn(); TonMotor.neustart(); D.reglerAbgleichen(); D.merke(); Werk.neu(); },
    schreibe: (name = 'Ohne Titel') => ({ format: D.FORMAT, version: 1, name, parameter: Object.fromEntries(info.map((i, p) => [i.id, werte[p]])), oszillatoren: [...osz] }),
    lies(t) {
      let d; try { d = typeof t === 'string' ? JSON.parse(t) : t; } catch { throw new Error('Das ist keine gültige JSON-Datei.'); }
      if (!d || d.format !== D.FORMAT) throw new Error('Diese Datei ist kein DRIFT-01-Preset.'); if (d.version !== 1) throw new Error(`Presetversion ${d.version} ist unbekannt.`); if (!d.parameter || typeof d.parameter !== 'object') throw new Error('Im Preset fehlen die Parameter.');
      for (const i of info) { const w = d.parameter[i.id]; if (typeof w !== 'number' || !Number.isFinite(w)) throw new Error(`${i.name} fehlt oder ist keine Zahl.`); if (w < i.min - 1e-3 || w > i.max + 1e-3) throw new Error(`${i.name} = ${w} liegt außerhalb von ${i.min} bis ${i.max}.`); }
      if (d.oszillatoren !== undefined && !(Array.isArray(d.oszillatoren) && d.oszillatoren.length === 3 && d.oszillatoren.every((x) => typeof x === 'boolean'))) throw new Error('Die Angabe der Oszillatoren ist ungültig.');
      return { ...d, name: String(d.name ?? 'Ohne Titel').slice(0, 80) };
    },
    setzeAlle(d) { info.forEach((i, p) => { werte[p] = Math.min(i.max, Math.max(i.min, d.parameter[i.id])); }); osz = d.oszillatoren ? [...d.oszillatoren] : [true, true, true]; info.forEach((_, p) => senden(p)); if (Werk.quelle === 'drift') D.reglerAbgleichen(); Werk.neu(); },
    merke() { clearTimeout(D.z); D.z = setTimeout(() => Speicher.setze('drift-letzter', D.schreibe('Letzter Stand')), 300); },
    // Startet den Ton, falls er noch aus ist. Browser verlangen dafür eine Berührung.
    wecke() { Werk.setQuelle('drift'); if (!TonMotor.laeuft) { TonMotor.setQuelle(2); TonMotor.start(); } },
    // Startseite: Ein früher heruntergedrehter Klang soll nicht stumm bleiben.
    hoerbar() { if (D.geprueft) return; D.geprueft = true; const g = D.wert('grundton'); if (g > 225 || g < 80) D.setze('grundton', 110); if (D.wert('filter') < 500) D.setze('filter', 1400); if (D.wert('lautstaerke') < 0.1) D.setze('lautstaerke', 0.35); if (!osz.some(Boolean)) { osz = [true, true, true]; [2, 3, 4].forEach(senden); } if ([2, 3, 4].every((p) => werte[p] < 0.05)) [2, 3, 4].forEach((p) => setze(p, info[p].start)); },
    klaviatur(versatz = 0) {
      const klav = h('div', { class: 'klaviatur', role: 'group', 'aria-label': 'Klaviatur' }); let erst = false;
      ['A', 'A#', 'H', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A'].forEach((t, i) => { const dunkel = t.includes('#'), ton = i + versatz, b = h('button', { class: dunkel ? 'schwarz' : 'weiss', 'aria-label': t.replace('#', ' Kreuz') + (i === 12 ? ', Oktave höher' : '') }, dunkel ? '' : t); b.style.touchAction = 'none';
        const los = () => { if (versatz) D.hoerbar(); D.wecke(); D.spiele(ton, true); };
        // Touch: Der erste Ton darf erst beim Loslassen starten, deshalb klingt er kurz nach.
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } if (e.pointerType !== 'mouse' && !TonMotor.laeuft) { erst = true; return; } los(); });
        b.addEventListener('pointerup', () => { if (erst) { erst = false; los(); setTimeout(() => D.spiele(ton, false), 700); } else D.spiele(ton, false); }); b.addEventListener('pointercancel', () => { erst = false; D.spiele(ton, false); });
        b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); los(); } }); b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') D.spiele(ton, false); }); klav.append(b); });
      Werk.hoere(() => { if (klav.offsetParent) $$('button', klav).forEach((b, i) => b.classList.toggle('an', D.note === i + versatz)); }); return klav;
    },
    baueStart() {
      const cv = $('.minischirm'), regler = [['#minihell', 'filter', 150, 6000], ['#minidrift', 'drift', 0, 40]]; $('#miniklav').append(D.klaviatur(12));
      const von = (id, r, a, b) => id === 'filter' ? a * (b / a) ** r : a + (b - a) * r, nach = (id, w, a, b) => id === 'filter' ? Math.log(w / a) / Math.log(b / a) : (w - a) / (b - a);
      for (const [s, id, a, b] of regler) $(s).addEventListener('input', (e) => { Werk.setQuelle('drift'); D.setze(id, von(id, +e.target.value, a, b)); });
      const male = () => { if (!cv.offsetParent || !info.length) return; for (const [s, id, a, b] of regler) if (document.activeElement !== $(s)) $(s).value = nach(id, D.wert(id), a, b); }; Werk.hoere(male); TonMotor.hoere((b) => { if (cv.offsetParent && b.t === 'bericht') maleSignal(cv, b.welle, { sr: TonMotor.abtastrate, farbe: '#d9dc32' }); if (cv.offsetParent && b.t === 'zustand' && !b.laeuft) maleSignal(cv, new Float32Array(64), { farbe: '#d9dc32' }); }); setTimeout(() => { if (cv.offsetParent) maleSignal(cv, new Float32Array(64), { farbe: '#d9dc32' }); }, 60);
    },
    baue(ziel) {
      const knoepfe = BELEGUNG.map((p, i) => { const n = i + 1, k = h('div', { class: 'knopf gross', role: 'slider', tabindex: 0, 'aria-valuemin': 0, 'aria-valuemax': 100, html: KNOPF }), w = h('output'); drehbar(k, { lies: () => Werk.vr[n], setze: (r) => Werk.regler(n, r), fertig: () => Werk.reglerFertig(n), start: () => D.startRegler(n) }); return { k, w, n, el: h('div', { class: 'df' }, k, h('b', {}, NAMEN[p][1]), w, h('small', {}, 'VR' + n)) }; });
      const tasten = [1, 2, 3, 4].map((n) => { const l = h('i', { class: 'led' }), b = h('div', { class: 'taste breit', role: 'button', tabindex: 0 }, l, h('span'), h('b', {}, n === 1 ? 'S1 Ton' : `S${n} Osz. ${n - 1}`)); drueckbar(b, n); b.addEventListener('click', () => { if (D.an) D.wecke(); }); return { b, l, n }; });
      const okt = h('div', { class: 'wahl', role: 'group', 'aria-label': 'Oktave, SW18' }, h('b', {}, 'SW18 Oktave'), ...['+1', '0', '-1'].map((t, i) => h('button', { onclick: () => Werk.schalter('SW18', i) }, t)));
      const klav = D.klaviatur();
      const cv = h('canvas', { class: 'schirm', 'aria-hidden': 'true' }), mess = h('p', { class: 'mess' }, 'Halte eine Taste gedrückt. Hier siehst du den Klang.'), liste = h('select', { 'aria-label': 'Gesicherte Presets' }), name = h('input', { id: 'presetname', placeholder: 'Name des Presets', maxlength: 60, 'aria-label': 'Name des Presets' }), datei = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
      const presets = () => Speicher.lies('drift-presets', []); const fuelle = () => { liste.replaceChildren(h('option', { value: '' }, 'Preset öffnen'), ...presets().map((p, i) => h('option', { value: i }, p.name))); };
      const oeffne = (t) => { try { const d = D.lies(t); D.setzeAlle(d); D.merke(); name.value = d.name; Werk.ereignis('presetgeladen'); melde(`Preset „${d.name}“ geöffnet.`); } catch (e) { melde(e.message + ' Dein aktueller Klang bleibt unverändert.', 'fehler'); } };
      liste.addEventListener('change', () => { if (liste.value !== '') oeffne(presets()[liste.value]); liste.value = ''; }); datei.addEventListener('change', async () => { if (datei.files[0]) oeffne(await datei.files[0].text()); datei.value = ''; });
      const sichern = () => { const p = D.schreibe(name.value.trim() || 'Klang ' + new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })), l = presets().filter((x) => x.name !== p.name); l.unshift(p); if (Speicher.setze('drift-presets', l)) { name.value = p.name; fuelle(); Werk.ereignis('preset'); melde(`Preset „${p.name}“ gesichert.`); } else melde('Dieser Browser erlaubt kein Speichern. Sichere das Preset als Datei.', 'fehler'); };
      ziel.append(h('div', { class: 'driftkopf' }, h('h1', {}, 'DRIFT 01'), h('div', { class: 'zeile' }, name, h('button', { class: 'voll', onclick: sichern }, 'Sichern'), liste, h('button', { onclick: () => { D.startwerte(); Werk.ereignis('driftreset'); } }, 'Startwerte'), h('details', { class: 'mehr' }, h('summary', {}, 'Mehr'), h('div', {}, h('button', { onclick: () => sichereDatei('drift01-' + dateiname(name.value || 'preset') + '.json', JSON.stringify(D.schreibe(name.value || 'Ohne Titel'), null, 1)) }, 'Als Datei sichern'), h('button', { onclick: () => datei.click() }, 'Datei öffnen'))), datei)),
        h('div', { class: 'driftplatte' }, h('div', { class: 'dsignal' }, cv, mess), h('div', { class: 'dknoepfe' }, ...knoepfe.map((k) => k.el)), h('div', { class: 'dreihe' }, ...tasten.map((t) => t.b), okt), klav), h('p', { class: 'leise bhilfe' }, 'Drei Oszillatoren, langsame Drift, Tiefpass. Derselbe C++-Kern wie Firmware und Rack-Plugin.')); fuelle();
      Werk.hoere(() => { if (!ziel.offsetParent || !info.length) return; knoepfe.forEach(({ k, w, n }) => { const f = D.funktion('VR' + n); $('.dreh', k).setAttribute('transform', `rotate(${(Werk.vr[n] * 270 - 135).toFixed(1)})`); w.textContent = f.wert; k.setAttribute('aria-label', f.name); k.setAttribute('aria-valuenow', Math.round(Werk.vr[n] * 100)); k.setAttribute('aria-valuetext', f.wert); }); tasten.forEach(({ b, l, n }) => { b.setAttribute('aria-pressed', D.gespeichert(n)); b.classList.toggle('gedrueckt', Werk.gedrueckt.has(n)); l.style.opacity = 0.16 + 0.84 * D.led(n); l.classList.toggle('an', D.led(n) > 0); }); $$('button', okt).forEach((b, i) => b.setAttribute('aria-pressed', Werk.sw18 === i)); });
      TonMotor.hoere((b) => { if (b.t !== 'bericht' || !ziel.offsetParent) return; maleSignal(cv, b.welle, { sr: TonMotor.abtastrate, farbe: '#e9e9e4' }); mess.textContent = !TonMotor.laeuft ? 'Ton ist aus.' : !D.an ? 'Drücke S1 oder eine Taste der Klaviatur.' : `Spitze ${b.spitze.toFixed(2).replace('.', ',')}   Drift ${b.drift.toFixed(2).replace('.', ',')}`; });
    },
  };
  return D;
})();
