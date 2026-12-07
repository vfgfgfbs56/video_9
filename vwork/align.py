#!/usr/bin/env python3
"""Precise line split: CTC forced alignment (torchaudio MMS_FA) of each take against its script lines.

usage: python align.py <takes_root> <guion_voz.csv> <asr.json> <out_voice_dir> <sorted_dir>
- each take's first line is found by matching its Whisper words against the speaker's script;
- the take is force-aligned to the exact script words (numbers spelled out) -> word start/end in 20 ms frames;
- every line boundary is cut at the quietest 10 ms inside the gap between the last word of one line and the first
  word of the next (or at the deepest dip when the words run together), so no word is clipped;
- clips are trimmed tight (no leading/trailing silence), 6 ms fades, the take's voice chain applied before cutting.
"""
import csv, json, os, re, sys, unicodedata, difflib, importlib.util
import numpy as np, torch, torchaudio, soundfile as sf
from num2words import num2words

takes_root, csvp, asrp, outd, sortd = sys.argv[1:6]
os.makedirs(outd, exist_ok=True); os.makedirs(sortd, exist_ok=True)
JOIN = set(t for t in os.environ.get('JOIN', '').split(',') if t); XF = float(os.environ.get('XF', '0.02')); JOINED = {}
HARD_S = set(os.environ.get('HARD_START', '').split(','))
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('chainmod', os.path.join(HERE, 'chain.py')); CH = importlib.util.module_from_spec(spec); spec.loader.exec_module(CH)
FF = CH.FF; SR = CH.SR

R = list(csv.DictReader(open(csvp, encoding='utf-8')))
NFC = lambda s: unicodedata.normalize('NFC', s)
spk = {}
for r in R: spk.setdefault(NFC(r['hablante']), []).append(r)
ASR = {NFC(k): v for k, v in json.load(open(asrp)).items()}

def strip(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z' ]", ' ', s)
def words_of(text):
    text = re.sub(r'(\d+)', lambda m: ' ' + num2words(int(m[1]), lang='es') + ' ', text)
    return [w for w in strip(text).replace("'", ' ').split() if w]
def asr_words(k): return [w for x in ASR[k] for w in words_of(x[0])]

bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False).eval(); tok = bundle.get_tokenizer(); aligner = bundle.get_aligner()

