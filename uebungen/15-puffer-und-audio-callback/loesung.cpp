#include "jarkaz_uebung.h"

float puffer[48];
int position = 48;
float phase = 0.f;

void AudioCallback(float out[], int size) {
    for (int i = 0; i < size; ++i) {
        out[i] = 0.15f * std::sin(6.2831853f * phase);
        phase += 220.f / abtastrate;
        if (phase >= 1.f) phase -= 1.f;
    }
}

// Spielt die Rolle der Hardware: holt den nächsten Puffer, wenn der alte leer ist.
float klang() {
    if (position >= 48) {
        AudioCallback(puffer, 48);
        position = 0;
    }
    return puffer[position++];
}
