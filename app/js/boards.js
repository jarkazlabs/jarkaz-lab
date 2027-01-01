'use strict';
/* Die drei Seed3 Dev Kits und was an ihnen bedienbar ist.
 * Ein Patch merkt sich nur Nummern. Dieselbe Nummer heißt auf jedem Board anders, deshalb laufen Patches auf allen dreien.
 *   Regler: 1 bis 8 Drehregler, 9 Expression-Pedal, 11 bis 14 CV-Eingänge
 *   Taster: 1 bis 16 Taster und Fußschalter, 17 und 18 Gate-Eingänge, 21 bis 24 Stellungen der Kippschalter
 *   LEDs:   1 bis 16. Auf Pedal und Eurorack ist 1 die einzelne LED, 2 bis 4 sind Rot, Grün, Blau der RGB-LED
 * Kennt kein DOM, läuft auch in den Tests. */
const BOARDS = (() => {
  const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1)), vr = (n) => reihe(n, (i) => ({ nr: i, id: 'VR' + i, name: 'VR' + i, art: 'regler' }));
  const cv = (n) => reihe(n, (i) => ({ nr: 10 + i, id: 'J_CV_IN_' + i, name: 'CV In ' + i, art: 'cv' })), gate = (id) => reihe(2, (i) => ({ nr: 16 + i, id: id + i, name: 'Gate In ' + i, art: 'gate' }));
  const t = (nr, id, art = 'taster') => ({ nr, id, name: id, art }), k = (nr, id, bei, lage) => ({ nr, id, bei, name: `${id} ${lage}`, art: 'kipp' });
  const lichter = (mono, rgb) => [{ nr: 1, id: mono, name: mono }, ...['Rot', 'Grün', 'Blau'].map((f, i) => ({ nr: 2 + i, id: rgb, name: `${rgb} ${f}` }))];
  return {
    desktop: { name: 'Desktop', voll: 'Seed3 Desktop Dev Kit', bell: 'Desktop_Dev_Kit', code: 1, masse: [1536, 860], fuer: 'Synths, Sampler und Effekte am Tisch. Viele Taster, Kopfhörer, CV.',
      regler: [...vr(8), ...cv(2)], taster: [...reihe(16, (i) => t(i, 'S' + i)), ...gate('J_GATE_IN'), k(21, 'SW18', 0, 'oben'), k(22, 'SW18', 2, 'unten'), k(23, 'SW17', 0, 'oben')],
      leds: reihe(16, (i) => ({ nr: i, id: 'LED' + i, name: 'D' + i })), cvout: [1, 2], kipp: [{ id: 'SW18', lage: ['oben', 'Mitte', 'unten'], ruhe: 1 }, { id: 'SW17', lage: ['oben', 'unten'], ruhe: 0 }] },
    pedal: { name: 'Pedal', voll: 'Seed3 Pedal Dev Kit', bell: 'Pedal_Dev_Kit', code: 2, masse: [1536, 990], fuer: 'Effektgeräte am Boden. Sechs Regler, zwei Fußschalter, Expression-Pedal.',
      regler: [...vr(6), { nr: 9, id: 'J6-expression', name: 'Expression', art: 'exp' }], taster: [t(1, 'FSW_1', 'fuss'), t(2, 'FSW_2', 'fuss'), t(3, 'SW4'), t(4, 'SW5'), k(21, 'SW1', 0, 'links'), k(22, 'SW1', 2, 'rechts'), k(23, 'SW2', 1, 'rechts'), k(24, 'SW3', 1, 'rechts')],
      leds: lichter('LED1', 'LED2'), cvout: [], kipp: [{ id: 'SW1', lage: ['links', 'Mitte', 'rechts'], ruhe: 1 }, { id: 'SW2', lage: ['links', 'rechts'], ruhe: 0 }, { id: 'SW3', lage: ['links', 'rechts'], ruhe: 0 }] },
    eurorack: { name: 'Eurorack', voll: 'Seed3 Eurorack Dev Kit', bell: 'Eurorack_Dev_Kit', code: 3, masse: [1536, 1000], fuer: 'Module für das Rack. Vier CV-Eingänge, zwei Gates, zwei CV-Ausgänge.',
      regler: [...vr(8), ...cv(4)], taster: [t(1, 'SW1'), t(2, 'SW2'), ...gate('J_GATE_IN_'), k(21, 'SW3', 0, 'links'), k(22, 'SW3', 2, 'rechts'), k(23, 'SW4', 1, 'rechts')],
      leds: lichter('LED2', 'LED1'), cvout: [1, 2], kipp: [{ id: 'SW3', lage: ['links', 'Mitte', 'rechts'], ruhe: 1 }, { id: 'SW4', lage: ['links', 'rechts'], ruhe: 0 }] },
  };
})();
const Boards = {
  jetzt: 'desktop', hoerer: new Set(), get d() { return BOARDS[Boards.jetzt]; }, hoere(f) { Boards.hoerer.add(f); },
  setze(b) { if (!Object.hasOwn(BOARDS, b) || b === Boards.jetzt) return false; Boards.jetzt = b; for (const f of Boards.hoerer) f(b); return true; },
  // art: regler, taster, leds oder cvout
  liste: (art) => art === 'cvout' ? Boards.d.cvout.map((nr) => ({ nr, id: 'J_CV_OUT_' + nr, name: 'CV Out ' + nr, art: 'cvout' })) : Boards.d[art],
  teil: (art, nr) => Boards.liste(art).find((x) => x.nr === nr) || null,
  hat: (art, nr) => !nr || !!Boards.teil(art, nr),
  // Name auf dem gewählten Board. Fehlt das Teil dort, hilft der Name vom Desktop.
  name(art, nr) { const e = Boards.teil(art, nr); if (e) return e.name; for (const b of Object.values(BOARDS)) { const x = (art === 'cvout' ? [] : b[art]).find((y) => y.nr === nr); if (x) return x.name; } return (art === 'regler' ? 'VR' : art === 'taster' ? 'S' : art === 'cvout' ? 'CV Out ' : 'D') + nr; },
  // Schlüssel wie VR3, S1, LED2 oder CVOUT1 zu einem Teil der Zeichnung
  schluessel: (id) => [...Boards.d.regler.map((x) => [x, 'VR']), ...Boards.d.taster.map((x) => [x, 'S']), ...Boards.d.leds.map((x) => [x, 'LED']), ...Boards.liste('cvout').map((x) => [x, 'CVOUT'])].filter(([x]) => x.id === id).map(([x, v]) => v + x.nr),
};
if (typeof module !== 'undefined') module.exports = { BOARDS, Boards };
