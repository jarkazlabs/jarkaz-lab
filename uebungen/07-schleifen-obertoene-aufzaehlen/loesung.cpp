#include "jarkaz_uebung.h"

void start() {
    float grundton = 110.f;
    float summe = 0.f;

    for (int n = 1; n <= 8; ++n) {
        zeige("oberton", grundton * n);
        summe += 1.f / n;
    }
    zeige("summe", summe);
}
