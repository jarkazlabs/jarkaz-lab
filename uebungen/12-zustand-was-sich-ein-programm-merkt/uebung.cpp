#include "jarkaz_uebung.h"

float frequenz = 165.f;

float klang() {
    float phase = 0.f;
    float y = std::sin(6.2831853f * phase);
    phase += frequenz / abtastrate;
    if (phase >= 1.f) phase -= 1.f;
    return y * 0.15f;
}
