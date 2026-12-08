#!/bin/bash
# Renders one piece (start frame = $1). Called by render_4k_mac.sh; needs CH ENG PRJ STEP N exported.
a=$1; b=$((a+STEP)); [ $b -gt $N ] && b=$N; f=$CH/c_$(printf %06d $a).mp4
free_mb() { vm_stat | awk -v ps=$(pagesize) '/Pages (free|inactive|speculative|purgeable)/ {gsub(/\./,"",$NF); s+=$NF} END {print int(s*ps/1048576)}'; }
disk_gb() { df -g "$CH" | awk 'NR==2 {print $4}'; }
[ -s $f.ok ] && exit 0
[ "$(disk_gb)" -lt 10 ] && { echo "[mac] disco < 10 GB — paro (pieza $a)"; exit 0; }
sleep $(( (a / STEP) % 6 * 15 ))          # stagger the start of workers
while [ "$(free_mb)" -lt ${NEED_MB:-3500} ]; do sleep 15; done
for try in 1 2 3; do
  nice -n 10 node "$ENG/render.mjs" "$PRJ/disneyland.mjs" --worker 0 --scale ${SCALE:-2} --range $a:$b --seg $f.tmp.mp4 > $CH/log_$a.txt 2>&1 \
    && ! grep -q "Truncating" $CH/log_$a.txt \
    && mv $f.tmp.mp4 $f && echo ok > $f.ok && echo "[pieza] $a-$b lista $(date +%T)  (libre $(free_mb) MB)" && exit 0
  echo "[pieza] $a-$b FALLÓ intento $try"; rm -f $f.tmp.mp4; sleep 30
done
exit 0
