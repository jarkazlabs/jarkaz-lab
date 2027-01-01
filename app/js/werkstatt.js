'use strict';
/* Gemeinsamer Zustand der Werkstatt: Regler, Taster, Schalter, Klangquelle.
 * Taster (gedrückt), gespeicherter Zustand und LED sind bewusst drei Dinge. */
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const h = (tag, attr = {}, ...kinder) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) { if (v === null || v === undefined || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } for (const k of kinder.flat()) if (k !== null && k !== undefined) e.append(k); return e; };
const Speicher = {
  lies(k, d) { try { const t = localStorage.getItem('jarkaz-' + k); return t ? JSON.parse(t) : d; } catch { return d; } },
  setze(k, v) { try { localStorage.setItem('jarkaz-' + k, JSON.stringify(v)); return true; } catch { return false; } },
};
function melde(text, art = 'info') { const m = $('#meldung'); m.textContent = text; m.className = art; m.hidden = false; clearTimeout(melde.z); melde.z = setTimeout(() => { m.hidden = true; }, art === 'fehler' ? 9000 : 4200); }
// Als veröffentlichte Seite auf claude.ai gibt es einen eigenen Weg zum Sichern, sonst den normalen Download.
const ablage = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function sichereDatei(name, text, typ = 'application/json') {
  if (ablage) { const d = await ablage; if (d) { try { await d.save({ filename: name, data: text }); } catch { await kopiere(text); melde('Sichern als Datei ging hier nicht. Der Inhalt liegt in der Zwischenablage.'); } return; } }
  const u = URL.createObjectURL(new Blob([text], { type: typ })); const a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
async function kopiere(text) { try { await navigator.clipboard.writeText(text); melde('In die Zwischenablage kopiert.'); return true; } catch { const t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* nicht erlaubt */ } t.remove(); melde(ok ? 'In die Zwischenablage kopiert.' : 'Kopieren ist hier nicht erlaubt. Markiere den Text von Hand.', ok ? 'info' : 'fehler'); return ok; } }
const dateiname = (t) => (t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'patch');

const Werk = {
  vr: Array(15).fill(0.5), gedrueckt: new Set(), sw17: 0, sw18: 1, kipp: {}, quelle: 'patch', bericht: null, hoerer: new Set(), ereignisse: [],
  hoere(f) { Werk.hoerer.add(f); }, neu(was = 'alles') { for (const f of Werk.hoerer) f(was); },
  ereignis(art, id, w) { Werk.ereignisse.push({ art, id, w, t: Date.now() }); if (Werk.ereignisse.length > 400) Werk.ereignisse.splice(0, 200); Werk.neu('ereignis'); },
  setQuelle(q) { if (Werk.quelle === q) return; Werk.quelle = q; Werk.gedrueckt.clear(); TonMotor.setQuelle(q === 'drift' ? 2 : 1); (q === 'drift' ? Drift : Editor).reglerAbgleichen(); Werk.neu(); },
  regler(nr, r) { r = Math.min(1, Math.max(0, r)); Werk.vr[nr] = r; (Werk.quelle === 'drift' ? Drift : Editor).vonRegler(nr, r); Werk.neu('regler'); },
  reglerFertig(nr) { if (Werk.quelle === 'patch') Editor.merke(); Werk.ereignis('regler', 'VR' + nr); },
  lautstaerke(v) { TonMotor.setLautstaerke(v); $('#laut').value = v; Werk.neu('regler'); },
  taster(nr, an) { if (an === Werk.gedrueckt.has(nr)) return; if (an) Werk.gedrueckt.add(nr); else Werk.gedrueckt.delete(nr); (Werk.quelle === 'drift' ? Drift : Editor).vonTaster(nr, an); if (an) Werk.ereignis('taster', 'S' + nr); else Werk.neu('ereignis'); Werk.neu('regler'); },
  // Kippschalter: jede Lage kann im Patch eine eigene Nummer haben (21 bis 24). Sie bleibt stehen, bis man umschaltet.
  lage: (id) => Werk.kipp[id] ?? Boards.d.kipp.find((k) => k.id === id)?.ruhe ?? 0,
  istAn: (nr) => { const t = Boards.teil('taster', nr); return t?.art === 'kipp' ? Werk.lage(t.id) === t.bei : Werk.gedrueckt.has(nr); },
  schalter(id, w) { const vorher = Werk.lage(id); Werk.kipp[id] = w; if (id === 'SW17') Werk.sw17 = w; if (id === 'SW18') Werk.sw18 = w; if (Werk.quelle === 'drift') Drift.vonSchalter(); else for (const t of Boards.d.taster) if (t.art === 'kipp' && t.id === id && (t.bei === vorher) !== (t.bei === w)) Editor.vonTaster(t.nr, t.bei === w); Werk.ereignis('schalter', id, w); Werk.neu('regler'); },
  led(nr) { return (Werk.quelle === 'drift' ? Drift : Editor).led(nr); },
  funktion(id) { return (Werk.quelle === 'drift' ? Drift : Editor).funktion(id); },
  gespeichert(nr) { return (Werk.quelle === 'drift' ? Drift : Editor).gespeichert(nr); },
};

