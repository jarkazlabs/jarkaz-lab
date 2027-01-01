'use strict';
/* ------------------------------------------------------------------
 * Patchmodell: Bausteine, Kabel, Prüfung, Speichern, C++-Ausgabe.
 * Kennt weder DOM noch Ton und läuft deshalb auch in den Tests.
 * ------------------------------------------------------------------ */
if (typeof require !== 'undefined' && typeof BOARDS === 'undefined') Object.assign(globalThis, require('./boards.js'));
const P = (id, name, min, max, start, einheit = '', art = 'linear', index = 0, feld = id) => ({ id, name, min, max, start, einheit, art, index, feld });
const TYPEN = {
  oszillator: { nr: 0, name: 'Oszillator', bell: (b) => ['Sine', 'Triangle', 'Sawtooth'][b.werte.form], klasse: 'ModulOszillator', aus: 'audio', farbe: 'audio',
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
  filter: { nr: 3, name: 'Tiefpass', bell: 'Low-Pass', klasse: 'ModulFilter', aus: 'audio', farbe: 'audio',
    kurz: 'Dämpft hohe Anteile', text: 'Lässt tiefe Anteile durch und dämpft alles oberhalb der Grenzfrequenz. Resonanz betont den Bereich um die Grenze.',
    ein: [{ id: 'audio', name: 'Audio', art: 'audio', offen: '0.f' }, { id: 'steuerung', name: 'Steuerung', art: 'steuer', offen: '0.f' }],
    werte: [P('grenzfrequenz', 'Grenze', 60, 12000, 1000, 'Hz', 'log', 0), P('resonanz', 'Resonanz', 0, 0.95, 0.2, '', 'linear', 1), P('hub', 'Hub', 0, 5, 2, 'Okt', 'linear', 2)] },
  lfo: { nr: 4, name: 'LFO', klasse: 'ModulLfo', aus: 'steuer', farbe: 'steuer',
    kurz: 'Bewegt Werte langsam', text: 'Eine langsame Schwingung, die du nicht hörst, sondern zum Bewegen benutzt. Ausgang zwischen minus Tiefe und plus Tiefe.',
    ein: [], werte: [P('tempo', 'Tempo', 0.02, 20, 0.5, 'Hz', 'log', 0), P('tiefe', 'Tiefe', 0, 1, 0.5, '', 'linear', 1)] },
  huellkurve: { nr: 5, name: 'Hüllkurve', bell: 'ADSR', ausName: 'Out', mehr: [{ id: 'aktiv', name: 'Active', art: 'gate', nr: 1, code: 'Aktiv()' }], klasse: 'ModulHuellkurve', aus: 'steuer', farbe: 'steuer',
    kurz: 'Formt den Verlauf eines Tons', text: 'Wird das Gate hoch, steigt der Wert auf 1 (Attack), fällt auf Sustain (Decay) und bleibt dort. Wird das Gate niedrig, klingt er aus (Release).',
    ein: [{ id: 'gate', name: 'Gate', art: 'gate', offen: '0.f' }],
    werte: [P('attack', 'Attack', 0.002, 4, 0.05, 's', 'log', 0), P('decay', 'Decay', 0.01, 4, 0.3, 's', 'log', 1), P('sustain', 'Sustain', 0, 1, 0.6, '', 'linear', 2), P('release', 'Release', 0.01, 8, 0.8, 's', 'log', 3)] },
  taster: { nr: 6, name: 'Taster', bell: 'Button (HW)', ausName: 'State', mehr: [{ id: 'steigend', name: 'Rising', art: 'gate', nr: 1, code: 'Steigend()' }, { id: 'fallend', name: 'Falling', art: 'gate', nr: 2, code: 'Fallend()' }, { id: 'gehalten', name: 'Time Held', art: 'wert', nr: 3, code: 'Gehalten()' }], klasse: 'ModulTaster', aus: 'gate', farbe: 'gate',
    kurz: 'Holt S1 bis S16 in den Patch', text: 'State gibt 1 aus, solange du drückst. Mit Rasten merkt er sich den Zustand und wechselt bei jedem Druck. Rising und Falling geben einen kurzen Impuls beim Wechsel, Time Held die Dauer in Sekunden.',
    ein: [], werte: [P('nummer', 'Pin', 0, 24, 1, '', 'nummer', -1), P('rastend', 'Rasten', 0, 1, 0, '', 'schalter', -1)] },
  led: { nr: 7, name: 'LED', bell: 'LED (HW)', klasse: 'ModulLed', aus: null, farbe: 'gate',
    kurz: 'Zeigt einen Wert als Licht', text: 'Zeigt den Wert am Eingang als Helligkeit einer Leuchtdiode auf dem Board.',
    ein: [{ id: 'wert', name: 'Wert', art: 'steuer', offen: '0.f' }], werte: [P('nummer', 'Pin', 0, 16, 1, '', 'nummer', -1)] },
  ausgang: { nr: 8, name: 'Audioausgang', bell: 'Audio Out', klasse: 'ModulAusgang', aus: null, farbe: 'audio',
    kurz: 'Führt zum Lautsprecher', text: 'Letzte Station. Begrenzt weich, damit nichts lauter als 1 wird, und schickt das Signal zu deinen Lautsprechern. Kanal 1 ist links, Kanal 2 rechts. Steckt nur Kanal 1, hörst du ihn auf beiden Seiten.',
    ein: [{ id: 'audio', name: 'Kanal 1', art: 'audio', offen: '0.f' }, { id: 'audio2', name: 'Kanal 2', art: 'audio', offen: null }], werte: [] },
  knob: { nr: 9, name: 'Drehregler', bell: 'Knob (HW)', klasse: 'ModulKnob', aus: 'wert', farbe: 'grau', ausName: 'Wert',
    kurz: 'Holt einen Regler VR1 bis VR8 in den Patch', text: 'Übersetzt die Stellung eines echten Drehreglers in eine Zahl. Links herum ergibt Min, rechts herum Max. Curve bestimmt, wo du mehr Feingefühl hast. Ziehe ein Kabel in den Wert, den er bewegen soll.',
    ein: [], werte: [P('min', 'Min', -20000, 20000, 0, '', 'zahl', 0), P('max', 'Max', -20000, 20000, 1, '', 'zahl', 1), P('curve', 'Curve', -1, 1, 0, '', 'linear', 2), P('stellung', 'Stellung', 0, 1, 0.5, '', 'dreh', 3), P('pin', 'Pin', 0, 14, 0, '', 'nummer', -1)] },
  zahl: { nr: 10, name: 'Zahl', bell: 'Number', klasse: 'ModulZahl', aus: 'wert', farbe: 'grau', ausName: 'Wert',
    kurz: 'Eine feste Zahl', text: 'Gibt immer dieselbe Zahl aus. Praktisch, wenn mehrere Bausteine denselben Wert brauchen.', ein: [], werte: [P('wert', 'Wert', -20000, 20000, 0, '', 'zahl', 0)] },
  skala: { nr: 11, name: 'Umrechner', bell: 'Scale', klasse: 'ModulSkala', aus: 'wert', farbe: 'grau', ausName: 'Wert',
    kurz: 'Macht aus einer Bewegung einen Wertebereich', text: 'Rechnet ein Steuersignal in einen Bereich von Min bis Max um. So kann ein LFO direkt eine Frequenz oder Resonanz bewegen.',
    ein: [{ id: 'steuerung', name: 'Eingang', art: 'steuer', offen: '0.f' }], werte: [P('min', 'Min', -20000, 20000, 0, '', 'zahl', 0), P('max', 'Max', -20000, 20000, 1, '', 'zahl', 1), P('curve', 'Curve', -1, 1, 0, '', 'linear', 2), P('bereich', 'Eingang', 0, 1, 1, '', 'wahl', 3)], wahl: { bereich: ['0 bis 1', '-1 bis 1'] } },
  multiply: { nr: 12, name: 'Multiplizieren', bell: 'Multiply (Audio)', klasse: 'ModulMultiply', aus: 'audio', farbe: 'audio',
    kurz: 'Klang mal Verlauf', text: 'Nimmt zwei Signale mal. Klang mal Hüllkurve ergibt einen Ton mit Anfang und Ende. Klang mal Klang ergibt metallische Ringmodulation.',
    ein: [{ id: 'a', name: 'A', art: 'audio', offen: '0.f' }, { id: 'b', name: 'B', art: 'alles', offen: '1.f' }], werte: [] },
  ladder: { nr: 13, name: 'Leiterfilter', bell: 'Ladder Filter', klasse: 'ModulLadder', aus: 'audio', farbe: 'audio',
    kurz: 'Kräftiges Filter mit wählbarer Steilheit', text: 'Vier Filterstufen hintereinander. Mode wählt, was durchkommt, Slope wie steil abgeschnitten wird. Mit viel Resonance pfeift es an der Grenze.',
    ein: [{ id: 'audio', name: 'Input', art: 'audio', offen: '0.f' }], werte: [P('grenzfrequenz', 'Frequenz', 20, 16000, 1000, 'Hz', 'log', 0), P('resonanz', 'Resonance', 0, 1, 0.2, '', 'linear', 1), P('modus', 'Mode', 0, 2, 0, '', 'wahl', 2), P('steilheit', 'Slope', 0, 1, 1, '', 'wahl', 3)], wahl: { modus: ['Low-Pass', 'Band-Pass', 'High-Pass'], steilheit: ['12dB/octave', '24dB/octave'] } },
  rauschen: { nr: 14, name: 'Rauschen', bell: 'Noise', klasse: 'ModulRauschen', aus: 'audio', farbe: 'audio',
    kurz: 'Alle Töne zugleich', text: 'Zufallszahlen als Klang. Mit Filter und Hüllkurve werden daraus Wind, Wellen oder ein Becken.', ein: [], werte: [] },
  metronom: { nr: 15, name: 'Metronom', bell: 'Metronome', klasse: 'ModulMetronom', aus: 'gate', farbe: 'gate', ausName: 'Takt',
    kurz: 'Gibt regelmäßig ein Gate', text: 'Schaltet im Takt an und aus. In eine Hüllkurve gesteckt, spielt der Patch von allein.', ein: [], werte: [P('tempo', 'Tempo', 20, 600, 120, 'BPM', 'log', 0)] },
  cvout: { nr: 7, name: 'CV-Ausgang', bell: 'CV Out', klasse: 'ModulLed', aus: null, farbe: 'steuer',
    kurz: 'Gibt eine Steuerspannung aus', text: 'Macht aus einem Wert zwischen 0 und 1 eine Spannung zwischen 0 und 5 Volt. Damit bewegt dein Patch andere Module. Das Pedal hat keine CV-Ausgänge.',
    ein: [{ id: 'wert', name: 'Wert', art: 'steuer', offen: '0.f' }], werte: [P('nummer', 'Pin', 0, 2, 1, '', 'nummer', -1)] },
  eingang: { nr: 16, speicher: 0, name: 'Audioeingang', bell: 'Audio In', klasse: 'ModulEingang', aus: 'audio', farbe: 'audio', ausName: 'Kanal 1', mehr: [{ id: 'rechts', name: 'Kanal 2', art: 'audio', nr: 1, code: 'Rechts()' }],
    kurz: 'Holt Klang von außen in den Patch', text: 'Hier kommt ein fertiger Klang herein: ein Testklang, eine eigene Audiodatei oder dein Instrument über Mikrofon oder Interface. Auf dem Board sind es die beiden Eingangsbuchsen. Kanal 1 ist links, Kanal 2 rechts.',
    ein: [], werte: [P('quelle', 'Quelle', 0, 4, 0, '', 'wahl', -1), P('pegel', 'Pegel', 0, 2, 1, '', 'linear', 0)], wahl: { quelle: ['Gezupft', 'Fläche', 'Schlagzeug', 'Datei', 'Mikrofon'] } },
  delay: { nr: 17, speicher: 2, name: 'Echo', bell: 'Mono Delay', klasse: 'ModulDelay', aus: 'audio', farbe: 'audio',
    kurz: 'Spielt den Klang später noch einmal', text: 'Merkt sich den Klang und spielt ihn nach der Zeit noch einmal. Feedback schickt das Echo zurück in den Speicher, dann wiederholt es sich. Ton macht jede Wiederholung dunkler.',
    ein: [{ id: 'audio', name: 'Input', art: 'audio', offen: '0.f' }], werte: [P('zeit', 'Zeit', 0.01, 2, 0.4, 's', 'log', 0), P('feedback', 'Feedback', 0, 0.95, 0.4, '', 'linear', 1), P('ton', 'Ton', 200, 16000, 4000, 'Hz', 'log', 2), P('mix', 'Mix', 0, 1, 0.4, '', 'linear', 3)] },
  microloop: { nr: 18, speicher: 3, name: 'Micro-Loop', klasse: 'ModulMicroloop', aus: 'audio', farbe: 'audio', mehr: [{ id: 'takt', name: 'Takt', art: 'gate', nr: 1, code: 'Takt()' }],
    kurz: 'Fängt kurze Stücke und wiederholt sie', text: 'Schneidet ein kurzes Stück aus dem Klang, wiederholt es einige Male und fängt dann das nächste. Solange Halten an ist, läuft dasselbe Stück endlos.',
    ein: [{ id: 'audio', name: 'Input', art: 'audio', offen: '0.f' }, { id: 'halten', name: 'Halten', art: 'gate', offen: '0.f' }], werte: [P('laenge', 'Länge', 0.02, 1.4, 0.25, 's', 'log', 0), P('anzahl', 'Anzahl', 1, 16, 4, 'mal', 'linear', 1), P('tonhoehe', 'Tonhöhe', -12, 12, 0, 'HT', 'linear', 2), P('richtung', 'Richtung', 0, 2, 0, '', 'wahl', 3), P('mix', 'Mix', 0, 1, 0.5, '', 'linear', 4)], wahl: { richtung: ['vorwärts', 'rückwärts', 'wechselnd'] } },
  granular: { nr: 19, speicher: 4, name: 'Granular', klasse: 'ModulGranular', aus: 'audio', farbe: 'audio', ausName: 'Links', mehr: [{ id: 'rechts', name: 'Rechts', art: 'audio', nr: 1, code: 'Rechts()' }],
    kurz: 'Zerstäubt den Klang in Körner', text: 'Nimmt die letzten vier Sekunden auf und streut daraus viele kurze Klangkörner. Jedes Korn greift an eine andere Stelle und landet an einer anderen Position zwischen links und rechts. Solange Freeze an ist, kommt nichts Neues dazu.',
    ein: [{ id: 'audio', name: 'Input', art: 'audio', offen: '0.f' }, { id: 'einfrieren', name: 'Freeze', art: 'gate', offen: '0.f' }], werte: [P('groesse', 'Größe', 0.01, 0.6, 0.15, 's', 'log', 0), P('dichte', 'Dichte', 1, 60, 14, '/s', 'log', 1), P('streuung', 'Streuung', 0, 3, 0.6, 's', 'linear', 2), P('tonhoehe', 'Tonhöhe', -12, 12, 0, 'HT', 'linear', 3), P('oktaven', 'Oktaven', 0, 1, 0, '', 'linear', 4), P('mix', 'Mix', 0, 1, 0.6, '', 'linear', 5)] },
  hall: { nr: 20, speicher: 1, name: 'Hall', bell: 'Reverb', klasse: 'ModulHall', aus: 'audio', farbe: 'audio', ausName: 'Links', mehr: [{ id: 'rechts', name: 'Rechts', art: 'audio', nr: 1, code: 'Rechts()' }],
    kurz: 'Stellt den Klang in einen Raum', text: 'Acht Verzögerungen speisen sich gegenseitig, bis daraus ein Raum wird. Länge sagt, wie viele Sekunden er nachklingt. Steckt nur Links, gilt das Signal für beide Seiten.',
    ein: [{ id: 'audio', name: 'Links', art: 'audio', offen: '0.f' }, { id: 'audio2', name: 'Rechts', art: 'audio', offen: null }], werte: [P('laenge', 'Länge', 0.3, 30, 4, 's', 'log', 0), P('ton', 'Ton', 500, 16000, 5000, 'Hz', 'log', 1), P('mix', 'Mix', 0, 1, 0.35, '', 'linear', 2)] },
  board: { nr: -1, name: 'Board', bell: () => Boards.d.bell, klasse: null, aus: null, farbe: 'grau',
    kurz: 'Zeigt, was wo auf dem Board liegt', text: 'Steht für die Platine. Der Kasten rechnet nichts, er zeigt dir, welche Regler, Taster und Leuchten dein Patch benutzt.', ein: [], werte: [] },
};
const ARTEN = { audio: 'Audio', steuer: 'Steuersignal', gate: 'Gate', wert: 'Wert', alles: 'beliebig' };
// Jede stufenlose Einstellung hat einen eigenen Eingang. Steckt dort ein Kabel, bestimmt es den Wert.
const STUFENLOS = ['linear', 'log', 'zahl'];
for (const T of Object.values(TYPEN)) T.alleEin = [...T.ein, ...T.werte.filter((i) => STUFENLOS.includes(i.art) && i.index >= 0).map((i) => ({ id: i.id, name: i.name, art: 'wert', param: i }))];
for (const T of Object.values(TYPEN)) T.alleAus = T.aus ? [{ id: 'aus', name: T.ausName || 'Aus', art: T.aus, nr: 0 }, ...(T.mehr || [])] : [];

// Auswahlmenü: Kategorie, Name wie in Bell, Suchwörter. Die Namen in Klammern heißen in Pure Data und plugdata so.
const MENUE = [
  ['Hardware', 'Knob (HW)', '', 'knob', {}, 'drehregler poti regler vr'], ['Hardware', 'Button (HW)', '', 'taster', {}, 'taster knopf taste s1'], ['Hardware', 'LED (HW)', '', 'led', {}, 'leuchte licht lampe d1'], ['Hardware', 'CV Out', '', 'cvout', {}, 'steuerspannung cv ausgang volt eurorack modular'], ['Hardware', 'Dev_Kit', '', 'board', {}, 'board platine seed3 desktop_dev_kit pedal_dev_kit eurorack_dev_kit'],
  ['Audio', 'Sawtooth', 'saw~', 'oszillator', { form: 2 }, 'sägezahn saegezahn oszillator oscillator phasor'], ['Audio', 'Sine', 'osc~', 'oszillator', { form: 0 }, 'sinus oszillator oscillator'], ['Audio', 'Triangle', '', 'oszillator', { form: 1 }, 'dreieck oszillator oscillator'], ['Audio', 'Noise', 'noise~', 'rauschen', {}, 'rauschen wind'],
  ['Audio', 'Ladder Filter', '', 'ladder', {}, 'leiterfilter tiefpass hochpass moog vcf'], ['Audio', 'Low-Pass', 'lop~', 'filter', {}, 'tiefpass filter'], ['Audio', 'Audio Out', 'dac~', 'ausgang', {}, 'audioausgang lautsprecher ausgang'],
  ['Audio', 'Audio In', 'adc~', 'eingang', {}, 'audioeingang eingang mikrofon interface gitarre datei'],
  ['Effekte', 'Mono Delay', 'delwrite~', 'delay', {}, 'echo verzögerung verzoegerung mono tape'], ['Effekte', 'Micro-Loop', '', 'microloop', {}, 'schleife loop stottern glitch microcosm'], ['Effekte', 'Granular', '', 'granular', {}, 'körner koerner grain wolke freeze microcosm'], ['Effekte', 'Reverb', 'rev~', 'hall', {}, 'hall raum nachhall'],
  ['Modulation', 'ADSR', '', 'huellkurve', {}, 'hüllkurve huellkurve envelope attack'], ['Modulation', 'LFO', '', 'lfo', {}, 'bewegung vibrato'],
  ['Math', 'Multiply (Audio)', '*~', 'multiply', {}, 'mal multiplizieren vca ringmodulation'], ['Math', 'Scale', '', 'skala', {}, 'umrechner skala bereich map'],
  ['Utilities', 'Lautstärke', '', 'lautstaerke', {}, 'level gain volume vca pegel'], ['Utilities', 'Mixer', '', 'mixer', {}, 'mischen summe addieren'], ['Utilities', 'Number', 'flonum, nbx', 'zahl', {}, 'zahl wert konstante'], ['Utilities', 'Metronome', 'metro', 'metronom', {}, 'metronom takt clock tempo'],
].map(([kat, name, pd, typ, werte, wort]) => ({ kat, name, pd, typ, werte, wort }));

const Patch = {
  FORMAT: 'jarkaz-patch', VERSION: 3, MAX: 48, SEKUNDEN: 40,
  leer(name = 'Ohne Titel') { return { format: Patch.FORMAT, version: Patch.VERSION, name, bausteine: [], kabel: [] }; },
  kopie(p) { return JSON.parse(JSON.stringify(p)); },
  finde(p, id) { return p.bausteine.find((b) => b.id === id); },
  // Treffer für das Auswahlmenü, die besten zuerst
  suche(text, passt = () => true) {
    const t = text.trim().toLowerCase(), l = MENUE.filter(passt); if (!t) return l;
    const note = (m) => { const n = m.name.toLowerCase(), d = TYPEN[m.typ].name.toLowerCase(); if (n.startsWith(t) || d.startsWith(t)) return 0; if (m.pd && m.pd.split(', ').some((x) => x.startsWith(t))) return 1; if (m.wort.split(' ').some((w) => w.startsWith(t))) return 2; if (n.includes(t) || d.includes(t) || m.wort.includes(t)) return 3; return m.kat.toLowerCase().startsWith(t) ? 4 : 9; };
    return l.map((m, i) => [note(m), i, m]).filter((x) => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
  },
  ausgang(typ, id) { return TYPEN[typ].alleAus.find((a) => a.id === (id || 'aus')); },
  bell(b) { const n = TYPEN[b.typ].bell; return typeof n === 'function' ? n(b) : n || TYPEN[b.typ].name; },
  kurve(r, c) { const k = 10 * c; return Math.abs(k) < 0.01 ? r : (Math.exp(k * r) - 1) / (Math.exp(k) - 1); },
  knobWert(b, r = b.werte.stellung) { const w = b.werte; return w.min + (w.max - w.min) * Patch.kurve(r, w.curve); },
  // Welche Regler VR1 bis VR8 bewegen welche Werte dieses Bausteins? Liste aus [Wert, Nummer].
  zuordnung(b) { const l = Object.entries(b.vr); if (b.typ === 'knob' && b.werte.pin) l.push(['stellung', b.werte.pin]); return l; },
  // Nächster freier Pin, 0 wenn alle belegt sind
  freierPin(p, typ) { const da = new Set(), frei = Boards.liste(Patch.PINART[typ]).filter((x) => !['cv', 'exp', 'gate', 'kipp'].includes(x.art)); for (const b of p.bausteine) { if (typ === 'knob') Patch.zuordnung(b).forEach((x) => da.add(x[1])); else if (b.typ === typ) da.add(b.werte.nummer); else if (b.typ === 'lautstaerke') da.add(typ === 'taster' ? b.taster : b.led); } return frei.find((x) => !da.has(x.nr))?.nr || 0; },
  PINART: { knob: 'regler', taster: 'taster', led: 'leds', cvout: 'cvout' },
  // Zuordnungen, die es auf dem gewählten Board nicht gibt. Liste aus [Baustein, Name].
  fehlt(p) { const l = [], pruefe = (b, art, nr) => { if (!Boards.hat(art, nr)) l.push([b.id, Boards.name(art, nr)]); }; for (const b of p.bausteine) { Patch.zuordnung(b).forEach((x) => pruefe(b, 'regler', x[1])); if (b.typ !== 'knob' && Patch.PINART[b.typ]) pruefe(b, Patch.PINART[b.typ], b.werte.nummer); if (b.typ === 'lautstaerke') { pruefe(b, 'taster', b.taster); pruefe(b, 'leds', b.led); } } return l; },
  // Das erste Ziel eines Knobs, um Einheit und Bereich zu kennen
  ziel(p, id) { const k = p.kabel.find((q) => q.von === id), b = k && Patch.finde(p, k.nach), e = b && TYPEN[b.typ].alleEin.find((x) => x.id === k.ein); return e?.param || null; },
  info(typ, wert) { return TYPEN[typ].werte.find((w) => w.id === wert); },
  ausRegler(i, r) { r = Math.min(1, Math.max(0, r)); return i.art === 'log' ? i.min * 2 ** (r * Math.log2(i.max / i.min)) : i.min + r * (i.max - i.min); },
  zuRegler(i, w) { w = Math.min(i.max, Math.max(i.min, w)); return i.art === 'log' ? Math.log2(w / i.min) / Math.log2(i.max / i.min) : (w - i.min) / (i.max - i.min); },
  zeige(i, w, typ) {
    if (i.art === 'wahl') return TYPEN[typ].wahl[i.id][Math.round(w)];
    if (i.art === 'schalter') return w ? 'an' : 'aus';
    if (i.art === 'nummer') return w ? Boards.name(Patch.PINART[typ], w) : 'kein Pin';
    if (i.einheit === 'mal') return Math.round(w) + ' mal';
    const a = Math.abs(w), z = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    return w.toFixed(z).replace('.', ',') + (i.einheit ? ' ' + i.einheit : '');
  },
  neu(p, typ, x = 40, y = 40, werte = {}) {
    if (!TYPEN[typ]) throw new Error('Unbekannter Baustein: ' + typ);
    if (p.bausteine.length >= Patch.MAX) throw new Error(`Mehr als ${Patch.MAX} Bausteine passen nicht in einen Patch.`);
    if (Patch.sekunden(p) + (TYPEN[typ].speicher || 0) > Patch.SEKUNDEN) throw new Error(`Für noch einen Effekt reicht der Klangspeicher nicht. Alle zusammen dürfen ${Patch.SEKUNDEN} Sekunden belegen.`);
    let n = 1; while (Patch.finde(p, typ + n)) n++;
    const b = { id: typ + n, typ, x, y, werte: {}, vr: {} };
    for (const w of TYPEN[typ].werte) b.werte[w.id] = werte[w.id] ?? w.start;
    if (typ === 'knob' && werte.pin === undefined) b.werte.pin = Patch.freierPin(p, 'knob');
    if (['taster', 'led', 'cvout'].includes(typ) && werte.nummer === undefined) b.werte.nummer = Patch.freierPin(p, typ);
    if (typ === 'lautstaerke') { b.taster = 0; b.led = 0; }
    p.bausteine.push(b); return b;
  },
  // Wie viele Sekunden Klangspeicher belegen die Effekte?
  sekunden(p) { return p.bausteine.reduce((s, b) => s + (TYPEN[b.typ].speicher || 0), 0); },
  entferne(p, id) { p.bausteine = p.bausteine.filter((b) => b.id !== id); p.kabel = p.kabel.filter((k) => k.von !== id && k.nach !== id); },
  // Führt vom Baustein `start` ein Weg vorwärts zu `ziel`?
  erreicht(p, start, ziel) {
    const offen = [start], da = new Set();
    while (offen.length) { const a = offen.pop(); if (a === ziel) return true; if (da.has(a)) continue; da.add(a); for (const k of p.kabel) if (k.von === a) offen.push(k.nach); }
    return false;
  },
  passt(aus, ein) { return aus === ein || ein === 'alles' || (ein === 'steuer' && ['gate', 'wert'].includes(aus)); },
  // Gibt null zurück, wenn das Kabel erlaubt ist, sonst den Grund.
  warumNicht(p, von, nach, ein, aus) {
    const a = Patch.finde(p, von), b = Patch.finde(p, nach); if (!a || !b) return 'Dieser Baustein existiert nicht mehr.';
    const A = TYPEN[a.typ], e = TYPEN[b.typ].alleEin.find((x) => x.id === ein), o = Patch.ausgang(a.typ, aus);
    if (!A.aus) return `${A.name} hat keinen Ausgang.`; if (!o) return `${A.name} hat keinen Ausgang mit diesem Namen.`; if (!e) return `${TYPEN[b.typ].name} hat keinen Eingang mit diesem Namen.`;
    if (von === nach) return 'Ein Baustein darf nicht mit sich selbst verbunden werden. Das Signal würde sich unkontrolliert aufschaukeln.';
    const passt = Patch.passt(o.art, e.art);
    if (!passt) {
      if (e.param && o.art !== 'audio') return `${e.name} erwartet eine genaue Zahl, ${A.name} liefert nur eine Bewegung zwischen ${o.art === 'gate' ? '0' : '-1'} und 1. Setze einen Umrechner (Scale) dazwischen und stelle dort Min und Max ein.`;
      if (e.param) return `Audio passt nicht in ${e.name}. Diese Einstellung erwartet eine Zahl, zum Beispiel von einem Drehregler (Knob).`;
      if (o.art === 'audio') return `Audio passt nicht in den Eingang ${e.name}. Er erwartet ein ${ARTEN[e.art]}, das Werte bewegt. Nimm dafür einen LFO, eine Hüllkurve oder einen Taster.`;
      if (e.art === 'audio') return `Ein ${ARTEN[o.art]} ist kein hörbarer Klang. In den Eingang ${e.name} gehört Audio, zum Beispiel von einem Oszillator.`;
      return `Der Eingang ${e.name} braucht ein klares An oder Aus. Nimm dafür einen Taster.`;
    }
    const belegt = p.kabel.find((k) => k.nach === nach && k.ein === ein);
    if (belegt) return belegt.von === von && (belegt.aus || 'aus') === o.id ? 'Diese Verbindung gibt es schon.' : `Der Eingang ${e.name} ist schon belegt. Entferne das alte Kabel${e.art === 'audio' ? ' oder mische beide Signale mit einem Mixer' : ''}.`;
    if (Patch.erreicht(p, nach, von)) return 'Das ergäbe eine Schleife: Das Signal käme zu seinem eigenen Ursprung zurück und könnte sich aufschaukeln. Der Editor lässt deshalb keine Schleifen zu.';
    return null;
  },
  verbinde(p, von, nach, ein, aus) { const f = Patch.warumNicht(p, von, nach, ein, aus); if (f) throw new Error(f); p.kabel.push({ von, nach, ein, ...(aus && aus !== 'aus' ? { aus } : {}) }); },
  trenne(p, nach, ein) { p.kabel = p.kabel.filter((k) => !(k.nach === nach && k.ein === ein)); },
  // Reihenfolge, in der gerechnet wird: jeder nach seinen Quellen.
  reihenfolge(p) {
    const fertig = [], da = new Set(), dran = new Set();
    const besuche = (b) => { if (da.has(b.id)) return; if (dran.has(b.id)) throw new Error('Der Patch enthält eine Schleife.'); dran.add(b.id); for (const k of p.kabel) if (k.nach === b.id) besuche(Patch.finde(p, k.von)); da.add(b.id); fertig.push(b); };
    p.bausteine.forEach(besuche); return fertig;
  },
  // Übersetzung für den Patchmotor
  fuerMotor(p, tasterZustand = () => 0) {
    const liste = Patch.reihenfolge(p).filter((b) => TYPEN[b.typ].nr >= 0), nr = new Map(liste.map((b, i) => [b.id, i]));
    const knoten = liste.map((b) => { const T = TYPEN[b.typ], werte = []; for (const w of T.werte) if (w.index >= 0) werte[w.index] = b.werte[w.id]; if (b.typ === 'taster') werte[0] = tasterZustand(b); return { typ: T.nr, werte }; });
    const kabel = p.kabel.map((k) => { const e = TYPEN[Patch.finde(p, k.nach).typ].alleEin.find((x) => x.id === k.ein), T = TYPEN[Patch.finde(p, k.nach).typ]; return [nr.get(k.nach), e.param ? 10 + e.param.index : T.ein.indexOf(e), nr.get(k.von), Patch.ausgang(Patch.finde(p, k.von).typ, k.aus).nr]; });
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
    if (Object.hasOwn(BOARDS, d.board ?? '')) p.board = d.board;
    for (const b of d.bausteine) {
      const T = b && Object.hasOwn(TYPEN, b.typ) ? TYPEN[b.typ] : null; if (!T) throw new Error(`Unbekannter Baustein: ${b && b.typ}`);
      if (typeof b.id !== 'string' || !/^[a-z][a-z0-9]{0,30}$/.test(b.id)) throw new Error(`Ungültiger Name für ${T.name}: ${b.id}`);
      if (Patch.finde(p, b.id)) throw new Error(`Der Name ${b.id} kommt doppelt vor.`);
      const n = { id: b.id, typ: b.typ, x: Number.isFinite(b.x) ? Math.max(0, Math.min(4000, b.x)) : 40, y: Number.isFinite(b.y) ? Math.max(0, Math.min(4000, b.y)) : 40, werte: {}, vr: {} };
      for (const i of T.werte) { n.werte[i.id] = zahl(b.werte?.[i.id] ?? i.start, i, b.id); const v = nummer(b.vr?.[i.id], 14, b.id); if (v && ['linear', 'log'].includes(i.art)) n.vr[i.id] = v; }
      if (b.zu === true) n.zu = true;
      if (b.typ === 'lautstaerke') { n.taster = nummer(b.taster, 18, b.id); n.led = nummer(b.led, 16, b.id); }
      p.bausteine.push(n);
    }
    if (Patch.sekunden(p) > Patch.SEKUNDEN) throw new Error('Der Patch braucht mehr Klangspeicher, als vorhanden ist.');
    d.kabel.forEach((k, i) => { try { Patch.verbinde(p, k.von, k.nach, k.ein, k.aus); } catch (e) { throw new Error(`Kabel ${i + 1} (${k && k.von} nach ${k && k.nach}): ${e.message}`); } });
    return p;
  },
  schreibe(p) { return JSON.stringify(p, (k, v) => k === 'zustand' ? undefined : v, 1); },
  // Erklärt, warum es still ist. null, wenn der Weg vollständig ist.
  stille(p) {
    const aus = p.bausteine.filter((b) => b.typ === 'ausgang'); if (!p.bausteine.length) return 'Die Fläche ist leer. Ein leerer Patch hat nichts, das klingen könnte.';
    if (!aus.length) return 'Es fehlt ein Audioausgang. Ohne ihn erreicht kein Signal deine Lautsprecher.';
    const quelle = (id, da = new Set()) => {
      if (da.has(id)) return 'x'; da.add(id); const b = Patch.finde(p, id), T = TYPEN[b.typ]; if (['oszillator', 'rauschen', 'eingang'].includes(b.typ)) return null; let grund = null, ok = false;
      for (const e of T.ein.filter((x) => x.art === 'audio' && x.offen !== null)) { const k = p.kabel.find((q) => q.nach === id && q.ein === e.id); if (!k) { grund ??= `Am Eingang ${e.name} von ${Patch.titel(p, id)} steckt kein Kabel. Er liest deshalb in jedem Moment die Zahl 0, und 0 mal Pegel bleibt 0: Stille.`; continue; } const g = quelle(k.von, da); if (g === null) ok = true; else grund = g; }
      if (b.typ === 'ausgang' && !ok && !p.kabel.some((q) => q.nach === id && q.ein === 'audio')) { const k = p.kabel.find((q) => q.nach === id && q.ein === 'audio2'); if (k) return quelle(k.von, da); }
      if (!ok) return grund;
      if (b.typ === 'multiply') { const k = p.kabel.find((q) => q.nach === id && q.ein === 'b'); if (k && Patch.finde(p, k.von).typ === 'huellkurve' && !p.kabel.some((q) => q.nach === k.von && q.ein === 'gate')) return 'Die Hüllkurve bekommt kein Gate und bleibt deshalb auf 0. Verbinde einen Taster mit Gate.'; }
      if (b.typ === 'lautstaerke') { if (!b.werte.an) return `${Patch.titel(p, id)} ist ausgeschaltet${b.taster ? '. Drücke ' + Boards.name('taster', b.taster) : ''}.`; if (b.werte.pegel < 0.001 && !p.kabel.some((q) => q.nach === id && q.ein === 'pegel')) return `Der Pegel von ${Patch.titel(p, id)} steht auf 0.`; const k = p.kabel.find((q) => q.nach === id && q.ein === 'steuerung'); if (k && Patch.finde(p, k.von).typ === 'huellkurve') { const t = p.kabel.find((q) => q.nach === k.von && q.ein === 'gate'); if (!t) return 'Die Hüllkurve bekommt kein Gate und bleibt deshalb auf 0.'; } }
      return null;
    };
    let g = null; for (const a of aus) { g = quelle(a.id); if (g === null) return null; } return g;
  },
  // Grenzen für Werte, die über ein Kabel kommen. Dieselben wie in patchmotor.hpp.
  KLEMME: { 'oszillator.frequenz': [0.01, 20000], 'oszillator.hub': [0, 5], 'lautstaerke.pegel': [0, 1], 'mixer.pegel1': [0, 1], 'mixer.pegel2': [0, 1], 'mixer.pegel3': [0, 1], 'filter.grenzfrequenz': [20, 20000], 'filter.resonanz': [0, 0.95], 'filter.hub': [0, 5], 'lfo.tempo': [0.01, 40], 'lfo.tiefe': [0, 1], 'huellkurve.attack': [0.001, 60], 'huellkurve.decay': [0.001, 60], 'huellkurve.sustain': [0, 1], 'huellkurve.release': [0.001, 60], 'ladder.grenzfrequenz': [20, 20000], 'ladder.resonanz': [0, 1], 'metronom.tempo': [1, 2000], 'eingang.pegel': [0, 4], 'delay.zeit': [0.001, 2], 'delay.feedback': [0, 0.95], 'delay.ton': [20, 20000], 'delay.mix': [0, 1], 'microloop.laenge': [0.001, 1.5], 'microloop.anzahl': [1, 64], 'microloop.tonhoehe': [-24, 24], 'microloop.mix': [0, 1], 'granular.groesse': [0.001, 0.8], 'granular.dichte': [0.1, 200], 'granular.streuung': [0, 4], 'granular.tonhoehe': [-24, 24], 'granular.oktaven': [0, 1], 'granular.mix': [0, 1], 'hall.laenge': [0.1, 60], 'hall.ton': [20, 20000], 'hall.mix': [0, 1], 'knob.curve': [-1, 1], 'skala.curve': [-1, 1] },
  titel(p, id) { const b = Patch.finde(p, id); if (!b) return id; const n = p.bausteine.filter((x) => x.typ === b.typ).length; return TYPEN[b.typ].name + (n > 1 ? ' ' + id.replace(/^\D+/, '') : ''); },

  // Lesbarer C++-Code. Zeilen merken sich ihren Baustein, damit die Oberfläche sie hervorheben kann.
  alsCpp(p) {
    const fx = Patch.sekunden(p) > 0, ein = p.bausteine.some((b) => b.typ === 'eingang'), z = [], s = (text, id = null) => z.push({ text, id }), liste = Patch.reihenfolge(p).filter((b) => TYPEN[b.typ].klasse);
    const f = (v) => { let t = String(Math.fround(v) === v ? v : +v.toPrecision(7)); if (!/[.e]/.test(t)) t += '.f'; else t += 'f'; return t; };
    const vonK = (k) => { const a = Patch.ausgang(Patch.finde(p, k.von).typ, k.aus); return a.nr ? `${k.von}.${a.code}` : k.von + '_aus'; }, eing = (b, e) => { const k = p.kabel.find((q) => q.nach === b.id && q.ein === e.id); return k ? vonK(k) : e.offen ?? eing(b, TYPEN[b.typ].ein[0]); };
    const wert = (b, i) => i.art === 'wahl' && b.typ !== 'oszillator' ? String(b.werte[i.id]) : i.art === 'wahl' ? 'jarkaz::' + ['SINUS', 'DREIECK', 'SAEGEZAHN'][b.werte[i.id]] : i.art === 'schalter' ? (b.werte[i.id] ? 'true' : 'false') : f(b.werte[i.id]);
    s('// ' + p.name.replace(/[^\w äöüÄÖÜß.,-]/g, '') + ', geschrieben vom JARKAZ-Patch-Editor'); s('#pragma once'); s('#include <jarkaz/module.hpp>'); s(''); s(`#define JARKAZ_BOARD ${Boards.d.code}  // ${Boards.d.voll}`); s(''); s('class MeinPatch {'); s('  public:'); if (fx) { s('    // So viele Samples Klangspeicher brauchen die Effekte, bei 48 kHz'); s(`    static constexpr int kSpeicher = ${Patch.sekunden(p) * 48000};`); } else s('    static constexpr int kSpeicher = 0;'); s(''); s(`    void Init(float abtastrate, float*${fx ? ' speicher' : ''} = nullptr) {`); let ab = 0;
    for (const b of liste) {
      for (const i of TYPEN[b.typ].werte) if (i.index >= 0) s(`        ${b.id}.${i.feld} = ${wert(b, i)};`, b.id);
      if (b.typ === 'taster') s(`        ${b.id}.rastend = ${b.werte.rastend && b.werte.nummer < 21 ? 'true' : 'false'};`, b.id);
      const sek = TYPEN[b.typ].speicher; if (sek) { s(`        if (speicher) ${b.id}.SetSpeicher(speicher${ab ? ' + ' + ab : ''}, ${sek * 48000});`, b.id); ab += sek * 48000; }
      s(`        ${b.id}.Init(abtastrate);`, b.id);
    }
    s('    }'); s(''); s('    // Berechnet genau ein Sample. Läuft 48000-mal pro Sekunde.'); s(ein ? '    // links und rechts kommen von den Eingangsbuchsen.' : '    // Dieser Patch benutzt die Eingangsbuchsen nicht.'); s(`    float Process(float${ein ? ' links' : ''} = 0.f, float${ein ? ' rechts' : ''} = 0.f) {`); let summe = [], rechts = [];
    for (const b of liste) {
      for (const e of TYPEN[b.typ].alleEin) if (e.param) { const k = p.kabel.find((q) => q.nach === b.id && q.ein === e.id), g = Patch.KLEMME[b.typ + '.' + e.id]; if (k) s(`        ${b.id}.${e.param.feld} = ${g ? `jarkaz::begrenze(${vonK(k)}, ${f(g[0])}, ${f(g[1])})` : vonK(k)};`, b.id); }
      const T = TYPEN[b.typ], a = T.ein.map((e) => eing(b, e)).filter((x, n) => b.typ !== 'ausgang' || !n).join(', ') || (b.typ === 'eingang' ? 'links, rechts' : '');
      if (b.typ === 'led' || b.typ === 'cvout') s(`        ${b.id}.Process(${a});`, b.id); else { const gebraucht = b.typ === 'ausgang' || p.kabel.some((k) => k.von === b.id && !k.aus); s(`        ${gebraucht ? `const float ${b.id}_aus = ` : ''}${b.id}.Process(${a});`, b.id); if (b.typ === 'ausgang') { summe.push(b.id + '_aus'); const k = p.kabel.find((q) => q.nach === b.id && q.ein === 'audio2'); rechts.push(k ? `${b.id}.Process(${vonK(k)})` : b.id + '_aus'); } }
    }
    s(`        rechts_ = ${rechts.length ? (rechts.length > 1 ? `jarkaz::begrenze(${rechts.join(' + ')}, -1.f, 1.f)` : rechts[0]) : '0.f'};`);
    s(`        return ${summe.length ? (summe.length > 1 ? `jarkaz::begrenze(${summe.join(' + ')}, -1.f, 1.f)` : summe[0]) : '0.f'};`); s('    }'); s('');
    s('    // Zweiter Kanal zum letzten Process()'); s('    float Rechts() const { return rechts_; }'); s('');
    s('    // nr: 1 bis 8 Drehregler, 9 Expression, 11 bis 14 CV. stellung: 0 bis 1'); s('    void Regler(int nr, float stellung) {'); let n = 0;
    for (const b of liste) for (const i of TYPEN[b.typ].werte) if (b.vr[i.id]) { n++; s(`        if (nr == ${b.vr[i.id]}) ${b.id}.${i.feld} = jarkaz::regler${i.art === 'log' ? 'Log' : 'Linear'}(stellung, ${f(i.min)}, ${f(i.max)});`, b.id); }
    for (const b of liste) if (b.typ === 'knob' && b.werte.pin) { n++; s(`        if (nr == ${b.werte.pin}) ${b.id}.stellung = stellung;`, b.id); }
    if (!n) s('        (void)nr; (void)stellung;'); s('    }'); s(''); s('    void Taster(int nr, bool gedrueckt) {'); n = 0;
    for (const b of liste) { if (b.typ === 'taster' && b.werte.nummer) { n++; s(`        if (nr == ${b.werte.nummer}) ${b.id}.Druck(gedrueckt);`, b.id); } if (b.typ === 'lautstaerke' && b.taster) { n++; s(`        if (nr == ${b.taster} && gedrueckt) ${b.id}.an = !${b.id}.an;`, b.id); } }
    if (!n) s('        (void)nr; (void)gedrueckt;'); s('    }'); s(''); s('    float Led(int nr) const {'); n = 0;
    for (const b of liste) { if (b.typ === 'led' && b.werte.nummer) { n++; s(`        if (nr == ${b.werte.nummer}) return ${b.id}.Helligkeit();`, b.id); } if (b.typ === 'lautstaerke' && b.led) { n++; s(`        if (nr == ${b.led}) return ${b.id}.an ? 1.f : 0.f;`, b.id); } }
    if (!n) s('        (void)nr;'); s('        return 0.f;'); s('    }'); s('');
    s('    // nr 1 oder 2, Ergebnis 0 bis 1 für 0 bis 5 Volt'); s('    float CvOut(int nr) const {'); n = 0; for (const b of liste) if (b.typ === 'cvout' && b.werte.nummer) { n++; s(`        if (nr == ${b.werte.nummer}) return ${b.id}.Helligkeit();`, b.id); } if (!n) s('        (void)nr;'); s('        return 0.f;'); s('    }'); s(''); s('  private:');
    for (const b of liste) s(`    jarkaz::${TYPEN[b.typ].klasse} ${b.id};`, b.id);
    s('    float rechts_ = 0.f;'); s('};'); return z;
  },
};
if (typeof module !== 'undefined') module.exports = { Patch, TYPEN, ARTEN, MENUE };
