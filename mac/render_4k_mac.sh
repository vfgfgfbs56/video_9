#!/bin/bash
# Mac-safe 4K render (16 GB RAM / ~80 GB free SSD).
#  - 3 workers max (~2.3 GB each => ~7 GB), low CPU priority (nice) so the Mac stays usable
#  - memory guard: a new piece starts only when >= 3.5 GB is free; a watchdog pauses
#    workers if free memory drops under 1.2 GB (no swap storm, no freeze/reboot)
#  - disk guard: stops cleanly when < 10 GB free on the SSD
#  - caffeinate keeps the Mac awake; resumable: just run the script again after any stop
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
PRJ=$(cd "$HERE/.." && pwd); ROOT=$(cd "$PRJ/.." && pwd); ENG=$ROOT/engine
OUT=$PRJ/out; CH=$OUT/chunks4k; mkdir -p "$CH"
WORKERS=${WORKERS:-3}; STEP=900
PY=$ROOT/.venv/bin/python3; [ -x "$PY" ] || PY=python3
export CH ENG PRJ STEP

# keep the Mac awake while this script runs (display may sleep)
caffeinate -i -w $$ &

free_mb() {  # free + inactive + speculative + purgeable pages, in MB
  vm_stat | awk -v ps=$(pagesize) '/Pages (free|inactive|speculative|purgeable)/ {gsub(/\./,"",$NF); s+=$NF} END {print int(s*ps/1048576)}'; }
disk_gb() { df -g "$OUT" | awk 'NR==2 {print $4}'; }
export -f free_mb disk_gb

echo "[mac] memoria libre: $(free_mb) MB, disco libre: $(disk_gb) GB, workers: $WORKERS"
[ "$(disk_gb)" -lt 12 ] && { echo "[mac] menos de 12 GB libres en el disco — libera espacio primero"; exit 1; }

cd "$ENG"
node render.mjs "$PRJ/disneyland.mjs" --timeline --quiet-lint --no-voice-qa > "$OUT/timeline_log.txt" 2>&1 || { echo "[mac] timeline falló, ver $OUT/timeline_log.txt"; exit 1; }
N=$(python3 -c "import json;print(json.load(open('$OUT/timeline.json'))['frames'])")
export N
echo "[mac] $N frames en piezas de $STEP"

# watchdog: pause all render workers when memory gets tight, resume when it recovers
( while kill -0 $$ 2>/dev/null; do
    m=$(free_mb)
    if [ "$m" -lt 1200 ]; then pkill -STOP -f "render.mjs.*--worker" ; echo "[mac] poca memoria ($m MB) — pausa"; 
      while [ "$(free_mb)" -lt 2500 ] && kill -0 $$ 2>/dev/null; do sleep 5; done
      pkill -CONT -f "render.mjs.*--worker"; echo "[mac] continúa"; fi
    sleep 5; done ) &
WD=$!
trap 'pkill -CONT -f "render.mjs.*--worker"; kill $WD 2>/dev/null' EXIT

seq 0 $STEP $((N-1)) | xargs -P "$WORKERS" -I{} bash -c '
  a={}; b=$((a+STEP)); [ $b -gt $N ] && b=$N; f=$CH/c_$(printf %06d $a).mp4
  [ -s $f.ok ] && exit 0
  [ "$(disk_gb)" -lt 10 ] && { echo "[mac] disco < 10 GB — paro (pieza $a)"; exit 0; }
  sleep $(( (a / STEP) % 3 * 20 ))          # stagger the start of workers
  while [ "$(free_mb)" -lt 3500 ]; do sleep 15; done
  for try in 1 2 3; do
    nice -n 10 node "$ENG/render.mjs" "$PRJ/disneyland.mjs" --worker 0 --range $a:$b --seg $f.tmp.mp4 > $CH/log_$a.txt 2>&1 \
      && mv $f.tmp.mp4 $f && echo ok > $f.ok && echo "[pieza] $a-$b lista $(date +%T)  (libre $(free_mb) MB)" && exit 0
    echo "[pieza] $a-$b FALLÓ intento $try"; rm -f $f.tmp.mp4; sleep 30
  done'

ls "$CH"/c_*.mp4 | sort | sed "s/.*/file '&'/" > "$CH/list.txt"
CNT=$(wc -l < "$CH/list.txt"); EXP=$(( (N + STEP - 1) / STEP ))
[ "$CNT" -ne "$EXP" ] && { echo "[mac] solo $CNT/$EXP piezas — vuelve a ejecutar el script (continúa donde quedó)"; exit 1; }
FF=$(node -e "import('$ENG/node_modules/ffmpeg-static/index.js').then(m=>console.log(m.default))" 2>/dev/null); [ -z "$FF" ] && FF=ffmpeg
"$FF" -y -loglevel error -f concat -safe 0 -i "$CH/list.txt" -c copy "$OUT/disneyland_video.mp4" || exit 1
"$PY" -I "$ROOT/audio/mix.py" "$OUT/cues.json" "$OUT/disneyland_audio.wav" --from 0 --to $(python3 -c "print($N/30)") || exit 1
"$FF" -y -loglevel error -i "$OUT/disneyland_video.mp4" -i "$OUT/disneyland_audio.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT/disneyland_4k.mp4" || exit 1
rm -f "$OUT/disneyland_video.mp4"
echo "[done] $OUT/disneyland_4k.mp4  (subtítulos: $OUT/disneyland.srt)"
echo "Cuando confirmes que el video está bien, puedes borrar $CH para liberar espacio."
