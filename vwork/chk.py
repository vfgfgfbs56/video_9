import sys, csv
from faster_whisper import WhisperModel
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=8)
R = [r for r in csv.reader(open('align_report.tsv'), delimiter='\t')][1:]
for r in R:
    if float(r[4]) >= float(sys.argv[1]): continue
    segs, _ = m.transcribe('../voice/%s.wav' % r[0], language='es', beam_size=5)
    print(r[0], r[4], '|', r[5], '|', ' '.join(s.text.strip() for s in segs), flush=True)
