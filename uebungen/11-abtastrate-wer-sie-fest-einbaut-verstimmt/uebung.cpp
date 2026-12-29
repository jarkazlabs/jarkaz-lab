#include "jarkaz_uebung.h"

float frequenz = 220.f;
float phase = 0.f;

float klang() {
    float y = std::sin(6.2831853f * phase);
    phase += frequenz / 44100.f;
    if (phase >= 1.f) phase -= 1.f;
    return y * 0.15f;
}
