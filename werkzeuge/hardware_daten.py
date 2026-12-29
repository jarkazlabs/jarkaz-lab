#!/usr/bin/env python3
"""Erzeugt app/daten/hardware.json und app/js/hardware.js.
Jede Angabe nennt ihre Quelle. Ungepruefte Punkte stehen unter "offen"."""
import json, pathlib
W = pathlib.Path(__file__).resolve().parent.parent
Q = {
 "README": {"titel": "Seed3-DevKit-Desktop README, Hardware Reference", "url": "https://github.com/daisyaudio/Seed3-DevKit-Desktop", "stand": "Commit 9434717, 2026-11-03"},
 "KICAD": {"titel": "KiCad-Platine Rev4, Netzliste ausgelesen", "url": "https://github.com/daisyaudio/Seed3-DevKit-Desktop/tree/main/pcb", "stand": "Commit 9434717, Rev4 (2026-06-18)"},
 "LIBDAISY": {"titel": "libDaisy src/desktop_devkit.cpp und .h", "url": "https://github.com/daisyaudio/libDaisy/blob/master/src/desktop_devkit.cpp", "stand": "Commit d74d16d, 2026-12-14 (nach v9.0.0)"},
 "PINOUT": {"titel": "Desktop Dev Kit Pinout PDF v1.0.0", "url": "https://daisy.nyc3.cdn.digitaloceanspaces.com/products/seed-3-desktop/Seed3-Desktop-Dev-Kit-Pinout.pdf", "stand": "v1.0.0, ohne Datum, abgerufen 2026-12-29"},
 "SILK": {"titel": "Siebdruck auf Produktfoto und in KiCad", "url": "https://docs.daisy.audio/product/Seed3-Desktop-Dev-Kit/", "stand": "Foto des Auftraggebers"},
 "DOKU": {"titel": "Daisy-Doku, Produktseite", "url": "https://docs.daisy.audio/product/Seed3-Desktop-Dev-Kit/", "stand": "abgerufen 2026-12-29"},
 "BOOT": {"titel": "libDaisy Doku: Daisy Bootloader", "url": "https://github.com/daisyaudio/libDaisy/blob/master/doc/md/_a7_Getting-Started-Daisy-Bootloader.md", "stand": "Commit d74d16d"},
 "DATENBLATT": {"titel": "Daisy Seed3 Datenblatt v2.2.0", "url": "https://daisy.nyc3.cdn.digitaloceanspaces.com/products/seed3/Daisy_Seed3_datasheet.pdf", "stand": "v2.2.0, 2026-12-17"},
}
E = []
def e(id, name, titel, text, art, pins, bereich, einheit, api, quellen, sicher="bestätigt", hinweis="", gruppe=""):
    E.append(dict(svgId=id, bezeichnung=name, titel=titel, erklaerung=text, art=art, pins=pins, wertebereich=bereich, einheit=einheit, api=api, quellen=quellen, sicherheit=sicher, hinweis=hinweis, gruppe=gruppe))
fr = "frei programmierbar"; fest = "fest verdrahtet"
for i in range(8):
    e(f"VR{i+1}", f"VR{i+1}", f"Drehregler {i+1}", "Liefert der Firmware einen Wert zwischen 0 und 1. Was er bewirkt, entscheidet das Programm.", fr, ["D15 (ADC über Multiplexer U12)", f"Mux-Kanal {i}"], [0, 1], "normiert (ADC 16 Bit: 0 bis 65535)", f"hw.pot[{i}].Value()", ["README", "KICAD", "LIBDAISY"], hinweis="Poti 10 kOhm linear. Der Multiplexer schaltet mit D24, D25 und D26 zwischen den acht Reglern um.", gruppe="Regler")
e("VOL", "RV1", "Kopfhörerlautstärke", "Regelt nur den Kopfhörerverstärker. Die Firmware kann diesen Regler nicht lesen, die Line-Ausgänge bleiben unverändert.", fest, [], None, "analog", None, ["README"], gruppe="Regler")
for i in range(16):
    e(f"S{i+1}", f"S{i+1}", f"Taster {i+1}", "Meldet nur gedrückt oder losgelassen. Einen gespeicherten Zustand und das Licht macht das Programm daraus.", fr, ["D8 Takt", "D9 Latch", "D10 Daten", f"Schieberegister {'U5' if i < 8 else 'U4'}"], [0, 1], "logisch", f"hw.button[{i}].RisingEdge()", ["README", "KICAD", "LIBDAISY"], hinweis=f"libDaisy liest Bit {15-i} und ordnet es S{i+1} zu.", gruppe="Taster")