// Jedes Board hat eigene Kippschalter. Beim Wechsel beginnen sie in Ruhelage, die beiden vom Desktop merkt sich DRIFT 01.
Boards.hoere((b) => { Werk.gedrueckt.clear(); Werk.kipp = b === 'desktop' ? { SW17: Werk.sw17, SW18: Werk.sw18 } : {}; for (let i = 9; i < 15; i++) Werk.vr[i] = 0.5; });

// Macht ein Element zum Drehregler: ziehen, Pfeiltasten, Doppeltipp.
function drehbar(el, { lies, setze, fertig, start = () => 0.5, weg = 180 }) {
  let zeiger = null, y = 0, strecke = 0, tipp = -1e9;
  el.style.touchAction = 'none'; $$('*', el).forEach((k) => { k.style.touchAction = 'none'; });
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('pointerdown', (e) => { if (zeiger !== null || e.button > 0) return; e.preventDefault(); el.focus({ preventScroll: true }); zeiger = e.pointerId; y = e.clientY; strecke = 0; try { el.setPointerCapture(zeiger); } catch { /* beendet */ } });
  const zug = (e) => { if (e.pointerId !== zeiger) return; const d = y - e.clientY; y = e.clientY; strecke += Math.abs(d); if (d) setze(lies() + d / weg * (e.shiftKey ? 0.15 : 1)); };
  el.addEventListener('pointermove', zug);
  const ende = (e) => { if (e.pointerId !== zeiger) return; if (e.type === 'pointerup') zug(e); zeiger = null; if (strecke < 4 && e.type === 'pointerup') { if (e.timeStamp - tipp < 350) { setze(start()); tipp = -1e9; fertig(); } else tipp = e.timeStamp; } else fertig(); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, ende);
  let warte; el.addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const s = e.shiftKey ? 0.05 : 0.005, n = { ArrowUp: lies() + s, ArrowRight: lies() + s, ArrowDown: lies() - s, ArrowLeft: lies() - s, PageUp: lies() + 0.1, PageDown: lies() - 0.1, Home: 0, End: 1 }[e.key]; if (n === undefined) return; e.preventDefault(); setze(n); clearTimeout(warte); warte = setTimeout(fertig, 250); });
}
function drueckbar(el, nr) {
  let z = null; el.style.touchAction = 'none'; $$('*', el).forEach((k) => { k.style.touchAction = 'none'; });
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('pointerdown', (e) => { if (z !== null || e.button > 0) return; e.preventDefault(); el.focus({ preventScroll: true }); z = e.pointerId; try { el.setPointerCapture(z); } catch { /* beendet */ } Werk.taster(nr, true); });
  const los = (e) => { if (e.pointerId !== z) return; z = null; Werk.taster(nr, false); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, los);
  el.addEventListener('keydown', (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) Werk.taster(nr, true); }); el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') Werk.taster(nr, false); }); el.addEventListener('blur', () => { if (z === null) Werk.taster(nr, false); });
}
const KNOPF = '<svg viewBox="-26 -26 52 52" aria-hidden="true"><path d="M-14.1 14.1A20 20 0 1 1 14.1 14.1" class="spur"/><circle r="16" class="kappe"/><g class="dreh"><path d="M0 -6V-14" class="strich"/></g></svg>';

