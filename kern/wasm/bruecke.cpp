// Verbindet den Klangkern mit JavaScript. Hier entsteht kein Klang,
// hier werden nur Zahlen durchgereicht.
#include <jarkaz/drift01.hpp>
#include <jarkaz/patchmotor.hpp>
#include <new>
using namespace jarkaz;
#define RAUS(n) extern "C" __attribute__((export_name(#n)))

alignas(16) static unsigned char motorplatz[2 * sizeof(PatchMotor)];  // erst in init() gefuellt, das haelt die Datei klein
static PatchMotor* const motor = reinterpret_cast<PatchMotor*>(motorplatz);
static constexpr int kSpeicher = 4 * 1024 * 1024;  // Samples je Patch, bei 48 kHz 87 Sekunden
static float klangspeicher[2][kSpeicher];
static float ein_links[1024], ein_rechts[1024];
static Drift01 drift;
static Glaettung meister, blende;
static float sr = 48000.f, meister_ziel = 0.f, puffer[1024], puffer_rechts[1024], abgriff_puffer[1024];
static int aktiv = 0, quelle = 0, neue_quelle = -1, abgriff = -1, abgriff_ausgang = 0;
static bool wechsel = false;

RAUS(init) void init(float r) {
    sr = r; meister.Init(sr, 20.f); meister.Setze(0.f); blende.Init(sr, 3.f); blende.Setze(1.f);
    for (int i = 0; i < 2; ++i) new (&motor[i]) PatchMotor();
    for (int i = 0; i < 2; ++i) motor[i].SetSpeicher(klangspeicher[i], kSpeicher);
    motor[0].Leeren(); motor[1].Leeren(); aktiv = 0; wechsel = false; quelle = 0; neue_quelle = -1; abgriff = -1;
    drift.Init(sr);
}
RAUS(puffer_adresse) float* puffer_adresse() { return puffer; }
RAUS(rechts_adresse) float* rechts_adresse() { return puffer_rechts; }
RAUS(ein_adresse) float* ein_adresse(int rechts) { return rechts ? ein_rechts : ein_links; }
RAUS(abgriff_adresse) float* abgriff_adresse() { return abgriff_puffer; }
RAUS(set_meister) void set_meister(float v) { meister_ziel = begrenze(v, 0.f, 1.f); }
RAUS(set_quelle) void set_quelle(int q) { if (q != quelle) neue_quelle = q; }
RAUS(set_abgriff) void set_abgriff(int k, int a) { abgriff = k; abgriff_ausgang = a; }

RAUS(patch_neu) void patch_neu() { motor[1 - aktiv].Leeren(); wechsel = false; }
RAUS(patch_knoten) int patch_knoten(int typ) { return motor[1 - aktiv].Neu(typ); }
RAUS(patch_wert) void patch_wert(int k, int p, float w) { motor[1 - aktiv].Setze(k, p, w); }
RAUS(patch_kabel) int patch_kabel(int ziel, int ein, int q, int a) { return motor[1 - aktiv].Verbinde(ziel, ein, q, a) ? 1 : 0; }
RAUS(patch_fertig) void patch_fertig() { motor[1 - aktiv].Init(sr); wechsel = true; }
// Wirkt auf den hoerbaren Patch und, falls einer wartet, auch auf den neuen.
RAUS(patch_live) void patch_live(int k, int p, float w) { if (wechsel) motor[1 - aktiv].Setze(k, p, w); else motor[aktiv].Setze(k, p, w); }
RAUS(knoten_wert) float knoten_wert(int k, int a) { return motor[aktiv].Wert(k, a); }

RAUS(drift_wert) void drift_wert(int p, float w) { drift.SetParameter(p, w); }
RAUS(drift_an) void drift_an(int an) { drift.SetAn(an != 0); }
RAUS(drift_tonhoehe) void drift_tonhoehe(float o) { drift.SetTonhoehe(o); }
RAUS(drift_neustart) void drift_neustart() { drift.Neustart(); }
RAUS(drift_bewegung) float drift_bewegung() { return drift.DriftWert(); }
RAUS(drift_anzahl) int drift_anzahl() { return Drift01::ANZAHL; }
RAUS(drift_info) float drift_info(int p, int was) {
    const ParameterInfo& i = Drift01::Info(p);
    return was == 0 ? i.min : was == 1 ? i.max : was == 2 ? i.start : (i.logarithmisch ? 1.f : 0.f);
}

RAUS(rechne) void rechne(int n) {
    if (n > 1024) n = 1024;
    for (int i = 0; i < n; ++i) {
        const bool warten = wechsel || neue_quelle >= 0;
        const float b = blende.Process(warten ? 0.f : 1.f);
        if (warten && b < 0.001f) {
            if (wechsel) { aktiv = 1 - aktiv; wechsel = false; }
            if (neue_quelle >= 0) { quelle = neue_quelle; neue_quelle = -1; }
        }
        float y = 0.f, r = 0.f, a = 0.f;
        if (quelle == 1) { y = motor[aktiv].Process(ein_links[i], ein_rechts[i]); r = motor[aktiv].Rechts(); a = motor[aktiv].Wert(abgriff, abgriff_ausgang); }
        else if (quelle == 2) { y = drift.Process(); r = a = y; }
        float m = meister.Process(meister_ziel);
        if (meister_ziel == 0.f && m < 1e-6f) { meister.Setze(0.f); m = 0.f; }
        puffer[i] = y * b * m;
        puffer_rechts[i] = r * b * m;
        abgriff_puffer[i] = a;
    }
}
