#include "jarkaz_uebung.h"

class Stimme {
  public:
    float Process(float hz) {
        float y = 2.f * phase_ - 1.f;
        phase_ += hz / abtastrate;
        if (phase_ >= 1.f) phase_ -= 1.f;
        return y;
    }
  private:
    float phase_ = 0.f;
};

Stimme stimmen[3];
float cent[3] = {0.f, 9.f, -9.f};
float tief = 0.f;

float klang() {
    float mix = 0.f;
    for (int i = 0; i < 3; ++i) {
        float hz = 110.f * std::exp2(cent[i] / 1200.f);
        mix += stimmen[i].Process(hz);
    }
    tief += (mix - tief) * 0.08f;
    return std::tanh(tief * 0.2f);
}
