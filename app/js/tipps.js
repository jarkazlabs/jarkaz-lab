'use strict';
/* Tooltips für die ganze Oberfläche. Maus: kurz stehen bleiben. Tastatur: Fokus. Touch: Knopf „?“ und dann antippen.
   Jede Regel: [Selektor, (Element) => [Titel, Text, Probier-Idee]]. Die Karte auf dem Board hat eigene Texte. */
const Tipps = (() => {
  const wert = {
    'oszillator.frequenz': ['Tonhöhe des Oszillators: Schwingungen pro Sekunde. Doppelte Zahl klingt eine Oktave höher.', 'Stelle 110 ein, dann 220. Das ist genau eine Oktave.'],
    'oszillator.form': ['Bestimmt den Charakter. Sinus klingt weich wie Pfeifen, Dreieck etwas voller, Sägezahn hell und schnarrend.', 'Wechsle zu Sägezahn und beobachte die Linie im Signalfenster.'],
    'oszillator.hub': ['Wie stark das Kabel am Eingang Tonhöhe den Ton verbiegt. 1 Oktave ist viel, 0,1 ein leichtes Vibrato.', 'Stecke einen LFO in Tonhöhe und zieh den Hub langsam hoch.'],
    'lautstaerke.pegel': ['Wie laut das Signal weitergeht. 0 ist Stille, 1 ist unverändert.', 'Lieber niedrig anfangen und langsam aufdrehen.'],
    'lautstaerke.an': ['Schaltet den Ton an dieser Stelle durch oder stumm.', 'Du kannst dem Schalter im Fenster des Bausteins einen Taster wie S1 geben.'],
    'filter.grenzfrequenz': ['Alles oberhalb dieser Grenze wird leiser. Niedrig klingt dumpf, hoch klingt hell und offen.', 'Zieh langsam von links nach rechts. Das ist der klassische Synthesizer-Effekt.'],
    'filter.resonanz': ['Betont die Töne direkt an der Grenze. Viel Resonanz pfeift und klingt spitz.', 'Stelle 0,7 ein und bewege dann die Grenze.'],
    'filter.hub': ['Wie weit das Kabel am Eingang Steuerung die Grenze verschiebt, in Oktaven.', 'Stecke einen LFO in Steuerung: Der Klang beginnt zu atmen.'],
    'lfo.tempo': ['Wie schnell der LFO hin und her schwingt. 1 Hz ist einmal pro Sekunde.', '5 Hz ergibt Vibrato, 0,1 Hz ein langsames Wandern.'],
    'lfo.tiefe': ['Wie weit der LFO ausschlägt. Bei 0 bewegt sich nichts.', 'Beginne bei 0,2 und steigere langsam.'],
    'huellkurve.attack': ['Zeit vom Drücken bis zur vollen Stärke. Kurz ist ein Anschlag, lang ein Einblenden.', 'Vergleiche 0,01 s mit 2 s.'],
    'huellkurve.decay': ['Zeit, in der der Klang nach dem Anschlag auf den Haltewert Sustain fällt.', 'Kurz einstellen und Sustain niedrig: Es klingt gezupft.'],
    'huellkurve.sustain': ['Stärke, die gehalten wird, solange du drückst.', '0 bedeutet: Der Ton verschwindet, obwohl du noch drückst.'],
    'huellkurve.release': ['Zeit zum Ausklingen nach dem Loslassen.', 'Mit 3 s schwebt der Ton lange nach.'],
    'taster.nummer': ['Welcher Taster des Boards diesen Baustein bedient, S1 bis S16.', 'Die Taster findest du unten in der schwarzen Leiste.'],
    'taster.rastend': ['Aus: wirkt nur, solange du drückst. An: ein Druck schaltet ein, der nächste aus.', 'Für lang gehaltene Klänge ist Rasten bequem.'],
    'led.nummer': ['Welche Leuchtdiode den Wert als Helligkeit zeigt, D1 bis D16.', 'Mit einem LFO am Eingang pulsiert das Licht.'],
  };
  Object.assign(wert, {
    'knob.min': ['Zahl bei ganz nach links gedrehtem Regler.', 'Min darf größer sein als Max. Dann wirkt der Regler umgekehrt.'], 'knob.max': ['Zahl bei ganz nach rechts gedrehtem Regler.'], 'knob.curve': ['Verteilt den Weg. 0 ist gleichmäßig. Nach rechts hast du unten mehr Feingefühl, das passt gut zu Hertz.', 'Stelle 0,5 ein und drehe eine Frequenz.'],
    'knob.stellung': ['Hier drehst du am Bildschirm. Nach oben oder unten ziehen.', 'Mit Shift geht es feiner. Doppeltipp stellt die Mitte ein.'], 'knob.pin': ['Welcher echte Regler gehört dazu? Wähle einen aus oder nimm „Am Board antippen“ und bewege ihn. Auf dem Pedal gibt es auch das Expression-Pedal, am Eurorack vier CV-Eingänge.', 'Der Kasten „Dev_Kit“ zeigt, was schon belegt ist.'],
    'zahl.wert': ['Diese Zahl geht an alle Ziele, die du verbindest.'], 'skala.min': ['Ergebnis, wenn der Eingang ganz unten ist.'], 'skala.max': ['Ergebnis, wenn der Eingang ganz oben ist.'], 'skala.curve': ['Verbiegt den Weg von Min nach Max. 0 ist gerade.'], 'skala.bereich': ['Welchen Bereich das ankommende Signal hat. Ein LFO geht von -1 bis 1, eine Hüllkurve von 0 bis 1.'],
    'ladder.grenzfrequenz': ['Ab hier wird abgeschnitten.', 'Stecke einen Knob hinein und dreh langsam auf.'], 'ladder.resonanz': ['Betont die Töne an der Grenze. Ganz oben pfeift das Filter.', 'Stelle 0,7 ein und bewege die Frequenz.'], 'ladder.modus': ['Low-Pass lässt Tiefes durch, High-Pass Hohes, Band-Pass nur die Mitte.'], 'ladder.steilheit': ['Wie hart abgeschnitten wird. 24 dB klingt kräftiger, 12 dB offener.'],
    'metronom.tempo': ['Schläge pro Minute.', 'Verbinde den Takt mit dem Gate einer Hüllkurve.'],
  });
  wert['taster.nummer'] = ['Welcher Taster des Boards gehört dazu? Wähle einen aus oder nimm „Am Board antippen“ und drücke ihn. Kippschalter und Gates gehen auch.', 'Der gelbe Knopf im Kasten geht auch ohne Pin.']; wert['led.nummer'][0] = 'Welche Leuchtdiode zeigt den Wert als Helligkeit? Die dreifarbige hat je einen Pin für Rot, Grün und Blau.'; wert['cvout.nummer'] = ['An welcher Buchse die Spannung herauskommt.', 'Verbinde einen LFO: 0 wird zu 0 Volt, 1 zu 5 Volt.'];
  Object.assign(wert, {
    'eingang.quelle': ['Woher der Klang kommt: drei Testklänge, eine eigene Datei oder Mikrofon und Interface.', 'Gezupfte Töne zeigen Echos am besten, die Fläche zeigt Körner.'], 'eingang.pegel': ['Wie stark der Klang in den Patch geht. 1 ist unverändert.', 'Kommt dein Instrument leise an, geh bis 2.'],
    'delay.zeit': ['Abstand zwischen Original und Echo.', 'Unter 0,05 s klingt es nach Blech, ab 0,3 s nach Schlucht. Beim Ziehen rutscht die Tonhöhe.'], 'delay.feedback': ['Wie viel vom Echo noch einmal wiederholt wird. 0 ist ein einziges Echo.', 'Bei 0,9 türmen sich die Echos auf.'], 'delay.ton': ['Dämpft hohe Anteile bei jeder Wiederholung.', '1000 Hz klingt nach altem Bandgerät.'], 'delay.mix': ['Links nur das Original, rechts nur das Echo.'],
    'microloop.laenge': ['Wie lang das gefangene Stück ist.', '0,125 s passt zum Testklang Schlagzeug.'], 'microloop.anzahl': ['Wie oft das Stück wiederholt wird, bevor ein neues gefangen wird.', 'Bei 1 und rückwärts läuft alles stückweise verkehrt herum.'], 'microloop.tonhoehe': ['Spielt das Stück schneller oder langsamer. 12 Halbtöne sind eine Oktave.', '7 ergibt eine Quinte.'], 'microloop.richtung': ['Spielt das Stück vorwärts, rückwärts oder abwechselnd.'], 'microloop.mix': ['Links nur das Original, rechts nur die Schleife.'],
    'granular.groesse': ['Wie lang jedes Korn ist.', 'Unter 0,03 s knistert es, ab 0,3 s erkennst du die Töne wieder.'], 'granular.dichte': ['Wie viele Körner pro Sekunde starten.', 'Zieh langsam von 2 auf 40.'], 'granular.streuung': ['Wie weit die Körner in die Vergangenheit greifen.', 'Bei 0 folgen sie dem Original, bei 3 s mischt sich alles.'], 'granular.tonhoehe': ['Verschiebt alle Körner in Halbtönen.'], 'granular.oktaven': ['Anteil der Körner, die eine Oktave höher oder tiefer springen.', '0,3 macht es glitzernd.'], 'granular.mix': ['Links nur das Original, rechts nur die Körner.'],
    'hall.laenge': ['Wie lange der Raum nachklingt.', '2 s ist ein Saal, 10 s eine Kathedrale, 30 s eine Fläche.'], 'hall.ton': ['Dämpft die Höhen im Raum. Niedrig klingt warm und weit weg.'], 'hall.mix': ['Links nur das Original, rechts nur der Raum.'],
  });
  const DRIFT = { 1: ['Der tiefste Ton des Instruments. Die Klaviatur spielt von hier aus nach oben.', '55 Hz ist sehr tief, 110 Hz ein guter Start.'], 2: ['Lautstärke von DRIFT 01, zusätzlich zum Regler ganz oben.', 'Beginne leise.'], 3: ['Verstimmt die drei Oszillatoren leicht gegeneinander. Dadurch beginnt der Klang zu schweben und wirkt breiter.', 'Bei 0 klingt es starr, ab etwa 5 Cent lebt es.'], 4: ['Mischt von weich zu schnarrend.', 'Dreh sie auf und öffne danach das Filter.'], 5: ['Wie weit die Tonhöhe von selbst wandert, wie bei alten Synthesizern.', 'Ganz aufdrehen und einen Ton länger halten.'], 6: ['Wie schnell die Tonhöhe wandert.', 'Langsam wirkt lebendig, schnell wirkt nervös.'], 7: ['Bestimmt, wie hell der Klang ist. Unten dumpf, oben offen.', 'Halte einen Ton und dreh langsam auf.'], 8: ['Betont die Töne an der Filtergrenze.', 'Auf 0,7 stellen und dann das Filter bewegen.'] };
  const HAUPT = { start: ['Start', 'Hier spielst du sofort los und siehst, welche Lektion als Nächstes kommt.'], patch: ['Bauen', 'Der Patch-Editor. Du verbindest Kästen mit Kabeln und baust so deinen eigenen Klang.'], projekte: ['Projekte', 'Fertige Klänge zum Anhören und Weiterbauen, jeder mit eigenem Link.'], code: ['Code', 'Kleine C++-Programme, die Klang erzeugen. Ändern, ausführen, hören.'], board: ['Board', 'Das gewählte Board zum Anfassen am Bildschirm. Jedes Teil hat eine Erklärung.'], hilfe: ['Nachschlagen', 'Fehlersuche, Begriffe von A bis Z und Quellen.'] };
  const NAMEN = { audio: 'Audio', steuer: 'Steuersignal', gate: 'Gate', wert: 'Zahl', alles: 'beliebiges Signal' }, FARBE = { audio: 'Orange', steuer: 'Blau', gate: 'Gelb', wert: 'Grau' };
  const baustein = (el) => Patch.finde(Editor.patch, el.closest('.kasten')?.dataset.id);
  const palette = { oszillator: 'Der Anfang jedes Klangs.', lautstaerke: 'Setze sie vor den Audioausgang.', mixer: 'Nötig, sobald du mehrere Oszillatoren hören willst.', filter: 'Mit einem Sägezahn hörst du die Wirkung am besten.', lfo: 'Stecke ihn in einen blauen Eingang.', huellkurve: 'Braucht einen Taster am Eingang Gate.', taster: 'Verbinde ihn mit einer Hüllkurve.', led: 'Verbinde einen LFO damit.', knob: 'Ziehe ein Kabel in eine Frequenz.', eingang: 'Der Anfang jedes Effektgeräts.', delay: 'Setze es zwischen Eingang und Ausgang.', microloop: 'Klingt mit Schlagzeug am deutlichsten.', granular: 'Verbinde beide Ausgänge, dann wird es breit.', hall: 'Kommt meistens zuletzt.', ausgang: 'Ohne ihn hörst du nichts.' };
  const text = (t, x, p) => () => [t, x, p], p1 = (b, id) => Editor.patch.kabel.some((k) => k.nach === b.id && k.ein === id);

  const REGELN = [
    // Kopf
    ['#marke', text('JARKAZ LAB', 'Zurück zur Startseite.')],
    ['#boardwahl', () => ['Board wählen', `Für welches Board baust du? ${BOARDS[Boards.jetzt].fuer}`, 'Dein Patch bleibt beim Wechsel erhalten. Fehlt ein Regler, sagt dir der Editor Bescheid.']],
    ['.grenzen', text('Was passt auf das Board?', 'Zählt Regler, Taster und Klangspeicher, die dein Patch benutzt. Antippen zeigt alles genau.')],
    ['#nav button', (e) => HAUPT[e.dataset.v]],
    ['#hilfeknopf', text('Was ist das?', 'Schaltet die Hilfe ein. Danach tippst du auf irgendetwas und bekommst es erklärt, ohne dass etwas ausgelöst wird.')],
    ['#laut,[for=laut]', text('Lautstärke', 'Gesamtlautstärke der App. Sie verändert deinen Klang nicht, nur wie laut du ihn hörst.', 'Mit Kopfhörern leise beginnen.')],
    ['#pegel', text('Pegel', 'Zeigt, wie stark das Signal gerade ist. Kein Ausschlag heißt: Es kommt nichts an.')],
    ['#ton', () => TonMotor.laeuft ? ['Ton aus', 'Hält den Klang sofort an. Deine Einstellungen bleiben.'] : ['Ton an', 'Startet den Klang. Browser erlauben Ton erst nach einem Klick, deshalb gibt es diesen Knopf.']],
    // Start
    ['#los', text('Geführte Lektion', 'Führt dich Schritt für Schritt. Jeder Schritt wird abgehakt, sobald er klappt.')],
    ['#freiprojekte', text('Fertige Klänge', 'Öffnet die Projekte. Dort liegt auch DRIFT 01 mit Klaviatur.')],
    ['#freipatch', text('Fertigen Klang umbauen', 'Öffnet einen Patch mit drei Stimmen, Filter und LFO. Du kannst alles verändern.', 'Mit Rückgängig kommst du immer zurück.')],
    ['#freicode', text('Code ausprobieren', 'Öffnet ein kurzes Programm, das schon klingt.')],
    ['#freiboard', text('Board erkunden', 'Öffnet die Platine. Fahre über ein Teil oder tippe es im Modus Erklären an.')],
    ['#minihell', text('Dumpf bis hell', 'Bewegt das Filter von DRIFT 01.', 'Halte eine Taste und zieh nach rechts.')],
    ['#minidrift', text('Ruhig bis lebendig', 'Lässt die Tonhöhe leicht wandern. Der Klang wirkt dadurch weniger starr.')],
    ['#kapitel summary', text('Kapitel', 'Tippen zeigt die Lektionen. Der Balken zeigt, wie viel du geschafft hast.')],
    ['#kapitel li button', text('Lektion öffnen', 'Du kannst jederzeit springen. Übersprungene Lektionen lassen sich nachholen.')],
    // Patch-Kopf
    ['#patchname', text('Name', 'So heißt dein Patch in der Liste. Antippen und schreiben.')],
    ['#rueck', text('Rückgängig', 'Nimmt den letzten Schritt zurück. Bis zu 100 Schritte. Auch mit Cmd und Z.')],
    ['#vor', text('Wiederholen', 'Holt einen zurückgenommenen Schritt wieder. Auch mit Shift, Cmd und Z.')],
    ['.patchkopf .voll', text('Sichern', 'Legt den Patch unter seinem Namen in diesem Browser ab.', 'Für ein anderes Gerät: Mehr, Als Datei sichern.')],
    ['.patchkopf .zeile>select', text('Öffnen', 'Deine gesicherten Patches und fertige Beispiele.', '„Vibrato“ und „Atmendes Filter“ zeigen gut, was ein LFO kann.')],
    ['.mehr summary', text('Mehr', 'Seltene Aktionen, zum Beispiel als Datei sichern oder öffnen.')],
    ['.mehr div button', (e) => ({ 'Leerer Patch': ['Leerer Patch', 'Beginnt mit einer leeren Fläche. Dein jetziger Patch bleibt unter Öffnen, Rettung.'], 'Als Datei sichern': ['Als Datei sichern', 'Speichert eine Datei, die du aufheben oder auf ein anderes Gerät mitnehmen kannst.'], 'Datei öffnen': ['Datei öffnen', 'Holt eine gesicherte Datei zurück. Kaputte Dateien werden abgelehnt, dein Klang bleibt dann, wie er ist.'], 'Als Text zeigen oder einfügen': ['Als Text', 'Zeigt den Patch als Text, zum Beispiel für eine Nachricht. Du kannst auch einen Text einfügen.'], 'Zurücksetzen': ['Zurücksetzen', 'Zurück zum Stand, den du zuletzt geöffnet oder gesichert hast.'] })[e.textContent]],
    ['#lektion summary', (e) => e.textContent.startsWith('Typ') ? ['Typischer Fehler', 'Klappt auf, was an dieser Stelle oft schiefgeht.'] : ['Was du erwarten kannst', 'Klappt auf, was du sehen und hören solltest.']],
    ['#reiter [data-r=signal]', text('Signalfenster', 'Zeigt oder versteckt das Fenster mit der Klanglinie.')],
    ['#reiter [data-r=info]', text('Info zum Baustein', 'Zeigt Erklärung, genaue Zahlen und Zuordnungen für den gewählten Kasten. In Lektionen ist es immer an.')],
    ['#reiter [data-r=cpp]', text('C++-Fenster', 'Zeigt deinen Patch als Programm. Jeder Kasten wird zu ein paar Zeilen Code.', 'Tippe auf einen Kasten, dann leuchten seine Zeilen.')],
    ['#plus', text('Auswahlmenü', 'Öffnet die Suche mit allen Bausteinen. Tippe die ersten Buchstaben, Enter fügt ein.', 'Schneller: Doppelklick auf die Fläche oder Taste N.')],
    ['.wahlmenue input', text('Suchen', 'Deutsche und englische Namen gehen, auch die aus Pure Data wie osc~.', 'Pfeiltasten wählen, Enter fügt ein, Escape schließt.')],
    ['.wahlmenue li[data-m]', (e) => { const m = MENUE.find((x) => x.name === e.dataset.m); return [m.name, TYPEN[m.typ].text]; }],
    ['.palette button', (e) => { const T = TYPEN[e.dataset.typ]; return [T.name, T.kurz + '. Antippen fügt ihn ein, Ziehen legt ihn an eine Stelle.', palette[e.dataset.typ]]; }],
    // Fläche
    ['.buchse', (e) => {
      const p = Editor.patch, b = baustein(e); if (!b) return null; const T = TYPEN[b.typ], ein = e.dataset.ein;
      if (!ein) { const a = Patch.ausgang(b.typ, e.dataset.aus), extra = { aktiv: 'Ist 1, solange die Hüllkurve nicht ganz unten ist.', steigend: 'Gibt beim Drücken einen kurzen Impuls.', fallend: 'Gibt beim Loslassen einen kurzen Impuls.', gehalten: 'Zählt die Sekunden, seit du drückst.', takt: 'Gibt am Anfang jeder Wiederholung einen kurzen Impuls.' }[a.id]; return [`Ausgang ${a.name}`, `${extra || `Hier kommt das Signal von ${Patch.titel(p, b.id)} heraus.`} ${FARBE[a.art]} heißt ${NAMEN[a.art]}.`, 'Ziehe ein Kabel zu einem Eingang. Lässt du es auf der freien Fläche los, öffnet sich das Auswahlmenü.']; }
      const i = T.alleEin.find((x) => x.id === ein), k = p.kabel.find((x) => x.nach === b.id && x.ein === ein), was = i.param ? 'Hier kannst du die Einstellung mit einem Kabel steuern. Dann gilt der Wert aus dem Kabel.' : { audio: 'Hier geht hörbarer Klang hinein.', steuer: 'Hier kommt ein Signal hinein, das etwas bewegt.', gate: 'Hier kommt an oder aus hinein, zum Beispiel von einem Taster.', alles: 'Hier passt Klang oder Bewegung hinein.' }[i.art];
      return [`Eingang ${i.name}`, `${was} ${k ? `Gerade steckt ${Patch.titel(p, k.von)} darin.` : 'Gerade steckt nichts darin.'}`, k ? null : { wert: 'Passt zu Knob, Number und Scale.', audio: 'Passt zu orangen Ausgängen.', steuer: 'Passt zu blauen Ausgängen, etwa vom LFO.', gate: 'Passt zu gelben Ausgängen.', alles: 'Eine Hüllkurve gibt dem Klang Anfang und Ende.' }[i.art]];
    }],
    ['.kabel', (e) => { const k = Editor.patch.kabel[+e.dataset.kabel]; return k && ['Kabel', `Trägt das Signal von ${Patch.titel(Editor.patch, k.von)} zu ${Patch.titel(Editor.patch, k.nach)}.`, 'Antippen zeigt das Signal. Entfernen mit der Taste Entf oder dem Knopf unten.']; }],
    ['.kasten .wert', (e) => { const b = baustein(e), id = $('[data-w]', e)?.dataset.w, i = b && Patch.info(b.typ, id); if (!i) return null; const w = b.typ === 'mixer' ? ['Wie laut dieser Eingang in die Mischung kommt.', 'Mehrere Pegel zusammen werden schnell laut. Bleib unter 0,5.'] : wert[`${b.typ}.${id}`]; if (!w) return null; const z = ['linear', 'log'].includes(i.art) && b.typ !== 'knob' ? ` Bereich: ${Patch.zeige(i, i.min)} bis ${Patch.zeige(i, i.max)}.` : ''; return [i.name, w[0] + z + (p1(b, id) ? ' Gerade bestimmt ein Kabel diesen Wert.' : ''), w[1]]; }],
    ['.druck', text('Button drücken', 'Wirkt wie der echte Taster auf dem Board.')],
    ['.dateiwahl', text('Datei wählen', 'Öffnet eine Audiodatei von diesem Gerät. Sie wird nirgends hochgeladen und läuft im Kreis.', 'Eine eigene Aufnahme zeigt am besten, ob dir ein Effekt gefällt.')],
    ['.mikroan', text('Eingang einschalten', 'Der Browser fragt dich um Erlaubnis. Nichts wird aufgezeichnet oder gesendet.', 'Erst Kopfhörer aufsetzen, sonst pfeift es.')],
    ['.mikroaus', text('Eingang ausschalten', 'Gibt Mikrofon oder Interface wieder frei.')],
    ['.geraet', text('Aufnahmegerät', 'Hier wählst du dein Interface statt des eingebauten Mikrofons.')],
    ['.klapp', text('Einklappen oder aufklappen', 'Eingeklappt bleibt nur der Titel. Die Kabel bleiben verbunden.')],
    ['.boardbild', text('Board öffnen', 'Zeigt die Platine groß. Dort kannst du dieselben Regler und Taster bedienen.')],
    ['.kasten .kopf', (e) => { const b = baustein(e); return b && [Patch.titel(Editor.patch, b.id), TYPEN[b.typ].text, 'Am Titel ziehen verschiebt den Kasten. Cmd und D verdoppelt ihn.']; }],
    ['.hinweis', text('Hinweis', 'Sagt dir, was noch fehlt, damit du etwas hörst.')],
    // Fenster
    ['.fgriff,#lgriff .zieh', text('Fenster verschieben', 'Hier festhalten und ziehen. Auch mit den Pfeiltasten.', 'Bei Signal, Baustein und Code setzt ein Doppelklick das Fenster zurück.')],
    ['#lgriff .dock', text('Andocken', 'Setzt die Lektion zurück an den linken Rand.')],
    ['.fknopf[aria-expanded]', (e) => e.getAttribute('aria-expanded') === 'true' ? ['Einklappen', 'Lässt nur die Titelleiste stehen.'] : ['Aufklappen', 'Zeigt den Inhalt wieder.']],
    ['.fknopf', text('Schließen', 'Blendet das Fenster aus. Signal und C++ holst du oben rechts zurück, die Einstellungen durch Antippen des Kastens.')],
    ['.signal', text('Signal', 'Die Linie zeigt den Klang: von links nach rechts vergeht Zeit, oben und unten ist der Ausschlag. Eng heißt hoher Ton, weit heißt tiefer Ton.', 'Tippe auf ein Kabel oder einen Kasten, um dort zu messen.')],
    ['.zuordnung select', (e) => { const l = e.getAttribute('aria-label') || ''; return l.startsWith('Regler') ? ['Drehregler zuordnen', 'Verbindet diesen Wert mit einem Regler in der schwarzen Leiste. Auf dem echten Board ist es derselbe Regler.'] : l.startsWith('Taster') ? ['Taster zuordnen', 'Dieser Taster schaltet dann den Ton an und aus.'] : ['Leuchtdiode zuordnen', 'Sie leuchtet, solange der Ton an ist.']; }],
    ['.zuordnung input', text('Genauer Wert', 'Zahl eintippen und Enter drücken. Komma und Punkt gehen beide.')],
    ['.weg button', (e) => e.textContent === 'Verdoppeln' ? ['Verdoppeln', 'Legt denselben Baustein noch einmal an, ohne Kabel. Auch mit Cmd und D.'] : ['Baustein entfernen', 'Löscht den Kasten und seine Kabel. Rückgängig holt ihn zurück.']],
    ['.f-code .cpp', text('Dein Patch als Code', 'Tippe auf eine Zeile, dann wird der passende Kasten markiert.')],
    ['.f-code .zeile button', text('Code mitnehmen', 'Kopieren oder als Datei mein_patch.hpp sichern. Damit entsteht später die Firmware für das Board.')],
    // Leiste und DRIFT
    ['.leiste .kf', (e) => { const n = +e.dataset.nr, f = Werk.funktion('VR' + n), t = Boards.teil('regler', n); return f ? [`${t.name}: ${f.name}`, `Steht auf ${f.wert}. Zum Drehen nach oben oder unten ziehen.`, 'Mit Shift geht es feiner. Doppelklick setzt zurück.'] : [`${t.name} ist frei`, { exp: 'Hier kommt ein Pedal an, das du mit dem Fuß bewegst.', cv: 'Hier kommt eine Spannung aus dem Rack an. Die Mitte ist 0 Volt.' }[t.art] || 'Dieser Regler hat noch keine Aufgabe.', `Hole einen Knob und wähle dort als Pin ${t.name}.`]; }],
    ['.df', (e) => { const n = [...e.parentElement.children].indexOf(e) + 1, f = Drift.funktion('VR' + n); return [f?.name || 'VR' + n, DRIFT[n][0] + ' Zum Drehen nach oben oder unten ziehen.', DRIFT[n][1]]; }],
    ['.taste', (e) => { const n = +(e.dataset.nr || /S(\d+)/.exec(e.textContent)?.[1] || 0), f = Werk.funktion('S' + n), t = Boards.teil('taster', n), nm = t && e.dataset.nr ? t.name : 'S' + n; return f ? [nm, `Drücken: ${f.name}.${$('.led', e) ? ' Das kleine Licht zeigt den Zustand.' : ''}`] : [`${nm} ist frei`, t?.art === 'fuss' ? 'Diesen Schalter trittst du mit dem Fuß. Er hat noch keine Aufgabe.' : t?.art === 'gate' ? 'Hier kommt ein An oder Aus aus dem Rack an.' : 'Dieser Taster hat noch keine Aufgabe.', 'Füge einen Baustein Taster ein und wähle dort diese Nummer.']; }],
    ['.kipper', (e) => { const k = Boards.d.kipp.find((x) => x.id === e.dataset.id); return [`Kippschalter ${k.id}`, `${k.lage.length} Stellungen: ${k.lage.join(', ')}. Er bleibt stehen, wie du ihn stellst.`, 'Jede Stellung kann ein Button im Patch sein. Wähle sie dort als Pin.']; }],
    ['.licht', (e) => { const l = Boards.d.leds.filter((x) => x.id === e.dataset.id); return [e.dataset.id, l.length > 1 ? 'Dreifarbige Leuchtdiode. Rot, Grün und Blau bekommen je einen eigenen Wert.' : 'Einzelne Leuchtdiode.', 'Hole einen Baustein LED und wähle dort den Pin.']; }],
    ['.dreihe .wahl', text('Oktave', 'Schiebt alles eine Oktave höher oder tiefer. Auf dem Board ist das der Schalter SW18.')],
    ['.klaviatur', text('Klaviatur', 'Gedrückt halten spielt den Ton. Der Klang startet von selbst.', 'Dreh beim Halten am Filter.')],
    ['.dsignal,.minischirm', text('Signal', 'So sieht dein Klang gerade aus. Eng heißt hoher Ton, weit heißt tiefer Ton.')],
    ['#presetname', text('Name des Klangs', 'Schreib einen Namen und drücke Sichern.')],
    ['.driftkopf .voll', text('Klang sichern', 'Merkt sich alle Regler unter diesem Namen, in diesem Browser.')],
    ['.driftkopf .zeile>select', text('Preset öffnen', 'Hier stehen deine gesicherten Klänge.')],
    ['.driftkopf .zeile>button', text('Startwerte', 'Setzt alle Regler auf den Anfang.', 'Praktisch, wenn du dich verdreht hast. Vorher sichern.')],
    // Projekte
    ['.pauf', text('Öffnen und hören', 'Lädt diesen Klang und startet ihn. Du veränderst nur deine Kopie.', 'Dein bisheriger Patch bleibt unter Öffnen, Rettung.')],
    ['.plink', text('Link kopieren', 'Wer diesen Link öffnet, landet direkt bei diesem Klang.')],
    ['#psichern', text('Projektdatei sichern', 'Macht aus deinem Klang eine Datei mit Titel und Beschreibung.')],
    ['.pform label', (e) => ({ part: ['Welcher Klang?', 'Der Patch, der gerade unter „Bauen“ offen ist, oder der Klang aus DRIFT 01.'], pname: ['Titel', 'So heißt dein Klang in der Liste. Daraus entsteht auch der Link.'], pvon: ['Von', 'Dein Name, wenn du ihn zeigen willst. Er ist öffentlich.'], ptext: ['Beschreibung', 'Ein, zwei Sätze. Schreib dazu, woran man drehen soll.'] })[$('select,input,textarea', e)?.id]],
    // Board
    ['#bprogramm button', (e) => e.dataset.q === 'patch' ? ['Dein Patch', 'Die Regler und Taster des Boards bedienen den Klang aus „Bauen“.'] : ['DRIFT 01', 'Die Regler und Taster des Boards bedienen den fertigen Synthesizer.']],
    ['[data-m=spielen]', text('Spielen', 'Regler und Taster reagieren wie echte.')],
    ['[data-m=erklaeren]', text('Erklären', 'Antippen zeigt nur die Erklärung. Nichts wird ausgelöst.')],
    ['#bschilder', text('Beschriftung', 'Schreibt die Namen aller Teile auf das Board.')],
    ['#bsuche', text('Bauteil suchen', 'Tippe einen Namen, zum Beispiel MIDI oder VR3, und drücke Enter. Die Ansicht springt dorthin.')],
    ['#bzoomaus,#bzoomein,#bzoomganz', (e) => ({ bzoomaus: ['Verkleinern', 'Zeigt mehr vom Board.'], bzoomein: ['Vergrößern', 'Zeigt Einzelheiten. Danach kannst du die Ansicht verschieben.'], bzoomganz: ['Ganzes Board', 'Zeigt wieder alles.'] })[e.id]],
    ['#nurknopf', text('Nur Board', 'Blendet alles andere aus. Escape bringt es zurück.')],
    // Code
    ['#cwahl', text('Programm wählen', 'Ein freies Experiment und 19 kleine Übungen.')],
    ['#cpatch', text('Als Patch hören', 'Öffnet dieselbe Idee als Kästen und Kabel.')],
    ['.codefeld', text('Dein Programm', 'Hier darfst du alles ändern. Die Funktion klang() liefert Zahl für Zahl den Ton.', 'Ändere eine Frequenz wie 220.f und führe es aus.')],
    ['.coderechts .zeile button', (e) => e.textContent.startsWith('Echt') ? ['Echt übersetzen', 'Schickt den Code an den Compiler auf deinem Mac.'] : ['Ausführen', 'Führt den Code in einer vereinfachten Fassung im Browser aus und spielt das Ergebnis.', 'Bei einem Fehler steht darunter, in welcher Zeile.']],
    ['.coderechts canvas', text('Ergebnis', 'Die ersten Schwingungen deines Programms.')],
    ['[data-ansicht=code] .kopfzeile .zeile>button', text('Zurücksetzen', 'Holt den ursprünglichen Code zurück. Deine Änderungen gehen dabei verloren.')],
    // Lektion
    ['.begriff', (e) => { const g = GLOSSAR.find((x) => x[0] === e.dataset.begriff); return g && [g[0], g[1]]; }],
    ['.schritte li', (e) => e.classList.contains('ok') ? ['Geschafft', 'Dieser Schritt ist erledigt.'] : ['Schritt', 'Wird von selbst abgehakt, sobald er klappt. Du musst nichts bestätigen.']],
    ['#lweiter', (e) => e.textContent === 'Überspringen' ? ['Überspringen', 'Weiter ohne Abschluss. Du kannst die Lektion später nachholen.'] : ['Weiter', 'Öffnet die nächste Lektion.']],
    ['.lnav button', (e) => e.textContent === 'Zurück' ? ['Zurück', 'Öffnet die vorige Lektion.'] : ['Wiederholen', 'Beginnt diese Lektion von vorn.']],
    ['#lektion .zu', text('Lektion schließen', 'Du bleibst in der Werkstatt. Dein Fortschritt bleibt.')],
    ['#lektion .zeile button', (e) => e.textContent.startsWith('Lösung') ? ['Lösung', 'Zeigt eine fertige Fassung. Deine eigene bleibt unter Öffnen, Rettung erhalten.'] : ['Hinweis', 'Zeigt immer nur einen Hinweis, vom kleinen Schubs bis zur genauen Anleitung.']],
    ['#probier button', text('Schließen', 'Blendet diese Vorschläge für den Bereich aus.')],
  ];

  let karte, ruhe = null, auf = null, z = 0, taste = false, modus = false, vorher = null, leiste;
  const an = () => Speicher.lies('tipps', true) !== false;
  function suche(t) { for (let n = t; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) { if (n.matches('.lage')) return null; for (const [s, f] of REGELN) if (n.matches(s)) { const x = f(n); if (x) return { el: n, x }; } } return null; }
  function weg() { clearTimeout(z); if (!karte || karte.hidden) return; karte.hidden = true; auf?.removeAttribute('aria-describedby'); auf?.classList.remove('gemeint'); auf = null; }
  function zeige({ el, x }, fest = false) {
    clearTimeout(z); weg(); auf = el; if (el.title) el.removeAttribute('title'); karte.replaceChildren(h('b', {}, x[0]), h('p', {}, x[1]), ...(x[2] ? [h('p', { class: 'probier' }, x[2])] : [])); karte.hidden = false; if (taste || fest) el.setAttribute('aria-describedby', 'tipp'); if (fest) el.classList.add('gemeint');
    const r = el.getBoundingClientRect(), b = karte.offsetWidth, ho = karte.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight - (modus ? leiste.offsetHeight : 0), mitte = Math.max(8, Math.min(W - b - 8, r.left + r.width / 2 - b / 2)), hoehe = Math.max(8, Math.min(H - ho - 8, r.top - 6));
    const seitlich = [[r.right + 12, hoehe], [r.left - b - 12, hoehe]], stapel = [[mitte, r.bottom + 10], [mitte, r.top - ho - 10]], passt = ([l, o]) => l >= 4 && l + b <= W - 4 && o >= 4 && o + ho <= H - 4;
    const [l, o] = (el.closest('.kasten,.fenster,#lektion') && !el.matches('.begriff') ? [...seitlich, ...stapel] : [...stapel, ...seitlich]).find(passt) || [mitte, Math.max(8, H - ho - 8)]; karte.style.left = l + 'px'; karte.style.top = o + 'px';
  }
  function plane(t) { const f = suche(t); if (f && f.el === auf) return; if (f && f.el === ruhe) return; ruhe = null; clearTimeout(z); if (!f) { weg(); return; } const offen = !karte.hidden; if (offen) weg(); z = setTimeout(() => { if (f.el.isConnected && f.el.getClientRects().length) zeige(f); }, offen ? 120 : 480); }
  function setModus(m) {
    if (m === modus) return; modus = m; document.body.classList.toggle('hilfemodus', m); $('#hilfeknopf').setAttribute('aria-pressed', m); leiste.hidden = !m; weg();
    if (m) { vorher = Board.modus; Board.setModus('erklaeren'); } else if (vorher) { Board.setModus(vorher); vorher = null; }
  }
  const frei = (e) => !e.target.closest || e.target.closest('#hilfeknopf,#hilfeleiste,.lage,#nav');
  const T = {
    get modus() { return modus; }, weg, suche,
    // Unterstreicht Fachwörter beim ersten Auftreten. Die Erklärung kommt aus dem Glossar.
    begriffe(wurzel) {
      if (!wurzel) return; const da = new Set(), namen = GLOSSAR.map((g) => g[0]).sort((a, b) => b.length - a.length), rx = new RegExp(`(?<![\\p{L}\\d_-])(${namen.map((n) => n.replace(/[/]/g, '\\/')).join('|')})(s|n|en)?(?![\\p{L}\\d_])`, 'u');
      const lauf = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement.closest('code,pre,.term,a,button,.begriff,summary,h2,small') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), alle = []; while (lauf.nextNode()) alle.push(lauf.currentNode);
      for (let n of alle) for (let i = 0; n && i < 12; i++) { const m = rx.exec(n.data); if (!m) break; const rest = n.splitText(m.index), danach = rest.splitText(m[0].length); if (!da.has(m[1])) { da.add(m[1]); rest.replaceWith(h('span', { class: 'begriff', tabindex: 0, 'data-begriff': m[1] }, m[0])); } n = danach; }
    },
    baue() {
      karte = h('div', { id: 'tipp', role: 'tooltip', hidden: true }); const wahl = h('input', { type: 'checkbox', id: 'tippwahl' }); wahl.checked = an(); wahl.addEventListener('change', () => Speicher.setze('tipps', wahl.checked));
      leiste = h('div', { id: 'hilfeleiste', hidden: true, role: 'status' }, h('p', {}, h('b', {}, 'Was ist das? '), 'Tippe auf etwas, dann wird es erklärt. Es wird nichts ausgelöst.'), h('label', {}, wahl, 'Tipps auch beim Überfahren'), h('button', { onclick: () => setModus(false) }, 'Fertig')); document.body.append(leiste, karte);
      $('#hilfeknopf').addEventListener('click', () => setModus(!modus));
      document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && !modus && an() && !e.buttons) { taste = false; plane(e.target); } }); document.documentElement.addEventListener('pointerleave', () => { if (!modus) weg(); });
      document.addEventListener('keydown', (e) => { taste = true; if (e.key === 'Escape') { if (!karte.hidden) weg(); else if (modus) setModus(false); } else if (!modus && !['Tab', 'Shift'].includes(e.key)) weg(); }, true);
      document.addEventListener('focusin', (e) => { if (taste && !modus && an()) plane(e.target); }); document.addEventListener('focusout', () => { if (taste && !modus) weg(); });
      document.addEventListener('pointerdown', (e) => { taste = false; if (!modus) { weg(); ruhe = suche(e.target)?.el || null; } }, true); // nach einem Klick auf dasselbe Teil nicht gleich wieder aufgehen addEventListener('scroll', () => weg(), { capture: true, passive: true }); addEventListener('resize', weg);
      document.addEventListener('click', (e) => { const b = e.target.closest?.('.begriff'); if (b && !modus) { const f = suche(b); if (f) zeige(f); } });
      // Hilfemodus: alles abfangen, nur erklären
      const erklaere = (t) => { const f = suche(t); if (f) zeige(f, true); else { weg(); melde('Dazu gibt es keine Erklärung. Tippe auf einen Knopf, einen Regler oder eine Buchse.'); } };
      let sx = 0, sy = 0; for (const n of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'change', 'input']) addEventListener(n, (e) => { if (!modus || frei(e)) return; e.stopImmediatePropagation(); if (n === 'mousedown' || n === 'dblclick') e.preventDefault(); }, true);
      addEventListener('touchstart', (e) => { if (!modus || frei(e)) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; e.stopImmediatePropagation(); if (e.target.closest('input[type=range],.knopf,.klaviatur,.taste')) e.preventDefault(); }, { capture: true, passive: false });
      addEventListener('touchend', (e) => { if (!modus || frei(e)) return; e.stopImmediatePropagation(); const t = e.changedTouches[0]; if (e.cancelable) e.preventDefault(); if (Math.hypot(t.clientX - sx, t.clientY - sy) < 12) erklaere(e.target); }, { capture: true, passive: false });
      addEventListener('click', (e) => { if (!modus || frei(e)) return; e.stopImmediatePropagation(); e.preventDefault(); erklaere(e.target); }, true);
      addEventListener('keydown', (e) => { if (!modus || frei(e) || ['Tab', 'Shift', 'Escape'].includes(e.key)) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.key === 'Enter' || e.key === ' ') erklaere(e.target); }, true);
    },
  };
  return T;
})();

