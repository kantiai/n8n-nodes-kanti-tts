/* SPDX-License-Identifier: MIT */
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include "kt.h"
#include "g2p.h"

#define KANTI_TEXT_CAP 65536
static char g_text_buf[KANTI_TEXT_CAP + 16];
static int g_initialized = 0;

__attribute__((import_module("env"), import_name("on_pcm")))
extern int host_on_pcm(const int16_t *pcm, int n);

static int g_aborted = 0;

static void wasm_sink(const int16_t *pcm, int n, void *user) {
    (void)user;
    if (g_aborted) return;
    if (host_on_pcm(pcm, n) != 0) {
        g_aborted = 1;
    }
}

static size_t split_boundary(const char *s, size_t end) {
    size_t space = 0;
    for (size_t i = end; i > end / 2; --i) {
        if ((unsigned char)s[i] <= ' ') {
            if (s[i - 1] == '.' || s[i - 1] == '?' || s[i - 1] == '!') return i;
            if (!space) space = i;
        }
    }
    if (space) return space;
    while (end && ((unsigned char)s[end] & 0xC0u) == 0x80u) --end;
    return end;
}

__attribute__((export_name("kanti_init")))
void kanti_init(void) {
    if (!g_initialized) {
        kt_init();
        g_initialized = 1;
    }
}

__attribute__((export_name("kanti_text_buf")))
char *kanti_text_buf(void) {
    return g_text_buf;
}

__attribute__((export_name("kanti_text_cap")))
int kanti_text_cap(void) {
    return KANTI_TEXT_CAP;
}

__attribute__((export_name("kanti_say")))
int kanti_say(int text_len, uint32_t seed) {
    if (text_len <= 0 || text_len > KANTI_TEXT_CAP) return -2;
    g_text_buf[text_len] = '\0';

    int has_non_ws = 0;
    for (int i = 0; i < text_len; i++) {
        if ((unsigned char)g_text_buf[i] > ' ') {
            has_non_ws = 1;
            break;
        }
    }
    if (!has_non_ws) return -2;

    if (!g_initialized) {
        kt_init();
        g_initialized = 1;
    }

    g_aborted = 0;
    const char *s = g_text_buf;
    size_t left = (size_t)text_len;
    char piece[4096 + 16];
    uint8_t ids[1040];
    int total_samples = 0;

    while (left > 0 && !g_aborted) {
        size_t n = left > 4096 ? split_boundary(s, 4096) : left;
        int count;
        for (;;) {
            if (!n) return -1;
            memcpy(piece, s, n);
            memset(piece + n, 0, 16);
            count = esp_g2p_text_to_ids(piece, ids, sizeof ids, NULL);
            if (count < 1024) break;
            n = split_boundary(s, n / 2);
        }
        if (count >= 3) {
            int got = kt_say(piece, seed, wasm_sink, NULL);
            if (got <= 0) return -1;
            total_samples += got;
        }
        s += n;
        left -= n;
    }
    return total_samples > 0 ? total_samples : -1;
}