for i in range(16):
    e(f"LED{i+1}", f"D{i+1}", f"Leuchtdiode {i+1}", f"Kleines Licht über S{i+1}. Unabhängig vom Taster programmierbar. Der Aufdruck D{i+1} ist der Bauteilname, nicht der Seed3-Pin D{i+1}.", fr, ["D11 SCL", "D12 SDA", f"PCA9685 U8, Kanal {i}"], [0, 1], "Helligkeit", f"hw.SetLed({i}, 1.f); hw.UpdateLeds()", ["README", "KICAD", "LIBDAISY"], hinweis="I²C-Adresse 0x00 in libDaisy (alle Adresspins auf Masse). Die Leuchtfarbe ist hier angenommen.", gruppe="LEDs")
e("SW17", "SW17", "Kippschalter, zwei Stellungen", "Kennt zwei feste Stellungen (ON-ON).", fr, ["D19"], [0, 1], "logisch", "hw.tog_sw17.Pressed()", ["README", "KICAD", "LIBDAISY"], hinweis="Welche Stellung Pressed() meldet, ist auf echter Hardware noch zu bestätigen. Das libDaisy-Beispiel nennt die steigende Flanke \"Up\".", sicher="Pin bestätigt, Richtung offen", gruppe="Schalter")
e("SW18", "SW18", "Kippschalter, drei Stellungen", "Oben, Mitte und unten (ON-OFF-ON). In der Mitte ist kein Kontakt geschlossen.", fr, ["D28 (A)", "D27 (B)"], [0, 2], "0 Mitte, 1 oben, 2 unten", "hw.tog_sw18.Read()", ["README", "KICAD", "LIBDAISY"], hinweis="Zwei Pins für drei Stellungen: A geschlossen, B geschlossen oder keiner.", sicher="Pins bestätigt, Richtung laut libDaisy", gruppe="Schalter")
for id, n, t, s, c in (("J1-audio","J1","Audioeingang links","Nimmt Line-Pegel von einem Instrument auf.","in[0][i]"),("J2-audio","J2","Audioeingang rechts","Nimmt Line-Pegel von einem Instrument auf.","in[1][i]"),("J3-audio","J3","Audioausgang links","Gibt den linken Kanal mit Line-Pegel aus, zum Beispiel ans Mischpult.","out[0][i]"),("J4-audio","J4","Audioausgang rechts","Gibt den rechten Kanal mit Line-Pegel aus, zum Beispiel ans Mischpult.","out[1][i]")):
    ein = id[:2] in ("J1","J2")
    e(id, n, t, s + (" Das Board erkennt, ob ein Stecker steckt." if ein else ""), fest, (["Codec TAC5242"] + ([("D16" if n=="J1" else "D17") + " Steckererkennung"] if ein else [])), [-1, 1], "Samplewert, Line-Pegel", c, ["README","KICAD","LIBDAISY"], hinweis="Eingangsimpedanz 20 kOhm." if ein else "Ausgangsimpedanz 100 Ohm. Kein Lautsprecherausgang.", gruppe="Audio")
