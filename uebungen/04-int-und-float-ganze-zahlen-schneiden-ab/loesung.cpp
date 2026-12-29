#include "jarkaz_uebung.h"

void start() {
    int halbtoene = 7;
    float oktaven = halbtoene / 12.f;
    float frequenz = 110.f * std::exp2(oktaven);

    zeige("oktaven", oktaven);
    zeige("frequenz", frequenz);
}
