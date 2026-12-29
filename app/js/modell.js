'use strict';
/* ------------------------------------------------------------------
 * Patchmodell: Bausteine, Kabel, Prüfung, Speichern, C++-Ausgabe.
 * Kennt weder DOM noch Ton und läuft deshalb auch in den Tests.
 * ------------------------------------------------------------------ */
const P = (id, name, min, max, start, einheit = '', art = 'linear', index = 0, feld = id) => ({ id, name, min, max, start, einheit, art, index, feld });
const TYPEN = {
  oszillator: { nr: 0, name: 'Oszillator', klasse: 'ModulOszillator', aus: 'audio', farbe: 'audio',
    kurz: 'Erzeugt eine Schwingung', text: 'Erzeugt eine sich wiederholende Schwingung. Die Frequenz sagt, wie oft pro Sekunde. Am Eingang Tonhöhe bewegt ein Steuersignal die Frequenz.',
    ein: [{ id: 'tonhoehe', name: 'Tonhöhe', art: 'steuer', offen: '0.f' }],
    werte: [P('frequenz', 'Frequenz', 20, 2000, 110, 'Hz', 'log', 0), P('form', 'Wellenform', 0, 2, 0, '', 'wahl', 1), P('hub', 'Hub', 0, 2, 0.1, 'Okt', 'linear', 2)], wahl: { form: ['Sinus', 'Dreieck', 'Sägezahn'] } },
  lautstaerke: { nr: 1, name: 'Lautstärke', klasse: 'ModulLautstaerke', aus: 'audio', farbe: 'audio',
    kurz: 'Macht leiser oder schaltet', text: 'Multipliziert jedes Sample mit dem Pegel. Pegel 0 ergibt Stille. Der Eingang Steuerung bewegt den Pegel zusätzlich, zum Beispiel mit einer Hüllkurve. Ohne Kabel zählt er als 1.',
    ein: [{ id: 'audio', name: 'Audio', art: 'audio', offen: '0.f' }, { id: 'steuerung', name: 'Steuerung', art: 'steuer', offen: '1.f' }],
    werte: [P('pegel', 'Pegel', 0, 1, 0.2, '', 'linear', 0), P('an', 'Ton', 0, 1, 1, '', 'schalter', 1)] },
  mixer: { nr: 2, name: 'Mixer', klasse: 'ModulMixer', aus: 'audio', farbe: 'audio',
    kurz: 'Addiert drei Signale', text: 'Addiert bis zu drei Audiosignale, jedes mit eigenem Pegel. Zwei Kabel in einem Eingang gibt es hier nicht: Dafür ist der Mixer da.',
    ein: [1, 2, 3].map((n) => ({ id: 'ein' + n, name: 'Ein ' + n, art: 'audio', offen: '0.f' })),
    werte: [1, 2, 3].map((n) => P('pegel' + n, 'Pegel ' + n, 0, 1, 0.4, '', 'linear', n - 1)) },
  filter: { nr: 3, name: 'Tiefpass', klasse: 'ModulFilter', aus: 'audio', farbe: 'audio',
    kurz: 'Dämpft hohe Anteile', text: 'Lässt tiefe Anteile durch und dämpft alles oberhalb der Grenzfrequenz. Resonanz betont den Bereich um die Grenze.',
    ein: [{ id: 'audio', name: 'Audio', art: 'audio', offen: '0.f' }, { id: 'steuerung', name: 'Steuerung', art: 'steuer', offen: '0.f' }],
    werte: [P('grenzfrequenz', 'Grenze', 60, 12000, 1000, 'Hz', 'log', 0), P('resonanz', 'Resonanz', 0, 0.95, 0.2, '', 'linear', 1), P('hub', 'Hub', 0, 5, 2, 'Okt', 'linear', 2)] },
  lfo: { nr: 4, name: 'LFO', klasse: 'ModulLfo', aus: 'steuer', farbe: 'steuer',
    kurz: 'Bewegt Werte langsam', text: 'Eine langsame Schwingung, die du nicht hörst, sondern zum Bewegen benutzt. Ausgang zwischen minus Tiefe und plus Tiefe.',
    ein: [], werte: [P('tempo', 'Tempo', 0.02, 20, 0.5, 'Hz', 'log', 0), P('tiefe', 'Tiefe', 0, 1, 0.5, '', 'linear', 1)] },
  huellkurve: { nr: 5, name: 'Hüllkurve', klasse: 'ModulHuellkurve', aus: 'steuer', farbe: 'steuer',
    kurz: 'Formt den Verlauf eines Tons', text: 'Wird das Gate hoch, steigt der Wert auf 1 (Attack), fällt auf Sustain (Decay) und bleibt dort. Wird das Gate niedrig, klingt er aus (Release).',
    ein: [{ id: 'gate', name: 'Gate', art: 'gate', offen: '0.f' }],
    werte: [P('attack', 'Attack', 0.002, 4, 0.05, 's', 'log', 0), P('decay', 'Decay', 0.01, 4, 0.3, 's', 'log', 1), P('sustain', 'Sustain', 0, 1, 0.6, '', 'linear', 2), P('release', 'Release', 0.01, 8, 0.8, 's', 'log', 3)] },
  taster: { nr: 6, name: 'Taster', klasse: 'ModulTaster', aus: 'gate', farbe: 'gate',
    kurz: 'Holt S1 bis S16 in den Patch', text: 'Gibt 1 aus, solange du drückst. Mit Rasten merkt er sich den Zustand und wechselt bei jedem Druck.',
    ein: [], werte: [P('nummer', 'Taster', 1, 16, 1, '', 'nummer', -1), P('rastend', 'Rasten', 0, 1, 0, '', 'schalter', -1)] },
  led: { nr: 7, name: 'LED', klasse: 'ModulLed', aus: null, farbe: 'gate',
    kurz: 'Zeigt einen Wert als Licht', text: 'Zeigt den Wert am Eingang als Helligkeit einer Leuchtdiode auf dem Board.',
    ein: [{ id: 'wert', name: 'Wert', art: 'steuer', offen: '0.f' }], werte: [P('nummer', 'LED', 1, 16, 1, '', 'nummer', -1)] },
  ausgang: { nr: 8, name: 'Audioausgang', klasse: 'ModulAusgang', aus: null, farbe: 'audio',
    kurz: 'Führt zum Lautsprecher', text: 'Letzte Station. Begrenzt weich, damit nichts lauter als 1 wird, und schickt das Signal zu deinen Lautsprechern.',
    ein: [{ id: 'audio', name: 'Audio', art: 'audio', offen: '0.f' }], werte: [] },
};
const ARTEN = { audio: 'Audio', steuer: 'Steuersignal', gate: 'Gate' };

