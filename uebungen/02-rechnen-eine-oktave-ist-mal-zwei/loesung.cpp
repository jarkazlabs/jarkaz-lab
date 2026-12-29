#include "jarkaz_uebung.h"

void start() {
    float grundton = 110.f;
    float oktave = grundton * 2.f;
    float zweiOktaven = oktave * 2.f;

    zeige("oktave", oktave);
    zeige("zweiOktaven", zweiOktaven);
}
