// JARKAZ LAB · Klangbausteine
// Portabler C++11-Code ohne Bibliotheken ausser <cmath>.
// Laeuft unveraendert im Browser (WebAssembly), auf dem Seed3 und in VCV Rack.
//
// Echtzeitregeln, die hier ueberall gelten:
//   kein new/malloc, keine Dateien, keine Sperren, keine Ausgabe auf den Bildschirm.
//
// SPDX-License-Identifier: MIT
#pragma once
#include <cmath>

namespace jarkaz {

constexpr float kPi = 3.14159265358979f;

inline float begrenze(float x, float unten, float oben) {
    return x < unten ? unten : (x > oben ? oben : x);
}

// Weiche Begrenzung: leise Signale bleiben fast gleich, laute naehern sich 1.
inline float weichBegrenzen(float x) { return std::tanh(x); }

// 0 ist der Grundton, +1 eine Oktave hoeher, -1 eine Oktave tiefer.
inline float oktave(float o) { return std::exp2(o); }

// ---------------------------------------------------------------- Glaettung
// Folgt einem Zielwert, ohne zu springen. Verhindert Knackser.
class Glaettung {
  public:
    void Init(float abtastrate, float zeit_ms = 10.f) {
        faktor_ = 1.f - std::exp(-1.f / (0.001f * zeit_ms * abtastrate));
    }
    void Setze(float wert) { ist_ = wert; }
    float Process(float ziel) {
        ist_ += (ziel - ist_) * faktor_;
        return ist_;
    }
    float Wert() const { return ist_; }

  private:
    float ist_ = 0.f, faktor_ = 1.f;
};

// --------------------------------------------------------------- Oszillator
enum Wellenform { SINUS = 0, DREIECK = 1, SAEGEZAHN = 2 };

class Oszillator {
  public:
    void Init(float abtastrate) { abtastrate_ = abtastrate; phase_ = 0.f; }
    void SetPhase(float p) { phase_ = p - std::floor(p); }
    float Phase() const { return phase_; }

    // Liefert ein Sample zwischen -1 und +1 und rueckt die Phase weiter.
    float Process(float frequenz, int form) {
        const float schritt = begrenze(frequenz, 0.f, abtastrate_ * 0.45f) / abtastrate_;
        float y;
        if (form == SAEGEZAHN) y = 2.f * phase_ - 1.f - Ecke(phase_, schritt);
        else if (form == DREIECK) y = 1.f - 4.f * std::fabs(phase_ - 0.5f);
        else y = std::sin(2.f * kPi * phase_);
        phase_ += schritt;
        if (phase_ >= 1.f) phase_ -= 1.f;
        return y;
    }

    // Stufenlos von Sinus (0) zu Saegezahn (1), beide aus derselben Phase.
    float ProcessFarbe(float frequenz, float farbe) {
        const float schritt = begrenze(frequenz, 0.f, abtastrate_ * 0.45f) / abtastrate_;
        const float s = -std::sin(2.f * kPi * phase_);
        const float z = 2.f * phase_ - 1.f - Ecke(phase_, schritt);
        phase_ += schritt;
        if (phase_ >= 1.f) phase_ -= 1.f;
        return s + (z - s) * farbe;
    }

  private:
    // PolyBLEP rundet den Sprung des Saegezahns ab und verringert Aliasing.
    static float Ecke(float p, float schritt) {
        if (schritt <= 0.f) return 0.f;
        if (p < schritt) { const float t = p / schritt; return t + t - t * t - 1.f; }
        if (p > 1.f - schritt) { const float t = (p - 1.f) / schritt; return t * t + t + t + 1.f; }
        return 0.f;
    }
    float abtastrate_ = 48000.f, phase_ = 0.f;
};

// ----------------------------------------------------------------- Tiefpass
// Zustandsvariablenfilter (TPT, 12 dB pro Oktave). Bleibt auch bei schneller
// Bewegung stabil.
class Tiefpass {
  public:
    void Init(float abtastrate) { abtastrate_ = abtastrate; Reset(); }
    void Reset() { a_ = b_ = 0.f; }
    float Process(float x, float grenzfrequenz, float resonanz) {
        const float g = std::tan(kPi * begrenze(grenzfrequenz, 20.f, abtastrate_ * 0.45f) / abtastrate_);
        const float k = 2.f - 1.9f * begrenze(resonanz, 0.f, 1.f);
        const float h = 1.f / (1.f + g * (g + k));
        const float v3 = x - b_;
        const float v1 = h * (a_ + g * v3);
        const float v2 = b_ + g * v1;
        a_ = 2.f * v1 - a_;
        b_ = 2.f * v2 - b_;
        if (!(std::fabs(a_) < 1e6f) || !(std::fabs(b_) < 1e6f)) { Reset(); return 0.f; }
        return v2;
    }

