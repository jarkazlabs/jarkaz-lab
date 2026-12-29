// Schreibt jede C++-Lektion als Ordner mit Aufgabe, Startcode und Lösung nach uebungen/.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), { LEKTIONEN_CPP } = require(W + '/app/js/lektionen-cpp.js');
const klar = (t) => t.replace(/<\/?b>/g, '**').replace(/<\/?code>/g, '`').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const slug = (t) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44).replace(/-$/, '');
for (const d of fs.readdirSync(W + '/uebungen')) if (/^\d\d-/.test(d)) fs.rmSync(W + '/uebungen/' + d, { recursive: true });
LEKTIONEN_CPP.forEach((l, i) => {
  const o = `${W}/uebungen/${String(i + 1).padStart(2, '0')}-${slug(l.titel)}`; fs.mkdirSync(o);
  fs.writeFileSync(o + '/uebung.cpp', l.start); fs.writeFileSync(o + '/loesung.cpp', l.loesung);
  fs.writeFileSync(o + '/AUFGABE.md', `# ${l.titel}\n\n**Hören:** ${klar(l.hoeren)}\n\n${klar(l.lesen)}\n\n## Aufgabe\n\n${klar(l.aufgabe)}\n\n**Erwartung:** ${klar(l.erwartung)}\n\n**Typischer Fehler:** ${klar(l.fehler)}\n\n## Hinweise\n\n${l.hilfen.map((h, n) => `${n + 1}. ${h.includes('\n') ? '\n\n   ```cpp\n   ' + h.replace(/\n/g, '\n   ') + '\n   ```' : klar(h)}`).join('\n')}\n\n## Im Terminal\n\n\`\`\`bash\ncd ~/Documents/jarkaz-lab/uebungen\n./ausfuehren.sh ${path.basename(o)}/uebung.cpp\n\`\`\`\n`);
});
console.log(LEKTIONEN_CPP.length, 'Übungen geschrieben');
