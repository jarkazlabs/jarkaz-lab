'use strict';
/* Was am Baustein Audioeingang ankommt: Testklang, eigene Datei oder Mikrofon und Interface.
 * Nichts davon verlässt den Browser. */
const Eingabe = (() => {
  let datei = null, dateiNr = 0, mikro = false, geraet = '', geraete = [], status = '';
  const DATEI = 3, MIKRO = 4, erster = () => Editor.patch.bausteine.find((b) => b.typ === 'eingang');
  function bau() {
    const b = erster(); if (!b) return null; const q = b.werte.quelle;
    if (q < DATEI) return { id: 'klang' + q, art: 'puffer', sr: Klaenge.SR, kanaele: () => [Klaenge.hole(q)] };
    if (q === DATEI) return datei && { id: 'datei' + dateiNr, art: 'puffer', sr: datei.sr, kanaele: () => datei.kanaele };
    return mikro ? { id: 'mikro' + geraet, art: 'mikro', geraet } : null;
  }
  const wende = () => TonMotor.setEingang(bau());
  async function liesDatei(f) {
    if (!f) return; if (f.size > 8e7) { melde('Die Datei ist größer als 80 MB. Nimm einen kürzeren Ausschnitt.', 'fehler'); return; }
    status = 'Die Datei wird gelesen.'; Editor.male();
    try {
      const o = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 48000), a = await o.decodeAudioData(await f.arrayBuffer()), n = Math.min(a.length, a.sampleRate * 120), k = [];
      for (let c = 0; c < Math.min(2, a.numberOfChannels); c++) k.push(a.getChannelData(c).slice(0, n)); datei = { name: f.name, sr: a.sampleRate, kanaele: k, dauer: n / a.sampleRate, gekuerzt: n < a.length }; dateiNr++; status = ''; wende(); Editor.male(); Werk.ereignis('eingabe', 'datei');
      melde(`„${f.name}“ läuft im Kreis.${datei.gekuerzt ? ' Benutzt werden die ersten 2 Minuten.' : ''}`);
    } catch { status = ''; Editor.male(); melde('Diese Datei konnte der Browser nicht lesen. WAV, MP3 und M4A gehen meistens.', 'fehler'); }
  }
  function mikroAn() {
    mikro = true; status = TonMotor.laeuft ? 'Warte auf deine Erlaubnis.' : 'Bereit. Drücke oben „Ton an“.'; wende(); Editor.male(); melde('Setze Kopfhörer auf. Über Lautsprecher hört das Mikrofon sich selbst und es pfeift.');
  }
  // Bedienung im Kasten, je nach gewählter Quelle
  function zeile(b) {
    const q = b.werte.quelle; if (q < DATEI) return null;
    if (q === DATEI) { const f = h('input', { type: 'file', accept: 'audio/*,.wav,.mp3,.m4a,.aif,.aiff,.flac', hidden: true, 'aria-label': 'Audiodatei' }); f.addEventListener('change', () => liesDatei(f.files[0])); return h('div', { class: 'einzeile' }, h('button', { class: 'dateiwahl', onclick: () => f.click() }, datei ? 'Andere Datei' : 'Datei wählen'), f, h('p', {}, status || (datei ? `${datei.name}, ${datei.dauer.toFixed(0)} s` : 'Bleibt auf deinem Gerät.'))); }
    if (!mikro) return h('div', { class: 'einzeile' }, h('button', { class: 'mikroan', onclick: mikroAn }, 'Einschalten'), h('p', {}, status || 'Mit Kopfhörern benutzen.'));
    const s = h('select', { class: 'geraet', 'aria-label': 'Aufnahmegerät' }, h('option', { value: '' }, 'Standardgerät'), ...geraete.filter((g) => g.id && g.id !== 'default').map((g) => h('option', { value: g.id }, g.name))); s.value = geraet; s.addEventListener('change', () => { geraet = s.value; wende(); });
    return h('div', { class: 'einzeile' }, geraete.length ? s : null, h('button', { class: 'mikroaus', onclick: () => { mikro = false; status = ''; wende(); Editor.male(); } }, 'Ausschalten'), h('p', {}, status));
  }
  TonMotor.hoere(async (e) => {
    if (e.t !== 'eingang') return;
    if (e.ok) { status = 'Hört zu.'; try { geraete = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput').map((d) => ({ id: d.deviceId, name: d.label || 'Eingang' })); } catch { geraete = []; } Werk.ereignis('eingabe', 'mikro'); }
    else { mikro = false; status = ''; melde({ NotAllowedError: 'Der Browser hat den Zugriff nicht erlaubt. Erlaube das Mikrofon in den Einstellungen dieser Seite und versuche es noch einmal.', NotFoundError: 'Es ist kein Mikrofon oder Interface angeschlossen.', OverconstrainedError: 'Dieses Gerät ist nicht mehr da. Wähle ein anderes.' }[e.grund] || 'Der Eingang lässt sich hier nicht öffnen. Auf der Webseite mit https geht es.', 'fehler'); geraet = ''; }
    Editor.male();
  });
  return { wende, zeile, gewaehlt(q) { for (const b of Editor.patch.bausteine) if (b.typ === 'eingang') b.werte.quelle = q; wende(); Werk.ereignis('eingabe', 'q' + q); } };
})();
