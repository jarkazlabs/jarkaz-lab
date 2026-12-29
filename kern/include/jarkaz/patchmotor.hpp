// JARKAZ LAB · Patchmotor
// Rechnet einen Patch aus dem Editor Sample fuer Sample.
// Ein Baustein darf nur Bausteine lesen, die vor ihm stehen. Dadurch sind
// Rueckkopplungsschleifen schon im Motor unmoeglich, nicht nur in der Oberflaeche.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "module.hpp"

namespace jarkaz {

class PatchMotor {
  public:
    enum Typ { OSZILLATOR, LAUTSTAERKE, MIXER, FILTER, LFO, HUELLKURVE, TASTER, LED, AUSGANG, TYPEN };
    static constexpr int kMax = 48;
    static constexpr int kEingaenge = 3;

    void Leeren() { n_ = 0; }
    // Gibt die Nummer zurueck, -1 bei Fehler.
    int Neu(int typ) {
        if (n_ >= kMax || typ < 0 || typ >= TYPEN) return -1;
        Knoten& k = k_[n_];
        k = Knoten(); k.typ = typ;
        return n_++;
    }
    bool Verbinde(int ziel, int eingang, int quelle) {
        if (ziel < 0 || ziel >= n_ || quelle < 0 || quelle >= ziel || eingang < 0 || eingang >= kEingaenge) return false;
        k_[ziel].ein[eingang] = quelle;
        return true;
    }
    void Setze(int i, int p, float w) {
        if (i < 0 || i >= n_ || !(w == w)) return;
        Knoten& k = k_[i];
        switch (k.typ) {
            case OSZILLATOR: if (p == 0) k.osz.frequenz = begrenze(w, 0.01f, 20000.f); else if (p == 1) k.osz.form = static_cast<int>(w); else if (p == 2) k.osz.hub = begrenze(w, 0.f, 5.f); break;
            case LAUTSTAERKE: if (p == 0) k.vca.pegel = begrenze(w, 0.f, 1.f); else if (p == 1) k.vca.an = w > 0.5f; break;
            case MIXER: w = begrenze(w, 0.f, 1.f); if (p == 0) k.mix.pegel1 = w; else if (p == 1) k.mix.pegel2 = w; else if (p == 2) k.mix.pegel3 = w; break;
            case FILTER: if (p == 0) k.fil.grenzfrequenz = begrenze(w, 20.f, 20000.f); else if (p == 1) k.fil.resonanz = begrenze(w, 0.f, 0.95f); else if (p == 2) k.fil.hub = begrenze(w, 0.f, 5.f); break;
            case LFO: if (p == 0) k.lfo.tempo = begrenze(w, 0.01f, 40.f); else if (p == 1) k.lfo.tiefe = begrenze(w, 0.f, 1.f); break;
            case HUELLKURVE: if (p == 0) k.env.attack = w; else if (p == 1) k.env.decay = w; else if (p == 2) k.env.sustain = begrenze(w, 0.f, 1.f); else if (p == 3) k.env.release = w; break;
            case TASTER: if (p == 0) k.tas.Setze(w > 0.5f); break;
            default: break;
        }
    }
    void Init(float sr) {
        for (int i = 0; i < n_; ++i) {
            Knoten& k = k_[i];
            k.osz.Init(sr); k.vca.Init(sr); k.mix.Init(sr); k.fil.Init(sr); k.lfo.Init(sr); k.env.Init(sr); k.led.Init(sr);
        }
    }
    float Process() {
        float aus = 0.f;
        for (int i = 0; i < n_; ++i) {
            Knoten& k = k_[i];
            float y = 0.f;
            switch (k.typ) {
                case OSZILLATOR: y = k.osz.Process(In(k, 0, 0.f)); break;
                case LAUTSTAERKE: y = k.vca.Process(In(k, 0, 0.f), In(k, 1, 1.f)); break;
                case MIXER: y = k.mix.Process(In(k, 0, 0.f), In(k, 1, 0.f), In(k, 2, 0.f)); break;
                case FILTER: y = k.fil.Process(In(k, 0, 0.f), In(k, 1, 0.f)); break;
                case LFO: y = k.lfo.Process(); break;
                case HUELLKURVE: y = k.env.Process(In(k, 0, 0.f)); break;
                case TASTER: y = k.tas.Process(); break;
                case LED: k.led.Process(In(k, 0, 0.f)); y = k.led.Helligkeit(); break;
                case AUSGANG: y = k.aus.Process(In(k, 0, 0.f)); aus += y; break;
                default: break;
            }
            k.wert = y == y ? y : 0.f;
        }
        return begrenze(aus, -1.f, 1.f);
    }
    float Wert(int i) const { return i < 0 || i >= n_ ? 0.f : k_[i].wert; }
    int Anzahl() const { return n_; }

  private:
    struct Knoten {
        int typ = -1;
        int ein[kEingaenge] = {-1, -1, -1};
        float wert = 0.f;
        ModulOszillator osz; ModulLautstaerke vca; ModulMixer mix; ModulFilter fil; ModulLfo lfo;
        ModulHuellkurve env; ModulTaster tas; ModulLed led; ModulAusgang aus;
    };
    float In(const Knoten& k, int e, float offen) const { return k.ein[e] < 0 ? offen : k_[k.ein[e]].wert; }
    Knoten k_[kMax];
    int n_ = 0;
};

}  // namespace jarkaz
