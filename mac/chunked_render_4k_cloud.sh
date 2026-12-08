#!/bin/bash
# Resumable 480p render: pieces of 900 frames, 3 in parallel, then concat + audio mix.
set -u
ENG=/root/panda-videos/engine; PRJ=/root/panda-videos/disneyland; OUT=$PRJ/out; CH=$OUT/chunks4k
mkdir -p $CH; cd $ENG
N=$(python3 -c "import json;t=json.load(open('$OUT/timeline.json'));print(t.get('frames') or t.get('nFrames') or '')" 2>/dev/null)
[ -z "$N" ] && N=54285
STEP=1800
seq 0 $STEP $((N-1)) | xargs -P 3 -I{} bash -c '
  a={}; b=$((a+'$STEP')); [ $b -gt '$N' ] && b='$N'; f='$CH'/c_$(printf %06d $a).mp4
  [ -s $f.ok ] && exit 0
  for try in 1 2; do
    node render.mjs '$PRJ'/disneyland.mjs --worker 0 --range $a:$b --seg $f.tmp.mp4 > '$CH'/log_$a.txt 2>&1 && mv $f.tmp.mp4 $f && echo ok > $f.ok && echo "[chunk] $a-$b done $(date +%T)" && exit 0
    echo "[chunk] $a-$b FAILED try $try"; sleep 5
  done'
ls $CH/c_*.mp4 | sort | sed "s/.*/file '&'/" > $CH/list.txt
CNT=$(wc -l < $CH/list.txt); EXP=$(( (N + STEP - 1) / STEP ))
[ "$CNT" -ne "$EXP" ] && { echo "[chunk] only $CNT/$EXP pieces — rerun this script"; exit 1; }
FF=$(node -e "import('$ENG/node_modules/ffmpeg-static/index.js').then(m=>console.log(m.default))" 2>/dev/null); [ -z "$FF" ] && FF=ffmpeg
$FF -y -loglevel error -f concat -safe 0 -i $CH/list.txt -c copy $OUT/disneyland_video.mp4 || exit 1
/root/panda-videos/.venv/bin/python3 -I $ENG/../audio/mix.py $OUT/cues.json $OUT/disneyland_audio.wav --from 0 --to $(python3 -c "print($N/30)") || exit 1
$FF -y -loglevel error -i $OUT/disneyland_video.mp4 -i $OUT/disneyland_audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $OUT/disneyland_4k.mp4 || exit 1
rm -f $OUT/disneyland_video.mp4
echo "[done] $OUT/disneyland_4k.mp4"
