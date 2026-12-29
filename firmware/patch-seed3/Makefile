# Dein Patch aus dem JARKAZ-Editor fuer Seed3 Desktop Dev Kit
TARGET = MeinPatch
CPP_SOURCES = src/main.cpp
C_INCLUDES += -I../../kern/include

LIBDAISY_DIR ?= ../libs/libDaisy
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core

OPT = -O2
# Das Programm laeuft ueber den Daisy-Bootloader aus dem SRAM.
APP_TYPE = BOOT_SRAM
# Bootloader-Variante, die ueber die USB-C-Buchse der Traegerplatine programmiert.
BOOT_BIN = $(SYSTEM_FILES_DIR)/dsy_bootloader_v6_4-extdfu-2000ms.bin

include $(SYSTEM_FILES_DIR)/Makefile
