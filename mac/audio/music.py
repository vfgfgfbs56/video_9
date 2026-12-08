#!/usr/bin/env python3
"""
music.py — original background music, synthesized from code (no samples, no app, no vocals).

Style (measured on a top map-video reference, see references/STYLE_BOOK.md §11.5):
  * bright major key, bouncy ≈ 160 BPM, one chord per bar (1.5 s), secondary dominants for a playful lift (C G A7 Dm F G C);
  * held string-pad chords under a light pizzicato / marimba line, soft bass, very light percussion;
  * sits ≈ 10 dB under the voice and never stops on its own; the track is ≈ 3 min and loops seamlessly.
Every episode gets its own variation (seeded from the slug): progressions, melody, voicings and arrangement change.

Moods: 'curious' (default, playful investigation), 'tense' (minor, suspense pulse for verdicts / interrogations),
        'triumph' (bigger, brighter, for winners and endings), None/off (music fades out).

  python -I music.py out.wav [--mood curious] [--seconds 60] [--seed x]     # listen to a mood on its own
Used by mix.py: render_music(buf, cfg, t_from, total, seed) with cfg = {mood, gain, segments:[{t0,t1,mood}]}.
"""
import math, os, sys, zlib
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import SR

def _seed(*xs): return zlib.crc32('|'.join(map(str, xs)).encode()) & 0x7fffffff
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)

NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], 'sus4': [0, 5, 7], 'dim': [0, 3, 6]}
def chord(name):
    r = name[:2] if len(name) > 1 and name[1] in '#b' else name[:1]; q = name[len(r):]
    return NOTE[r], QUAL.get(q, QUAL[''])

MOODS = {
    'curious': dict(bpm=160, key=0, scale=[0, 2, 4, 5, 7, 9, 11], level=-26.0,
        progs=[['C', 'G', 'A7', 'Dm', 'F', 'G', 'C', 'C'], ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'],
               ['C', 'Am', 'F', 'G', 'C', 'E7', 'Am', 'G'], ['Dm', 'G', 'C', 'Am', 'F', 'D7', 'G', 'G'],
               ['C', 'C', 'F', 'F', 'A7', 'Dm', 'G', 'G']],
        bridge=[['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'], ['F', 'F', 'C', 'C', 'Dm', 'Dm', 'G', 'G']]),
    'tense': dict(bpm=120, key=9, scale=[0, 2, 3, 5, 7, 8, 11], level=-28.0,
        progs=[['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'], ['Am', 'F', 'Dm', 'E', 'Am', 'F', 'G', 'E']],
        bridge=[['F', 'F', 'E', 'E', 'F', 'F', 'E7', 'E7']]),
    'triumph': dict(bpm=168, key=0, scale=[0, 2, 4, 5, 7, 9, 11], level=-25.0,
        progs=[['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G'], ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C']],
        bridge=[['Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C']]),
}

# ---------------- instruments (additive synthesis; every note is cached) ----------------
_cache = {}
def _t(n): return np.arange(n, dtype=np.float32) / SR

def pizz(m, dur=0.45, bright=1.0):
    key = ('pz', m, round(dur, 3), bright)
    if key in _cache: return _cache[key]
    f = hz(m); n = int((dur + 0.05) * SR); t = _t(n); y = np.zeros(n, np.float32)
    for k in range(1, 9):
        fk = f * k * (1 + 0.0002 * k * k)
        if fk > 7000: break
        y += (bright / k ** 1.5) * np.sin(2 * np.pi * fk * t + 0.3 * k) * np.exp(-t * (7 + 3.2 * k))
    y *= np.minimum(1, t / 0.002)
    y[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))
    _cache[key] = y = y / (np.abs(y).max() + 1e-9); return y

