// Spielt einen Patch aus dem JARKAZ-Patch-Editor auf dem Desktop, Pedal oder Eurorack Dev Kit.
// Ersetze mein_patch.hpp durch die Datei aus dem Editor (Bauen > C++ > sichern).
//
// SPDX-License-Identifier: MIT
#include "geraet.hpp"

using namespace daisy;

static Geraet       geraet;
static MeinPatch    patch;
static CpuLoadMeter last;
// Klangspeicher fuer Delay, Micro-Loop, Granular und Hall im grossen Speicherbaustein
static float DSY_SDRAM_BSS klangspeicher[MeinPatch::kSpeicher + 1];

static void AudioCallback(AudioHandle::InputBuffer in, AudioHandle::OutputBuffer out, size_t size) {
    last.OnBlockStart();
    geraet.Lies(patch);
    geraet.Blinken();
    for (size_t i = 0; i < size; ++i) { out[0][i] = patch.Process(in[0][i], in[1][i]); out[1][i] = patch.Rechts(); }
    last.OnBlockEnd();
}

int main() {
    geraet.Init();
    auto &seed = geraet.hw.seed;
    seed.StartLog(false);
    last.Init(seed.AudioSampleRate(), seed.AudioBlockSize());
    patch.Init(seed.AudioSampleRate(), klangspeicher);
    seed.StartAudio(AudioCallback);
    uint32_t zuletzt = 0;
    while (true) {
        geraet.Zeige(patch);
        // Einmal pro Sekunde ueber die USB-Buchse am Seed3: wie viel Rechenzeit der Patch braucht.
        if (System::GetNow() - zuletzt > 1000) {
            zuletzt = System::GetNow();
            seed.PrintLine("Rechenzeit: %d Prozent, Spitze %d Prozent", static_cast<int>(last.GetAvgCpuLoad() * 100.f), static_cast<int>(last.GetMaxCpuLoad() * 100.f));
        }
        System::Delay(16);
    }
}
