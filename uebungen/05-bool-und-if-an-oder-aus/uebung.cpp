#include "jarkaz_uebung.h"

void start() {
    bool ton_an = true;
    float regler = 1.4f;
    float pegel = 0.f;

    if (ton_an) {
        pegel = regler;
    }
    zeige("pegel", pegel);
}
