#include "jarkaz_uebung.h"

float phaseA = 0.f;
float phaseB = 0.f;

void weiter(float& phase, float hz) {
    phase += hz / abtastrate;
    if (phase >= 1.f) phase -= 1.f;
}

float klang() {
    weiter(phaseA, 110.f);
    weiter(phaseB, 165.f);
    float a = std::sin(6.2831853f * phaseA);
    float b = std::sin(6.2831853f * phaseB);
    return (a + b) * 0.1f;
}
