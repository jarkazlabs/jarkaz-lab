#include "jarkaz_uebung.h"

float verstimme(float hz, float cent) {
    return hz * std::exp2(cent / 1200.f);
}

void start() {
    zeige("oktave", verstimme(110.f, 1200.f));
    zeige("schwebung", verstimme(110.f, 7.f));
}
