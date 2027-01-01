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
    enum Typ { OSZILLATOR, LAUTSTAERKE, MIXER, FILTER, LFO, HUELLKURVE, TASTER, LED, AUSGANG, KNOB, ZAHL, SKALA, MULTIPLY, LADDER, RAUSCHEN, METRONOM, EINGANG, DELAY, MICROLOOP, GRANULAR, HALL, TYPEN };
    static constexpr int kMax = 48;
    static constexpr int kEingaenge = 3;
    static constexpr int kWerte = 6;      // Einstellungen je Baustein, jede mit eigenem Eingang
    static constexpr int kAusgaenge = 4;

    // Klangspeicher fuer die Effekte. Ohne ihn lassen sie das Signal unveraendert durch.
    void SetSpeicher(float* p, int samples) { speicher_ = p; frei_ = p ? samples : 0; }
    void Leeren() { n_ = 0; }
    // Gibt die Nummer zurueck, -1 bei Fehler.
    int Neu(int typ) {
        if (n_ >= kMax || typ < 0 || typ >= TYPEN) return -1;
        Knoten& k = k_[n_];
        k = Knoten(); k.typ = typ;
        return n_++;
    }
    // eingang 0 bis 2: Signal. Ab 10: steuert die Einstellung mit dieser Nummer.
    bool Verbinde(int ziel, int eingang, int quelle, int ausgang = 0) {
        if (ziel < 0 || ziel >= n_ || quelle < 0 || quelle >= ziel || ausgang < 0 || ausgang >= kAusgaenge || eingang < 0) return false;
        const int q = quelle * kAusgaenge + ausgang;
        if (eingang < kEingaenge) k_[ziel].ein[eingang] = q;
        else if (eingang >= 10 && eingang < 10 + kWerte) k_[ziel].pein[eingang - 10] = q;
        else return false;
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
            case HUELLKURVE: if (p == 0) k.env.attack = begrenze(w, 0.001f, 60.f); else if (p == 1) k.env.decay = begrenze(w, 0.001f, 60.f); else if (p == 2) k.env.sustain = begrenze(w, 0.f, 1.f); else if (p == 3) k.env.release = begrenze(w, 0.001f, 60.f); break;
            case TASTER: if (p == 0) k.tas.Setze(w > 0.5f); break;
            case KNOB: if (p == 0) k.kno.min = w; else if (p == 1) k.kno.max = w; else if (p == 2) k.kno.curve = begrenze(w, -1.f, 1.f); else if (p == 3) k.kno.stellung = begrenze(w, 0.f, 1.f); break;
            case ZAHL: if (p == 0) k.zah.wert = w; break;
            case SKALA: if (p == 0) k.ska.min = w; else if (p == 1) k.ska.max = w; else if (p == 2) k.ska.curve = begrenze(w, -1.f, 1.f); else if (p == 3) k.ska.bereich = static_cast<int>(w); break;
            case LADDER: if (p == 0) k.lad.grenzfrequenz = begrenze(w, 20.f, 20000.f); else if (p == 1) k.lad.resonanz = begrenze(w, 0.f, 1.f); else if (p == 2) k.lad.modus = static_cast<int>(w); else if (p == 3) k.lad.steilheit = static_cast<int>(w); break;
            case METRONOM: if (p == 0) k.met.tempo = begrenze(w, 1.f, 2000.f); break;
            case EINGANG: if (p == 0) k.ein_.pegel = begrenze(w, 0.f, 4.f); break;
            case DELAY: if (p == 0) k.del.zeit = begrenze(w, 0.001f, 2.f); else if (p == 1) k.del.feedback = begrenze(w, 0.f, 0.95f); else if (p == 2) k.del.ton = begrenze(w, 20.f, 20000.f); else if (p == 3) k.del.mix = begrenze(w, 0.f, 1.f); break;
            case MICROLOOP: if (p == 0) k.mic.laenge = begrenze(w, 0.001f, 1.5f); else if (p == 1) k.mic.anzahl = begrenze(w, 1.f, 64.f); else if (p == 2) k.mic.tonhoehe = begrenze(w, -24.f, 24.f); else if (p == 3) k.mic.richtung = static_cast<int>(w); else if (p == 4) k.mic.mix = begrenze(w, 0.f, 1.f); break;
            case GRANULAR: if (p == 0) k.gra.groesse = begrenze(w, 0.001f, 0.8f); else if (p == 1) k.gra.dichte = begrenze(w, 0.1f, 200.f); else if (p == 2) k.gra.streuung = begrenze(w, 0.f, 4.f); else if (p == 3) k.gra.tonhoehe = begrenze(w, -24.f, 24.f); else if (p == 4) k.gra.oktaven = begrenze(w, 0.f, 1.f); else if (p == 5) k.gra.mix = begrenze(w, 0.f, 1.f); break;
            case HALL: if (p == 0) k.hal.laenge = begrenze(w, 0.1f, 60.f); else if (p == 1) k.hal.ton = begrenze(w, 20.f, 20000.f); else if (p == 2) k.hal.mix = begrenze(w, 0.f, 1.f); break;
            default: break;
        }
    }
    void Init(float sr) {
        int ab = 0;
        for (int i = 0; i < n_; ++i) {
            Knoten& k = k_[i];
            switch (k.typ) {  // nur diese Bausteine brauchen Klangspeicher
                case DELAY: k.del.SetSpeicher(Hole(ab, k.del.kSekunden, sr), menge_); k.del.Init(sr); break;
                case MICROLOOP: k.mic.SetSpeicher(Hole(ab, k.mic.kSekunden, sr), menge_); k.mic.Init(sr); break;
                case GRANULAR: k.gra.SetSpeicher(Hole(ab, k.gra.kSekunden, sr), menge_); k.gra.Init(sr); break;
                case HALL: k.hal.SetSpeicher(Hole(ab, k.hal.kSekunden, sr), menge_); k.hal.Init(sr); break;
                default: break;
            }
            k.ein_.Init(sr);
            k.osz.Init(sr); k.vca.Init(sr); k.mix.Init(sr); k.fil.Init(sr); k.lfo.Init(sr); k.env.Init(sr); k.led.Init(sr);
            k.kno.Init(sr); k.lad.Init(sr); k.rau.Init(sr); k.met.Init(sr);
            const bool z = k.tas.Zustand(); k.tas.Init(sr); k.tas.Still(z);
        }
    }
    // links und rechts: was am Audioeingang ankommt
    float Process(float links = 0.f, float rechts = 0.f) {
        float aus = 0.f;
        rechts_ = 0.f;
        for (int i = 0; i < n_; ++i) {
            Knoten& k = k_[i];
            float y = 0.f;
            for (int p = 0; p < kWerte; ++p) if (k.pein[p] >= 0) Setze(i, p, Quelle(k.pein[p]));
            switch (k.typ) {
                case OSZILLATOR: y = k.osz.Process(In(k, 0, 0.f)); break;
                case LAUTSTAERKE: y = k.vca.Process(In(k, 0, 0.f), In(k, 1, 1.f)); break;
                case MIXER: y = k.mix.Process(In(k, 0, 0.f), In(k, 1, 0.f), In(k, 2, 0.f)); break;
                case FILTER: y = k.fil.Process(In(k, 0, 0.f), In(k, 1, 0.f)); break;
                case LFO: y = k.lfo.Process(); break;
                case HUELLKURVE: y = k.env.Process(In(k, 0, 0.f)); k.wert[1] = k.env.Aktiv(); break;
                case TASTER: y = k.tas.Process(); k.wert[1] = k.tas.Steigend(); k.wert[2] = k.tas.Fallend(); k.wert[3] = k.tas.Gehalten(); break;
                case LED: k.led.Process(In(k, 0, 0.f)); y = k.led.Helligkeit(); break;
                case AUSGANG: y = k.aus.Process(In(k, 0, 0.f)); aus += y; k.wert[1] = k.ein[1] < 0 ? y : k.aus.Process(In(k, 1, 0.f)); rechts_ += k.wert[1]; break;
                case KNOB: y = k.kno.Process(); break;
                case ZAHL: y = k.zah.Process(); break;
                case SKALA: y = k.ska.Process(In(k, 0, 0.f)); break;
                case MULTIPLY: y = k.mul.Process(In(k, 0, 0.f), In(k, 1, 1.f)); break;
                case LADDER: y = k.lad.Process(In(k, 0, 0.f)); break;
                case RAUSCHEN: y = k.rau.Process(); break;
                case METRONOM: y = k.met.Process(); break;
                case EINGANG: y = k.ein_.Process(links, rechts); k.wert[1] = k.ein_.Rechts(); break;
                case DELAY: y = k.del.Process(In(k, 0, 0.f)); break;
                case MICROLOOP: y = k.mic.Process(In(k, 0, 0.f), In(k, 1, 0.f)); k.wert[1] = k.mic.Takt(); break;
                case GRANULAR: y = k.gra.Process(In(k, 0, 0.f), In(k, 1, 0.f)); k.wert[1] = k.gra.Rechts(); break;
                case HALL: y = k.hal.Process(In(k, 0, 0.f), In(k, 1, In(k, 0, 0.f))); k.wert[1] = k.hal.Rechts(); break;
                default: break;
            }
            k.wert[0] = y == y ? y : 0.f;
        }
        rechts_ = begrenze(rechts_, -1.f, 1.f);
        return begrenze(aus, -1.f, 1.f);
    }
    float Rechts() const { return rechts_; }  // zweiter Kanal zum letzten Process()
    float Wert(int i, int a = 0) const { return i < 0 || i >= n_ || a < 0 || a >= kAusgaenge ? 0.f : k_[i].wert[a]; }
    int Anzahl() const { return n_; }

  private:
    struct Knoten {
        int typ = -1;
        int ein[kEingaenge] = {-1, -1, -1};
        int pein[kWerte] = {-1, -1, -1, -1, -1, -1};
        float wert[kAusgaenge] = {0.f, 0.f, 0.f, 0.f};
        ModulOszillator osz; ModulLautstaerke vca; ModulMixer mix; ModulFilter fil; ModulLfo lfo;
        ModulHuellkurve env; ModulTaster tas; ModulLed led; ModulAusgang aus;
        ModulKnob kno; ModulZahl zah; ModulSkala ska; ModulMultiply mul; ModulLadder lad; ModulRauschen rau; ModulMetronom met;
        ModulEingang ein_; ModulDelay del; ModulMicroloop mic; ModulGranular gra; ModulHall hal;
    };
    float In(const Knoten& k, int e, float offen) const { return k.ein[e] < 0 ? offen : Quelle(k.ein[e]); }
    float Quelle(int q) const { return k_[q / kAusgaenge].wert[q % kAusgaenge]; }
    float* Hole(int& ab, int sekunden, float sr) {
        const int n = static_cast<int>(static_cast<float>(sekunden) * sr);
        if (ab + n > frei_) { menge_ = 0; return nullptr; }
        float* p = speicher_ + ab; ab += n; menge_ = n; return p;
    }
    float* speicher_ = nullptr;
    int frei_ = 0, menge_ = 0;
    Knoten k_[kMax];
    int n_ = 0;
    float rechts_ = 0.f;
};

}  // namespace jarkaz
