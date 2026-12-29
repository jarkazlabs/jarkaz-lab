#include "jarkaz_uebung.h"

float phase = 0.f;
float frequenz = 5000.f;

float klang() {
    float y = 0.f;
    for (int n = 1; n <= 12; ++n) {
        if (n * frequenz > abtastrate * 0.5f) break;
        y += std::sin(6.2831853f * n * phase) / n;
    }
    phase += frequenz / abtastrate;
    if (phase >= 1.f) phase -= 1.f;
    return y * 0.08f;
}