e("headphone-jack","J5","Kopfhörerausgang","3,5-mm-Stereobuchse. Gibt dasselbe Signal aus wie die Hauptausgänge, über einen eigenen Verstärker.",fest,["Codec TAC5242, Verstärker"],[-1,1],"Samplewert","out[0][i], out[1][i]",["README"],hinweis="Lautstärke nur mit VOL.",gruppe="Audio")
for i in (1,2):
    d="D20" if i==1 else "D21"
    e(f"J_CV_IN_{i}",f"J_CV_IN_{i}",f"CV-Eingang {i}","Eine Steuerspannung aus dem Rack bewegt hier einen Wert im Programm.",fr,[d+" (ADC)"],[-5,5],"Volt",f"hw.cv[{i-1}].Value() liefert -1 bis +1",["README","KICAD","LIBDAISY"],hinweis="Die Buchse ist für -5 bis +5 V ausgelegt. Das gilt nicht für nackte Seed3-Pins. Die Schaltung invertiert, libDaisy gleicht das aus.",gruppe="CV und Gate")
    d="D23" if i==1 else "D22"
    e(f"J_CV_OUT_{i}",f"J_CV_OUT_{i}",f"CV-Ausgang {i}","Gibt eine Steuerspannung aus, zum Beispiel für ein Filter im Rack.",fr,[f"{d} (DAC-Kanal {i})"],[0,5],"Volt (Code 0 bis 4095)",f"hw.SetDacOut(DacHandle::Channel::{'ONE' if i==1 else 'TWO'}, code)",["README","KICAD","LIBDAISY","SILK","PINOUT"],"Quellenkonflikt, begründet entschieden",f"Das Pinout-PDF v1.0.0 vertauscht D22 und D23. Netzliste Rev4, Siebdruck, README und libDaisy nennen übereinstimmend {d}.",gruppe="CV und Gate")
    d="D0" if i==1 else "D18"
    e(f"J_GATE_IN{i}",f"J_GATE_IN{i}",f"Gate-Eingang {i}","Erkennt an oder aus, zum Beispiel einen Takt oder eine gehaltene Taste.",fr,[d],[0,1],"logisch, Schwelle +0,4 V",f"hw.gate_in[{i-1}].State()",["README","KICAD","LIBDAISY"],hinweis="Die maximale Eingangsspannung nennt keine der geprüften Quellen.",gruppe="CV und Gate")
