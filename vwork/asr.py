#!/usr/bin/env python3
"""Word timestamps for every take: python -I asr.py <takes_root> <out.json>"""
import json, os, sys
from faster_whisper import WhisperModel
import subprocess, numpy as np
FF = os.path.expanduser('~/panda-videos/engine/node_modules/ffmpeg-static/ffmpeg')
def load(p): return np.frombuffer(subprocess.run([FF, '-loglevel', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
root, outp = sys.argv[1:3]
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=8)
res = json.load(open(outp)) if os.path.exists(outp) else {}
for d in sorted(os.listdir(root)):
    p = os.path.join(root, d)
    if d.startswith('.') or not os.path.isdir(p): continue
    for f in sorted(os.listdir(p)):
        if not f.lower().endswith(('.mp3', '.wav', '.m4a')): continue
        k = d + '/' + f
        if k in res: continue
        segs, _ = m.transcribe(load(os.path.join(p, f)), language='es', word_timestamps=True, beam_size=5, condition_on_previous_text=False, vad_filter=False)
        res[k] = [[w.word, round(w.start, 3), round(w.end, 3)] for s in segs for w in s.words]
        json.dump(res, open(outp, 'w'), ensure_ascii=False); print(k, len(res[k]), flush=True)