// Bedienleiste mit allem, was das gewählte Board hat. Auf dem Desktop erscheinen CV, Gates und Kippschalter erst, wenn der Patch sie benutzt.
function baueLeiste(ziel) {
  let vr, s, kipp, lichter, auto; const grenzen = h('button', { class: 'grenzen', onclick: () => Grenzen.zeige() });
  function baue() {
  vr = []; s = []; kipp = []; lichter = []; const B = Boards.d, reihe = h('div', { class: 'vr' }), felder = h('div', { class: 'tasten' }), schalt = h('div', { class: 'kipps' }), led = h('div', { class: 'leds' });
  for (const { nr: i, name, art } of B.regler) { const k = h('div', { class: 'knopf', role: 'slider', tabindex: 0, 'aria-valuemin': 0, 'aria-valuemax': 100, html: KNOPF }), t = h('small'), f = h('div', { class: 'kf a-' + art, 'data-nr': i }, h('b', {}, name), k, t); drehbar(k, { lies: () => Werk.vr[i], setze: (r) => Werk.regler(i, r), fertig: () => Werk.reglerFertig(i), start: () => (Werk.quelle === 'drift' ? Drift : Editor).startRegler(i) }); reihe.append(f); vr.push({ k, t, f, i, name, art }); }
  for (const { nr: i, name, art } of B.taster) if (art !== 'kipp') { const l = Boards.jetzt === 'desktop' && art === 'taster' ? h('i', { class: 'led' }) : null, b = h('div', { class: 'taste a-' + art, role: 'button', tabindex: 0, 'data-nr': i }, l, h('span'), h('b', {}, name)); drueckbar(b, i); felder.append(b); s.push({ b, l, n: i, name, art }); }
  for (const k of B.kipp) { const b = h('button', { class: 'kipper', 'data-id': k.id }, h('span', { class: 'bahn' }, h('i')), h('b', {}, k.id), h('small')); b.addEventListener('click', () => Werk.schalter(k.id, (Werk.lage(k.id) + 1) % k.lage.length)); schalt.append(b); kipp.push({ b, k }); }
  if (Boards.jetzt !== 'desktop') for (const id of [...new Set(B.leds.map((x) => x.id))]) { const l = h('i'), e = h('div', { class: 'licht', 'data-id': id }, l, h('b', {}, id)); led.append(e); lichter.push({ l, id }); }
  const cvo = h('div', { class: 'cvaus' }); ziel.replaceChildren(grenzen, h('div', { class: 'lteile' }, reihe, felder, schalt, led, cvo)); auto = { cvo, schalt }; male();
  }
  const male = () => {
    if (!ziel.offsetParent) return;
    Grenzen.male(grenzen); const voll = Boards.jetzt !== 'desktop';
    vr.forEach(({ k, t, f, i, name, art }) => { const r = Werk.vr[i], fn = Werk.funktion('VR' + i); f.hidden = !fn && !voll && art !== 'regler'; $('.dreh', k).setAttribute('transform', `rotate(${(r * 270 - 135).toFixed(1)})`); t.textContent = fn ? fn.kurz : 'frei'; f.classList.toggle('frei', !fn); k.setAttribute('aria-label', `${name}, ${fn ? fn.name : 'nicht zugeordnet'}`); k.setAttribute('aria-valuenow', Math.round(r * 100)); k.setAttribute('aria-valuetext', fn ? fn.wert : Math.round(r * 100) + ' Prozent'); });
    s.forEach(({ b, l, n, name, art }) => { const fn = Werk.funktion('S' + n), g = Werk.gespeichert(n); b.hidden = !fn && !voll && art !== 'taster'; b.classList.toggle('gedrueckt', Werk.gedrueckt.has(n)); b.classList.toggle('frei', !fn); if (l) { l.style.opacity = 0.16 + 0.84 * Werk.led(n); l.classList.toggle('an', Werk.led(n) > 0.02); } b.setAttribute('aria-label', `${name}, ${fn ? fn.name : 'nicht zugeordnet'}`); if (g === null) b.removeAttribute('aria-pressed'); else b.setAttribute('aria-pressed', g); });
    kipp.forEach(({ b, k }) => { const w = Werk.lage(k.id), fn = Boards.d.taster.filter((t) => t.id === k.id && t.art === 'kipp').map((t) => Werk.funktion('S' + t.nr)).filter(Boolean); b.hidden = !fn.length && !voll; b.classList.toggle('frei', !fn.length); b.style.setProperty('--w', w / (k.lage.length - 1)); $('small', b).textContent = k.lage[w]; b.setAttribute('aria-label', `${k.id}, steht ${k.lage[w]}, ${fn.map((f) => f.name).join(' und ') || 'nicht zugeordnet'}`); });
    lichter.forEach(({ l, id }) => { const [farbe, hell] = Leuchte(id); l.style.background = farbe; l.style.boxShadow = hell > 0.02 ? `0 0 ${4 + 8 * hell}px ${1 + 2 * hell}px ${farbe}` : ''; });
    const cv = Boards.liste('cvout').filter((c) => Werk.funktion('CVOUT' + c.nr)); auto.cvo.textContent = cv.map((c) => `${c.name}: ${(5 * Editor.cvout(c.nr)).toFixed(1).replace('.', ',')} V`).join('   '); auto.cvo.hidden = !cv.length;
  };
  Werk.hoere(male); Boards.hoere(baue); baue(); return male;
}
// Farbe und Helligkeit einer Leuchtdiode, auch der dreifarbigen
function Leuchte(id) {
  const l = Boards.d.leds.filter((x) => x.id === id).map((x) => Math.min(1, Math.max(0, Werk.led(x.nr)))), hell = Math.max(...l); if (l.length === 1) return [`rgb(${60 + 195 * hell},${46 + 28 * hell},${44 + 16 * hell})`, hell];
  return [`rgb(${l.map((w) => Math.round(48 + 207 * w)).join(',')})`, hell];
}
// Wie viel vom Board der Patch benutzt. Zahlen, die nur die echte Hardware kennt, stehen hier nicht.
const Grenzen = {
  zahlen() {
    const p = Editor.patch, zaehl = (art, vor, nur) => { const l = Boards.liste(art).filter(nur || (() => true)); return [l.filter((x) => Werk.funktion(vor + x.nr)).length, l.length]; };
    return { regler: zaehl('regler', 'VR', (x) => x.art === 'regler'), taster: zaehl('taster', 'S', (x) => ['taster', 'fuss'].includes(x.art)), aussen: [zaehl('regler', 'VR', (x) => x.art !== 'regler'), zaehl('taster', 'S', (x) => x.art === 'gate')].reduce((a, b) => [a[0] + b[0], a[1] + b[1]]), sek: Patch.sekunden(p), mb: Patch.sekunden(p) * 48000 * 4 / 1048576, fehlt: Patch.fehlt(p) };
  },
  male(el) { if (Werk.quelle !== 'patch') return; const z = Grenzen.zahlen(), t = [`Regler ${z.regler.join(' von ')}`, `${Boards.jetzt === 'pedal' ? 'Fußschalter und Taster' : 'Taster'} ${z.taster.join(' von ')}`, `Klangspeicher ${z.sek} s`].join(', '); if (el.dataset.t === t + z.fehlt.length) return; el.dataset.t = t + z.fehlt.length; el.classList.toggle('fehlt', z.fehlt.length > 0); el.replaceChildren(h('b', {}, Boards.d.name), ` ${t}`, z.fehlt.length ? h('em', {}, `${z.fehlt.length} Zuordnung${z.fehlt.length > 1 ? 'en fehlen' : ' fehlt'} hier`) : ''); },
  zeige() {
    const z = Grenzen.zahlen(), B = Boards.d, zeile = (a, b) => [h('dt', {}, a), h('dd', {}, b)]; let d = $('#grenzdialog'); if (!d) { d = h('dialog', { id: 'grenzdialog' }); document.body.append(d); }
    d.replaceChildren(h('h3', {}, 'Was passt auf das ' + B.voll + '?'), h('dl', {}, ...zeile('Drehregler', `${z.regler[0]} von ${z.regler[1]} benutzt`), ...zeile(Boards.jetzt === 'pedal' ? 'Fußschalter und Taster' : 'Taster', `${z.taster[0]} von ${z.taster[1]} benutzt`), ...zeile(Boards.jetzt === 'pedal' ? 'Expression-Pedal' : 'CV und Gates', `${z.aussen[0]} von ${z.aussen[1]} benutzt`), ...zeile('Klangspeicher', `${z.sek} Sekunden, das sind ${z.mb.toFixed(1).replace('.', ',')} von 64 MB`), ...zeile('Rechenzeit', 'Die kennt nur das echte Gerät. Alle drei Boards haben denselben Rechner. Die Firmware meldet die Auslastung einmal pro Sekunde über die USB-Buchse am Seed3.')),
      z.fehlt.length ? h('div', { class: 'fehlliste' }, h('b', {}, 'Das gibt es auf diesem Board nicht:'), h('ul', {}, ...z.fehlt.map(([id, n]) => h('li', {}, `${Patch.titel(Editor.patch, id)} sucht ${n}. Wähle dort einen anderen Pin.`)))) : '', h('p', {}, z.regler[0] >= z.regler[1] ? 'Alle Regler sind vergeben. Ein Knob darf mehrere Ziele haben: Ziehe einfach ein zweites Kabel von ihm weg. Mit Scale bekommt jedes Ziel seinen eigenen Bereich.' : 'Gute Geräte haben wenige Regler, die viel bewirken. Ein Knob darf mehrere Ziele haben.'), h('button', { class: 'voll', onclick: () => d.close() }, 'Gut')); d.showModal(); Werk.ereignis('grenzen');
  },
};

