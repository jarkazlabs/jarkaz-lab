#include "jarkaz_uebung.h"

float phase[3] = {0.f, 0.f, 0.f};
float hz[3] = {110.f, 138.6f, 164.8f};

float klang() {
    float mix = 0.f;
    for (int i = 0; i < 3; ++i) {
        mix += 0.8f * std::sin(6.2831853f * phase[i]);
        phase[i] += hz[i] / abtastrate;
        if (phase[i] >= 1.f) phase[i] -= 1.f;
    }
    return std::tanh(mix);
}