def load16(p):
    import subprocess
    r = subprocess.run([FF, '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).copy()

def align(x16, words):
    with torch.inference_mode():
        em, _ = model(torch.from_numpy(x16)[None])
        spans = aligner(em[0], tok(words))
    fr = len(x16) / em.shape[1] / 16000
    return [(s[0].start * fr, s[-1].end * fr, float(np.mean([t.score for t in s]))) for s in spans]

def env_db(x, hop):
    w = int(0.015 * SR); p = np.convolve(x * x, np.ones(w) / w, 'same')[::hop]; return 10 * np.log10(p + 1e-12)

report, tails, sorted_files = [], {}, []
for d in sorted(os.listdir(takes_root)):
    p = os.path.join(takes_root, d)
    if d.startswith('.') or not os.path.isdir(p): continue
    lines = spk[NFC(d)]
    script = [(w, i) for i, l in enumerate(lines) for w in words_of(l['texto'])]
    sw = [w for w, _ in script]
    takes = []
    for f in sorted(os.listdir(p)):
        if not f.lower().endswith(('.mp3', '.wav', '.m4a')): continue
        aw = asr_words(NFC(d + '/' + f))[:10]
        # best start line: script word window starting at a line's first word that matches the take's first words
        best, bi = -1, None
        for i in range(len(lines)):
            j = next(k for k, (_, li) in enumerate(script) if li == i) if any(li == i for _, li in script) else None
            if j is None: continue
            r_ = difflib.SequenceMatcher(None, ' '.join(sw[j:j + len(aw)]), ' '.join(aw)).ratio()
            if r_ > best: best, bi = r_, i
        FS = dict(t.split('=') for t in os.environ.get('FORCE_START', '').split(',') if '=' in t)
        for sub, lid in FS.items():
            if sub in f: bi = next(i for i, l in enumerate(lines) if l['id'] == lid); best = 1.0
        takes.append((bi, f, best))
    takes.sort()
    for ti, (li, f, conf) in enumerate(takes):
        lj = takes[ti + 1][0] if ti + 1 < len(takes) else len(lines)
        L = lines[li:lj]
        # does the take really contain all of L? check that its last Whisper words match the end of L
        aw = asr_words(NFC(d + '/' + f))
        W, wl = [], []
        for k, l in enumerate(L):
            for w in words_of(l['texto']): W.append(w); wl.append(k)
        # drop trailing script lines the take does not contain (never recorded)
        tail_txt = ' '.join(aw[-6:]); keep = len(L)
        while keep > 1:
            ww = [w for w, k in zip(W, wl) if k < keep]
            if difflib.SequenceMatcher(None, ' '.join(ww[-6:]), tail_txt).ratio() > 0.6: break
            keep -= 1
        if keep < len(L): print(f'[align] {d}: take {f[:50]} ends before {[l["id"] for l in L[keep:]]} -> not recorded')
        L = L[:keep]; W = [w for w, k in zip(W, wl) if k < keep]; wl = [k for k in wl if k < keep]
        x16 = load16(os.path.join(p, f)); spans = align(x16, W)
        x = CH.decode(os.path.join(p, f)); y = CH.chain(x)
        hop = int(0.005 * SR); e = env_db(x, hop); thr = np.percentile(e, 97) - 38
        ls = [min(s[0] for s, k in zip(spans, wl) if k == q) for q in range(len(L))]
        le = [max(s[1] for s, k in zip(spans, wl) if k == q) for q in range(len(L))]
        sc = [float(np.mean([s[2] for s, k in zip(spans, wl) if k == q])) for q in range(len(L))]
        cuts = [0.0]
        for q in range(len(L) - 1):
            a, b = le[q], ls[q + 1]
            if b < a: a, b = b, a
            lo, hi = int((a - 0.01) * SR / hop), int((b + 0.0) * SR / hop) + 1
            lo = max(lo, 0); hi = max(hi, lo + 1)
            cuts.append((lo + int(np.argmin(e[lo:hi]))) * hop / SR)
        cuts.append(len(x) / SR)
        HARD = dict((t.split(':') + ['0'])[:2] for t in os.environ.get('HARD_END', '').split(',') if t)
        for q in range(len(L) - 1):
            if L[q]['id'] in HARD: cuts[q + 1] = min(cuts[q + 1], le[q] + 0.015 - float(HARD[L[q]['id']]))
            if L[q + 1]['id'] in HARD_S: cuts[q + 1] = max(cuts[q + 1], ls[q + 1] - 0.015)
        for q, l in enumerate(L):
            c0, c1 = cuts[q], cuts[q + 1]
            # tight trim: from the first word's onset (walk back over any breathy attack) to the last word's decay
            s0 = max(c0, ls[q] - 0.02); i0 = int(s0 * SR / hop)
            lim0 = max(int(c0 * SR / hop), int((ls[q] - 0.09) * SR / hop))
            while i0 > lim0 and e[i0 - 1] > thr: i0 -= 1
            s0 = max(c0, i0 * hop / SR - 0.01)
            i1 = int(le[q] * SR / hop)
            lim1 = min(int(c1 * SR / hop) - 1, int((le[q] + 0.14) * SR / hop))
            while i1 < lim1 and e[i1] > thr: i1 += 1
            s1 = min(c1, max(le[q] + 0.03, i1 * hop / SR + 0.02))
            # seamless joins (JOIN = ids that flow into the next line): both clips meet at the cut with a XF crossfade
            # and are placed overlapping by exactly XF, so together they replay the take untouched
            jo, ji = l['id'] in JOIN and q + 1 < len(L), q > 0 and L[q - 1]['id'] in JOIN
            hx = XF / 2
            if ji: s0 = c0 - hx
            if jo: s1 = c1 + hx
            a_, b_ = int(round(s0 * SR)), int(round(s1 * SR))
            seg = y[a_:b_].copy(); fz = int(0.010 * SR); nx = int(round(XF * SR))
            if ji: seg[:nx] *= np.linspace(0, 1, nx, endpoint=False) + 0.5 / nx
            elif len(seg) > 2 * fz: seg[:fz] *= np.linspace(0, 1, fz)
            if jo: seg[-nx:] *= (1 - (np.linspace(0, 1, nx, endpoint=False) + 0.5 / nx))
            elif len(seg) > 2 * fz: seg[-fz:] *= np.linspace(1, 0, fz)
            if jo or ji: JOINED[l['id']] = {'a': a_, 'b': b_, 'take': d + '/' + f}
            seg = np.clip(seg, -1, 1).astype(np.float32)
            sf.write(os.path.join(outd, l['id'] + '.wav'), seg, SR, subtype='FLOAT')
            safe = re.sub(r'[\\/:*?"<>|]', '', l['texto']).strip()[:60]
            dd = os.path.join(sortd, d); os.makedirs(dd, exist_ok=True)
            sf.write(os.path.join(dd, f"{l['id']} - {safe}.wav"), seg, SR, subtype='PCM_24')
            # natural pause after the line in the take (silence between this clip's end and the next one's start)
            gap = (max(ls[q + 1] - 0.02, cuts[q + 1]) - s1) if q + 1 < len(L) else 0.35
            end_sent = bool(re.search(r'[.!?…:]["»”)]?$', l['texto'].strip()))
            tails[l['id']] = {'gap': round(max(0.0, gap), 3), 'end': end_sent}
            report.append((l['id'], d, round(s1 - s0, 2), round(max(0.0, gap), 2), round(sc[q], 2), l['texto']))
        print(f'[align] {d} {f[:44]}: {L[0]["id"]}-{L[-1]["id"]} ({len(L)} lines, start match {conf:.0%}, mean score {np.mean(sc):.2f})', flush=True)

json.dump(tails, open(os.path.join(HERE, os.environ.get('TAILS_OUT', 'tails_raw.json')), 'w'))
json.dump(JOINED, open(os.path.join(HERE, 'joined_raw.json'), 'w'))
with open(os.path.join(HERE, os.environ.get('REPORT_OUT', 'align_report.tsv')), 'w') as fo:
    fo.write('id\tspeaker\tclip_s\tgap_after_s\tscore\ttext\n')
    for r in report: fo.write('\t'.join(map(str, r)) + '\n')
done = {r[0] for r in report}; dup = len(report) - len(done)
print(f'[align] {len(done)} lines written ({dup} duplicates), missing: {[r["id"] for r in R if r["id"] not in done]}')
