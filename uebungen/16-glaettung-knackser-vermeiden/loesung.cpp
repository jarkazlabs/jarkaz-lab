#include "jarkaz_uebung.h"

float phase = 0.25f;
float pegel = 0.f;
int zaehler = 0;
bool an = false;

float klang() {
    if (zaehler++ % 6000 == 0) an = !an;
    float ziel = 0.f;
    if (an) ziel = 0.2f;

    pegel += (ziel - pegel) * 0.002f;

    phase += 220.f / abtastrate;
    if (phase >= 1.f) phase -= 1.f;
    return pegel * std::sin(6.2831853f * phase);
}