const Patch = {
  FORMAT: 'jarkaz-patch', VERSION: 1, MAX: 48,
  leer(name = 'Ohne Titel') { return { format: Patch.FORMAT, version: Patch.VERSION, name, bausteine: [], kabel: [] }; },
  kopie(p) { return JSON.parse(JSON.stringify(p)); },
  finde(p, id) { return p.bausteine.find((b) => b.id === id); },
  info(typ, wert) { return TYPEN[typ].werte.find((w) => w.id === wert); },
  ausRegler(i, r) { r = Math.min(1, Math.max(0, r)); return i.art === 'log' ? i.min * 2 ** (r * Math.log2(i.max / i.min)) : i.min + r * (i.max - i.min); },
  zuRegler(i, w) { w = Math.min(i.max, Math.max(i.min, w)); return i.art === 'log' ? Math.log2(w / i.min) / Math.log2(i.max / i.min) : (w - i.min) / (i.max - i.min); },
  zeige(i, w, typ) {
    if (i.art === 'wahl') return TYPEN[typ].wahl[i.id][Math.round(w)];
    if (i.art === 'schalter') return w ? 'an' : 'aus';
    if (i.art === 'nummer') return (typ === 'led' ? 'D' : 'S') + w;
    const a = Math.abs(w), z = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    return w.toFixed(z).replace('.', ',') + (i.einheit ? ' ' + i.einheit : '');
  },
  neu(p, typ, x = 40, y = 40, werte = {}) {
    if (!TYPEN[typ]) throw new Error('Unbekannter Baustein: ' + typ);
    if (p.bausteine.length >= Patch.MAX) throw new Error(`Mehr als ${Patch.MAX} Bausteine passen nicht in einen Patch.`);
    let n = 1; while (Patch.finde(p, typ + n)) n++;
    const b = { id: typ + n, typ, x, y, werte: {}, vr: {} };
    for (const w of TYPEN[typ].werte) b.werte[w.id] = werte[w.id] ?? w.start;
    if (typ === 'lautstaerke') { b.taster = 0; b.led = 0; }
    p.bausteine.push(b); return b;
  },
  entferne(p, id) { p.bausteine = p.bausteine.filter((b) => b.id !== id); p.kabel = p.kabel.filter((k) => k.von !== id && k.nach !== id); },
  // Führt vom Baustein `start` ein Weg vorwärts zu `ziel`?
  erreicht(p, start, ziel) {
    const offen = [start], da = new Set();
    while (offen.length) { const a = offen.pop(); if (a === ziel) return true; if (da.has(a)) continue; da.add(a); for (const k of p.kabel) if (k.von === a) offen.push(k.nach); }
    return false;
  },
  // Gibt null zurück, wenn das Kabel erlaubt ist, sonst den Grund.
  warumNicht(p, von, nach, ein) {
    const a = Patch.finde(p, von), b = Patch.finde(p, nach); if (!a || !b) return 'Dieser Baustein existiert nicht mehr.';
    const A = TYPEN[a.typ], e = TYPEN[b.typ].ein.find((x) => x.id === ein);
    if (!A.aus) return `${A.name} hat keinen Ausgang.`; if (!e) return `${TYPEN[b.typ].name} hat keinen Eingang mit diesem Namen.`;
    if (von === nach) return 'Ein Baustein darf nicht mit sich selbst verbunden werden. Das Signal würde sich unkontrolliert aufschaukeln.';
    const passt = A.aus === e.art || (A.aus === 'gate' && e.art === 'steuer');
    if (!passt) {
      if (A.aus === 'audio') return `Audio passt nicht in den Eingang ${e.name}. Er erwartet ein ${ARTEN[e.art]}, das Werte bewegt. Nimm dafür einen LFO, eine Hüllkurve oder einen Taster.`;
      if (e.art === 'audio') return `Ein ${ARTEN[A.aus]} ist kein hörbarer Klang. In den Eingang ${e.name} gehört Audio, zum Beispiel von einem Oszillator.`;
      return `Der Eingang ${e.name} braucht ein klares An oder Aus. Nimm dafür einen Taster.`;
    }
    const belegt = p.kabel.find((k) => k.nach === nach && k.ein === ein);
    if (belegt) return belegt.von === von ? 'Diese Verbindung gibt es schon.' : `Der Eingang ${e.name} ist schon belegt. Entferne das alte Kabel oder mische beide Signale mit einem Mixer.`;
    if (Patch.erreicht(p, nach, von)) return 'Das ergäbe eine Schleife: Das Signal käme zu seinem eigenen Ursprung zurück und könnte sich aufschaukeln. Der Editor lässt deshalb keine Schleifen zu.';
    return null;
  },
  verbinde(p, von, nach, ein) { const f = Patch.warumNicht(p, von, nach, ein); if (f) throw new Error(f); p.kabel.push({ von, nach, ein }); },
  trenne(p, nach, ein) { p.kabel = p.kabel.filter((k) => !(k.nach === nach && k.ein === ein)); },
  // Reihenfolge, in der gerechnet wird: jeder nach seinen Quellen.
  reihenfolge(p) {
    const fertig = [], da = new Set(), dran = new Set();
    const besuche = (b) => { if (da.has(b.id)) return; if (dran.has(b.id)) throw new Error('Der Patch enthält eine Schleife.'); dran.add(b.id); for (const k of p.kabel) if (k.nach === b.id) besuche(Patch.finde(p, k.von)); da.add(b.id); fertig.push(b); };
    p.bausteine.forEach(besuche); return fertig;
  },
  // Übersetzung für den Patchmotor
  fuerMotor(p, tasterZustand = () => 0) {
    const liste = Patch.reihenfolge(p), nr = new Map(liste.map((b, i) => [b.id, i]));
    const knoten = liste.map((b) => { const T = TYPEN[b.typ], werte = []; for (const w of T.werte) if (w.index >= 0) werte[w.index] = b.werte[w.id]; if (b.typ === 'taster') werte[0] = tasterZustand(b); return { typ: T.nr, werte }; });
    const kabel = p.kabel.map((k) => [nr.get(k.nach), TYPEN[Patch.finde(p, k.nach).typ].ein.findIndex((e) => e.id === k.ein), nr.get(k.von)]);
    return { knoten, kabel, nr };
  },
  // Liest JSON und prüft alles. Wirft einen verständlichen Fehler, statt etwas Halbes zu laden.
  lies(text) {
    let d; try { d = typeof text === 'string' ? JSON.parse(text) : Patch.kopie(text); } catch { throw new Error('Das ist keine gültige JSON-Datei. Vielleicht ist sie unvollständig oder ein anderes Dateiformat.'); }
    if (!d || typeof d !== 'object' || d.format !== Patch.FORMAT) throw new Error('Diese Datei ist kein JARKAZ-Patch. Es fehlt das Kennzeichen "format": "jarkaz-patch".');
    if (!Number.isInteger(d.version) || d.version < 1) throw new Error('Die Versionsnummer fehlt oder ist ungültig.');
    if (d.version > Patch.VERSION) throw new Error(`Der Patch hat Version ${d.version}, dieses Programm kennt nur bis Version ${Patch.VERSION}. Nutze die neuere Ausgabe von JARKAZ LAB.`);
    if (!Array.isArray(d.bausteine) || !Array.isArray(d.kabel)) throw new Error('Die Liste der Bausteine oder Kabel fehlt.');
    const p = Patch.leer(String(d.name ?? 'Ohne Titel').slice(0, 80)); if (d.bausteine.length > Patch.MAX) throw new Error(`Der Patch hat mehr als ${Patch.MAX} Bausteine.`);
    const zahl = (v, i, wo) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${wo}: ${i.name} ist keine Zahl.`); if (v < i.min || v > i.max) throw new Error(`${wo}: ${i.name} = ${v} liegt außerhalb von ${i.min} bis ${i.max}.`); return ['wahl', 'schalter', 'nummer'].includes(i.art) ? Math.round(v) : v; };
    const nummer = (v, max, wo) => { if (v === undefined || v === null) return 0; if (!Number.isInteger(v) || v < 0 || v > max) throw new Error(`${wo}: ungültige Zuordnung ${v}.`); return v; };
    for (const b of d.bausteine) {
      const T = b && Object.hasOwn(TYPEN, b.typ) ? TYPEN[b.typ] : null; if (!T) throw new Error(`Unbekannter Baustein: ${b && b.typ}`);
      if (typeof b.id !== 'string' || !/^[a-z][a-z0-9]{0,30}$/.test(b.id)) throw new Error(`Ungültiger Name für ${T.name}: ${b.id}`);
      if (Patch.finde(p, b.id)) throw new Error(`Der Name ${b.id} kommt doppelt vor.`);
      const n = { id: b.id, typ: b.typ, x: Number.isFinite(b.x) ? Math.max(0, Math.min(4000, b.x)) : 40, y: Number.isFinite(b.y) ? Math.max(0, Math.min(4000, b.y)) : 40, werte: {}, vr: {} };
      for (const i of T.werte) { n.werte[i.id] = zahl(b.werte?.[i.id] ?? i.start, i, b.id); const v = nummer(b.vr?.[i.id], 8, b.id); if (v && ['linear', 'log'].includes(i.art)) n.vr[i.id] = v; }
      if (b.typ === 'lautstaerke') { n.taster = nummer(b.taster, 16, b.id); n.led = nummer(b.led, 16, b.id); }
      p.bausteine.push(n);
    }
    d.kabel.forEach((k, i) => { try { Patch.verbinde(p, k.von, k.nach, k.ein); } catch (e) { throw new Error(`Kabel ${i + 1} (${k && k.von} nach ${k && k.nach}): ${e.message}`); } });
    return p;
  },
  schreibe(p) { return JSON.stringify(p, (k, v) => k === 'zustand' ? undefined : v, 1); },
  // Erklärt, warum es still ist. null, wenn der Weg vollständig ist.
  stille(p) {
    const aus = p.bausteine.filter((b) => b.typ === 'ausgang'); if (!p.bausteine.length) return 'Die Fläche ist leer. Ein leerer Patch hat nichts, das klingen könnte.';
    if (!aus.length) return 'Es fehlt ein Audioausgang. Ohne ihn erreicht kein Signal deine Lautsprecher.';
    const quelle = (id, da = new Set()) => {
      if (da.has(id)) return 'x'; da.add(id); const b = Patch.finde(p, id), T = TYPEN[b.typ]; if (b.typ === 'oszillator') return null; let grund = null, ok = false;
      for (const e of T.ein.filter((x) => x.art === 'audio')) { const k = p.kabel.find((q) => q.nach === id && q.ein === e.id); if (!k) { grund ??= `Am Eingang ${e.name} von ${Patch.titel(p, id)} steckt kein Kabel. Er liest deshalb in jedem Moment die Zahl 0, und 0 mal Pegel bleibt 0: Stille.`; continue; } const g = quelle(k.von, da); if (g === null) ok = true; else grund = g; }
      if (!ok) return grund;
      if (b.typ === 'lautstaerke') { if (!b.werte.an) return `${Patch.titel(p, id)} ist ausgeschaltet${b.taster ? '. Drücke S' + b.taster : ''}.`; if (b.werte.pegel < 0.001) return `Der Pegel von ${Patch.titel(p, id)} steht auf 0.`; const k = p.kabel.find((q) => q.nach === id && q.ein === 'steuerung'); if (k && Patch.finde(p, k.von).typ === 'huellkurve') { const t = p.kabel.find((q) => q.nach === k.von); if (!t) return 'Die Hüllkurve bekommt kein Gate und bleibt deshalb auf 0.'; } }
      return null;
    };
    let g = null; for (const a of aus) { g = quelle(a.id); if (g === null) return null; } return g;
  },
  titel(p, id) { const b = Patch.finde(p, id); if (!b) return id; const n = p.bausteine.filter((x) => x.typ === b.typ).length; return TYPEN[b.typ].name + (n > 1 ? ' ' + id.replace(/^\D+/, '') : ''); },

  // Lesbarer C++-Code. Zeilen merken sich ihren Baustein, damit die Oberfläche sie hervorheben kann.
  alsCpp(p) {
    const z = [], s = (text, id = null) => z.push({ text, id }), liste = Patch.reihenfolge(p);
    const f = (v) => { let t = String(Math.fround(v) === v ? v : +v.toPrecision(7)); if (!/[.e]/.test(t)) t += '.f'; else t += 'f'; return t; };
    const eing = (b, e) => { const k = p.kabel.find((q) => q.nach === b.id && q.ein === e.id); return k ? k.von + '_aus' : e.offen; };
    const wert = (b, i) => i.art === 'wahl' ? 'jarkaz::' + ['SINUS', 'DREIECK', 'SAEGEZAHN'][b.werte[i.id]] : i.art === 'schalter' ? (b.werte[i.id] ? 'true' : 'false') : f(b.werte[i.id]);
    s('// ' + p.name.replace(/[^\w äöüÄÖÜß.,-]/g, '') + ', geschrieben vom JARKAZ-Patch-Editor'); s('#pragma once'); s('#include <jarkaz/module.hpp>'); s(''); s('class MeinPatch {'); s('  public:'); s('    void Init(float abtastrate) {');
    for (const b of liste) {
      for (const i of TYPEN[b.typ].werte) if (i.index >= 0) s(`        ${b.id}.${i.feld} = ${wert(b, i)};`, b.id);
      if (b.typ === 'taster') s(`        ${b.id}.rastend = ${b.werte.rastend ? 'true' : 'false'};`, b.id);
      s(`        ${b.id}.Init(abtastrate);`, b.id);
    }
    s('    }'); s(''); s('    // Berechnet genau ein Sample. Läuft 48000-mal pro Sekunde.'); s('    float Process() {'); let summe = [];
    for (const b of liste) {
      const T = TYPEN[b.typ], a = T.ein.map((e) => eing(b, e)).join(', ');
      if (b.typ === 'led') s(`        ${b.id}.Process(${a});`, b.id); else { s(`        const float ${b.id}_aus = ${b.id}.Process(${a});`, b.id); if (b.typ === 'ausgang') summe.push(b.id + '_aus'); }
    }
    s(`        return ${summe.length ? (summe.length > 1 ? `jarkaz::begrenze(${summe.join(' + ')}, -1.f, 1.f)` : summe[0]) : '0.f'};`); s('    }'); s('');
    s('    // nr 1 bis 8, stellung 0 bis 1'); s('    void Regler(int nr, float stellung) {'); let n = 0;
    for (const b of liste) for (const i of TYPEN[b.typ].werte) if (b.vr[i.id]) { n++; s(`        if (nr == ${b.vr[i.id]}) ${b.id}.${i.feld} = jarkaz::regler${i.art === 'log' ? 'Log' : 'Linear'}(stellung, ${f(i.min)}, ${f(i.max)});`, b.id); }
    if (!n) s('        (void)nr; (void)stellung;'); s('    }'); s(''); s('    void Taster(int nr, bool gedrueckt) {'); n = 0;
    for (const b of liste) { if (b.typ === 'taster') { n++; s(`        if (nr == ${b.werte.nummer}) ${b.id}.Druck(gedrueckt);`, b.id); } if (b.typ === 'lautstaerke' && b.taster) { n++; s(`        if (nr == ${b.taster} && gedrueckt) ${b.id}.an = !${b.id}.an;`, b.id); } }
    if (!n) s('        (void)nr; (void)gedrueckt;'); s('    }'); s(''); s('    float Led(int nr) const {'); n = 0;
    for (const b of liste) { if (b.typ === 'led') { n++; s(`        if (nr == ${b.werte.nummer}) return ${b.id}.Helligkeit();`, b.id); } if (b.typ === 'lautstaerke' && b.led) { n++; s(`        if (nr == ${b.led}) return ${b.id}.an ? 1.f : 0.f;`, b.id); } }
    if (!n) s('        (void)nr;'); s('        return 0.f;'); s('    }'); s(''); s('  private:');
    for (const b of liste) s(`    jarkaz::${TYPEN[b.typ].klasse} ${b.id};`, b.id);
    s('};'); return z;
  },
};
if (typeof module !== 'undefined') module.exports = { Patch, TYPEN, ARTEN };
