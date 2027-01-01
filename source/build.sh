#!/bin/sh
# Builds the voice files from this folder: sh build.sh OUTPUT_FOLDER
# Needs clang and wasm-ld from LLVM. Made with LLVM 23.1.7. Both files give the same samples.
# kanti.wasm runs everywhere. In kanti-simd.wasm the compiler itself uses the vector instructions of today's browsers.
set -e
here=$(cd "$(dirname "$0")" && pwd); out=${1:-.}
build() {
  name=$1; shift
  "${CC:-clang}" --target=wasm32 -nostdlib -ffreestanding -std=c99 "$@" -flto -mbulk-memory -ffp-contract=off -fno-fast-math \
    '-DKT_WEIGHTS="kt_weights.h"' -I"$here/bare" -I"$here" "$here/kt.c" "$here/g2p.c" "$here/kanti_wasm.c" "$here/bare/string.c" \
    -Wl,--no-entry,--strip-all,--export-memory,-z,stack-size=262144 -o "$out/$name"
}
build kanti.wasm -Oz
build kanti-simd.wasm -O3 -msimd128
