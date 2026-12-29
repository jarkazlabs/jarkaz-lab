#include "jarkaz_uebung.h"

void start() {
    float grundton = 110.f;
    float oktave = grundton + 110.f;
    float zweiOktaven = oktave + 110.f;

    zeige("oktave", oktave);
    zeige("zweiOktaven", zweiOktaven);
}
