'use strict';
/* ------------------------------------------------------------------
 * CppSim: kleine Simulation für die C++-Übungen.
 * KEIN Compiler. Versteht nur die Sprachteile aus dem Kurs, rechnet sie im
 * Browser und funktioniert dadurch auch auf dem iPhone. Zahlen verhalten sich
 * wie in C++: float hat 32 Bit, int geteilt durch int schneidet ab.
 * ------------------------------------------------------------------ */
class CppFehler extends Error { constructor(text, zeile, spalte = 1, hinweis = '') { super(text); this.zeile = zeile; this.spalte = spalte; this.hinweis = hinweis; } }

const CppSim = (() => {
  const TYP = new Set(['float', 'double', 'int', 'bool', 'void', 'auto', 'size_t', 'unsigned']), VOR = new Set(['const', 'constexpr', 'static', 'inline']);
  const EIN1 = ['sin', 'cos', 'tan', 'tanh', 'fabs', 'abs', 'floor', 'sqrt', 'exp', 'exp2', 'log2'], EIN2 = { pow: Math.pow, fmin: Math.min, fmax: Math.max, fmod: (a, b) => a % b };
  const OPS = ['<<=', '>>=', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '++', '--', '->', '::', '+', '-', '*', '/', '%', '=', '<', '>', '!', '(', ')', '{', '}', '[', ']', ';', ',', '.', '?', ':', '&', '|', '~'];

  function zerlege(q) {
    const t = []; let i = 0, z = 1, anfang = 0;
    const f = (text, h) => { throw new CppFehler(text, z, i - anfang + 1, h); };
    while (i < q.length) {
      const c = q[i];
      if (c === '\n') { z++; i++; anfang = i; continue; } if (/\s/.test(c)) { i++; continue; }
      if (c === '#') { while (i < q.length && q[i] !== '\n') i++; continue; }
      if (q.startsWith('//', i)) { while (i < q.length && q[i] !== '\n') i++; continue; }
      if (q.startsWith('/*', i)) { const e = q.indexOf('*/', i + 2); if (e < 0) f('Der Kommentar /* wird nie mit */ beendet.'); for (; i < e + 2; i++) if (q[i] === '\n') { z++; anfang = i + 1; } continue; }
      const sp = i - anfang + 1; let m;
      if (c === '"') { const e = q.indexOf('"', i + 1), nl = q.indexOf('\n', i); if (e < 0 || (nl >= 0 && nl < e)) f('Ein Text in Anführungszeichen wird nicht geschlossen.', 'Setze am Ende des Textes ein ".'); t.push({ a: 'text', w: q.slice(i + 1, e), z, sp }); i = e + 1; continue; }
      if ((m = /^(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?([fFuU]?)/.exec(q.slice(i, i + 40)))) {
        const kom = /[.eE]/.test(m[0]); if (/[fF]/.test(m[3]) && !kom) f(`${m[0]} ist keine gültige Zahl.`, `Schreibe ${m[1]}.f oder ${m[1]}.0f. Das f braucht einen Punkt in der Zahl.`);
        if (/[A-Za-z_]/.test(q[i + m[0].length] || '')) f(`Nach der Zahl ${m[0]} steht ein unerwarteter Buchstabe.`, 'Namen dürfen nicht mit einer Ziffer beginnen.');
        t.push({ a: 'zahl', w: parseFloat(m[1] + (m[2] || '')), ty: kom ? (m[3] ? 'float' : 'double') : 'int', z, sp }); i += m[0].length; continue;
      }
      if ((m = /^[A-Za-z_]\w*/.exec(q.slice(i, i + 80)))) { t.push({ a: 'name', w: m[0], z, sp }); i += m[0].length; continue; }
      const o = OPS.find((x) => q.startsWith(x, i));
      if (!o) f(`Das Zeichen ${c} gehört nicht zu C++.`, /[äöüÄÖÜß]/.test(c) ? 'Umlaute sind nur in Kommentaren und Texten erlaubt.' : /[“”„‚’]/.test(c) ? 'Das sind typografische Anführungszeichen. C++ braucht gerade: ".' : '');
      t.push({ a: 'op', w: o, z, sp }); i += o.length;
    }
    t.push({ a: 'ende', w: 'Ende der Datei', z, sp: 1 }); return t;
  }

  const istZahl = (t) => t === 'float' || t === 'int' || t === 'bool' || t === 'double';
  const wandel = (von, nach) => { if (von === nach || nach === 'double') return (v) => +v; if (nach === 'float') return Math.fround; if (nach === 'int') return Math.trunc; if (nach === 'bool') return (v) => !!v; };
  const name = (t) => typeof t === 'string' ? t : t.klasse ? t.klasse.name : name(t.feld) + '[]';

  function uebersetze(quelle) {
    const T = zerlege(quelle); let p = 0; const warnungen = [], klassen = new Map(), funktionen = new Map(), gebiete = []; let global = [], frameGr = 0, fkt = null, inKlasse = null, schleife = 0, hoch = 0;
    const jetzt = () => T[p], schau = (n = 1) => T[Math.min(p + n, T.length - 1)], ist = (w) => T[p].w === w && T[p].a !== 'text' && T[p].a !== 'zahl';
    const fehler = (text, tok = T[p], h = '') => { throw new CppFehler(text, tok.z, tok.sp, h); };
    const nimm = (w) => ist(w) ? T[p++] : null;
    const muss = (w, h) => { if (ist(w)) return T[p++]; const v = T[Math.max(0, p - 1)]; const am = w === ';' || w === ')' ? { z: v.z, sp: v.sp + String(v.w).length } : T[p]; fehler(w === ';' ? 'Hier fehlt ein Semikolon.' : `Erwartet wird ${w}, gefunden ${T[p].w}.`, am, h || (w === ';' ? 'Jede Anweisung endet mit ;' : w === '}' ? 'Zu jeder { gehört eine }.' : w === ')' ? 'Zu jeder ( gehört eine ).' : '')); };
    const mussName = (was) => { if (T[p].a !== 'name') fehler(`Hier fehlt ein Name für ${was}, gefunden ${T[p].w}.`); if (TYP.has(T[p].w) || VOR.has(T[p].w)) fehler(`${T[p].w} ist ein reserviertes Wort und kein Name.`); return T[p++]; };
    const typBeginn = (n = 0) => { const t = schau(n); return t.a === 'name' && (TYP.has(t.w) || VOR.has(t.w) || (klassen.has(t.w) && (schau(n + 1).a === 'name' || schau(n + 1).w === '&'))) ; };
    function typ() {
      let konst = false; while (VOR.has(T[p].w)) { if (/^const/.test(T[p].w)) konst = true; p++; }
      if (ist('std') && schau().w === '::') p += 2; const t = T[p]; if (t.a !== 'name' || (!TYP.has(t.w) && !klassen.has(t.w))) fehler(`${t.w} ist kein bekannter Typ.`, t, 'Bekannt sind float, int, bool, void und deine eigenen Klassen.'); p++;
      if (t.w === 'unsigned') nimm('int'); if (ist('const')) { konst = true; p++; }
      return { t: t.w === 'size_t' || t.w === 'unsigned' ? 'int' : klassen.has(t.w) ? { klasse: klassen.get(t.w) } : t.w, konst };
    }
    // ---- Namen. Jede Variable ist eine Schachtel {v}. Lokale liegen im Rahmen r.
    const melde = (tok, v) => { const g = gebiete[gebiete.length - 1]; if (g.has(tok.w)) fehler(`${tok.w} ist hier schon vergeben.`, tok, 'Jeder Name darf in einem Bereich nur einmal vorkommen. Lass beim zweiten Mal den Typ weg, wenn du nur den Wert ändern willst.'); g.set(tok.w, v); };
    const lokal = (tok, t, konst) => { const s = frameGr++; hoch = Math.max(hoch, frameGr); melde(tok, { t, konst, s }); return s; };
    const suche = (n) => { for (let i = gebiete.length - 1; i >= 0; i--) if (gebiete[i].has(n)) return gebiete[i].get(n); return null; };
    // ---- Ausdrücke: {t, w(r) Wert, b(r) Schachtel, konst, tok}
    const lies = (e) => e.w || ((b) => (r) => b(r).v)(e.b);
    const zahl = (e, was = 'Hier') => { if (!istZahl(e.t)) fehler(`${was} wird eine Zahl erwartet, aber der Ausdruck hat den Typ ${name(e.t)}.`, e.tok); return lies(e); };
    const passt = (e, t, tok) => {
      if (istZahl(t)) { if (e.t === 'void') fehler('Diese Funktion gibt keinen Wert zurück.', e.tok); const w = zahl(e, 'Für ' + t), k = wandel(e.t, t); if (t === 'int' && (e.t === 'float' || e.t === 'double') && !e.gewollt) warnungen.push({ zeile: (tok || e.tok).z, text: 'Eine Kommazahl wird in int gespeichert. Die Nachkommastellen fallen weg.' }); return e.t === t ? w : (r) => k(w(r)); }
      if (name(e.t) !== name(t)) fehler(`Der Typ ${name(e.t)} passt nicht zu ${name(t)}.`, e.tok); return lies(e);
    };
    const gemeinsam = (a, b) => a === 'double' || b === 'double' ? 'double' : a === 'float' || b === 'float' ? 'float' : 'int';
    function rechne(o, a, b, tok) {
      const x = zahl(a, `Bei ${o}`), y = zahl(b, `Bei ${o}`), t = gemeinsam(a.t, b.t), f = t === 'float' ? Math.fround : (v) => v; let w;
      if (o === '+') w = (r) => f(x(r) + y(r)); if (o === '-') w = (r) => f(x(r) - y(r)); if (o === '*') w = (r) => f(x(r) * y(r));
      if (o === '/') { if (t === 'int') { w = (r) => { const d = y(r); if (!d) throw new CppFehler('Division durch 0 mit ganzen Zahlen.', tok.z, tok.sp, 'In echtem C++ stürzt das Programm hier ab.'); return Math.trunc(x(r) / d); }; if (a.lit !== undefined && b.lit !== undefined && a.lit % b.lit) warnungen.push({ zeile: tok.z, text: `${a.lit} / ${b.lit} ergibt mit ganzen Zahlen ${Math.trunc(a.lit / b.lit)}. Schreibe ${a.lit}.f / ${b.lit}.f für Kommazahlen.` }); } else w = (r) => f(x(r) / y(r)); }
      if (o === '%') { if (t !== 'int') fehler('% gibt es nur für ganze Zahlen.', tok, 'Für float nimm std::fmod(a, b).'); w = (r) => { const d = y(r); if (!d) throw new CppFehler('Rest einer Division durch 0.', tok.z, tok.sp); return x(r) % d; }; }
      return { t, w, tok, gewollt: a.gewollt && b.gewollt };
    }
    const RANG = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
    function binaer(n) {
      if (n === RANG.length) return unaer(); let a = binaer(n + 1);
      while (T[p].a === 'op' && RANG[n].includes(T[p].w)) {
        const tok = T[p++], o = tok.w, b = binaer(n + 1);
        if (n >= 4) { a = rechne(o, a, b, tok); continue; }
        const x = zahl(a, `Bei ${o}`), y = zahl(b, `Bei ${o}`); let w;
        w = { '||': (r) => !!x(r) || !!y(r), '&&': (r) => !!x(r) && !!y(r), '==': (r) => +x(r) === +y(r), '!=': (r) => +x(r) !== +y(r), '<': (r) => x(r) < y(r), '>': (r) => x(r) > y(r), '<=': (r) => x(r) <= y(r), '>=': (r) => x(r) >= y(r) }[o];
        a = { t: 'bool', w, tok };
      }
      return a;
    }
    function ausdruck() {
      const a = binaer(0);
      if (ist('?')) { const tok = T[p++], x = ausdruck(); muss(':'); const y = ausdruck(), c = zahl(a), t = istZahl(x.t) ? gemeinsam(x.t, y.t) : x.t, u = passt(x, x.t === y.t ? x.t : t), v = passt(y, x.t === y.t ? y.t : t); return { t: x.t === y.t ? x.t : t, w: (r) => c(r) ? u(r) : v(r), tok }; }
      if (T[p].a === 'op' && /^([-+*/%])?=$/.test(T[p].w)) {
        const tok = T[p++], b = ausdruck(); if (!a.b) fehler('Links vom = muss eine Variable stehen.', a.tok); if (a.konst) fehler(`${a.name || 'Dieser Wert'} ist const und darf sich nicht ändern.`, a.tok, 'Entferne const oder lege eine neue Variable an.');
        if (a.t.feld) fehler('Ein ganzes Array lässt sich nicht mit = zuweisen.', a.tok); const w = passt(tok.w === '=' ? b : rechne(tok.w[0], { t: a.t, w: lies(a), tok: a.tok }, b, tok), a.t, tok), ziel = a.b;
        if (a.t.klasse) return { t: a.t, b: (r) => { const z = ziel(r), q = w(r); z.v = klon(q); return z; }, tok };
        return { t: a.t, b: (r) => { const v = w(r), z = ziel(r); z.v = v; return z; }, tok, zuweisung: true };
      }
      return a;
    }
    const klon = (o) => ({ f: Object.fromEntries(Object.entries(o.f).map(([k, s]) => [k, { v: s.v && s.v.f ? klon(s.v) : Array.isArray(s.v) ? s.v.map((x) => ({ v: x.v && x.v.f ? klon(x.v) : x.v })) : s.v }])) });
    function unaer() {
      const tok = T[p];
      if (nimm('-')) { const e = unaer(), w = zahl(e); return { t: e.t === 'bool' ? 'int' : e.t, w: (r) => -w(r), tok, lit: e.lit !== undefined ? -e.lit : undefined }; }
      if (nimm('+')) return unaer(); if (nimm('!')) { const e = unaer(), w = zahl(e); return { t: 'bool', w: (r) => !w(r), tok }; }
      if (ist('++') || ist('--')) { p++; const e = unaer(); return schritt(e, tok.w === '++' ? 1 : -1, true, tok); }
      if (ist('*') || ist('&')) fehler('Zeiger kommen in diesem Kurs nicht vor.', tok, 'Die Simulation versteht nur den Kursumfang. Der echte Compiler am Mac kann mehr.');
      if (ist('(') && typBeginn(1) && schau(2).w === ')') { p++; const t = typ().t; muss(')'); const e = unaer(), k = wandel(e.t, t), w = zahl(e); return { t, w: (r) => k(w(r)), tok, gewollt: true }; }
      return nach(einfach());
    }
    const schritt = (e, d, vor, tok) => { if (!e.b) fehler(`${tok.w} braucht eine Variable.`, tok); if (e.konst) fehler(`${e.name || 'Dieser Wert'} ist const und darf sich nicht ändern.`, tok); zahl(e); const b = e.b, f = e.t === 'float' ? Math.fround : (v) => v; return { t: e.t, w: (r) => { const s = b(r), a = s.v; s.v = f(a + d); return vor ? s.v : a; }, tok, zuweisung: true }; };
    function nach(e) {
      for (;;) {
        const tok = T[p];
        if (nimm('[')) { if (!e.t.feld) fehler(`${e.name || 'Dieser Wert'} ist kein Array.`, tok); const i = ausdruck(); muss(']'); if (i.t !== 'int' && i.t !== 'bool') fehler('Der Index muss eine ganze Zahl sein.', i.tok, 'Wandle um: (int)wert'); const a = lies(e), n = lies(i); e = { t: e.t.feld, konst: e.konst, name: e.name, tok, b: (r) => { const f = a(r), k = n(r), s = f[k]; if (!s) throw new CppFehler(`Index ${k} liegt außerhalb des Arrays. Erlaubt sind 0 bis ${f.length - 1}.`, tok.z, tok.sp, 'Echtes C++ prüft das nicht und liest dann fremden Speicher.'); return s; } }; }
        else if (nimm('.')) { if (!e.t.klasse) fehler(`${e.name || 'Dieser Wert'} ist kein Objekt.`, tok); const n = mussName('ein Mitglied'), K = e.t.klasse, o = lies(e); e = mitglied(K, n, o, inKlasse === K, e.konst); }
        else if (ist('++') || ist('--')) { p++; e = schritt(e, tok.w === '++' ? 1 : -1, false, tok); } else return e;
      }
    }
    function mitglied(K, n, o, innen, konst) {
      const m = K.glieder.get(n.w); if (!m) fehler(`${K.name} hat kein Mitglied mit dem Namen ${n.w}.`, n); if (m.privat && !innen) fehler(`${n.w} ist private in ${K.name}.`, n, 'Von außen darfst du nur benutzen, was unter public: steht.');
      if (m.fn) return aufruf(m.fn, n, o); return { t: m.t, konst: m.konst || konst, name: n.w, tok: n, b: (r) => o(r).f[n.w] };
    }
    function argumente() { muss('('); const a = []; if (!ist(')')) do a.push(ausdruck()); while (nimm(',')); muss(')'); return a; }
    function aufruf(F, tok, dies) {
      const a = argumente(); if (a.length !== F.par.length) fehler(`${tok.w} braucht ${F.par.length} Werte, bekommt aber ${a.length}.`, tok, `Aufbau: ${name(F.t)} ${tok.w}(${F.par.map((x) => name(x.t) + (x.ref ? '&' : '') + ' ' + x.n).join(', ')})`);
      const h = a.map((e, i) => { const P = F.par[i]; if (P.ref) { if (!e.b) { if (P.konst) { const w = passt(e, P.t); return (r) => ({ v: w(r) }); } fehler(`${P.n} ist eine Referenz und braucht eine Variable, keinen festen Wert.`, e.tok); } if (name(e.t) !== name(P.t)) fehler(`Der Typ ${name(e.t)} passt nicht zu ${name(P.t)}&.`, e.tok); if (e.konst && !P.konst) fehler('Ein const-Wert kann nicht verändert werden.', e.tok); return e.b; } if (P.t.feld) { if (!e.t.feld) fehler(`${P.n} erwartet ein Array.`, e.tok); const w = lies(e); return (r) => ({ v: w(r) }); } const w = passt(e, P.t); return P.t.klasse ? (r) => ({ v: klon(w(r)) }) : (r) => ({ v: w(r) }); });
      return { t: F.t, tok, aufruf: true, w: (r) => { const n = new Array(F.gr); n[0] = dies ? dies(r) : null; for (let i = 0; i < h.length; i++) n[i + 1] = h[i](r); return ruf(F, n, tok); } };
    }
    let tiefe = 0; const ruf = (F, n, tok) => { if (!F.koerper) throw new CppFehler(`${F.n} hat keinen Inhalt.`, tok.z, tok.sp); if (++tiefe > 400) { tiefe = 0; throw new CppFehler('Zu viele Aufrufe ineinander. Ruft sich die Funktion selbst auf?', tok.z, tok.sp); } const e = F.koerper(n); tiefe--; if (e === undefined && F.t !== 'void') throw new CppFehler(`${F.n} endet ohne return.`, F.z, 1, `Die Funktion verspricht einen Wert vom Typ ${name(F.t)}.`); return e; };
    function einfach() {
      const t = T[p];
      if (t.a === 'zahl') { p++; const v = t.ty === 'float' ? Math.fround(t.w) : t.w; return { t: t.ty, w: () => v, tok: t, lit: t.w }; }
      if (t.a === 'text') fehler('Text darf nur als erster Wert in zeige("Name", wert) stehen.');
      if (nimm('(')) { const e = ausdruck(); muss(')'); return { ...e, zuweisung: false }; }
      if (t.a !== 'name') fehler(t.a === 'ende' ? 'Das Programm endet mitten in einer Anweisung.' : `${t.w} kommt hier unerwartet.`, t, t.w === '}' || t.w === ')' ? 'Vielleicht ist eine Klammer zu viel oder vorher fehlt etwas.' : '');
      if (t.w === 'true' || t.w === 'false') { p++; const v = t.w === 'true'; return { t: 'bool', w: () => v, tok: t }; }
      if (t.w === 'static_cast') { p++; muss('<'); const z = typ().t; muss('>'); muss('('); const e = ausdruck(); muss(')'); const k = wandel(e.t, z), w = zahl(e); return { t: z, w: (r) => k(w(r)), tok: t, gewollt: true }; }
      if (istZahl(t.w) && schau().w === '(') { p += 2; const e = ausdruck(); muss(')'); const k = wandel(e.t, t.w), w = zahl(e); return { t: t.w, w: (r) => k(w(r)), tok: t, gewollt: true }; }
      p++; let n = t, std = false; if (t.w === 'std' && ist('::')) { p++; n = mussName('eine Funktion'); std = true; }
      if (ist('(') && !std) {
        if (n.w === 'zeige') { p++; const s = T[p]; if (s.a !== 'text') fehler('zeige braucht zuerst einen Text in Anführungszeichen.', s, 'Beispiel: zeige("Frequenz", frequenz);'); p++; muss(','); const e = ausdruck(), w = zahl(e, 'Zum Anzeigen'); muss(')'); return { t: 'void', tok: n, aufruf: true, w: (r) => { aus.push({ name: s.w, wert: +w(r) }); if (aus.length > 500) throw new CppFehler('Mehr als 500 Ausgaben. Steht zeige in einer Endlosschleife?', n.z, n.sp); } }; }
        const g = inKlasse && inKlasse.glieder.get(n.w); if (g && g.fn) return aufruf(g.fn, n, (r) => r[0]); if (funktionen.has(n.w)) return aufruf(funktionen.get(n.w), n);
      }
      if (ist('(')) {
        const kern = n.w.replace(/f$/, ''), k1 = EIN1.includes(n.w) ? n.w : EIN1.includes(kern) ? kern : null, k2 = Object.hasOwn(EIN2, n.w) ? n.w : Object.hasOwn(EIN2, kern) ? kern : null;
        if (k1) { const [e, ...r] = argumente(); if (!e || r.length) fehler(`${n.w} braucht genau einen Wert.`, n); const w = zahl(e), f = Math[k1 === 'fabs' ? 'abs' : k1 === 'exp2' ? 'pow' : k1], d = e.t === 'double'; if (k1 === 'exp2') return { t: d ? 'double' : 'float', tok: n, w: (x) => Math.fround(2 ** w(x)) }; return { t: k1 === 'abs' && e.t === 'int' ? 'int' : d ? 'double' : 'float', tok: n, w: d ? (x) => f(w(x)) : (x) => Math.fround(f(w(x))) }; }
        if (k2) { const a = argumente(); if (a.length !== 2) fehler(`${n.w} braucht zwei Werte.`, n); const x = zahl(a[0]), y = zahl(a[1]), f = EIN2[k2]; return { t: 'float', tok: n, w: (r) => Math.fround(f(x(r), y(r))) }; }
        fehler(`Die Funktion ${n.w} ist unbekannt.`, n, 'Prüfe die Schreibweise. Funktionen müssen weiter oben stehen als ihr Aufruf.');
      }
      const v = suche(n.w); if (v) { if (v.s !== undefined) { const s = v.s; return { t: v.t, konst: v.konst, name: n.w, tok: n, b: (r) => r[s] }; } const s = v.schachtel; return { t: v.t, konst: v.konst, name: n.w, tok: n, b: () => s }; }
      if (inKlasse && inKlasse.glieder.has(n.w)) return mitglied(inKlasse, n, (r) => r[0], true);
      fehler(`Der Name ${n.w} ist unbekannt.`, n, 'Vielleicht ein Tippfehler? C++ unterscheidet Groß- und Kleinschreibung. Variablen müssen vor der ersten Benutzung angelegt sein.');
    }
    // ---- Anfangswerte
    function anfang(t, tok) {
      if (t.feld) { const n = t.n, e = anfang(t.feld, tok); return () => Array.from({ length: n }, () => ({ v: e() })); }
      if (t.klasse) { const K = t.klasse; return () => { const o = { f: {} }; for (const [n, m] of K.glieder) if (!m.fn) o.f[n] = { v: m.init([o]) }; return o; }; }
      return () => t === 'bool' ? false : 0;
    }
    function deklaration(anlegen) {              // nach dem Typ: name [= wert] {, name ...} ;
      const g = typ(), taten = []; if (g.t === 'void') fehler('Eine Variable kann nicht void sein.', T[p - 1]);
      do {
        let ref = !!nimm('&'), n = mussName('die Variable'), t = g.t;
        if (nimm('[')) { const e = ist(']') ? null : ausdruck(); muss(']'); let z = e ? lies(e)([]) : -1; if (e && (!Number.isInteger(z) || z < 1 || z > 200000)) fehler('Die Größe eines Arrays muss eine feste ganze Zahl ab 1 sein.', n); t = { feld: g.t, n: z }; }
        let w = null, gesetzt = false;
        if (ist('=') || ist('{')) {
          const tk = T[p]; nimm('='); gesetzt = true;
          if (nimm('{')) { const l = []; if (!ist('}')) do { if (ist('}')) break; l.push(ausdruck()); } while (nimm(',')); muss('}'); if (t.feld) { if (t.n < 0) t.n = l.length; if (l.length > t.n) fehler(`${l.length} Werte passen nicht in ein Array mit ${t.n} Plätzen.`, tk); const h = l.map((e) => passt(e, t.feld)), a0 = anfang(t.feld), N = t.n; w = (r) => Array.from({ length: N }, (_, i) => ({ v: i < h.length ? h[i](r) : a0() })); } else if (l.length === 1) w = passt(l[0], t); else if (!l.length) w = anfang(t); else fehler('Zu viele Werte in den Klammern.', tk); }
          else { const e = ausdruck(); if (t === 'auto') t = e.t; if (ref) { if (!e.b) fehler('Eine Referenz braucht eine Variable.', e.tok); taten.push(anlegen(n, t, g.konst, e.b, true)); continue; } const q = passt(e, t, n); w = t.klasse ? (r) => klon(q(r)) : q; }
        }
        if (t === 'auto') fehler('auto braucht einen Anfangswert.', n); if (t.feld && t.n < 0) fehler('Das Array braucht eine Größe.', n); if (ref) fehler('Eine Referenz muss sofort auf eine Variable zeigen.', n);
        if (!gesetzt && g.konst) fehler(`${n.w} ist const und braucht sofort einen Wert.`, n); if (!w) w = anfang(t, n); taten.push(anlegen(n, t, g.konst, w, false));
      } while (nimm(',')); muss(';'); return taten;
    }
    // ---- Anweisungen. Rückgabe: undefined weiter, BR, CO oder {r: Wert}
    const BR = {}, CO = {}; let runden = 0;
    const block = () => { muss('{'); gebiete.push(new Map()); const alt = frameGr, l = []; while (!ist('}')) { if (T[p].a === 'ende') fehler('Hier fehlt eine schließende Klammer }.', T[p], 'Zu jeder { gehört eine }.'); l.push(anweisung()); } p++; gebiete.pop(); frameGr = alt; return (r) => { for (let i = 0; i < l.length; i++) { const e = l[i](r); if (e !== undefined) return e; } }; };
    const bedingung = (wo) => { muss('('); const e = ausdruck(); if (e.zuweisung && e.b) warnungen.push({ zeile: e.tok.z, text: `In ${wo} steht ein einzelnes =. Das speichert einen Wert. Zum Vergleichen brauchst du ==.` }); const w = zahl(e, 'In der Bedingung'); muss(')'); return w; };
    const zaehle = (tok) => { if (++runden > 4e7) throw new CppFehler('Die Schleife läuft zu lange. Wird die Bedingung jemals falsch?', tok.z, tok.sp); };
    const lokalAnlegen = (n, t, konst, w, ref) => { const s = lokal(n, t, konst); return ref ? (r) => { r[s] = w(r); } : (r) => { r[s] = { v: w(r) }; }; };
    function anweisung() {
      const tok = T[p]; if (ist('{')) return block(); if (nimm(';')) return () => undefined;
      if (nimm('if')) { const c = bedingung('if'), a = anweisung(), b = nimm('else') ? anweisung() : null; return (r) => c(r) ? a(r) : b ? b(r) : undefined; }
      if (nimm('while')) { const c = bedingung('while'); schleife++; const a = anweisung(); schleife--; return (r) => { while (c(r)) { zaehle(tok); const e = a(r); if (e === BR) break; if (e !== undefined && e !== CO) return e; } }; }
      if (nimm('for')) { muss('('); gebiete.push(new Map()); const alt = frameGr; let i = () => undefined, c = () => true, s = () => undefined; if (!nimm(';')) { if (typBeginn()) { const d = deklaration(lokalAnlegen); i = (r) => { for (const x of d) x(r); }; } else { i = lies(ausdruck()); muss(';'); } } if (!ist(';')) c = zahl(ausdruck()); muss(';'); if (!ist(')')) { const l = [lies(ausdruck())]; while (nimm(',')) l.push(lies(ausdruck())); s = (r) => { for (const x of l) x(r); }; } muss(')'); schleife++; const a = anweisung(); schleife--; gebiete.pop(); frameGr = alt; return (r) => { for (i(r); c(r); s(r)) { zaehle(tok); const e = a(r); if (e === BR) break; if (e !== undefined && e !== CO) return e; } }; }
      if (nimm('return')) { if (ist(';')) { if (fkt.t !== 'void') fehler(`${fkt.n} muss einen Wert vom Typ ${name(fkt.t)} zurückgeben.`, tok); p++; return () => ({ r: undefined }); } const e = ausdruck(); if (fkt.t === 'void') fehler(`${fkt.n} ist void und darf keinen Wert zurückgeben.`, tok); const w = passt(e, fkt.t); muss(';'); return (r) => ({ r: w(r) }); }
      if (ist('break') || ist('continue')) { p++; if (!schleife) fehler(`${tok.w} gehört in eine Schleife.`, tok); muss(';'); return tok.w === 'break' ? () => BR : () => CO; }
      if (typBeginn()) { const d = deklaration(lokalAnlegen); return d.length === 1 ? d[0] : (r) => { for (const x of d) x(r); }; }
      if (nimm('else')) fehler('Zu diesem else gibt es kein if.', tok, 'Steht vor dem else ein überflüssiges Semikolon?');
      const e = ausdruck(); if (!e.zuweisung && !e.aufruf && !e.b) warnungen.push({ zeile: tok.z, text: 'Dieses Ergebnis wird nirgends benutzt.' }); else if (!e.zuweisung && !e.aufruf) warnungen.push({ zeile: tok.z, text: 'Diese Zeile bewirkt nichts.' }); muss(';'); const w = lies(e); return (r) => { w(r); };
    }
    // ---- Funktionen und Klassen
    function funktion(t, n, privat) {
      muss('('); const par = []; if (ist('void') && schau().w === ')') p++; if (!ist(')')) do { const y = typ(), ref = !!nimm('&'), m = mussName('den Parameter'); let pt = y.t; if (nimm('[')) { if (!ist(']')) p++; muss(']'); pt = { feld: y.t, n: 0 }; } par.push({ t: pt, konst: y.konst, ref, n: m.w, tok: m }); } while (nimm(',')); muss(')'); nimm('const'); nimm('override');
      const F = { n: n.w, t: t.t, par, privat, z: n.z, gr: 1, koerper: null }; return F;
    }
    function koerper(F) {
      const altF = fkt, altG = frameGr, altH = hoch; fkt = F; frameGr = 1; hoch = 1; gebiete.push(new Map()); for (const x of F.par) lokal(x.tok, x.t, x.konst); const b = block(); gebiete.pop(); F.gr = Math.max(hoch, 1); fkt = altF; frameGr = altG; hoch = altH;
      F.koerper = (r) => { const e = b(r); return e === undefined || e === BR || e === CO ? undefined : F.t === 'void' ? undefined : e.r; }; if (F.t === 'void') { const k = F.koerper; F.koerper = (r) => { k(r); return undefined; }; }
    }
    function klasse() {
      const art = T[p++].w, n = mussName('die Klasse'), K = { name: n.w, glieder: new Map() }; if (klassen.has(n.w)) fehler(`${n.w} gibt es schon.`, n); klassen.set(n.w, K); muss('{'); let privat = art === 'class'; const spaeter = []; inKlasse = K; gebiete.push(new Map());
      while (!ist('}')) {
        if (T[p].a === 'ende') fehler(`Die Klasse ${n.w} wird nicht geschlossen.`, n, 'Eine Klasse endet mit };');
        if ((ist('public') || ist('private')) && schau().w === ':') { privat = ist('private'); p += 2; continue; }
        const s = p, t = typ(); nimm('&'); const m = mussName('das Mitglied'); if (K.glieder.has(m.w)) fehler(`${m.w} gibt es in ${n.w} schon.`, m);
        if (ist('(')) { const F = funktion(t, m, privat); K.glieder.set(m.w, { fn: F, privat }); if (nimm(';')) continue; const a = p; let tf = 0; do { if (ist('{')) tf++; if (ist('}')) tf--; if (T[p].a === 'ende') fehler('Hier fehlt eine schließende Klammer }.'); p++; } while (tf); spaeter.push([F, a, p]); }
        else { p = s; deklaration((q, ty, konst, w, ref) => { if (ref) fehler('Referenzen als Mitglied kommen im Kurs nicht vor.', q); K.glieder.set(q.w, { t: ty, konst, privat, init: w }); }); }
      }
      p++; if (!ist(';')) fehler('Nach der schließenden Klammer einer Klasse fehlt ein Semikolon.', T[p - 1], 'Eine Klasse endet mit };'); p++;
      const weiter = p; for (const [F, a, b] of spaeter) { p = a; koerper(F); if (p !== b) fehler('Die Klammern in dieser Funktion passen nicht zusammen.'); } p = weiter; inKlasse = null; gebiete.pop();
    }
    let aus = []; const start = []; gebiete.push(new Map([['abtastrate', { t: 'float', konst: true, schachtel: { v: 48000 } }]]));
    while (T[p].a !== 'ende') {
      if (ist('using')) { while (!ist(';') && T[p].a !== 'ende') p++; muss(';'); continue; } if (nimm(';')) continue; if (ist('class') || ist('struct')) { klasse(); continue; }
      if (ist('}')) fehler('Diese schließende Klammer ist zu viel.'); if (!typBeginn()) fehler(`${T[p].w} kann hier nicht stehen. Außerhalb von Funktionen sind nur Variablen, Funktionen und Klassen erlaubt.`, T[p], T[p].a === 'name' && !suche(T[p].w) ? 'Fehlt davor ein Typ wie float? Oder ist weiter oben eine } zu viel?' : '');
      const s = p, t = typ(); nimm('&'); const n = mussName('Variable oder Funktion');
      if (ist('(')) { const F = funktion(t, n, false), d = funktionen.get(n.w); if (d && d.koerper) fehler(`Die Funktion ${n.w} gibt es schon.`, n); if (d) { F.koerper = null; Object.assign(d, F); } else { if (gebiete[0].has(n.w)) fehler(`${n.w} ist schon vergeben.`, n); funktionen.set(n.w, F); } if (nimm(';')) continue; koerper(funktionen.get(n.w)); }
      else { p = s; start.push(...deklaration((q, ty, konst, w, ref) => { if (funktionen.has(q.w)) fehler(`${q.w} ist schon vergeben.`, q); const x = { v: null }; if (ref) fehler('Globale Referenzen kommen im Kurs nicht vor.', q); melde(q, { t: ty, konst, schachtel: x }); return () => { x.v = w(new Array(64)); }; })); }
    }
    return { warnungen, hat: (n) => funktionen.has(n) && !!funktionen.get(n).koerper, sr: (v) => { gebiete[0].get('abtastrate').schachtel.v = v; }, initialisiere: () => { aus = []; runden = 0; tiefe = 0; for (const s of start) s(); return aus; }, funktion: (n) => { const F = funktionen.get(n), tok = { z: F.z, sp: 1 }; return () => ruf(F, new Array(F.gr), tok); }, typ: (n) => funktionen.get(n) && name(funktionen.get(n).t) };
  }
  // Führt eine Übung aus: start() einmal, klang() für jedes Sample.
  function lauf(quelle, { sr = 48000, sekunden = 2, klang = false } = {}) {
    const e = { ok: false, ausgaben: [], samples: null, fehler: null, warnungen: [], sr, art: 'simulation' };
    try {
      const pr = uebersetze(quelle); e.warnungen = pr.warnungen;
      if (!pr.hat('start') && !pr.hat('klang')) throw new CppFehler('Es gibt weder start() noch klang(). Eine davon muss es geben.', 1); if (klang && !pr.hat('klang')) throw new CppFehler('Die Funktion klang() fehlt.', 1, 1, 'Setze die Übung zurück, wenn du sie versehentlich gelöscht hast.');
      pr.sr(sr); e.ausgaben = pr.initialisiere(); if (pr.hat('start')) pr.funktion('start')();
      if (pr.hat('klang')) { if (pr.typ('klang') !== 'float') throw new CppFehler('klang() muss float zurückgeben.', 1); const f = pr.funktion('klang'), n = Math.round(sr * sekunden), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(); e.samples = x; }
      e.ok = true;
    } catch (x) { if (!(x instanceof CppFehler)) { if (x instanceof RangeError) x = new CppFehler('Das Programm braucht zu viel Speicher oder ruft sich endlos selbst auf.', 1); else throw x; } e.fehler = { zeile: x.zeile, spalte: x.spalte, text: x.message, hinweis: x.hinweis }; }
    return e;
  }
  return { lauf, uebersetze };
})();
if (typeof module !== 'undefined') module.exports = { CppSim, CppFehler };
