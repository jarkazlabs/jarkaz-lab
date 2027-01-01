'use strict';
/* Projekte: gesicherte Klänge aus dem Ordner projekte/ des Repositorys. Neue Dateien kommen über GitHub dazu. */
const Projekte = (() => {
  const REPO = 'https://github.com/jarkazlabs/jarkaz-lab', HOCH = REPO + '/upload/main/projekte', SEITE = 'https://jarkazlabs.github.io/jarkaz-lab/';
  const farben = { audio: '#d4481c', steuer: '#1763ad', gate: '#d9dc32', wert: '#8a8f92', grau: '#8a8f92' };
  // Kleines Bild: beim Patch die Kästen und Kabel, bei DRIFT 01 die Reglerstellungen
  function bild(x) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), mach = (t, a) => { const e = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); svg.append(e); }; svg.setAttribute('aria-hidden', 'true');
    if (x.art === 'patch') {
      const B = x.daten.bausteine, hoehe = (b) => 60 + Math.max(TYPEN[b.typ].werte.length + TYPEN[b.typ].ein.length, 1) * 30, X = Math.min(...B.map((b) => b.x)), Y = Math.min(...B.map((b) => b.y)), W = Math.max(...B.map((b) => b.x + 196)) - X, H = Math.max(...B.map((b) => b.y + hoehe(b))) - Y; svg.setAttribute('viewBox', `${X - 30} ${Y - 30} ${W + 60} ${H + 60}`);
      for (const k of x.daten.kabel) { const a = B.find((b) => b.id === k.von), b = B.find((c) => c.id === k.nach), i = TYPEN[b.typ].alleEin.findIndex((e) => e.id === k.ein), p = [a.x + 196, a.y + 58], q = [b.x, b.y + 58 + i * 30], w = Math.max(40, Math.abs(q[0] - p[0]) * 0.45); mach('path', { d: `M${p}C${p[0] + w},${p[1]} ${q[0] - w},${q[1]} ${q}`, fill: 'none', stroke: farben[Patch.ausgang(a.typ, k.aus).art], 'stroke-width': 9 }); }
      for (const b of B) { mach('rect', { x: b.x, y: b.y, width: 196, height: hoehe(b), rx: 8, fill: '#f3f1ec' }); mach('path', { d: `M${b.x},${b.y + 38}v-30a8 8 0 0 1 8 -8h180a8 8 0 0 1 8 8v30z`, fill: farben[TYPEN[b.typ].farbe] }); }
    } else { svg.setAttribute('viewBox', '0 0 400 200'); ['grundton', 'lautstaerke', 'verstimmung', 'farbe', 'drift', 'tempo', 'filter', 'resonanz'].forEach((id, n) => { const i = Drift.info(id), r = i ? Patch.zuRegler(i, x.daten.parameter[id] ?? i.start) : 0.5, cx = 50 + (n % 4) * 100, cy = 55 + (n >> 2) * 92, w = (r * 270 - 225) * Math.PI / 180; mach('circle', { cx, cy, r: 31, fill: '#2b2d32', stroke: '#8a8c92', 'stroke-width': 3 }); mach('path', { d: `M${cx + Math.cos(w) * 12},${cy + Math.sin(w) * 12}L${cx + Math.cos(w) * 26},${cy + Math.sin(w) * 26}`, stroke: '#d9dc32', 'stroke-width': 6, 'stroke-linecap': 'round' }); }); }
    return svg;
  }
  const link = (id) => (location.protocol.startsWith('http') && !/claude|anthropic/.test(location.hostname) ? location.href.split('#')[0] : SEITE) + '#projekt-' + id;
  let ziel, gitter;
  const P = {
    oeffne(id, { ton = false } = {}) {
      const x = PROJEKTE.find((p) => p.id === id); if (!x) return false; if (Kurs.offen) Kurs.schliesse();
      try { if (x.art === 'patch') { if (!Editor.oeffne(x.daten, { still: true })) return false; App.zeige('patch'); } else { Drift.setzeAlle(Drift.lies(x.daten)); Drift.merke(); App.zeige('drift'); } } catch (e) { melde(e.message, 'fehler'); return false; }
      if (ton) { TonMotor.setQuelle(x.art === 'drift' ? 2 : 1); TonMotor.start(); } try { history.replaceState(null, '', '#projekt-' + id); } catch { /* egal */ }
      const tst = x.art === 'patch' && Editor.patch.bausteine.find((b) => b.typ === 'taster' && b.werte.nummer);
      melde(x.art === 'drift' ? `„${x.name}“ ist geladen. Drücke eine Taste.` : ton && tst ? `„${x.name}“ ist bereit. Halte ${Boards.name('taster', tst.werte.nummer)} gedrückt.` : ton ? `„${x.name}“ läuft${x.daten.board ? ' auf dem Board ' + BOARDS[x.daten.board].name : ''}. Verändere, was du willst, das Projekt bleibt erhalten.` : `„${x.name}“ ist geöffnet. Drücke „Ton an“.`); return true;
    },
    male() {
      if (!gitter) return; const drift = h('article', { class: 'projekt' }, h('button', { class: 'pauf', id: 'pdrift', 'aria-label': 'DRIFT 01 öffnen', onclick: () => { if (Kurs.offen) Kurs.schliesse(); App.zeige('drift'); } }, bild({ art: 'drift', daten: { parameter: {} } }), h('b', {}, 'DRIFT 01')), h('p', {}, 'Ein fertiger Synthesizer mit acht Reglern und Klaviatur. Läuft im Browser, auf dem Desktop-Board und in VCV Rack.'), h('div', { class: 'pfuss' }, h('small', {}, 'Instrument')));
      gitter.replaceChildren(drift, ...PROJEKTE.map((x) => h('article', { class: 'projekt' }, h('button', { class: 'pauf', 'data-p': x.id, 'aria-label': `${x.name} öffnen und hören`, onclick: () => P.oeffne(x.id, { ton: true }) }, bild(x), h('b', {}, x.name)), h('p', {}, x.beschreibung), h('div', { class: 'pfuss' }, h('small', {}, [x.art === 'drift' ? 'DRIFT 01' : x.daten.board ? `Patch für ${BOARDS[x.daten.board].name}` : 'Patch', x.von, x.datum && x.datum.split('-').reverse().join('.')].filter(Boolean).join(', ')), h('button', { class: 'plink', onclick: () => kopiere(link(x.id)) }, 'Link kopieren')))));
      if (!PROJEKTE.length) gitter.append(h('p', {}, 'Hier liegt noch kein Projekt.'));
    },
    baue(z) {
      ziel = z; gitter = h('div', { class: 'projekte' }); const name = h('input', { id: 'pname', maxlength: 80, placeholder: 'Titel' }), text = h('textarea', { id: 'ptext', maxlength: 280, rows: 3, placeholder: 'Was ist das für ein Klang? Woran soll man drehen?' }), von = h('input', { id: 'pvon', maxlength: 60, placeholder: 'Jarkaz' }), art = h('select', { id: 'part' }, h('option', { value: 'patch' }, 'Mein Patch aus „Bauen“'), h('option', { value: 'drift' }, 'Mein Klang aus DRIFT 01'));
      const sichern = () => {
        const d = art.value === 'patch' ? JSON.parse(Patch.schreibe({ ...Editor.patch, board: Boards.jetzt })) : Drift.schreibe('Klang'); if (art.value === 'patch' && !d.bausteine.length) { melde('Dein Patch ist leer. Baue zuerst etwas unter „Bauen“.', 'fehler'); return; }
        const titel = name.value.trim() || (art.value === 'patch' ? d.name : ''); if (!titel) { melde('Gib dem Projekt einen Titel.', 'fehler'); name.focus(); return; } const { format, version, name: _, ...rest } = d, t = new Date();
        sichereDatei(dateiname(titel) + '.jarkaz.json', JSON.stringify({ format, version, name: titel, beschreibung: text.value.trim(), von: von.value.trim(), datum: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, ...rest }, null, 1)); $('#pschritt2').classList.add('jetzt');
      };
      z.append(h('div', { class: 'lesesaal' }, h('h1', {}, 'Projekte'), h('p', {}, 'Fertige Klänge zum Anhören und Weiterbauen. Öffne einen und dreh daran: Das Projekt hier bleibt, wie es ist.'), gitter,
        h('h2', {}, 'Deinen Klang hier ablegen'), h('p', { class: 'leise' }, 'Dafür brauchst du Zugang zum GitHub-Projekt. Ohne Zugang kannst du die Datei trotzdem sichern und weitergeben.'),
        h('ol', { class: 'pweg' }, h('li', {}, h('b', {}, 'Datei machen'), h('div', { class: 'pform' }, h('label', {}, 'Welcher Klang?', art), h('label', {}, 'Titel', name), h('label', {}, 'Von', von), h('label', { class: 'weit' }, 'Beschreibung', text), h('button', { class: 'voll', id: 'psichern', onclick: sichern }, 'Projektdatei sichern'))), h('li', { id: 'pschritt2' }, h('b', {}, 'Hochladen'), h('p', {}, h('a', { href: HOCH, target: '_blank', rel: 'noopener' }, 'Upload-Seite auf GitHub öffnen'), ', Datei hineinziehen und grün bestätigen mit „Commit changes“.')), h('li', {}, h('b', {}, 'Kurz warten'), h('p', {}, 'Nach ein bis zwei Minuten erscheint dein Klang hier mit eigenem Link.')))));
      P.male();
    },
  };
  return P;
})();
