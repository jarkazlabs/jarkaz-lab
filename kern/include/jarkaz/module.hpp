// JARKAZ LAB · Bausteine des Patch-Editors
// Jeder Kasten im Editor ist genau eine dieser Klassen. Der Editor schreibt
// daraus lesbaren C++-Code, der auf dem Seed3 denselben Klang rechnet.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "bausteine.hpp"
#include "effekte.hpp"

namespace jarkaz {

// Reglerstellung 0..1 in einen Wertebereich umrechnen.
inline float reglerLinear(float r, float min, float max) { return min + r * (max - min); }
inline float reglerLog(float r, float min, float max) { return min * std::exp2(r * std::log2(max / min)); }

// Verbiegt einen Weg von 0 bis 1. Kurve 0 ist gerade, positive Werte geben
// unten mehr Feingefuehl (gut fuer Hertz), negative oben.
inline float kurve(float r, float c) {
    const float k = 10.f * begrenze(c, -1.f, 1.f);
    return std::fabs(k) < 0.01f ? r : (std::exp(k * r) - 1.f) / (std::exp(k) - 1.f);
}

struct ModulOszillator {
    float frequenz = 220.f;  // Hz
    int form = SINUS;
    float hub = 1.f;         // Oktaven pro 1.0 am Steuereingang
    void Init(float sr) { osz_.Init(sr); glatt_.Init(sr, 15.f); glatt_.Setze(std::log2(frequenz)); }
    float Process(float steuer) {
        return osz_.Process(oktave(glatt_.Process(std::log2(frequenz)) + steuer * hub), form);
    }
  private:
    Oszillator osz_; Glaettung glatt_;
};

struct ModulLautstaerke {
    float pegel = 0.2f;
    bool an = true;
    void Init(float sr) { glatt_.Init(sr, 10.f); glatt_.Setze(0.f); }
    float Process(float audio, float steuer) {
        float g = glatt_.Process(an ? pegel : 0.f);
        if (!an && g < 1e-6f) { glatt_.Setze(0.f); g = 0.f; }
        return audio * g * begrenze(steuer, 0.f, 1.f);
    }
  private:
    Glaettung glatt_;
};

struct ModulMixer {
    float pegel1 = 0.4f, pegel2 = 0.4f, pegel3 = 0.4f;
    void Init(float sr) { for (int i = 0; i < 3; ++i) glatt_[i].Init(sr, 10.f); glatt_[0].Setze(pegel1); glatt_[1].Setze(pegel2); glatt_[2].Setze(pegel3); }
    float Process(float a, float b, float c) {
        return a * glatt_[0].Process(pegel1) + b * glatt_[1].Process(pegel2) + c * glatt_[2].Process(pegel3);
    }
  private:
    Glaettung glatt_[3];
};

struct ModulFilter {
    float grenzfrequenz = 1000.f;  // Hz
    float resonanz = 0.2f;
    float hub = 2.f;               // Oktaven pro 1.0 am Steuereingang
    void Init(float sr) { filter_.Init(sr); glatt_.Init(sr, 15.f); glatt_.Setze(std::log2(grenzfrequenz)); }
    float Process(float audio, float steuer) {
        return filter_.Process(audio, oktave(glatt_.Process(std::log2(grenzfrequenz)) + steuer * hub), resonanz);
    }
  private:
    Tiefpass filter_; Glaettung glatt_;
};

struct ModulLfo {
    float tempo = 1.f;   // Hz
    float tiefe = 0.5f;
    void Init(float sr) { lfo_.Init(sr); glatt_.Init(sr, 20.f); glatt_.Setze(tiefe); }
    float Process() { return lfo_.Process(tempo) * glatt_.Process(tiefe); }
  private:
    Lfo lfo_; Glaettung glatt_;
};

struct ModulHuellkurve {
    float attack = 0.05f, decay = 0.3f, sustain = 0.6f, release = 0.8f;  // Sekunden, Sustain 0..1
    void Init(float sr) { env_.Init(sr); }
    float Process(float gate) { y_ = env_.Process(gate > 0.5f, attack, decay, sustain, release); return y_; }
    float Aktiv() const { return y_ > 0.f ? 1.f : 0.f; }
  private:
    Huellkurve env_; float y_ = 0.f;
};

struct ModulTaster {
    bool rastend = false;  // false: nur solange gedrueckt, true: umschalten
    void Init(float sr) { sr_ = sr; Still(false); }
    void Druck(bool gedrueckt) { if (!rastend) zustand_ = gedrueckt; else if (gedrueckt) zustand_ = !zustand_; }
    void Setze(bool z) { zustand_ = z; }
    void Still(bool z) { zustand_ = war_ = z; auf_ = ab_ = 0; zeit_ = 0.f; }  // ohne Impuls
    float Process() {
        const int puls = static_cast<int>(sr_ * 0.01f);  // Impulse dauern 10 ms
        if (auf_ > 0) --auf_;
        if (ab_ > 0) --ab_;
        if (zustand_ && !war_) { auf_ = puls; zeit_ = 0.f; }
        if (!zustand_ && war_) ab_ = puls;
        if (zustand_) zeit_ += 1.f / sr_;
        war_ = zustand_;
        return zustand_ ? 1.f : 0.f;
    }
    bool Zustand() const { return zustand_; }
    float Steigend() const { return auf_ > 0 ? 1.f : 0.f; }
    float Fallend() const { return ab_ > 0 ? 1.f : 0.f; }
    float Gehalten() const { return zeit_; }  // Sekunden
  private:
    bool zustand_ = false, war_ = false;
    int auf_ = 0, ab_ = 0;
    float zeit_ = 0.f, sr_ = 48000.f;
};

// Drehregler: Stellung 0..1 wird zu einem Wert zwischen min und max.
struct ModulKnob {
    float min = 0.f, max = 1.f, curve = 0.f, stellung = 0.5f;
    void Init(float sr) { glatt_.Init(sr, 10.f); glatt_.Setze(stellung); }
    float Process() { return min + (max - min) * kurve(glatt_.Process(stellung), curve); }
  private:
    Glaettung glatt_;
};

struct ModulZahl {
    float wert = 0.f;
    void Init(float) {}
    float Process() const { return wert; }
};

// Rechnet ein Steuersignal in einen Wert um. bereich 0: Eingang 0..1, 1: Eingang -1..1.
struct ModulSkala {
    float min = 0.f, max = 1.f, curve = 0.f;
    int bereich = 1;
    void Init(float) {}
    float Process(float x) const {
        return min + (max - min) * kurve(begrenze(bereich ? 0.5f * (x + 1.f) : x, 0.f, 1.f), curve);
    }
};

struct ModulMultiply {
    void Init(float) {}
    float Process(float a, float b) const { return a * b; }
};

struct ModulLadder {
    float grenzfrequenz = 1000.f, resonanz = 0.2f;
    int modus = 0, steilheit = 1;
    void Init(float sr) { filter_.Init(sr); glatt_.Init(sr, 15.f); glatt_.Setze(std::log2(grenzfrequenz)); }
    float Process(float audio) {
        return filter_.Process(audio, oktave(glatt_.Process(std::log2(grenzfrequenz))), resonanz, modus, steilheit);
    }
  private:
    Leiterfilter filter_; Glaettung glatt_;
};

struct ModulRauschen {
    void Init(float) { zufall_.Init(20261229u); }
    float Process() { return zufall_.Process(); }
  private:
    Zufall zufall_;
};

struct ModulMetronom {
    float tempo = 120.f;  // Schlaege pro Minute
    void Init(float sr) { sr_ = sr; phase_ = 0.f; }
    float Process() {
        const float y = phase_ < 0.5f ? 1.f : 0.f;
        phase_ += tempo / (60.f * sr_);
        if (phase_ >= 1.f) phase_ -= 1.f;
        return y;
    }
  private:
    float sr_ = 48000.f, phase_ = 0.f;
};

struct ModulLed {
    void Init(float) { wert_ = 0.f; }
    void Process(float steuer) { wert_ = begrenze(steuer, 0.f, 1.f); }
    float Helligkeit() const { return wert_; }
  private:
    float wert_ = 0.f;
};

// Letzte Station: begrenzt weich, nie lauter als 1, faengt Rechenfehler ab.
struct ModulAusgang {
    void Init(float) {}
    float Process(float audio) const { const float y = weichBegrenzen(audio); return y == y ? y : 0.f; }
};

}  // namespace jarkaz
