// Liest alle .json aus projekte/, prüft sie und schreibt app/js/projekte-daten.js.
// Unbrauchbare Dateien werden mit Grund übersprungen, damit eine kaputte Datei nie die ganze Seite aufhält.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), { Patch } = require(W + '/app/js/modell.js');
const zahl = (x) => typeof x === 'number' && Number.isFinite(x), text = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const slug = (t) => t.toLowerCase().replace(/\.json$/, '').replace(/\.jarkaz$/, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/^\d+[-_ ]+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projekt';
const liste = [], weg = [], da = new Set();
for (const datei of fs.readdirSync(W + '/projekte').filter((f) => f.endsWith('.json')).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))) {
  try {
    const roh = fs.readFileSync(`${W}/projekte/${datei}`, 'utf8'); if (roh.length > 2e5) throw new Error('größer als 200 KB'); const d = JSON.parse(roh); let art, daten;
    if (d.format === 'jarkaz-patch') { art = 'patch'; daten = JSON.parse(Patch.schreibe(Patch.lies(roh))); }
    else if (d.format === 'jarkaz-drift01') { if (d.version !== 1 || !d.parameter || !Object.values(d.parameter).every(zahl)) throw new Error('kein gültiges DRIFT-01-Preset'); art = 'drift'; daten = { format: d.format, version: 1, name: text(d.name, 80), parameter: d.parameter, oszillatoren: d.oszillatoren }; }
    else throw new Error('weder Patch noch DRIFT-01-Preset');
    let id = slug(datei), n = 2; while (da.has(id)) id = `${slug(datei)}-${n++}`; da.add(id);
    liste.push({ id, art, name: text(d.name, 80) || 'Ohne Titel', beschreibung: text(d.beschreibung, 280), von: text(d.von, 60), datum: /^\d{4}-\d\d-\d\d$/.test(d.datum) ? d.datum : '', daten });
  } catch (e) { weg.push(datei); console.log(`::warning file=projekte/${datei}::Übersprungen: ${e.message}`); }
}
fs.writeFileSync(W + '/app/js/projekte-daten.js', '// Erzeugt aus dem Ordner projekte/ durch werkzeuge/projekte_bauen.js\nconst PROJEKTE = ' + JSON.stringify(liste).replace(/</g, '\\u003c') + ';\n');
console.log(liste.length, 'Projekte,', weg.length, 'übersprungen');
