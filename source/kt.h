/* SPDX-License-Identifier: MIT */
#ifndef KT_H
#define KT_H
#include <stdint.h>
/* Kanti Tiny voice engine 2 (24 kHz, text to PCM), pure C99, no malloc. Build with -DKT_WEIGHTS='"kt_weights.h"' -ffp-contract=off.
 * This copy has the code that computers, the browser and Node need, and no chip code. kt_fast.inc is on by itself with -msimd128. */
#define KT_VERSION "1.1.2"
#ifndef KT_MAX_TOK
#define KT_MAX_TOK 256          /* phonemes per piece; longer text is split at punctuation or a space */
#endif
#define KT_HOP 192
typedef void (*kt_sink)(const int16_t *pcm, int n, void *user);          /* up to 192 samples (8 ms) per call */
void kt_init(void);                                                        /* optional: unpack the tables at power-up, so that the first sentence does not wait for it */
int kt_say(const char *text, uint32_t seed, kt_sink out, void *user);      /* returns samples written, < 0 on error. A text without a mark at its end is read as if it had a full stop */
int kt_ids(const uint8_t *ids, int n, uint32_t seed, kt_sink out, void *user);
#endif
