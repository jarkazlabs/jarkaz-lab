// Prueft den Klangkern ohne Browser, Board oder Rack.
#include <jarkaz/drift01.hpp>
#include <jarkaz/patchmotor.hpp>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <limits>
#include <new>
#include <vector>
using namespace jarkaz;

static int fehler = 0, pruefungen = 0;
static long speicheranfragen = 0;
void* operator new(std::size_t n) { ++speicheranfragen; return std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

static void pruefe(const char* was, bool ok, double ist = 0, double soll = 0) {
    ++pruefungen; if (!ok) ++fehler;
    std::printf("%s  %-62s ist %.6g  soll %.6g\n", ok ? "OK    " : "FEHLER", was, ist, soll);
}
// Frequenz aus ansteigenden Nulldurchgaengen, mit Zwischenwerten.
static double miss(const std::vector<float>& x, double sr) {
    double erster = -1, letzter = -1; int n = 0;
    for (size_t i = 1; i < x.size(); ++i) if (x[i - 1] < 0 && x[i] >= 0) {
        const double t = i - 1 + x[i - 1] / double(x[i - 1] - x[i]);
        if (erster < 0) erster = t; else ++n;
        letzter = t;
    }
    return n ? n * sr / (letzter - erster) : 0;
}
static float spitze(const std::vector<float>& x) { float m = 0; for (float v : x) m = std::max(m, std::fabs(v)); return m; }

static void eineStimme(Drift01& d) {
    d.SetParameter(Drift01::PEGEL2, 0); d.SetParameter(Drift01::PEGEL3, 0);
    d.SetParameter(Drift01::VERSTIMMUNG, 0); d.SetParameter(Drift01::DRIFT_TIEFE, 0); d.SetParameter(Drift01::FARBE, 0);
}

int main() {
    char t[128];
    for (float sr : {44100.f, 48000.f, 96000.f, 192000.f}) {
        for (float hz : {55.f, 110.f, 220.f, 440.f}) {
            Drift01 d; d.Init(sr); eineStimme(d); d.SetParameter(Drift01::GRUNDTON, hz); d.Neustart(); d.SetAn(true);
            for (int i = 0; i < sr * 0.2f; ++i) d.Process();
            std::vector<float> x; for (int i = 0; i < sr; ++i) x.push_back(d.Process());
            const double f = miss(x, sr); std::snprintf(t, sizeof t, "Frequenz %.0f Hz bei %.0f Samples/s", hz, sr);
            pruefe(t, std::fabs(f - hz) < hz * 0.0005, f, hz);
        }
    }
    {   // 1 V pro Oktave
        Drift01 d; d.Init(48000); eineStimme(d); d.SetTonhoehe(1); d.Neustart(); d.SetAn(true);
        std::vector<float> x; for (int i = 0; i < 48000; ++i) x.push_back(d.Process());
        x.erase(x.begin(), x.begin() + 9600); pruefe("Tonhoehe +1 verdoppelt 110 Hz", std::fabs(miss(x, 48000) - 220) < .1, miss(x, 48000), 220);
    }
    {   // Pegelgrenze bei allen Extremen
        float m = 0; bool endlich = true;
        for (float sr : {44100.f, 48000.f, 192000.f}) for (int maske = 0; maske < 2048; maske += 37) {
            Drift01 d; d.Init(sr); for (int p = 0; p < Drift01::ANZAHL; ++p) d.SetParameter(p, (maske >> p) & 1 ? 1e9f : -1e9f);
            d.SetParameter(Drift01::LAUTSTAERKE, 1); d.SetAn(true);
            for (int i = 0; i < 6000; ++i) { const float y = d.Process(); endlich &= std::isfinite(y); m = std::max(m, std::fabs(y)); }
        }
        pruefe("Extremwerte: nie ueber 1", m <= 1.f, m, 1); pruefe("Extremwerte: immer endlich", endlich);
    }
    {   // Stille
        Drift01 d; d.Init(48000); std::vector<float> x; for (int i = 0; i < 4800; ++i) x.push_back(d.Process());
        pruefe("Nach Init aus: exakt still", spitze(x) == 0, spitze(x), 0);
        d.SetAn(true); x.clear(); for (int i = 0; i < 24000; ++i) x.push_back(d.Process());
        pruefe("Eingeschaltet: hoerbar", spitze(x) > .05f, spitze(x), .05);
        d.SetAn(false); for (int i = 0; i < 12000; ++i) d.Process();
        x.clear(); for (int i = 0; i < 24000; ++i) x.push_back(d.Process());
        pruefe("250 ms nach Ausschalten: exakt still", spitze(x) == 0, spitze(x), 0);
    }
    {   // Knacksfrei: groesster Sprung beim Einschalten eines Sinus
        Drift01 d; d.Init(48000); eineStimme(d); d.Neustart(); d.SetAn(true); float vor = 0, sprung = 0;
        for (int i = 0; i < 9600; ++i) { const float y = d.Process(); sprung = std::max(sprung, std::fabs(y - vor)); vor = y; }
        pruefe("Einschalten ohne Knacks (groesster Sprung)", sprung < .02f, sprung, .02);
    }
    {   // Wiederholbar
        Drift01 a, b; a.Init(48000); b.Init(48000); b.SetAn(true); for (int i = 0; i < 1000; ++i) b.Process();
        b.AufStartwerte(); b.Neustart(); a.SetAn(true); b.SetAn(true); bool gleich = true;
        for (int i = 0; i < 48000; ++i) gleich &= a.Process() == b.Process();
        pruefe("Neustart ergibt bitgleichen Klang", gleich);
    }
    {   // Abtastrate im Betrieb wechseln
        Drift01 d; d.Init(44100); eineStimme(d); d.SetParameter(Drift01::GRUNDTON, 220); d.SetAn(true); for (int i = 0; i < 9999; ++i) d.Process();
        d.SetAbtastrate(96000); std::vector<float> x; for (int i = 0; i < 9600; ++i) d.Process(); for (int i = 0; i < 96000; ++i) x.push_back(d.Process());
        pruefe("Wechsel 44,1 auf 96 kHz haelt 220 Hz", std::fabs(miss(x, 96000) - 220) < .2, miss(x, 96000), 220);
        pruefe("Wechsel behaelt Parameter", d.GetParameter(Drift01::GRUNDTON) == 220.f, d.GetParameter(Drift01::GRUNDTON), 220);
    }
    {   // Ungueltige Werte
        Drift01 d; d.Init(48000); d.SetParameter(Drift01::FILTER, std::numeric_limits<float>::quiet_NaN()); d.SetTonhoehe(std::numeric_limits<float>::quiet_NaN()); d.SetParameter(99, 1); d.SetAn(true);
        bool ok = true; for (int i = 0; i < 4800; ++i) ok &= std::isfinite(d.Process()); pruefe("NaN wird abgewiesen", ok);
    }
    {   // Reglerumrechnung hin und zurueck
        double m = 0; for (int p = 0; p < Drift01::ANZAHL; ++p) for (float r = 0; r <= 1; r += .125f) m = std::max(m, double(std::fabs(Drift01::ZuRegler(p, Drift01::AusRegler(p, r)) - r)));
        pruefe("Regler hin und zurueck", m < 1e-4, m, 0);
    }
    static PatchMotor pm;
    auto patch = [&](float hz, float pegel) {
        pm.Leeren(); int o = pm.Neu(PatchMotor::OSZILLATOR), v = pm.Neu(PatchMotor::LAUTSTAERKE), a = pm.Neu(PatchMotor::AUSGANG);
        pm.Setze(o, 0, hz); pm.Setze(v, 0, pegel); pm.Setze(v, 1, 1); return pm.Verbinde(v, 0, o) && pm.Verbinde(a, 0, v);
    };
    for (float sr : {44100.f, 48000.f, 96000.f}) for (float hz : {110.f, 220.f}) {
        patch(hz, .2f); pm.Init(sr); std::vector<float> x; for (int i = 0; i < sr * .1f; ++i) pm.Process(); for (int i = 0; i < sr; ++i) x.push_back(pm.Process());
        std::snprintf(t, sizeof t, "Patch %.0f Hz bei %.0f Samples/s", hz, sr); pruefe(t, std::fabs(miss(x, sr) - hz) < .1, miss(x, sr), hz);
        pruefe("  Pegel 0,2 ergibt tanh(0,2)", std::fabs(spitze(x) - std::tanh(.2f)) < 2e-3, spitze(x), std::tanh(.2f));
    }
    {
        pm.Leeren(); int o = pm.Neu(PatchMotor::OSZILLATOR), v = pm.Neu(PatchMotor::LAUTSTAERKE), a = pm.Neu(PatchMotor::AUSGANG); pm.Verbinde(v, 0, o);
        pm.Init(48000); float m = 0; for (int i = 0; i < 9600; ++i) m = std::max(m, std::fabs(pm.Process())); pruefe("Fehlendes Kabel zum Ausgang: exakt still", m == 0, m, 0);
        pruefe("Schleife wird abgewiesen", !pm.Verbinde(o, 0, a)); pruefe("Selbstverbindung wird abgewiesen", !pm.Verbinde(v, 1, v));
        int c = 3; while (pm.Neu(PatchMotor::MIXER) >= 0) ++c; pruefe("Obergrenze Bausteine", c == PatchMotor::kMax, c, PatchMotor::kMax);
    }
    {   // Huellkurve und Aliasing
        Huellkurve h; h.Init(48000); float m = 0; for (int i = 0; i < 4800; ++i) m = std::max(m, h.Process(true, .05f, .1f, .5f, .1f));
        pruefe("Huellkurve erreicht 1", std::fabs(m - 1) < 1e-6, m, 1); for (int i = 0; i < 48000; ++i) m = h.Process(false, .05f, .1f, .5f, .1f); pruefe("Huellkurve endet bei 0", m == 0, m, 0);
        auto alias = [](bool roh) { Oszillator o; o.Init(48000); double re = 0, im = 0, p = 0; const double f = 5000, n = 48000, ziel = 48000 - 5000 * 9;  // 9. Oberton spiegelt auf 3000 Hz
            for (int i = 0; i < n; ++i) { float y = roh ? float(2 * p - 1) : o.Process(float(f), SAEGEZAHN); p += f / 48000; if (p >= 1) p -= 1; re += y * std::cos(2 * M_PI * ziel * i / 48000); im += y * std::sin(2 * M_PI * ziel * i / 48000); }
            return 20 * std::log10(2 * std::sqrt(re * re + im * im) / n); };
        const double r = alias(true), g = alias(false); pruefe("PolyBLEP senkt Spiegelton bei 3 kHz (dB)", g < r - 10, g, r);
    }
    {   Drift01 d; d.Init(48000); d.SetAn(true); patch(110, .2f); pm.Init(48000); const long v = speicheranfragen; for (int i = 0; i < 48000; ++i) { d.Process(); pm.Process(); }
        pruefe("Keine Speicheranfrage im Audiopfad", speicheranfragen == v, speicheranfragen - v, 0); }
    // ---- Effekte
    for (float sr : {44100.f, 48000.f, 96000.f}) {
        const int S = static_cast<int>(sr); std::vector<float> sp(4 * S), x, y, z;
        auto eff = [](const std::vector<float>& v, int a, int b) { double q = 0; for (int i = a; i < b; ++i) q += v[i] * v[i]; return std::sqrt(q / (b - a)); };
        { ModulDelay d; d.zeit = .25f; d.feedback = .5f; d.ton = 20000; d.mix = 1; d.SetSpeicher(sp.data(), 2 * S); d.Init(sr); x.clear(); for (int i = 0; i < S; ++i) x.push_back(d.Process(i == 0 ? .5f : 0.f));
          const int wo = static_cast<int>(std::max_element(x.begin(), x.end()) - x.begin()); std::snprintf(t, sizeof t, "Delay: Echo nach 0,25 s, %g Hz", sr); pruefe(t, std::abs(wo - S / 4) <= 1, wo, S / 4);
          const double e1 = eff(x, S / 4 - 20, S / 4 + 20), e2 = eff(x, S / 2 - 20, S / 2 + 20); pruefe("Delay: zweites Echo leiser", e2 > .2 * e1 && e2 < .7 * e1, e2 / e1, .5); }
        { ModulDelay d; d.zeit = .05f; d.feedback = .95f; d.ton = 20000; d.mix = 1; d.SetSpeicher(sp.data(), 2 * S); d.Init(sr); x.clear(); Zufall u; u.Init(3); for (int i = 0; i < 4 * S; ++i) x.push_back(d.Process(u.Process())); pruefe("Delay: volles Feedback bleibt begrenzt", spitze(x) < 2, spitze(x), 2); }
        { ModulMicroloop m; m.laenge = .1f; m.anzahl = 4; m.mix = 1; m.SetSpeicher(sp.data(), 3 * S); m.Init(sr); x.clear(); Zufall u; u.Init(5); for (int i = 0; i < 2 * S; ++i) x.push_back(m.Process(u.Process() * .5f, 0)); const int L = static_cast<int>(.1f * sr);
          double un = 0; for (int i = L + 10; i < 4 * L; ++i) un = std::max(un, double(std::fabs(x[i] - x[i + L]))); pruefe("Micro-Loop: vier gleiche Wiederholungen", un < 1e-6, un, 0);
          un = 0; for (int i = 4 * L + 10; i < 5 * L; ++i) un = std::max(un, double(std::fabs(x[i] - x[i + L]))); pruefe("Micro-Loop: danach ein neues Stueck", un > .1, un, 1);
          m.Init(sr); x.clear(); for (int i = 0; i < 2 * S; ++i) x.push_back(m.Process(u.Process() * .5f, i > L ? 1.f : 0.f)); un = 0; for (int i = S; i < S + 5 * L; ++i) un = std::max(un, double(std::fabs(x[i] - x[i + L]))); pruefe("Micro-Loop: Halten wiederholt endlos", un < 1e-6 && eff(x, S, 2 * S) > .05, un, 0); }
        { ModulMicroloop m; m.laenge = .5f; m.anzahl = 2; m.mix = 1; m.tonhoehe = 12; m.SetSpeicher(sp.data(), 3 * S); m.Init(sr); x.clear(); for (int i = 0; i < 2 * S; ++i) x.push_back(m.Process(.5f * std::sin(2 * kPi * std::fmod(330.f / sr * i, 1.f)), 0)); std::vector<float> c(x.begin() + S + S / 20, x.begin() + S + S / 5); pruefe("Micro-Loop: +12 Halbtoene verdoppeln", std::fabs(miss(c, sr) - 660) < 1, miss(c, sr), 660); }
        { ModulGranular g; g.mix = 1; g.tonhoehe = 12; g.streuung = .5f; g.SetSpeicher(sp.data(), 4 * S); g.Init(sr); x.clear(); y.clear(); for (int i = 0; i < 3 * S; ++i) { x.push_back(g.Process(.5f * std::sin(2 * kPi * std::fmod(220.f / sr * i, 1.f)), 0)); y.push_back(g.Rechts()); }
          auto staerke = [&](double hz) { double a = 0, b = 0; for (int i = S; i < 3 * S; ++i) { a += x[i] * std::cos(2 * M_PI * hz * i / sr); b += x[i] * std::sin(2 * M_PI * hz * i / sr); } return std::sqrt(a * a + b * b); }; double oben = 0, unten = 0; for (int k = -10; k <= 10; ++k) { oben += staerke(440 + k); unten += staerke(220 + k); } pruefe("Granular: +12 Halbtoene landen bei 440 Hz", oben > 50 * unten, oben / unten, 50);
          double un = 0; for (int i = S; i < 3 * S; ++i) un = std::max(un, double(std::fabs(x[i] - y[i]))); pruefe("Granular: links und rechts verschieden", un > .05, un, .1);
          x.clear(); for (int i = 0; i < 6 * S; ++i) x.push_back(g.Process(0, 1)); pruefe("Granular: eingefroren klingt ohne Eingang weiter", eff(x, 5 * S, 6 * S) > .03, eff(x, 5 * S, 6 * S), .1);
          x.clear(); for (int i = 0; i < 6 * S; ++i) x.push_back(g.Process(0, 0)); pruefe("Granular: ohne Einfrieren wird es still", eff(x, 5 * S + S / 2, 6 * S) == 0, eff(x, 5 * S + S / 2, 6 * S), 0); }
        for (float h : {-24.f, 0.f, 24.f}) for (int eis = 0; eis < 2; ++eis) { ModulGranular g; g.mix = 1; g.groesse = .5f; g.dichte = 40; g.streuung = 4; g.tonhoehe = h; g.oktaven = 1; g.SetSpeicher(sp.data(), 4 * S); g.Init(sr); double gr = 0, vor = 0; for (int i = 0; i < 7 * S; ++i) { const double v = g.Process(.5f * std::sin(2 * kPi * std::fmod(110.f / sr * i, 1.f)), eis && i > 3 * S ? 1.f : 0.f); gr = std::max(gr, std::fabs(v - vor)); vor = v; } if (sr == 48000.f || gr > .5) { std::snprintf(t, sizeof t, "Granular: keine Spruenge, %g HT%s", h, eis ? ", eingefroren" : ""); pruefe(t, gr < .5, gr, .5); } }
        { ModulHall h; h.laenge = 2; h.ton = 20000; h.mix = 1; h.SetSpeicher(sp.data(), S); h.Init(sr); x.clear(); Zufall u; u.Init(9); for (int i = 0; i < 4 * S; ++i) { const float e = i < S ? .3f * u.Process() : 0.f; x.push_back(h.Process(e, e)); } const double a = 20 * std::log10(eff(x, S + S / 10, S + S / 5) / eff(x, 2 * S + S / 10, 2 * S + S / 5)); std::snprintf(t, sizeof t, "Hall: 2 s heisst 30 dB je Sekunde, %g Hz", sr); pruefe(t, a > 24 && a < 42, a, 30); pruefe("Hall: Pegel bleibt im Rahmen", spitze(x) < 1 && spitze(x) > .05, spitze(x), .3);
          h.laenge = 20; h.Init(sr); double m = 0; for (int i = 0; i < 20 * S; ++i) m = std::max(m, std::fabs(double(h.Process(.5f * u.Process(), 0)))); pruefe("Hall: 20 s Dauerrauschen bleibt begrenzt", m < 6 && m == m, m, 3); }
    }
    {   static float gross[20 * 48000]; static PatchMotor q; q.SetSpeicher(gross, 20 * 48000); const int e = q.Neu(PatchMotor::EINGANG), d = q.Neu(PatchMotor::DELAY), m = q.Neu(PatchMotor::MICROLOOP), g = q.Neu(PatchMotor::GRANULAR), h = q.Neu(PatchMotor::HALL), a = q.Neu(PatchMotor::AUSGANG);
        q.Setze(e, 0, 1); q.Verbinde(d, 0, e); q.Verbinde(m, 0, d); q.Verbinde(g, 0, m); q.Verbinde(h, 0, g); q.Verbinde(h, 1, g, 1); q.Verbinde(a, 0, h); q.Verbinde(a, 1, h, 1); q.Init(48000); const long v = speicheranfragen; double gr = 0, un = 0; Zufall u; u.Init(1);
        for (int i = 0; i < 96000; ++i) { const float r = .5f * u.Process(); const float l = q.Process(r, r); gr = std::max(gr, std::fabs(double(l))); un = std::max(un, std::fabs(double(l - q.Rechts()))); } pruefe("Effektkette im Motor klingt, stereo", gr > .05 && gr <= 1 && un > .01, gr, .5); pruefe("Effektkette: keine Speicheranfrage", speicheranfragen == v, speicheranfragen - v, 0);
        q.SetSpeicher(nullptr, 0); q.Init(48000); for (int i = 0; i < 4000; ++i) q.Process(.5f, .5f); pruefe("Ohne Klangspeicher laeuft das Original durch", std::fabs(q.Process(.5f, .5f) - std::tanh(.5f)) < .01, q.Process(.5f, .5f), std::tanh(.5f)); }
    std::printf("\n%d Pruefungen, %d Fehler\n", pruefungen, fehler);
    return fehler ? 1 : 0;
}
