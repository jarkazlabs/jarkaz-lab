#include "jarkaz_uebung.h"

class Oszillator {
  public:
    float Process(float hz) {
        float y = std::sin(6.2831853f * phase_);
        phase_ += hz / abtastrate;
        if (phase_ >= 1.f) phase_ -= 1.f;
        return y;
    }
  private:
    float phase_ = 0.f;
};

Oszillator eins;
Oszillator zwei;

float klang() {
    float mix = eins.Process(220.f) + zwei.Process(222.f);
    return mix * 0.1f;
}
