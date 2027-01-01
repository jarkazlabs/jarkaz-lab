// Drei Stimmen Drone, geschrieben vom JARKAZ-Patch-Editor
#pragma once
#include <jarkaz/module.hpp>

#define JARKAZ_BOARD 1  // Seed3 Desktop Dev Kit

class MeinPatch {
  public:
    static constexpr int kSpeicher = 0;

    void Init(float abtastrate, float* = nullptr) {
        oszillator1.frequenz = 110.f;
        oszillator1.form = jarkaz::SAEGEZAHN;
        oszillator1.hub = 0.1f;
        oszillator1.Init(abtastrate);
        oszillator2.frequenz = 110.45f;
        oszillator2.form = jarkaz::SAEGEZAHN;
        oszillator2.hub = 0.1f;
        oszillator2.Init(abtastrate);
        oszillator3.frequenz = 109.55f;
        oszillator3.form = jarkaz::SAEGEZAHN;
        oszillator3.hub = 0.1f;
        oszillator3.Init(abtastrate);
        mixer1.pegel1 = 0.5f;
        mixer1.pegel2 = 0.4f;
        mixer1.pegel3 = 0.4f;
        mixer1.Init(abtastrate);
        lfo1.tempo = 0.07f;
        lfo1.tiefe = 0.6f;
        lfo1.Init(abtastrate);
        filter1.grenzfrequenz = 700.f;
        filter1.resonanz = 0.3f;
        filter1.hub = 1.2f;
        filter1.Init(abtastrate);
        lautstaerke1.pegel = 0.3f;
        lautstaerke1.an = true;
        lautstaerke1.Init(abtastrate);
        ausgang1.Init(abtastrate);
    }

    // Berechnet genau ein Sample. Läuft 48000-mal pro Sekunde.
    // Dieser Patch benutzt die Eingangsbuchsen nicht.
    float Process(float = 0.f, float = 0.f) {
        const float oszillator1_aus = oszillator1.Process(0.f);
        const float oszillator2_aus = oszillator2.Process(0.f);
        const float oszillator3_aus = oszillator3.Process(0.f);
        const float mixer1_aus = mixer1.Process(oszillator1_aus, oszillator2_aus, oszillator3_aus);
        const float lfo1_aus = lfo1.Process();
        const float filter1_aus = filter1.Process(mixer1_aus, lfo1_aus);
        const float lautstaerke1_aus = lautstaerke1.Process(filter1_aus, 1.f);
        const float ausgang1_aus = ausgang1.Process(lautstaerke1_aus);
        rechts_ = ausgang1_aus;
        return ausgang1_aus;
    }

    // Zweiter Kanal zum letzten Process()
    float Rechts() const { return rechts_; }

    // nr: 1 bis 8 Drehregler, 9 Expression, 11 bis 14 CV. stellung: 0 bis 1
    void Regler(int nr, float stellung) {
        if (nr == 1) oszillator1.frequenz = jarkaz::reglerLog(stellung, 20.f, 2000.f);
        if (nr == 6) lfo1.tempo = jarkaz::reglerLog(stellung, 0.02f, 20.f);
        if (nr == 7) filter1.grenzfrequenz = jarkaz::reglerLog(stellung, 60.f, 12000.f);
        if (nr == 8) filter1.resonanz = jarkaz::reglerLinear(stellung, 0.f, 0.95f);
        if (nr == 2) lautstaerke1.pegel = jarkaz::reglerLinear(stellung, 0.f, 1.f);
    }

    void Taster(int nr, bool gedrueckt) {
        if (nr == 1 && gedrueckt) lautstaerke1.an = !lautstaerke1.an;
    }

    float Led(int nr) const {
        if (nr == 1) return lautstaerke1.an ? 1.f : 0.f;
        return 0.f;
    }

    // nr 1 oder 2, Ergebnis 0 bis 1 für 0 bis 5 Volt
    float CvOut(int nr) const {
        (void)nr;
        return 0.f;
    }

  private:
    jarkaz::ModulOszillator oszillator1;
    jarkaz::ModulOszillator oszillator2;
    jarkaz::ModulOszillator oszillator3;
    jarkaz::ModulMixer mixer1;
    jarkaz::ModulLfo lfo1;
    jarkaz::ModulFilter filter1;
    jarkaz::ModulLautstaerke lautstaerke1;
    jarkaz::ModulAusgang ausgang1;
    float rechts_ = 0.f;
};
