// JARKAZ LAB · Bausteine des Patch-Editors
// Jeder Kasten im Editor ist genau eine dieser Klassen. Der Editor schreibt
// daraus lesbaren C++-Code, der auf dem Seed3 denselben Klang rechnet.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "bausteine.hpp"

namespace jarkaz {

// Reglerstellung 0..1 in einen Wertebereich umrechnen.
inline float reglerLinear(float r, float min, float max) { return min + r * (max - min); }
inline float reglerLog(float r, float min, float max) { return min * std::exp2(r * std::log2(max / min)); }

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
    float Process(float gate) { return env_.Process(gate > 0.5f, attack, decay, sustain, release); }
  private:
    Huellkurve env_;
};

struct ModulTaster {
    bool rastend = false;  // false: nur solange gedrueckt, true: umschalten
    void Init(float) { zustand_ = false; }
    void Druck(bool gedrueckt) { if (!rastend) zustand_ = gedrueckt; else if (gedrueckt) zustand_ = !zustand_; }
    void Setze(bool z) { zustand_ = z; }
    float Process() const { return zustand_ ? 1.f : 0.f; }
  private:
    bool zustand_ = false;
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
