#include "jarkaz_uebung.h"

int zaehler = 0;
float seite = 0.1f;

float klang() {
    zaehler++;
    if (zaehler >= 200) {
        zaehler = 0;
        seite = -seite;
    }
    return seite;
}
