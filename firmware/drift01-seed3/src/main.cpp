// JARKAZ DRIFT 01 · Firmware fuer das Daisy Seed3 Desktop Dev Kit
//
// Diese Datei uebersetzt nur zwischen Board und Klangkern:
//   Regler, Taster, CV, MIDI  ->  Zahlen  ->  jarkaz::Drift01  ->  Audio
// Der Klang selbst steht in kern/include/jarkaz/drift01.hpp.
//
// VR1 Grundton      VR2 Lautstaerke  VR3 Verstimmung  VR4 Klangfarbe
// VR5 Drift Tiefe   VR6 Drift Tempo  VR7 Filter       VR8 Resonanz
// S1 Ton an/aus (D1)   S2-S4 Oszillator 1-3 an/aus (D2-D4)
// SW18 Oktave +1 / 0 / -1     SW17 CV In 1 steuert Tonhoehe (oben an)
// Gate In 1 haelt den Ton, solange das Gate hoch ist
// MIDI In spielt Noten, CV Out 1 gibt die Driftbewegung aus (0 bis 5 V)
//
// SPDX-License-Identifier: MIT
#include "desktop_devkit.h"
#include <jarkaz/drift01.hpp>

using namespace daisy;
using namespace daisy::desktop_devkit;
using jarkaz::Drift01;

static Hardware hw;
static Drift01  drift;

static const int kRegler[kNumPots] = {
    Drift01::GRUNDTON, Drift01::LAUTSTAERKE, Drift01::VERSTIMMUNG, Drift01::FARBE,
    Drift01::DRIFT_TIEFE, Drift01::DRIFT_TEMPO, Drift01::FILTER, Drift01::RESONANZ};

static bool ton_an = false;                   // gespeicherter Zustand von S1
static bool osz_an[3] = {true, true, true};   // gespeicherter Zustand von S2 bis S4

// Von der Hauptschleife geschrieben, im Audio-Callback gelesen.
static volatile float midi_oktave = 0.f;
static volatile bool  midi_gate   = false;

static void LiesBedienung() {
    hw.UpdateAllControls();

    for (size_t i = 0; i < kNumPots; ++i)
        drift.SetParameter(kRegler[i], Drift01::AusRegler(kRegler[i], hw.pot[i].Value()));

    if (hw.button[0].RisingEdge()) ton_an = !ton_an;
    for (int i = 0; i < 3; ++i) {
        if (hw.button[1 + i].RisingEdge()) osz_an[i] = !osz_an[i];
        const int p = Drift01::PEGEL1 + i;
        drift.SetParameter(p, osz_an[i] ? Drift01::Info(p).start : 0.f);
    }

    float oktaven = midi_oktave;
    const int stellung = hw.tog_sw18.Read();
    if (stellung == Switch3::POS_UP) oktaven += 1.f;
    if (stellung == Switch3::POS_DOWN) oktaven -= 1.f;
    // cv.Value() liefert -1..+1 fuer -5..+5 V, also 5 Oktaven je Richtung.
    // Ungeeicht: fuer sauberes 1 V/Oktave muss jedes Board kalibriert werden.
    if (hw.tog_sw17.Pressed()) oktaven += hw.cv[0].Value() * 5.f;
    drift.SetTonhoehe(oktaven);

    drift.SetAn(ton_an || midi_gate || hw.gate_in[0].State());
}

// Wird 1000-mal pro Sekunde aufgerufen (48 Samples bei 48 kHz).
// Hier nie warten, drucken, Dateien lesen oder Speicher anfordern.
static void AudioCallback(AudioHandle::InputBuffer, AudioHandle::OutputBuffer out, size_t size) {
    LiesBedienung();
    for (size_t i = 0; i < size; ++i) {
        const float y = drift.Process();
        out[0][i] = y;
        out[1][i] = y;
    }
}

int main() {
    hw.Init();
    hw.seed.SetAudioSampleRate(SaiHandle::Config::SampleRate::SAI_48KHZ);
    hw.seed.SetAudioBlockSize(48);
    drift.Init(hw.seed.AudioSampleRate());
    hw.midi.StartReceive();
    hw.seed.StartAudio(AudioCallback);

    int      note = -1;
    uint32_t naechste_anzeige = 0;
    while (true) {
        hw.midi.Listen();
        while (hw.midi.HasEvents()) {
            MidiEvent e = hw.midi.PopEvent();
            if (e.type == NoteOn && e.data[1] > 0) {
                note = e.data[0];
                midi_oktave = (note - 45) / 12.f;  // MIDI 45 = A2 = 110 Hz
                midi_gate = true;
            } else if ((e.type == NoteOff || e.type == NoteOn) && e.data[0] == note) {
                midi_gate = false;
            }
        }
        const uint32_t jetzt = System::GetNow();
        if (static_cast<int32_t>(jetzt - naechste_anzeige) >= 0) {
            naechste_anzeige = jetzt + 16;
            hw.SetLed(0, drift.GetAn() ? 1.f : 0.f);
            for (int i = 0; i < 3; ++i) hw.SetLed(1 + i, osz_an[i] ? 0.6f : 0.f);
            hw.UpdateLeds();
            hw.SetDacOut(DacHandle::Channel::ONE, static_cast<uint16_t>((drift.DriftWert() * 0.5f + 0.5f) * 4095.f));
            hw.seed.SetLed((jetzt / 500) % 2);  // Lebenszeichen auf dem Seed3
        }
    }
}
