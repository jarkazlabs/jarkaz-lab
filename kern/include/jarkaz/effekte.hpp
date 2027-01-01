// JARKAZ LAB · Effekte: Delay, Micro-Loop, Granular, Hall
// Alle vier arbeiten mit einem Klangspeicher: schreiben, spaeter anders lesen.
//
// Der Speicher kommt von aussen (SetSpeicher). So liegt er im Browser im
// Arbeitsspeicher und auf dem Seed3 im grossen SDRAM. Ohne Speicher laeuft das
// Signal unveraendert durch. Im Audioweg wird nie Speicher angefordert.
//
// SPDX-License-Identifier: MIT
#pragma once
#include "bausteine.hpp"

namespace jarkaz {

// Ringspeicher: schreibt immer weiter und faengt am Ende wieder vorn an.
class Ring {
  public:
    void SetSpeicher(float* p, int n) { p_ = p; n_ = p ? n : 0; }
    void Leeren() { for (int i = 0; i < n_; ++i) p_[i] = 0.f; w_ = 0; }
    int Groesse() const { return n_; }
    int Kopf() const { return w_; }  // hier landet das naechste Sample
    // Winzige Reste werden zu 0. Sonst rechnet mancher Prozessor beim Ausklingen sehr langsam.
    void Schreibe(float x) { p_[w_] = x > 1e-12f || x < -1e-12f ? x : 0.f; if (++w_ >= n_) w_ = 0; }
    float Bei(int i) const { return p_[i]; }
    // Bringt eine Stelle zurueck in den Ring. i darf um eine Laenge danebenliegen.
    int Falte(int i) const { return i < 0 ? i + n_ : (i >= n_ ? i - n_ : i); }
    // Liest zwischen zwei Samples. teil liegt zwischen 0 und 1.
    float Lies(int i, float teil) const { const float a = p_[i], b = p_[i + 1 >= n_ ? 0 : i + 1]; return a + (b - a) * teil; }
    // Liest das Sample, das vor so vielen Schritten geschrieben wurde (mindestens 1).
    float Vor(float schritte) const {
        const int g = static_cast<int>(schritte);
        const float a = p_[Falte(w_ - g)], b = p_[Falte(w_ - g - 1)];
        return a + (b - a) * (schritte - static_cast<float>(g));
    }
  private:
    float* p_ = nullptr;
    int n_ = 0, w_ = 0;
};

inline float halbtoene(float h) { return std::exp2(h / 12.f); }

// ------------------------------------------------------------------- Delay
// Spielt den Klang spaeter noch einmal. Feedback schickt das Echo zurueck in
// den Speicher, ein Tiefpass macht jede Wiederholung dunkler.
struct ModulDelay {
    static constexpr int kSekunden = 2;
    float zeit = 0.4f;       // Sekunden
    float feedback = 0.4f;   // 0 bis 0,95
    float ton = 4000.f;      // Hz
    float mix = 0.4f;        // 0 nur Original, 1 nur Echo
    void SetSpeicher(float* p, int n) { ring_.SetSpeicher(p, n); }
    void Init(float sr) {
        sr_ = sr; ring_.Leeren(); tief_ = 0.f;
        gzeit_.Init(sr, 120.f); gzeit_.Setze(Ziel()); gmix_.Init(sr, 15.f); gmix_.Setze(mix); gfb_.Init(sr, 15.f); gfb_.Setze(feedback);
    }
    float Process(float x) {
        if (ring_.Groesse() < 8) return x;
        // Die Zeit gleitet. Waehrenddessen aendert sich die Tonhoehe, wie beim Bandecho.
        const float echo = ring_.Vor(begrenze(gzeit_.Process(Ziel()), 1.f, static_cast<float>(ring_.Groesse() - 2)));
        if (ton != ton_war_) { ton_war_ = ton; k_ = 1.f - std::exp(-2.f * kPi * begrenze(ton, 20.f, 0.45f * sr_) / sr_); }
        tief_ += (echo - tief_) * k_ + 1e-20f;
        ring_.Schreibe(weichBegrenzen(x + tief_ * begrenze(gfb_.Process(feedback), 0.f, 0.95f)));
        const float m = gmix_.Process(mix);
        return x * (1.f - m) + echo * m;
    }
  private:
    float Ziel() const { return zeit * sr_; }
    Ring ring_; Glaettung gzeit_, gmix_, gfb_;
    float sr_ = 48000.f, tief_ = 0.f, k_ = 1.f, ton_war_ = -1.f;
};

// -------------------------------------------------------------- Micro-Loop
// Faengt ein kurzes Stueck, wiederholt es einige Male und faengt dann das
// naechste. Zwei Speicher wechseln sich ab: einer spielt, einer nimmt auf.
struct ModulMicroloop {
    static constexpr int kSekunden = 3;
    float laenge = 0.25f;     // Sekunden
    float anzahl = 4.f;       // Wiederholungen
    float tonhoehe = 0.f;     // Halbtoene
    int richtung = 0;         // 0 vorwaerts, 1 rueckwaerts, 2 im Wechsel
    float mix = 0.5f;
    void SetSpeicher(float* p, int n) { const int h = n / 2; ring_[0].SetSpeicher(p, h); ring_[1].SetSpeicher(p ? p + h : nullptr, h); }
    void Init(float sr) {
        sr_ = sr; ring_[0].Leeren(); ring_[1].Leeren(); auf_ = 0; zaehler_ = 0; runde_ = 0; stueck_ = 0; gmix_.Init(sr, 15.f); gmix_.Setze(mix);
        Starte(); zaehler_ = 0;
    }
    // halten: solange 1, wiederholt sich dasselbe Stueck endlos.
    float Process(float x, float halten) {
        if (ring_[0].Groesse() < 64) return x;
        ring_[auf_].Schreibe(x);
        float y = 0.f;
        const Ring& r = ring_[1 - auf_];
        if (stueck_ > 0) {
            const int rand = Rand();
            // Ein- und Ausblenden an jedem Rand verhindert Knackser.
            const float a = Flanke(pos_, stueck_, rand), b = Flanke(zaehler_, stueck_, rand);
            const int i = rueck_ ? stueck_ - 1 - pos_ : pos_;
            y = r.Lies(r.Falte(anfang_ + i), rueck_ ? 0.f : teil_);
            if (rueck_ && teil_ > 0.f && i > 0) y += (r.Bei(r.Falte(anfang_ + i - 1)) - y) * teil_;
            y *= a * b;
            teil_ += tempo_;
            const int g = static_cast<int>(teil_); teil_ -= static_cast<float>(g); pos_ += g;
            while (pos_ >= stueck_) pos_ -= stueck_;
        }
        if (++zaehler_ >= (stueck_ > 0 ? stueck_ : Laenge())) {
            zaehler_ = 0;
            if (halten > 0.5f && stueck_ > 0) ++runde_;
            else if (stueck_ == 0 || ++runde_ >= static_cast<int>(begrenze(anzahl, 1.f, 64.f) + 0.5f)) { runde_ = 0; Fange(); }
            Starte();
        }
        const float m = gmix_.Process(mix);
        return x * (1.f - m) + y * m;
    }
    float Takt() const { return zaehler_ < static_cast<int>(sr_ * 0.01f) ? 1.f : 0.f; }  // Impuls am Anfang jeder Wiederholung
  private:
    int Laenge() const { const int n = static_cast<int>(laenge * sr_), max = ring_[0].Groesse() - 2; return n < 32 ? 32 : (n > max ? max : n); }
    int Rand() const { const int r = static_cast<int>(sr_ * 0.004f); return r * 4 > stueck_ ? stueck_ / 4 : r; }
    static float Flanke(int i, int n, int rand) { const int k = i < n - 1 - i ? i : n - 1 - i; return k >= rand ? 1.f : static_cast<float>(k) / static_cast<float>(rand); }
    void Fange() { stueck_ = Laenge(); anfang_ = ring_[auf_].Falte(ring_[auf_].Kopf() - stueck_); auf_ = 1 - auf_; }
    void Starte() { pos_ = 0; teil_ = 0.f; tempo_ = halbtoene(begrenze(tonhoehe, -24.f, 24.f)); rueck_ = richtung == 1 || (richtung == 2 && (runde_ & 1)); }
    Ring ring_[2]; Glaettung gmix_;
    float sr_ = 48000.f, teil_ = 0.f, tempo_ = 1.f;
    int auf_ = 0, stueck_ = 0, anfang_ = 0, pos_ = 0, zaehler_ = 0, runde_ = 0;
    bool rueck_ = false;
};

// ---------------------------------------------------------------- Granular
// Nimmt laufend auf und streut daraus viele kurze Klangkoerner, jedes mit
// eigener Stelle, Tonhoehe und Position zwischen links und rechts.
struct ModulGranular {
    static constexpr int kSekunden = 4;
    static constexpr int kKoerner = 24;
    float groesse = 0.15f;   // Sekunden je Korn
    float dichte = 14.f;     // Koerner pro Sekunde
    float streuung = 0.6f;   // wie weit zurueck gegriffen wird, Sekunden
    float tonhoehe = 0.f;    // Halbtoene
    float oktaven = 0.f;     // Anteil der Koerner, die eine Oktave springen
    float mix = 0.6f;
    void SetSpeicher(float* p, int n) { ring_.SetSpeicher(p, n); }
    void Init(float sr) {
        sr_ = sr; ring_.Leeren(); zufall_.Init(20270101u); warte_ = 0.f; rechts_ = 0.f; gmix_.Init(sr, 15.f); gmix_.Setze(mix); gpegel_.Init(sr, 50.f); gpegel_.Setze(Pegel());
        for (int i = 0; i < kKoerner; ++i) korn_[i].rest = 0;
    }
    // einfrieren: solange 1, wird nichts Neues aufgenommen.
    float Process(float x, float einfrieren) {
        if (ring_.Groesse() < 64) { rechts_ = x; return x; }
        const bool eis = einfrieren > 0.5f;
        if (!eis) ring_.Schreibe(x);
        warte_ -= 1.f;
        if (warte_ <= 0.f) { Streue(eis); warte_ += sr_ / begrenze(dichte, 0.1f, 200.f) * (1.f + 0.5f * zufall_.Process()); if (warte_ < 1.f) warte_ = 1.f; }
        float l = 0.f, r = 0.f;
        for (int i = 0; i < kKoerner; ++i) {
            Korn& k = korn_[i];
            if (k.rest <= 0) continue;
            const float h = 4.f * k.lauf * (1.f - k.lauf), y = ring_.Lies(k.pos, k.teil) * h * h;  // weicher Huegel
            l += y * k.links; r += y * k.rechts;
            k.lauf += k.schritt; k.teil += k.tempo;
            const int g = static_cast<int>(k.teil); k.teil -= static_cast<float>(g); k.pos = ring_.Falte(k.pos + g);
            --k.rest;
        }
        const float p = gpegel_.Process(Pegel()), m = gmix_.Process(mix);
        rechts_ = x * (1.f - m) + r * p * m;
        return x * (1.f - m) + l * p * m;
    }
    float Rechts() const { return rechts_; }
  private:
    struct Korn { int rest = 0, pos = 0; float teil = 0.f, tempo = 1.f, lauf = 0.f, schritt = 0.f, links = 1.f, rechts = 1.f; };
    // Je mehr sich Koerner ueberlagern, desto leiser wird jedes einzelne.
    float Pegel() const { const float u = begrenze(dichte, 0.1f, 200.f) * groesse * 0.4f; return 1.4f / std::sqrt(u < 1.f ? 1.f : u); }
    float Zufall01() { return 0.5f * (zufall_.Process() + 1.f); }
    void Streue(bool eis) {
        int i = 0; while (i < kKoerner && korn_[i].rest > 0) ++i;
        if (i == kKoerner) return;
        Korn& k = korn_[i];
        const float max = static_cast<float>(ring_.Groesse() - 4);
        float h = begrenze(tonhoehe, -24.f, 24.f);
        if (Zufall01() < oktaven) h += Zufall01() < 0.35f ? -12.f : 12.f;
        k.tempo = halbtoene(h);
        float dauer = begrenze(groesse * sr_, 32.f, max * 0.2f);
        // So weit zurueck, dass das Korn den Schreibkopf nicht ueberholt.
        const float noetig = eis ? dauer * k.tempo + 2.f : (k.tempo > 1.f ? dauer * (k.tempo - 1.f) : 0.f) + 2.f;
        const float platz = max - noetig - dauer;
        const float zurueck = noetig + Zufall01() * begrenze(streuung * sr_, 0.f, platz > 0.f ? platz : 0.f);
        k.pos = ring_.Falte(ring_.Kopf() - static_cast<int>(begrenze(zurueck, 2.f, max))); k.teil = 0.f;
        k.rest = static_cast<int>(dauer); k.lauf = 0.f; k.schritt = 1.f / dauer;
        const float seite = Zufall01();
        k.links = std::sqrt(1.f - 0.85f * seite); k.rechts = std::sqrt(0.15f + 0.85f * seite);
    }
    Ring ring_; Korn korn_[kKoerner]; Zufall zufall_;
    Glaettung gmix_, gpegel_;
    float sr_ = 48000.f, warte_ = 0.f, rechts_ = 0.f;
};

// -------------------------------------------------------------------- Hall
// Acht Verzoegerungen, die sich gegenseitig speisen. Vier kurze Stufen davor
// verwischen den Anschlag.
struct ModulHall {
    static constexpr int kSekunden = 1;
    static constexpr int kLinien = 8, kStufen = 4;
    float laenge = 4.f;     // Sekunden, bis der Hall um 60 dB gefallen ist
    float ton = 5000.f;     // Hz, darueber klingt er schneller aus
    float mix = 0.35f;
    void SetSpeicher(float* p, int n) { p_ = p; n_ = p ? n : 0; }
    void Init(float sr) {
        static const float linie[kLinien] = {0.0631f, 0.0719f, 0.0797f, 0.0859f, 0.0937f, 0.1013f, 0.1087f, 0.1171f};
        static const float stufe[kStufen] = {0.0047f, 0.0077f, 0.0123f, 0.0171f};
        sr_ = sr; ok_ = false; rechts_ = 0.f; laenge_war_ = ton_war_ = -1.f; gmix_.Init(sr, 15.f); gmix_.Setze(mix);
        int ab = 0;
        for (int i = 0; i < kLinien + kStufen; ++i) {
            const int n = static_cast<int>((i < kLinien ? linie[i] : stufe[i - kLinien]) * sr);
            if (ab + n > n_) return;  // zu wenig Speicher: Original durchlassen
            ring_[i].SetSpeicher(p_ + ab, n); ring_[i].Leeren(); ab += n;
        }
        for (int i = 0; i < kLinien; ++i) tief_[i] = 0.f;
        ok_ = true;
    }
    float Process(float links, float rechts) {
        if (!ok_) { rechts_ = rechts; return links; }
        if (laenge != laenge_war_) {
            laenge_war_ = laenge;
            for (int i = 0; i < kLinien; ++i) g_[i] = std::pow(10.f, -3.f * static_cast<float>(ring_[i].Groesse()) / (sr_ * begrenze(laenge, 0.1f, 60.f)));
        }
        if (ton != ton_war_) { ton_war_ = ton; k_ = 1.f - std::exp(-2.f * kPi * begrenze(ton, 20.f, 0.45f * sr_) / sr_); }
        float x = 0.5f * (links + rechts);
        for (int i = kLinien; i < kLinien + kStufen; ++i) { const float d = ring_[i].Bei(ring_[i].Kopf()), v = x - 0.6f * d; ring_[i].Schreibe(v); x = d + 0.6f * v; }
        float aus[kLinien], summe = 0.f;
        for (int i = 0; i < kLinien; ++i) { tief_[i] += (ring_[i].Bei(ring_[i].Kopf()) - tief_[i]) * k_ + 1e-20f; aus[i] = tief_[i] * g_[i]; summe += aus[i]; }
        summe *= 2.f / kLinien;
        for (int i = 0; i < kLinien; ++i) ring_[i].Schreibe(aus[i] - summe + (i & 1 ? -x : x) * 0.35f);
        const float l = aus[0] - aus[2] + aus[4] - aus[6], r = aus[1] - aus[3] + aus[5] - aus[7], m = gmix_.Process(mix);
        rechts_ = rechts * (1.f - m) + r * m;
        return links * (1.f - m) + l * m;
    }
    float Rechts() const { return rechts_; }
  private:
    float* p_ = nullptr; int n_ = 0; bool ok_ = false;
    Ring ring_[kLinien + kStufen]; Glaettung gmix_;
    float tief_[kLinien] = {}, g_[kLinien] = {}, k_ = 1.f, sr_ = 48000.f, rechts_ = 0.f, laenge_war_ = -1.f, ton_war_ = -1.f;
};

// ------------------------------------------------------------ Audioeingang
struct ModulEingang {
    float pegel = 1.f;
    void Init(float sr) { glatt_.Init(sr, 10.f); glatt_.Setze(pegel); rechts_ = 0.f; }
    float Process(float links, float rechts) { const float g = glatt_.Process(pegel); rechts_ = rechts * g; return links * g; }
    float Rechts() const { return rechts_; }
  private:
    Glaettung glatt_; float rechts_ = 0.f;
};

}  // namespace jarkaz