/* Drei Dinge zum Ausprobieren je Bereich. Haken kommen von selbst. */
const Probier = (() => {
  const letzt = (art, id) => { const e = Werk.ereignisse.at(-1); return !!e && e.art === art && (!id || e.id === id); };
  const LISTE = {
    drift: [['Drücke eine Taste der Klaviatur', () => Drift.an], ['Dreh am Filter', () => letzt('regler', 'VR7')], ['Zieh Drift Tiefe hoch', () => letzt('regler', 'VR5')]],
    patch: [['Drücke oben Ton an', () => TonMotor.laeuft && App.ansicht === 'patch'], ['Zieh an einem Regler in einem Kasten', () => letzt('schieber')], ['Klicke doppelt auf die Fläche und suche „Knob“', () => letzt('menue', 'knob')]],
    code: [['Drücke Ausführen', () => letzt('ausgefuehrt')], ['Mach aus 222.f eine 330.f', () => /330\.?0*f/.test($('#cfeld')?.value || '')], ['Führe es noch einmal aus', () => letzt('ausgefuehrt') && /330\.?0*f/.test($('#cfeld').value)]],
    board: [['Schalte auf Erklären', () => Board.modus === 'erklaeren'], ['Tippe auf ein Bauteil', () => letzt('erklaert')], ['Zurück auf Spielen und an VR1 drehen', () => Board.modus === 'spielen' && letzt('regler', 'VR1')]],
  };
  const da = {}; let el;
  const zu = () => Speicher.lies('probier-zu', {}) || {};
  function male() {
    const v = App.ansicht, l = LISTE[v], sicht = !!l && !Kurs.offen && !zu()[v]; el.hidden = !sicht; document.body.classList.toggle('mitprobier', sicht); if (!sicht) return;
    const s = da[v] ??= new Set(), alle = s.size === l.length; el.replaceChildren(h('b', {}, alle ? 'Alles probiert.' : 'Probier mal'), alle ? h('span', {}, 'Lust auf mehr? Die Lektionen führen dich Schritt für Schritt weiter.') : h('ol', {}, ...l.map(([t], i) => h('li', { class: s.has(i) ? 'ok' : null }, t))), alle ? h('a', { href: '#', onclick: (e) => { e.preventDefault(); Kurs.oeffne((Kurs.naechste() || Kurs.ALLE[0]).id); } }, 'Nächste Lektion') : '', h('button', { 'aria-label': 'Vorschläge schließen', onclick: () => { Speicher.setze('probier-zu', { ...zu(), [v]: true }); male(); } }, '×'));
  }
  return { male, baue() { el = $('#probier'); Werk.hoere((was) => { if (el.hidden || was === 'bericht') return; const v = App.ansicht, l = LISTE[v], s = da[v]; if (!l || !s) return; let neu = false; l.forEach(([, p], i) => { if (!s.has(i) && (i === 0 || s.has(i - 1) || v !== 'code' && v !== 'board') && p()) { s.add(i); neu = true; } }); if (neu) male(); }); } };
})();