  private:
    float abtastrate_ = 48000.f, a_ = 0.f, b_ = 0.f;
};

// ------------------------------------------------------------ Leiterfilter
// Vier gleiche Filterstufen hintereinander, die letzte wirkt auf den Eingang
// zurueck. Diese Rueckfuehrung ist fest eingebaut und bleibt unter der Grenze,
// ab der das Filter von selbst schwingt.
class Leiterfilter {
  public:
    void Init(float abtastrate) { abtastrate_ = abtastrate; Reset(); }
    void Reset() { for (int i = 0; i < 4; ++i) s_[i] = 0.f; }
    // modus 0 Tiefpass, 1 Bandpass, 2 Hochpass. steilheit 0: 12 dB, 1: 24 dB pro Oktave.
    float Process(float x, float grenzfrequenz, float resonanz, int modus, int steilheit) {
        const float g = std::tan(kPi * begrenze(grenzfrequenz, 20.f, abtastrate_ * 0.45f) / abtastrate_);
        const float a = 1.f / (1.f + g), G = g * a;
        const float k = 3.9f * begrenze(resonanz, 0.f, 1.f);
        const float rest = a * (s_[3] + G * (s_[2] + G * (s_[1] + G * s_[0])));
        const float u = weichBegrenzen((x - k * rest) / (1.f + k * G * G * G * G));
        float y[5];
        y[0] = u;
        for (int i = 0; i < 4; ++i) {
            const float v = (y[i] - s_[i]) * G;
            y[i + 1] = v + s_[i];
            s_[i] = y[i + 1] + v;
        }
        if (!(std::fabs(y[4]) < 1e6f)) { Reset(); return 0.f; }
        if (modus == 1) return steilheit ? 4.f * (y[2] - 2.f * y[3] + y[4]) : 2.f * (y[1] - y[2]);
        if (modus == 2) return steilheit ? y[0] - 4.f * y[1] + 6.f * y[2] - 4.f * y[3] + y[4] : y[0] - 2.f * y[1] + y[2];
        return steilheit ? y[4] : y[2];
    }

  private:
    float abtastrate_ = 48000.f, s_[4] = {0.f, 0.f, 0.f, 0.f};
};

// --------------------------------------------------------------------- LFO
// Langsame Schwingung zum Bewegen anderer Werte. Ausgang -1 bis +1.
class Lfo {
  public:
    void Init(float abtastrate) { osz_.Init(abtastrate); }
    float Process(float rate_hz) { return osz_.Process(rate_hz, SINUS); }

  private:
    Oszillator osz_;
};

// ------------------------------------------------------------- Huellkurve
// Attack, Decay, Sustain, Release. Ausgang 0 bis 1.
class Huellkurve {
  public:
    void Init(float abtastrate) { abtastrate_ = abtastrate; y_ = 0.f; anstieg_ = false; war_ = false; }
    float Process(bool gate, float a_s, float d_s, float sustain, float r_s) {
        if (gate && !war_) anstieg_ = true;
        war_ = gate;
        if (gate && anstieg_) {
            y_ += 1.f / Samples(a_s);
            if (y_ >= 1.f) { y_ = 1.f; anstieg_ = false; }
        } else if (gate) {
            y_ += (sustain - y_) * (1.f - std::exp(-4.f / Samples(d_s)));
        } else {
            y_ -= y_ * (1.f - std::exp(-4.f / Samples(r_s)));
            if (y_ < 1e-5f) y_ = 0.f;
        }
        return y_;
    }

  private:
    float Samples(float s) const { return (s < 0.001f ? 0.001f : s) * abtastrate_; }
    float abtastrate_ = 48000.f, y_ = 0.f;
    bool anstieg_ = false, war_ = false;
};

// ---------------------------------------------------------------- Zufall
// Kleiner Zufallsgenerator mit festem Startwert: gleiche Zahl, gleicher Klang.
class Zufall {
  public:
    void Init(unsigned startwert) { z_ = startwert ? startwert : 1u; }
    float Process() {  // -1 bis +1
        z_ ^= z_ << 13; z_ ^= z_ >> 17; z_ ^= z_ << 5;
        return static_cast<float>(z_ & 0xFFFFFFu) / 8388607.5f - 1.f;
    }

  private:
    unsigned z_ = 1u;
};

// Wandert langsam und weich zwischen Zufallswerten.
class Drift {
  public:
    void Init(float abtastrate, unsigned startwert) {
        abtastrate_ = abtastrate; zufall_.Init(startwert);
        von_ = 0.f; nach_ = zufall_.Process(); t_ = 0.f;
    }
    float Process(float rate_hz) {
        t_ += begrenze(rate_hz, 0.f, 50.f) / abtastrate_;
        if (t_ >= 1.f) { t_ -= 1.f; von_ = nach_; nach_ = zufall_.Process(); }
        const float s = t_ * t_ * (3.f - 2.f * t_);
        return von_ + (nach_ - von_) * s;
    }

  private:
    Zufall zufall_;
    float abtastrate_ = 48000.f, von_ = 0.f, nach_ = 0.f, t_ = 0.f;
};

}  // namespace jarkaz
