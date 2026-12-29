#include "jarkaz_uebung.h"

void start() {
    float pegel[3] = {0.5f, 0.3f, 0.4f};
    float summe = 0.f;

    for (int i = 1; i <= 3; ++i) {
        summe += pegel[i];
    }
    zeige("summe", summe);
}
