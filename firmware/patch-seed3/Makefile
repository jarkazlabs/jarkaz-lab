# Dein Patch aus dem JARKAZ-Editor fuer Seed3 Desktop, Pedal oder Eurorack Dev Kit.
# Das Board steht in src/mein_patch.hpp, der Editor schreibt es hinein.
TARGET = MeinPatch
CPP_SOURCES = src/main.cpp
C_INCLUDES += -I../../kern/include

LIBDAISY_DIR ?= ../libs/libDaisy
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core

OPT = -O2
# Das Programm laeuft ueber den Daisy-Bootloader aus dem SRAM.
APP_TYPE = BOOT_SRAM
BOARD := $(shell sed -n 's/^.define JARKAZ_BOARD \([0-9]\).*/\1/p' src/mein_patch.hpp)
ifeq ($(BOARD),1)
# Desktop: programmieren ueber die USB-C-Buchse J7 der Traegerplatine.
BOOT_BIN = $(SYSTEM_FILES_DIR)/dsy_bootloader_v6_4-extdfu-2000ms.bin
else
# Pedal und Eurorack: programmieren ueber die USB-C-Buchse am Seed3.
BOOT_BIN = $(SYSTEM_FILES_DIR)/dsy_bootloader_v6_4-intdfu-2000ms.bin
endif

include $(SYSTEM_FILES_DIR)/Makefile