def mallet(m, dur=0.9):
    key = ('ml', m, round(dur, 3))
    if key in _cache: return _cache[key]
    f = hz(m); n = int((dur + 0.05) * SR); t = _t(n)
    y = (np.sin(2 * np.pi * f * t) * np.exp(-t * 4.2) + 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 13)
         + 0.02 * np.sin(2 * np.pi * f * 10.0 * t) * np.exp(-t * 40)).astype(np.float32)
    rng = np.random.default_rng(int(m)); click = rng.standard_normal(int(0.004 * SR)).astype(np.float32) * np.linspace(1, 0, int(0.004 * SR))
    y[:len(click)] += 0.15 * click; y *= np.minimum(1, t / 0.0015)
    _cache[key] = y = y / (np.abs(y).max() + 1e-9); return y

def glock(m, dur=1.4):
    key = ('gl', m)
    if key in _cache: return _cache[key]
    f = hz(m); n = int(dur * SR); t = _t(n)
    y = (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.4) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6) + 0.15 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)).astype(np.float32)
    y *= np.minimum(1, t / 0.001); _cache[key] = y = y / (np.abs(y).max() + 1e-9); return y

def bass(m, dur=0.6):
    key = ('bs', m, round(dur, 3))
    if key in _cache: return _cache[key]
    f = hz(m); n = int((dur + 0.06) * SR); t = _t(n)
    y = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 10)
    env = np.minimum(1, t / 0.004) * np.exp(-t * 2.2) * np.clip((dur + 0.06 - t) / 0.06, 0, 1)
    _cache[key] = y = (y * env).astype(np.float32) / 1.2; return y

def pad_note(m, dur, rng):
    """soft string section: 3 detuned additive saws, slow attack, gentle vibrato, rolled-off top"""
    f = hz(m); n = int((dur + 0.6) * SR); t = _t(n); y = np.zeros(n, np.float32)
    for det in (-0.006, 0.0, 0.0065):
        ph = rng.uniform(0, 6.28); tv = t - (0.0025 / (2 * np.pi * 5.2)) * np.cos(2 * np.pi * 5.2 * t + ph) * np.minimum(1, t / 0.5)   # vibrato as phase modulation (±4 cents)
        for k in (1, 2, 3, 4, 6):
            fk = f * k * (1 + det)
            if fk > 4200: break
            y += (1 / k ** 1.3) * (1 / (1 + (fk / 2200) ** 2)) * np.sin(2 * np.pi * fk * tv + ph * k).astype(np.float32)
    env = np.minimum(1, t / 0.28) * np.clip((dur + 0.6 - t) / 0.6, 0, 1)
    return (y * env / 6).astype(np.float32)

def shaker(rng, acc=1.0):
    n = int(0.06 * SR); x = rng.standard_normal(n).astype(np.float32)
    x = signal.sosfilt(signal.butter(2, [5500, 11000], 'bandpass', fs=SR, output='sos'), x).astype(np.float32)
    t = _t(n); return x * (np.minimum(1, t / 0.006) * np.exp(-t * 70)) * acc

def kick(rng):
    n = int(0.22 * SR); t = _t(n); f = 48 + 60 * np.exp(-t * 35)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16)).astype(np.float32)

def snap(rng):
    n = int(0.09 * SR); t = _t(n); x = rng.standard_normal(n).astype(np.float32)
    x = signal.sosfilt(signal.butter(2, [1400, 5200], 'bandpass', fs=SR, output='sos'), x).astype(np.float32)
    return (x * np.exp(-t * 55) + 0.3 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 80)).astype(np.float32)

def reverb_ir(rng, rt=1.5):
    n = int(rt * 1.2 * SR); t = _t(n); ir = np.zeros((n, 2), np.float32)
    for c in range(2):
        x = rng.standard_normal(n).astype(np.float32) * np.exp(-6.9 * t / rt)
        x = signal.sosfilt(signal.butter(1, [180, 6000], 'bandpass', fs=SR, output='sos'), x).astype(np.float32)
        x[:int(0.018 * SR)] = 0; ir[:, c] = x
    return ir / np.sqrt((ir ** 2).sum(0)).max()

