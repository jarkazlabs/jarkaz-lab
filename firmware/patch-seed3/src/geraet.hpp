// Verbindet die Nummern aus dem Patch-Editor mit den Bauteilen des gewählten Boards.
// Das Board steht in mein_patch.hpp: 1 Desktop, 2 Pedal, 3 Eurorack.
// Dieselben Nummern stehen in app/js/boards.js.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "mein_patch.hpp"

#ifndef JARKAZ_BOARD
#error "mein_patch.hpp nennt kein Board. Bitte den C++-Code im Editor neu sichern."
#endif

#if JARKAZ_BOARD == 1
#include "desktop_devkit.h"
using Hardware = daisy::desktop_devkit::Hardware;
#elif JARKAZ_BOARD == 2
#include "pedal_devkit.h"
using Hardware = daisy::pedal_devkit::Hardware;
#elif JARKAZ_BOARD == 3
#include "eurorack_devkit.h"
using Hardware = daisy::eurorack_devkit::Hardware;
#else
#error "Unbekanntes Board. Erlaubt sind 1, 2 und 3."
#endif

class Geraet {
  public:
    Hardware hw;

    void Init() { hw.Init(); }

    // Liest alle Bedienelemente und gibt sie an den Patch weiter. Einmal je Audioblock aufrufen.
    template <class P> void Lies(P &p) {
        hw.UpdateAllControls();
#if JARKAZ_BOARD == 1
        for (int i = 0; i < 8; ++i) p.Regler(i + 1, hw.pot[i].Value());
        for (int i = 0; i < 2; ++i) p.Regler(i + 11, Cv(hw.cv[i].Value()));
        for (int i = 0; i < 16; ++i) Taster(p, i + 1, hw.button[i].Pressed());
        for (int i = 0; i < 2; ++i) Taster(p, i + 17, hw.gate_in[i].State());
        Kipp3(p, 21, 22, hw.tog_sw18.Read());
        Taster(p, 23, hw.tog_sw17.Pressed());
#elif JARKAZ_BOARD == 2
        for (int i = 0; i < 6; ++i) p.Regler(i + 1, hw.pot[i].Value());
        p.Regler(9, hw.expression.Value());
        Taster(p, 1, hw.fsw_1.Pressed());
        Taster(p, 2, hw.fsw_2.Pressed());
        Taster(p, 3, hw.sw4.Pressed());
        Taster(p, 4, hw.sw5.Pressed());
        Kipp3(p, 21, 22, hw.sw1.Read());
        Taster(p, 23, hw.sw2.Pressed());
        Taster(p, 24, hw.sw3.Pressed());
#else
        for (int i = 0; i < 8; ++i) p.Regler(i + 1, hw.pot[i].Value());
        for (int i = 0; i < 4; ++i) p.Regler(i + 11, Cv(hw.cv[i].Value()));
        Taster(p, 1, hw.sw1.Pressed());
        Taster(p, 2, hw.sw2.Pressed());
        Taster(p, 17, hw.gate_in1.State());
        Taster(p, 18, hw.gate_in2.State());
        Kipp3(p, 21, 22, hw.sw3.Read());
        Taster(p, 23, hw.sw4.Pressed());
#endif
    }

    // Blinktakt der LEDs auf Pedal und Eurorack. libDaisy rechnet mit 1000 Aufrufen pro Sekunde,
    // das passt genau zu einem Aufruf je Audioblock (48 Samples bei 48 kHz).
    void Blinken() {
#if JARKAZ_BOARD != 1
        hw.led1.Update();
        hw.led2.Update();
#endif
    }

    // Zeigt, was der Patch ausgibt. Aus der Hauptschleife aufrufen.
    template <class P> void Zeige(const P &p) {
#if JARKAZ_BOARD == 1
        for (int i = 0; i < 16; ++i) hw.SetLed(i, p.Led(i + 1));
        hw.UpdateLeds();
#elif JARKAZ_BOARD == 2
        hw.led1.Set(p.Led(1));
        hw.led2.Set(p.Led(2), p.Led(3), p.Led(4));
#else
        hw.led2.Set(p.Led(1));
        hw.led1.Set(p.Led(2), p.Led(3), p.Led(4));
#endif
#if JARKAZ_BOARD != 2
        hw.SetDacOut(daisy::DacHandle::Channel::ONE, Code(p.CvOut(1)));
        hw.SetDacOut(daisy::DacHandle::Channel::TWO, Code(p.CvOut(2)));
#endif
    }

  private:
    bool war_[25] = {};
    // libDaisy liefert an den CV-Eingängen -1 bis +1. Der Patch rechnet mit 0 bis 1, die Mitte ist 0 Volt.
    static float Cv(float v) { return v * 0.5f + 0.5f; }
    static uint16_t Code(float v) { return static_cast<uint16_t>((v < 0.f ? 0.f : v > 1.f ? 1.f : v) * 4095.f); }
    template <class P> void Taster(P &p, int nr, bool an) {
        if (an != war_[nr]) { war_[nr] = an; p.Taster(nr, an); }
    }
    template <class P> void Kipp3(P &p, int erste, int letzte, int lage) {
        Taster(p, erste, lage == daisy::Switch3::POS_LEFT);
        Taster(p, letzte, lage == daisy::Switch3::POS_RIGHT);
    }
};
