// Startet eine Übung: ruft start() einmal auf, danach klang() für jedes Sample.
// Aufruf: ./uebung ausgabe.wav
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include "jarkaz_uebung.h"

#ifndef ABTASTRATE
#define ABTASTRATE 48000
#endif
const float abtastrate = static_cast<float>(ABTASTRATE);

static int ausgaben = 0;
void zeige(const char* name, float wert) {
    if (++ausgaben > 500) { std::puts("FEHLER zu viele Ausgaben"); std::exit(3); }
    std::printf("ZEIGE\t%s\t%.9g\n", name, wert);
}
#ifdef MIT_START
void start();
#endif
#ifdef MIT_KLANG
float klang();
static void schreibe(FILE* f, uint32_t v, int bytes) { for (int i = 0; i < bytes; ++i) std::fputc((v >> (8 * i)) & 255, f); }
#endif

int main(int argc, char** argv) {
#ifdef MIT_START
    start();
#endif
#ifdef MIT_KLANG
    const uint32_t n = ABTASTRATE * 2, sr = ABTASTRATE;
    std::vector<float> x(n);
    for (uint32_t i = 0; i < n; ++i) x[i] = klang();
    if (argc > 1) {
        FILE* f = std::fopen(argv[1], "wb");
        if (!f) return 2;
        // WAV mit 32-Bit-Kommazahlen
        std::fwrite("RIFF", 1, 4, f); schreibe(f, 36 + n * 4, 4); std::fwrite("WAVEfmt ", 1, 8, f);
        schreibe(f, 16, 4); schreibe(f, 3, 2); schreibe(f, 1, 2); schreibe(f, sr, 4); schreibe(f, sr * 4, 4); schreibe(f, 4, 2); schreibe(f, 32, 2);
        std::fwrite("data", 1, 4, f); schreibe(f, n * 4, 4); std::fwrite(x.data(), 4, n, f); std::fclose(f);
    }
#else
    (void)argc; (void)argv;
#endif
    return 0;
}