# ---------------- composition ----------------
# v2 (user request): same style, a fresh variation — new seed (progression order, melody, arpeggios, voicings) and moved up a whole tone
VARIANT = {'salt': 'v2', 'shift': 2}
def compose(mood, seed, seconds=None):
    seed = f"{seed}|{VARIANT['salt']}"
    """returns a stereo float32 track (n,2) that loops seamlessly (≈ 3 min unless seconds is given)"""
    M = MOODS.get(mood) or MOODS['curious']; rng = np.random.default_rng(_seed(seed, mood))
    bpm = M['bpm'] * rng.uniform(0.98, 1.02); beat = 60 / bpm; bar = 4 * beat; key = M['key'] + VARIANT['shift']
    progs = [list(p) for p in M['progs']]; rng.shuffle(progs)
    # arrangement: (section, n bars, layers)
    plan = [('intro', 4, 'pad pz'), ('A', 16, 'pad pz bass shk'), ('B', 16, 'pad pz bass shk mel kick'),
            ('A2', 16, 'pad pz bass shk mel'), ('br', 8, 'pad pz glk'), ('B2', 16, 'pad pz bass shk mel kick snap glk'),
            ('A3', 16, 'pad pz bass shk'), ('brk', 8, 'pad mel'), ('B3', 16, 'pad pz bass shk mel kick snap'), ('out', 8, 'pad pz bass mel')]
    if mood == 'tense': plan = [('i', 4, 'pad pul'), ('A', 16, 'pad pul bass tick'), ('B', 16, 'pad pul bass tick kick'), ('br', 8, 'pad pul'), ('C', 16, 'pad pul bass tick kick'), ('o', 8, 'pad pul bass')]
    bars = []; pi = 0
    for name, nb, layers in plan:
        src = M['bridge'][rng.integers(len(M['bridge']))] if name.startswith('br') else progs[pi % len(progs)]
        if not name.startswith('br'): pi += 1 if name[0] in 'AB' and len(name) == 1 else 0
        for b in range(nb): bars.append((src[b % len(src)], set(layers.split()), name))
    total = len(bars) * bar if seconds is None else seconds
    if seconds is not None: bars = (bars * (int(seconds / bar / len(bars)) + 2))[:int(math.ceil(seconds / bar))]
    N = int(len(bars) * bar * SR) + 3 * SR
    dry = {k: np.zeros((N, 2), np.float32) for k in ('pad', 'pz', 'bass', 'mel', 'perc')}
    def put(bus, x, t, gain=1.0, pan=0.0):
        s = int(t * SR); m = min(len(x), N - s)
        if m <= 0: return
        a = (pan + 1) * math.pi / 4; dry[bus][s:s + m, 0] += x[:m] * gain * math.cos(a); dry[bus][s:s + m, 1] += x[:m] * gain * math.sin(a)
    # melody motif bank (8ths per bar: 1 = note on), varied every 2 bars
    motifs = [[1, 0, 1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 1, 0, 0], [1, 0, 0, 1, 1, 0, 1, 0], [0, 1, 1, 0, 1, 0, 1, 1], [1, 0, 1, 1, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0, 1, 0]]
    scale = [key + s for s in M['scale']]
    def in_scale(m): return (m - key) % 12 in [(s) % 12 for s in M['scale']]
    mel_prev = 84 + key; motif = motifs[0]
    pz_pats = [[0, 2, 1, 2, 0, 2, 1, 2], [0, 1, 2, 1, 0, 1, 2, 3], [0, 2, 3, 2, 1, 2, 3, 2], [0, 1, 2, 3, 2, 1, 2, 1]]
    pzp = pz_pats[rng.integers(len(pz_pats))]
    for bi, (ch, L, sec) in enumerate(bars):
        t0 = bi * bar; root, iv = chord(ch); root = (root + VARIANT['shift']) % 12; r = (root - key) % 12 + key
        tones = [r + i for i in iv]
        if bi % 8 == 0: pzp = pz_pats[rng.integers(len(pz_pats))]
        if 'pad' in L:   # held chord, voiced around middle C, smooth (closest inversion)
            for i, m in enumerate(sorted(((x - 67) % 12) + 67 for x in tones[:3])):
                put('pad', pad_note(m, bar * 1.02, rng), t0, 0.55, (-0.45, 0.0, 0.45)[i])
        if 'pz' in L:    # pizzicato arpeggio, 8ths, gentle swing of dynamics
            arp = sorted(((x - 72) % 12) + 72 for x in tones[:4]); arp = arp + [arp[0] + 12]
            for k in range(8):
                m = arp[pzp[k] % len(arp)]; acc = 1.0 if k % 2 == 0 else 0.45
                put('pz', pizz(m, 0.42, 1.0), t0 + k * beat / 2 + rng.uniform(0, 0.006), 0.42 * acc, -0.25 + 0.5 * ((k * 3) % 5) / 4)
        if 'pul' in L:   # tense: muted repeated root 8ths
            for k in range(8): put('pz', pizz(tones[0] + 12 - 12 * (r > 64), 0.22, 0.7), t0 + k * beat / 2, 0.45 if k % 4 == 0 else 0.3, 0.2 * (-1) ** k)
        if 'bass' in L:  # root on 1, fifth on 3 (walk-up to the next bar sometimes)
            b0 = ((tones[0] - 36) % 12) + 36
            put('bass', bass(b0, beat * 0.9), t0, 0.9); put('bass', bass(b0, beat * 0.5), t0 + beat, 0.45); put('bass', bass(b0 + 7 if b0 + 7 < 50 else b0 - 5, beat * 0.9), t0 + 2 * beat, 0.75); put('bass', bass(b0 + 7 if b0 + 7 < 50 else b0 - 5, beat * 0.5), t0 + 3 * beat, 0.4)
            if rng.random() < 0.25: put('bass', bass(b0 + 2, beat * 0.8), t0 + 3.5 * beat, 0.5)
        if 'mel' in L:   # marimba melody: chord tones on strong 8ths, scale steps between, motif repeats in pairs of bars
            if bi % 2 == 0: motif = motifs[rng.integers(len(motifs))]
            for k, on in enumerate(motif):
                if not on: continue
                strong = k % 2 == 0
                cands = [m for m in range(76 + key, 93 + key) if ((m % 12) in [x % 12 for x in tones] if strong else in_scale(m))]
                cands.sort(key=lambda m: abs(m - mel_prev) + (0 if m != mel_prev else 2) + rng.uniform(0, 2.5))
                m = cands[0]; mel_prev = m
                put('mel', mallet(m, 0.8), t0 + k * beat / 2, 0.5 if strong else 0.38, 0.15)
        if 'glk' in L and bi % 2 == 0: put('mel', glock(tones[0] % 12 + 84 if tones[0] % 12 + 84 < 96 else tones[0] % 12 + 72), t0, 0.22, -0.3)
        if 'shk' in L:
            for k in range(8): put('perc', shaker(rng, 1.0 if k % 2 else 0.55), t0 + k * beat / 2 + rng.uniform(0, 0.004), 0.16, 0.35)
        if 'tick' in L:
            for k in range(4): put('perc', shaker(rng, 1.0), t0 + k * beat, 0.2, -0.3)
        if 'kick' in L:
            for k in range(4): put('perc', kick(rng), t0 + k * beat, 0.32 if k % 2 == 0 else 0.22)
        if 'snap' in L: put('perc', snap(rng), t0 + beat, 0.18, -0.2); put('perc', snap(rng), t0 + 3 * beat, 0.18, 0.2)
    # mix: reverb send (strings/mallets wetter), bus EQ
    ir = reverb_ir(np.random.default_rng(_seed(seed, 'ir')))
    sends = {'pad': 0.30, 'pz': 0.22, 'bass': 0.04, 'mel': 0.28, 'perc': 0.10}
    gains = {'pad': 0.95, 'pz': 1.0, 'bass': 0.42, 'mel': 0.95, 'perc': 0.6}
    out = np.zeros((N, 2), np.float32); wet_in = np.zeros(N, np.float32)
    for k, x in dry.items(): out += x * gains[k]; wet_in += x.mean(1) * sends[k]
    wet = np.stack([signal.fftconvolve(wet_in, ir[:, 0])[:N], signal.fftconvolve(wet_in, ir[:, 1])[:N]], 1).astype(np.float32)
    out += wet * 0.6
    out = signal.sosfilt(signal.butter(2, 40, 'highpass', fs=SR, output='sos'), out, axis=0).astype(np.float32)
    L_ = int(len(bars) * bar * SR)
    # seamless loop: fold the tail (reverb ring-out) back onto the start
    tail = out[L_:]; out = out[:L_].copy(); out[:len(tail)] += tail
    return out

