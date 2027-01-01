'use strict';
/* Lektionen, Fortschritt, Prüfung der Schritte. */
const Kurs = (() => {
  const ALLE = KAPITEL.flatMap((k) => k.lektionen.map((l) => ({ ...l, kapitel: k }))), finde = (id) => ALLE.find((l) => l.id === id); let offen = null, fertig = new Set(), merk = {}, quizOk = false, tafel, hilfe = 0, prueft = false;
  const lies = () => { const f = Speicher.lies('fortschritt', {}); return f && typeof f === 'object' && !Array.isArray(f) ? f : {}; }, stand = (id) => lies()[id]?.s;
  const setze = (id, s) => { const f = lies(); if (s) f[id] = { s, t: Date.now() }; else delete f[id]; Speicher.setze('fortschritt', f); App.start(); };
  const zustand = () => ({ p: Editor.patch, ton: TonMotor.laeuft, spitze: Werk.bericht?.spitze || 0, hz: Editor.messung.hz, e: Werk.ereignisse, b: Werk, merk, reiter: Editor.reiter, board: Boards.jetzt, volt: K.volt });
  function pruefe() {
    if (!offen || prueft) return; prueft = true; let neu = false; const s = offen.schritte || [];
    for (let i = 0; i < s.length; i++) { if (fertig.has(i)) continue; let ok = false; try { ok = s[i].p(zustand()); } catch { ok = false; } if (!ok) break; fertig.add(i); if (s[i].merk) merk[s[i].merk] = 1; neu = true; } prueft = false;
    if (neu) { $$('.schritte li', tafel).forEach((l, i) => l.classList.toggle('ok', fertig.has(i))); leiste(); abschluss(); }
  }
  // Auf dem Handy: aktueller Schritt immer sichtbar, ein Knopf zum Wechseln
  function leiste() { if (!offen) return; const s = offen.schritte || [], i = s.findIndex((_, n) => !fertig.has(n)), t = $('#schrittleiste span'); $$('.schritte li', tafel).forEach((l, n) => l.classList.toggle('jetzt', n === i)); t.innerHTML = !$('.fertig', tafel)?.hidden ? '<b>Geschafft.</b>' : i >= 0 ? `<b>${i + 1}.</b> ${s[i].t}` : offen.aufgabe ? offen.aufgabe : offen.quiz ? 'Beantworte die Frage in der Lektion.' : ''; ort(); }
  const unten = () => $('main').getBoundingClientRect().top < innerHeight * 0.45; const ort = () => { $('#schrittleiste button').textContent = unten() ? 'Zur Lektion' : 'Zur Werkstatt'; };
  function abschluss() { if (!offen || offen.pruefe) return; if (fertig.size === (offen.schritte || []).length && (!offen.quiz || quizOk)) K.geschafft(offen.id); }
  // Manche Lektionen brauchen ein bestimmtes Board. Danach kommt das eigene zurück.
  let eigenes = null; const FEST = ['patchen', 'board', 'drift', 'seed3'];
  function stelleBoard(b) { if (b) { if (Boards.jetzt !== b) { eigenes ??= Boards.jetzt; App.board(b, { still: true, merken: false }); } } else if (eigenes) { const e = eigenes; eigenes = null; App.board(e, { still: true, merken: false }); } }
  function vorbereiten(l) {
    stelleBoard(l.board || (FEST.includes(l.kapitel.id) ? 'desktop' : null));
    Werk.ereignisse = []; merk = {}; fertig = new Set(); quizOk = false; hilfe = 0; K.volt = undefined;
    if (l.ansicht === 'patch') { Werk.setQuelle('patch'); if (l.vor) Editor.oeffne(l.vor === 'leer' ? Patch.leer() : l.vor.bausteine ? l.vor : BEISPIELE[l.vor], { still: true, anpassen: (p) => { if (l.an) for (const b of p.bausteine) if (b.typ === 'lautstaerke') b.werte.an = 1; l.anpassen?.(p); } }); Editor.zeigeReiter(l.reiter === 'cpp' && l.id === 's6' ? 'cpp' : 'baustein'); }
    if (l.ansicht === 'drift' || l.drift) Werk.setQuelle('drift'); if (l.ansicht === 'code') CodeSicht.lade(LEKTIONEN_CPP.find((x) => x.id === l.id)); App.zeige(l.ansicht, true); if (l.ansicht === 'board') { Board.messe(); Board.setModus(l.modus || 'erklaeren'); Board.ziel(l.ziel); } else Board.ziel(null); Werk.ereignisse = [];
  }
  function zeichne() {
    const l = offen, i = ALLE.indexOf(l), da = stand(l.id), inh = h('div', { class: 'linhalt' }), nav = h('div', { class: 'lnav' });
    inh.append(h('small', {}, `${l.kapitel.titel}, ${l.kapitel.lektionen.findIndex((x) => x.id === l.id) + 1} von ${l.kapitel.lektionen.length}`), h('h2', { tabindex: -1 }, l.titel));
    if (l.hoeren) inh.append(h('p', { class: 'hoeren' }, l.hoeren), l.patch ? h('button', { onclick: () => { Editor.oeffne(BEISPIELE[l.patch], { still: true }); Werk.setQuelle('patch'); App.zeige('patch'); } }, 'Patch dazu öffnen') : '', l.patch ? h('button', { onclick: () => { App.zeige('code'); CodeSicht.lade(LEKTIONEN_CPP.find((x) => x.id === l.id)); } }, 'Zum Code') : ''); inh.append(h('div', { class: 'ltext', html: l.text }));
    if (l.rechner) { const o = h('output'), s = h('input', { type: 'range', min: -2, max: 3, step: 1 / 12, value: 0, 'aria-label': 'Volt' }); const m = (spiel) => { const v = +s.value, f = 110 * 2 ** v; o.textContent = `${v.toFixed(3).replace('.', ',')} V  =  ${f.toFixed(1).replace('.', ',')} Hz`; if (spiel) { K.volt = v; Werk.setQuelle('drift'); Drift.spiele(v * 12, true); TonMotor.start(); clearTimeout(K.z); K.z = setTimeout(() => Drift.spiele(v * 12, false), 900); pruefe(); } }; s.addEventListener('input', () => m(true)); m(false); inh.append(h('div', { class: 'rechner' }, s, o)); }
    if (l.aufgabe) inh.append(h('div', { class: 'aufgabe' }, h('b', {}, 'Deine Aufgabe'), h('p', {}, l.aufgabe)));
    if (l.schritte?.length) inh.append(h('ol', { class: 'schritte' }, ...l.schritte.map((s, n) => h('li', { class: fertig.has(n) ? 'ok' : null, html: s.t }))));
    if (l.schritteText) inh.append(h('p', {}, l.schritteText));
    if (l.quiz) { const a = h('p', { class: 'leise', 'aria-live': 'polite' }); inh.append(h('div', { class: 'quiz' }, h('b', {}, l.quiz.f), ...l.quiz.a.map((t, n) => h('button', { onclick: (e) => { if (n === l.quiz.r) { quizOk = true; $$('.quiz button', tafel).forEach((b) => { b.disabled = true; }); e.target.classList.add('ok'); a.textContent = 'Richtig.'; abschluss(); if (!K.war(l.id) && fertig.size < (l.schritte || []).length) a.textContent = 'Richtig. Es fehlt noch ein Schritt oben.'; } else { e.target.disabled = true; a.textContent = l.quiz.h; } } }, t)), a)); }
    const d = (t, x) => x && inh.append(h('details', {}, h('summary', {}, t), h('p', {}, x))); d('Was du erwarten kannst', l.erwartung); d('Typischer Fehler', l.fehler);
    if (l.hilfen) { const box = h('div', { class: 'hilfen' }), b = h('button', { onclick: () => { if (hilfe < l.hilfen.length) box.append(h('pre', {}, l.hilfen[hilfe++])); if (hilfe >= l.hilfen.length) b.disabled = true; b.textContent = hilfe < l.hilfen.length ? 'Noch ein Hinweis' : 'Alle Hinweise gezeigt'; } }, 'Hinweis zeigen'), lo = h('button', { onclick: () => { if (l.ansicht === 'code') { App.zeige('code'); CodeSicht.loesung(); } else if (BEISPIELE[l.loesung]) { Editor.oeffne(BEISPIELE[l.loesung], { still: true }); melde('Das ist eine fertige Fassung. Deine eigene findest du mit Rückgängig oder unter Öffnen, Rettung.'); } } }, 'Lösung zeigen'); inh.append(box, h('div', { class: 'zeile' }, b, l.ansicht === 'code' || l.loesung ? lo : null)); }
    inh.append(h('div', { class: 'fertig', hidden: true, 'aria-live': 'polite' })); nav.append(h('button', { disabled: i === 0, onclick: () => K.oeffne(ALLE[i - 1].id) }, 'Zurück'), h('button', { onclick: () => K.oeffne(l.id) }, 'Wiederholen'), h('button', { id: 'lweiter', class: da === 'fertig' ? 'voll' : null, onclick: () => { if (stand(l.id) !== 'fertig') setze(l.id, 'uebersprungen'); if (ALLE[i + 1]) K.oeffne(ALLE[i + 1].id); else { K.schliesse(); App.zeige('start'); } } }, i === ALLE.length - 1 ? 'Zum Anfang' : da === 'fertig' ? 'Weiter' : 'Überspringen'));
    tafel.replaceChildren(griff, h('button', { class: 'zu', 'aria-label': 'Lektion schließen', onclick: () => { K.schliesse(); App.zeige(App.ansicht === 'lesen' ? 'start' : App.ansicht); } }, '×'), inh, nav); tafel.hidden = false; document.body.classList.add('lektion'); tafel.scrollTop = 0; $('h2', tafel).focus({ preventScroll: true }); Tipps.begriffe($('.linhalt', tafel)); leiste();
  }
  // Lektionsfenster: an der Leiste ziehen löst es, „Andocken“ setzt es zurück an den linken Rand
  let griff, lage = null;
  const platz = () => { if (App.ansicht === 'patch') Editor.male(); if (App.ansicht === 'board') Board.messe(); };
  function legeHin(x, y) {
    const war = document.body.classList.contains('schwebt'), oben = $('header').getBoundingClientRect().bottom;
    lage = { x: Math.max(0, Math.min(innerWidth - 390, x)), y: Math.max(oben, Math.min(innerHeight - 220, y)) };
    tafel.style.setProperty('--lx', lage.x + 'px'); tafel.style.setProperty('--ly', lage.y + 'px');
    document.body.classList.add('schwebt'); $('.dock', griff).hidden = false; if (!war) platz();
  }
  function baueGriff() {
    let z = null, sx = 0, sy = 0, r = null, zieht = false; const sichere = () => Speicher.setze('lektion-lage', lage);
    const zieh = h('button', { class: 'zieh', title: 'Ziehen oder Pfeiltasten', 'aria-label': 'Lektion verschieben, ziehen oder Pfeiltasten' }, 'Verschieben');
    const dock = h('button', { class: 'dock', hidden: true, onclick: () => { lage = null; sichere(); document.body.classList.remove('schwebt'); dock.hidden = true; platz(); zieh.focus({ preventScroll: true }); } }, 'Andocken');
    zieh.addEventListener('pointerdown', (e) => { if (z !== null || e.button > 0) return; z = e.pointerId; sx = e.clientX; sy = e.clientY; r = tafel.getBoundingClientRect(); zieht = false; try { zieh.setPointerCapture(z); } catch { /* beendet */ } });
    zieh.addEventListener('pointermove', (e) => { if (e.pointerId !== z) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (!zieht && Math.hypot(dx, dy) < 5) return; zieht = true; legeHin(r.left + dx, r.top + dy); });
    const ende = (e) => { if (e.pointerId !== z) return; z = null; if (zieht) sichere(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zieh.addEventListener(n, ende);
    zieh.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (!d) return; e.preventDefault(); const b = tafel.getBoundingClientRect(); legeHin(b.left + d[0], b.top + d[1]); sichere(); });
    griff = h('div', { id: 'lgriff' }, zieh, dock);
    const alt = Speicher.lies('lektion-lage', null); if (alt && Number.isFinite(alt.x) && Number.isFinite(alt.y)) legeHin(alt.x, alt.y);
    addEventListener('resize', () => { if (lage && innerWidth > 860) legeHin(lage.x, lage.y); });
  }
  const K = {
    ALLE, get offen() { return offen; }, war: (id) => stand(id) === 'fertig', stand, volt: undefined,
    oeffne(id) { const l = finde(id); if (!l) return; TonMotor.stopp(); offen = l; vorbereiten(l); zeichne(); if (innerWidth < 900) scrollTo(0, 0); Speicher.setze('lektion', id); try { history.replaceState(null, '', '#' + id); } catch { /* egal */ } },
    geschafft(id) { if (!offen || offen.id !== id) return; const f = $('.fertig', tafel); if (!f.hidden) return; setze(id, 'fertig'); f.hidden = false; f.replaceChildren(h('b', {}, 'Geschafft'), h('p', {}, offen.fertig || 'Probiere ruhig noch andere Werte aus, bevor du weitergehst.')); const w = $('#lweiter', tafel); w.textContent = 'Weiter'; w.classList.add('voll'); leiste(); if (innerWidth > 860) f.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
    boardGewaehlt() { eigenes = null; },
    schliesse() { offen = null; stelleBoard(null); tafel.hidden = true; document.body.classList.remove('lektion'); Board.ziel(null); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* egal */ } },
    naechste: () => ALLE.find((l) => !stand(l.id)) || null, loesche() { Speicher.setze('fortschritt', {}); App.start(); },
    baue(z) { tafel = z; baueGriff(); $('#schrittleiste button').addEventListener('click', () => { if (unten()) scrollTo(0, Kurs.war(offen.id) && !$('.fertig', tafel).hidden ? $('.fertig', tafel).getBoundingClientRect().top + scrollY - 120 : 0); else $('main').scrollIntoView(); ort(); }); addEventListener('scroll', ort, { passive: true }); Werk.hoere(() => pruefe()); TonMotor.hoere((b) => { if (b.t === 'bericht') pruefe(); }); },
  };
  return K;
})();
