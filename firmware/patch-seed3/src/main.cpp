// Spielt einen Patch aus dem JARKAZ-Patch-Editor auf dem Desktop Dev Kit.
// Ersetze mein_patch.hpp durch die Datei aus dem Editor (Code > C++ sichern).
//
// SPDX-License-Identifier: MIT
#include "desktop_devkit.h"
#include "mein_patch.hpp"

using namespace daisy;
using namespace daisy::desktop_devkit;

static Hardware  hw;
static MeinPatch patch;
// Klangspeicher fuer Delay, Micro-Loop, Granular und Hall im grossen Speicherbaustein
static float DSY_SDRAM_BSS klangspeicher[MeinPatch::kSpeicher + 1];

static void AudioCallback(AudioHandle::InputBuffer in, AudioHandle::OutputBuffer out, size_t size) {
    hw.UpdateAllControls();
    for (size_t i = 0; i < kNumPots; ++i) patch.Regler(i + 1, hw.pot[i].Value());
    for (size_t i = 0; i < kNumButtons; ++i) {
        if (hw.button[i].RisingEdge()) patch.Taster(i + 1, true);
        if (hw.button[i].FallingEdge()) patch.Taster(i + 1, false);
    }
    for (size_t i = 0; i < size; ++i) { out[0][i] = patch.Process(in[0][i], in[1][i]); out[1][i] = patch.Rechts(); }
}

int main() {
    hw.Init();
    patch.Init(hw.seed.AudioSampleRate(), klangspeicher);
    hw.seed.StartAudio(AudioCallback);
    while (true) {
        for (size_t i = 0; i < kNumLeds; ++i) hw.SetLed(i, patch.Led(i + 1));
        hw.UpdateLeds();
        System::Delay(16);
    }
}