def lufs(x):
    from mix import kweight_sos
    y = signal.sosfilt(kweight_sos(), x.astype(np.float64), axis=0); blk = int(0.4 * SR); hop = int(0.1 * SR)
    p = np.array([(y[i:i + blk] ** 2).sum(1).mean() for i in range(0, len(y) - blk, hop)])
    p = p[-0.691 + 10 * np.log10(p + 1e-12) > -70]; rel = -0.691 + 10 * np.log10(p.mean()) - 10
    p = p[-0.691 + 10 * np.log10(p + 1e-12) > rel]; return float(-0.691 + 10 * np.log10(p.mean()))

_tracks = {}
def track(mood, seed):
    k = (mood, seed)
    if k not in _tracks:
        x = compose(mood, seed); M = MOODS.get(mood) or MOODS['curious']
        x *= 10 ** ((M['level'] - lufs(x)) / 20); _tracks[k] = x
    return _tracks[k]

def render_music(buf, cfg, t_from, total, seed):
    """lay the music into the mix buffer: cfg = {mood, gain, segments: [{t0, t1, mood}]} (mood null = silence).
    Each mood keeps its own play head, so the music continues across scenes; changes cross-fade over 1.5 s."""
    if cfg is True: cfg = {}
    segs = cfg.get('segments') or [{'t0': 0, 't1': total, 'mood': cfg.get('mood', 'curious')}]
    gain = 10 ** (cfg.get('gain', 0) / 20); N = len(buf); FADE = 1.5; heads = {}
    for i, sg in enumerate(segs):
        mood = sg.get('mood')
        if not mood: continue
        tr = track(mood, seed); n_tr = len(tr)
        a0 = sg['t0'] - FADE / 2; a = max(t_from, a0); b = min(total + 0.5, sg['t1'] + FADE / 2)
        # the play head is story time inside this mood: a partial render (--from) hears exactly what the full render plays
        if b <= a: heads[mood] = (heads.get(mood, 0) + int((sg['t1'] - sg['t0']) * SR)) % n_tr; continue
        s0, s1 = int((a - t_from) * SR), min(N, int((b - t_from) * SR)); head = (heads.get(mood, 0) + int(max(0.0, a - max(0.0, a0)) * SR)) % n_tr
        fi = int(FADE * SR) if i > 0 and segs[i - 1].get('mood') != mood else (int(0.3 * SR) if sg['t0'] <= t_from + 0.01 else int(FADE * SR))
        fo = int(FADE * SR) if i + 1 < len(segs) and segs[i + 1].get('mood') != mood else int(2.5 * SR)
        CH = 30 * SR
        for s in range(s0, s1, CH):
            n = min(CH, s1 - s); idx = (head + np.arange(s - s0, s - s0 + n)) % n_tr
            env = np.clip((np.arange(s, s + n) - s0) / max(1, fi), 0, 1) * np.clip((s1 - np.arange(s, s + n)) / max(1, fo), 0, 1)
            buf[s:s + n] += tr[idx] * (env * gain)[:, None]
        heads[mood] = (head + (s1 - s0)) % n_tr
    return True

if __name__ == '__main__':
    import argparse, wave
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--mood', default='curious'); ap.add_argument('--seconds', type=float, default=60); ap.add_argument('--seed', default='demo')
    A = ap.parse_args(); x = track(A.mood, A.seed); n = int(A.seconds * SR); x = x[np.arange(n) % len(x)]
    x = x / max(1.0, np.abs(x).max() / 0.95)
    with wave.open(A.out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    print(f'[music] {A.mood}: track {len(track(A.mood, A.seed)) / SR:.1f} s, wrote {A.seconds:.0f} s -> {A.out}')
