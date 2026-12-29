// JARKAZ DRIFT 01 · Klangkern
// Drei verstimmbare Oszillatoren -> Mischung -> Tiefpass -> Lautstaerke.
// Diese Datei kennt weder Browser noch Seed3 noch Rack.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "bausteine.hpp"

namespace jarkaz {

struct ParameterInfo {
    const char* id;
    const char* name;
    const char* einheit;
    float min, max, start;
    bool logarithmisch;  // Regler teilt den Bereich in gleich grosse Verhaeltnisse
};

class Drift01 {
  public:
    enum Parameter {
        GRUNDTON, VERSTIMMUNG, PEGEL1, PEGEL2, PEGEL3, DRIFT_TIEFE, DRIFT_TEMPO,
        FARBE, FILTER, RESONANZ, LAUTSTAERKE, ANZAHL
    };

    static const ParameterInfo& Info(int p) {
        static const ParameterInfo tabelle[ANZAHL] = {
            {"grundton", "Grundton", "Hz", 27.5f, 880.f, 110.f, true},
            {"verstimmung", "Verstimmung", "Cent", 0.f, 50.f, 7.f, false},
            {"pegel1", "Pegel Osz. 1", "", 0.f, 1.f, 0.8f, false},
            {"pegel2", "Pegel Osz. 2", "", 0.f, 1.f, 0.6f, false},
            {"pegel3", "Pegel Osz. 3", "", 0.f, 1.f, 0.6f, false},
            {"drift", "Drift Tiefe", "Cent", 0.f, 30.f, 6.f, false},
            {"tempo", "Drift Tempo", "Hz", 0.02f, 2.f, 0.12f, true},
            {"farbe", "Klangfarbe", "", 0.f, 1.f, 0.6f, false},
            {"filter", "Filter", "Hz", 60.f, 12000.f, 1400.f, true},
            {"resonanz", "Resonanz", "", 0.f, 0.9f, 0.2f, false},
            {"lautstaerke", "Lautstaerke", "", 0.f, 1.f, 0.35f, false},
        };
        return tabelle[p < 0 ? 0 : (p >= ANZAHL ? ANZAHL - 1 : p)];
    }

    // Reglerstellung 0..1 -> musikalischer Wert und zurueck.
    static float AusRegler(int p, float r) {
        const ParameterInfo& i = Info(p);
        r = begrenze(r, 0.f, 1.f);
        return i.logarithmisch ? i.min * std::exp2(r * std::log2(i.max / i.min))
                               : i.min + r * (i.max - i.min);
    }
    static float ZuRegler(int p, float wert) {
        const ParameterInfo& i = Info(p);
        wert = begrenze(wert, i.min, i.max);
        return i.logarithmisch ? std::log2(wert / i.min) / std::log2(i.max / i.min)
                               : (wert - i.min) / (i.max - i.min);
    }

    void Init(float abtastrate) {
        SetAbtastrate(abtastrate);
        AufStartwerte();
        Neustart();
    }

    // Fuer Rack: die Abtastrate kann sich im Betrieb aendern. Parameter bleiben.
    void SetAbtastrate(float abtastrate) {
        abtastrate_ = abtastrate;
        for (int i = 0; i < ANZAHL; ++i) glatt_[i].Init(abtastrate, i == LAUTSTAERKE ? 15.f : 25.f);
        tor_.Init(abtastrate, 12.f);
        filter_.Init(abtastrate);
        for (int i = 0; i < 3; ++i) { const float p = osz_[i].Phase(); osz_[i].Init(abtastrate); osz_[i].SetPhase(p); }
        NeueDrift();
    }

    void AufStartwerte() {
        for (int i = 0; i < ANZAHL; ++i) SetParameter(i, Info(i).start);
        an_ = false; tonhoehe_ = 0.f;
    }

    // Gleicher Startzustand, gleicher Klang. Gut fuer Tests und Aufnahmen.
    void Neustart() {
        for (int i = 0; i < ANZAHL; ++i) glatt_[i].Setze(Ziel(i));
        tor_.Setze(0.f); filter_.Reset();
        osz_[0].SetPhase(0.f); osz_[1].SetPhase(0.33f); osz_[2].SetPhase(0.67f);
        NeueDrift();
    }

    void SetParameter(int p, float wert) {
        if (p < 0 || p >= ANZAHL || !(wert == wert)) return;
        wert_[p] = begrenze(wert, Info(p).min, Info(p).max);
    }
    float GetParameter(int p) const { return p < 0 || p >= ANZAHL ? 0.f : wert_[p]; }

    void SetAn(bool an) { an_ = an; }
    bool GetAn() const { return an_; }

    // Zusaetzliche Tonhoehe in Oktaven, entspricht 1 V/Oktave.
    void SetTonhoehe(float oktaven) { if (oktaven == oktaven) tonhoehe_ = begrenze(oktaven, -5.f, 5.f); }

    // Letzte Driftbewegung, -1 bis +1. Fuer CV-Ausgaenge und Anzeigen.
    float DriftWert() const { return drift_wert_; }

    // Ein Sample, garantiert zwischen -1 und +1.
    float Process() {
        const float cent = glatt_[VERSTIMMUNG].Process(wert_[VERSTIMMUNG]);
        const float tiefe = glatt_[DRIFT_TIEFE].Process(wert_[DRIFT_TIEFE]);
        const float farbe = glatt_[FARBE].Process(wert_[FARBE]);
        // Tonhoehe wird in Oktaven geglaettet, damit Gleiten gleichmaessig klingt.
        const float grund = glatt_[GRUNDTON].Process(Ziel(GRUNDTON));
        static const float richtung[3] = {0.f, 1.f, -1.f};
        float summe = 0.f;
        for (int i = 0; i < 3; ++i) {
            const float d = drift_[i].Process(wert_[DRIFT_TEMPO] * (1.f + 0.17f * i));
            if (i == 0) drift_wert_ = d;
            const float hz = oktave(grund + (richtung[i] * cent + d * tiefe) / 1200.f);
            summe += osz_[i].ProcessFarbe(hz, farbe) * glatt_[PEGEL1 + i].Process(wert_[PEGEL1 + i]);
        }
        const float grenz = oktave(glatt_[FILTER].Process(Ziel(FILTER)));
        float y = filter_.Process(summe * 0.5f, grenz, glatt_[RESONANZ].Process(wert_[RESONANZ]));
        y = weichBegrenzen(y) * glatt_[LAUTSTAERKE].Process(wert_[LAUTSTAERKE]);
        float tor = tor_.Process(an_ ? 1.f : 0.f);
        if (!an_ && tor < 1e-5f) { tor_.Setze(0.f); tor = 0.f; }
        y *= tor;
        return y == y ? y : 0.f;
    }

  private:
    float Ziel(int p) const {
        if (p == GRUNDTON) return std::log2(wert_[p]) + tonhoehe_;
        if (p == FILTER) return std::log2(wert_[p]);
        return wert_[p];
    }
    void NeueDrift() { for (int i = 0; i < 3; ++i) drift_[i].Init(abtastrate_, 101u + 37u * static_cast<unsigned>(i)); drift_wert_ = 0.f; }

    Oszillator osz_[3];
    Drift drift_[3];
    Tiefpass filter_;
    Glaettung glatt_[ANZAHL], tor_;
    float wert_[ANZAHL];
    float abtastrate_ = 48000.f, tonhoehe_ = 0.f, drift_wert_ = 0.f;
    bool an_ = false;
};

}  // namespace jarkaz