// Die Boardzeichnung als Bildadresse, je Board einmal gebaut
const boardAdresse = {}, boardSvg = () => Boards.jetzt === 'desktop' ? SEED3_SVG : KITS_SVG[Boards.jetzt], boardDaten = () => Boards.jetzt === 'desktop' ? HARDWARE : HARDWARE_KITS[Boards.jetzt];
const boardBild = () => boardAdresse[Boards.jetzt] ??= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(boardSvg().replace(/<rect[^>]*id="background"\/>/, ''));

// Schwebendes Fenster in einer Arbeitsfläche. Auf schmalen Bildschirmen steht es als Block im Seitenfluss.
let fensterEbene = 12;
function baueFenster(id, titel, inhalt, { zu = null, neu = () => {} } = {}) {
  const alt = Speicher.lies('fenster-' + id, {}) || {}, stand = { r: Number.isFinite(alt.r) ? alt.r : null, o: Number.isFinite(alt.o) ? alt.o : null, klein: !!alt.klein }, sichere = () => Speicher.setze('fenster-' + id, stand);
  const griff = h('button', { class: 'fgriff', title: 'Ziehen oder Pfeiltasten, Doppelklick setzt zurück', 'aria-label': `Fenster ${titel} verschieben, ziehen oder Pfeiltasten` }, titel), klapp = h('button', { class: 'fknopf' }), el = h('section', { class: 'fenster f-' + id, 'aria-label': titel }, h('div', { class: 'fkopf' }, griff, klapp, zu ? h('button', { class: 'fknopf', 'aria-label': `Fenster ${titel} schließen`, onclick: zu }, '×') : null), h('div', { class: 'fleib' }, inhalt));
  const F = {
    el, stand, titel(t) { griff.textContent = t; },
    lege(r, o) { const w = el.parentElement; r = Math.max(0, Math.min(w.clientWidth - el.offsetWidth, r)); o = Math.max(0, Math.min(w.clientHeight - 60, o)); el.style.right = r + 'px'; el.style.top = o + 'px'; el.style.maxHeight = w.clientHeight - o - 8 + 'px'; return [r, o]; },
    setze(r, o) { [stand.r, stand.o] = F.lege(r, o); neu(); },
    klappe(k) { stand.klein = k; el.classList.toggle('klein', k); klapp.textContent = k ? '+' : '–'; klapp.setAttribute('aria-label', `Fenster ${titel} ${k ? 'aufklappen' : 'einklappen'}`); klapp.setAttribute('aria-expanded', !k); neu(); },
  };
  const jetzt = () => { const a = el.getBoundingClientRect(), b = el.parentElement.getBoundingClientRect(); return [b.right - a.right, a.top - b.top]; };
  let z = null, x = 0, y = 0, von = null, zieht = false;
  griff.addEventListener('pointerdown', (e) => { if (z !== null || e.button > 0 || getComputedStyle(el).position !== 'absolute') return; z = e.pointerId; x = e.clientX; y = e.clientY; von = jetzt(); zieht = false; try { griff.setPointerCapture(z); } catch { /* beendet */ } });
  griff.addEventListener('pointermove', (e) => { if (e.pointerId !== z) return; const dx = e.clientX - x, dy = e.clientY - y; if (!zieht && Math.hypot(dx, dy) < 5) return; zieht = true; F.setze(von[0] - dx, von[1] + dy); });
  const ende = (e) => { if (e.pointerId !== z) return; z = null; if (zieht) sichere(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) griff.addEventListener(n, ende);
  griff.addEventListener('dblclick', () => { stand.r = stand.o = null; sichere(); neu(); });
  griff.addEventListener('keydown', (e) => { const d = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (!d || getComputedStyle(el).position !== 'absolute') return; e.preventDefault(); const j = jetzt(); F.setze(j[0] + d[0], j[1] + d[1]); sichere(); });
  klapp.addEventListener('click', () => { F.klappe(!stand.klein); sichere(); }); el.addEventListener('pointerdown', () => { el.style.zIndex = fensterEbene = Math.min(19, fensterEbene + 1); if (fensterEbene === 19) { $$('.fenster').forEach((f) => { if (f !== el) f.style.zIndex = 12; }); fensterEbene = 13; el.style.zIndex = 13; } });
  F.klappe(stand.klein); return F;
}

// Signalbild auf einem Canvas
function maleSignal(cv, x, { farbe = '#d9dc32', sr = 48000, langsam = false, alles = false } = {}) {
  const r = devicePixelRatio || 1, b = cv.clientWidth, hoch = cv.clientHeight; if (!b) return; if (cv.width !== Math.round(b * r)) { cv.width = Math.round(b * r); cv.height = Math.round(hoch * r); }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, b, hoch); c.strokeStyle = '#3a3c42'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, hoch / 2); c.lineTo(b, hoch / 2); c.stroke(); if (!x || !x.length) return;
  let ab = 0, n = x.length; if (!langsam && !alles) { n = Math.min(x.length, Math.round(sr * 0.022)); for (let i = 1; i < x.length - n; i++) if (x[i - 1] < 0 && x[i] >= 0) { ab = i; break; } }
  const max = langsam ? 1 : Math.max(0.05, Messen.spitze(x)) * 1.15; c.strokeStyle = farbe; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
  if (n > b * 3) { for (let p = 0; p < b; p++) { let lo = 1e9, hi = -1e9; for (let i = Math.floor(p * n / b); i < (p + 1) * n / b; i++) { const v = x[i]; if (v < lo) lo = v; if (v > hi) hi = v; } c.moveTo(p, hoch / 2 - hi / max * hoch / 2); c.lineTo(p, hoch / 2 - lo / max * hoch / 2 + 0.5); } }
  else for (let i = 0; i < n; i++) { const px = i / (n - 1) * b, py = hoch / 2 - x[ab + i] / max * (hoch / 2 - 3); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.stroke();
}