e("J11-midi-out","J11","MIDI Out","Sendet Befehle deines Programms an ein anderes Gerät. Hier kommt kein Klang heraus.",fr,["D13 (USART1 TX)"],None,"MIDI-Nachrichten","hw.midi.SendMessage(bytes, 3)",["README","KICAD","LIBDAISY"],gruppe="MIDI")
e("J8-midi-thru","J8","MIDI Thru","Reicht das Signal von MIDI In unverändert weiter.",fest,["gespiegelt von D14"],None,"MIDI-Nachrichten",None,["README","KICAD"],gruppe="MIDI")
e("J10-midi-in","J10","MIDI In","Empfängt Spielanweisungen, etwa Noten von einem Keyboard.",fr,["D14 (USART1 RX)"],None,"MIDI-Nachrichten","hw.midi.PopEvent()",["README","KICAD","LIBDAISY"],hinweis="Siebdruck: INPUT.",gruppe="MIDI")
e("usb-c","J7","USB-C der Trägerplatine","Versorgt das Board mit Strom. Über den Daisy-Bootloader kommt hier auch neue Firmware an.",fr,["D29 (D-)","D30 (D+)"],None,"USB","Logger<LOGGER_EXTERNAL>",["README","KICAD","BOOT"],hinweis="Programmieren über diese Buchse braucht die Bootloader-Variante extdfu.",gruppe="USB und Speicher")
e("seed3-usb","USB-C am Seed3","USB-C am Seed3","Über diese Buchse installierst du einmalig den Bootloader.",fest,["interner USB-Anschluss"],None,"USB","make program-boot",["README","BOOT"],gruppe="USB und Speicher")
e("microsd","MICRO_SD7","microSD-Slot","Speicher für Samples, Einstellungen oder eine Firmwaredatei.",fr,["D6 CK","D5 CMD","D4 D0","D3 D1","D2 D2","D1 D3","D7 Kartenerkennung"],None,"Dateien","SdmmcHandler, FatFS",["README","KICAD","LIBDAISY","BOOT"],hinweis="Der Bootloader sucht beim Start auf der Karte nach einer .bin-Datei.",gruppe="USB und Speicher")
e("seed3-module","Seed3","Der Rechner","Hier läuft die Firmware. Sie liest die Bedienelemente und berechnet jedes einzelne Sample.",fr,["STM32H750, bis 480 MHz"],None,"","DaisySeed",["README","LIBDAISY"],gruppe="Rechner")
e("seed3-reset","RESET","Neustart","Startet das Programm neu.",fest,[],None,"",None,["README","BOOT"],gruppe="Rechner")
e("seed3-boot","BOOT","Programmiermodus","Zusammen mit RESET bringt dieser Taster das Board in den Programmiermodus.",fest,[],None,"",None,["README","BOOT"],gruppe="Rechner")
e("U12","U12 (4051)","Multiplexer","Elektronischer Umschalter. Führt acht Regler nacheinander zu einem einzigen Messeingang.",fest,["D15","D24 A","D25 B","D26 C"],None,"","AdcChannelConfig::InitMux",["README","KICAD","LIBDAISY"],gruppe="Chips")
e("U8","U8 (PCA9685)","LED-Treiber","Steuert 16 LEDs über zwei Leitungen.",fest,["D11","D12"],None,"I²C","LedDriverPca9685",["README","KICAD","LIBDAISY"],gruppe="Chips")
e("U5","U5 (CD4021)","Schieberegister S1 bis S8","Liest acht Taster gleichzeitig und gibt sie nacheinander weiter.",fest,["D8","D9","D10"],None,"","ShiftRegister4021",["README","KICAD","LIBDAISY"],gruppe="Chips")
e("U4","U4 (CD4021)","Schieberegister S9 bis S16","Hängt an U5 und liefert die zweite Tasterreihe.",fest,["D8","D9","über U5"],None,"","ShiftRegister4021",["README","KICAD","LIBDAISY"],gruppe="Chips")
daten = {
 "format": "jarkaz-hardware", "version": 1, "stand": "2026-12-29", "board": "Daisy Seed3 Desktop Dev Kit, Platine Rev4",
 "hinweis": "Kein Schaltplan. Verbindlich sind die KiCad-Dateien des Herstellers für deine Board-Revision.",
 "quellen": Q, "elemente": E,
 "konflikte": [
  {"thema": "CV Out 1 und 2", "angaben": {"PINOUT": "CV Out 1 = D22, CV Out 2 = D23", "README": "CV Out 1 = D23, CV Out 2 = D22", "KICAD": "Pin 30 (D23) > DAC_CV_1 > U6A > R55 > J_CV_OUT_1", "SILK": "D23 neben J_CV_OUT_1", "LIBDAISY": "Channel::ONE liegt auf PA4 = D23"}, "entscheidung": "D23 = CV Out 1", "pruefung": "Mit der Testfirmware: CV Out 1 zeigt eine steigende Rampe, CV Out 2 eine fallende."},
  {"thema": "D-Nummern der LEDs", "angaben": {"PINOUT": "LED_1 bis LED_16 stehen neben D1 bis D16", "README": "D1 bis D16 sind Bauteilnamen, keine Seed3-Pins"}, "entscheidung": "LEDs laufen nur über D11 und D12 (I²C)", "pruefung": "Netzliste Rev4"},
  {"thema": "Lizenz der Hardware", "angaben": {"DOKU": "Produktseite: MIT", "README": "CERN-OHL-P-2.0"}, "entscheidung": "Die LICENSE.txt im Repository gilt: CERN-OHL-P-2.0", "pruefung": "LICENSE.txt gelesen"}],
 "offen": ["Maximale Spannung an den Gate-Eingängen ist nicht dokumentiert.", "Vollaussteuerung der Line-Ein- und Ausgänge in Volt ist für das fertige Board nicht dokumentiert.", "Gesamtlatenz ist nicht gemessen, das Datenblatt nennt keinen Wert.", "Schaltrichtung von SW17 und SW18 ist nicht an echter Hardware bestätigt.", "Welche Firmware ab Werk aufgespielt ist, nennt keine geprüfte Quelle."]}
(W/'app/daten/hardware.json').write_text(json.dumps(daten, ensure_ascii=False, indent=1))
(W/'app/js/hardware.js').write_text('// Erzeugt von werkzeuge/hardware_daten.py\nconst HARDWARE=' + json.dumps(daten, ensure_ascii=False) + ';\n')
svg = (W/'app/daten/Seed3.svg').read_text(); fehlt = [x['svgId'] for x in E if f'id="{x["svgId"]}"' not in svg]
print(len(E), 'Elemente, fehlende SVG-IDs:', fehlt)
assert not fehlt
