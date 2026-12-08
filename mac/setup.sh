#!/bin/bash
# One-time setup on the Mac: installs the patched engine/audio files (originals backed up as *.bak)
# and the leak-free canvas (@napi-rs/canvas 1.2.1).
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)          # ~/panda-videos
ENG=$ROOT/engine; AUD=$ROOT/audio
[ -d "$ENG" ] && [ -d "$AUD" ] || { echo "No encuentro $ENG o $AUD"; exit 1; }
STAMP=$(date +%Y%m%d_%H%M%S)
for f in render.mjs panda.mjs panda3d.mjs package.json; do
  [ -f "$ENG/$f" ] && cp "$ENG/$f" "$ENG/$f.bak_$STAMP"; cp "$HERE/engine/$f" "$ENG/$f"; done
for f in sfx.py music.py mix.py; do
  [ -f "$AUD/$f" ] && cp "$AUD/$f" "$AUD/$f.bak_$STAMP"; cp "$HERE/audio/$f" "$AUD/$f"; done
cd "$ENG" && npm i --no-audit --no-fund
node -e "import('@napi-rs/canvas').then(()=>console.log('[setup] canvas', require('@napi-rs/canvas/package.json').version))"
echo "[setup] listo. Ahora: bash mac/render_4k_mac.sh"
