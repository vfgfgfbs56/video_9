import csv, json, math, os, re, subprocess, sys, unicodedata
import numpy as np
from scipy import signal
from scipy.io import wavfile
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe(); SR = 48000; HOP = 0.01
norm = lambda s: re.sub(r'[^0-9a-záéíóúñü]', '', unicodedata.normalize('NFC', s).lower())

def decode(p):
    r = subprocess.run([FF, '-loglevel', 'error', '-i', p, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)

# ---------------- broadcast voice chain ----------------
def biquad(kind, f0, q=0.707, gain_db=0.0):
    A = 10 ** (gain_db / 40); w = 2 * math.pi * f0 / SR; c, s = math.cos(w), math.sin(w); al = s / (2 * q)
    if kind == 'hp': b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]; a = [1 + al, -2 * c, 1 - al]
    elif kind == 'peak': b = [1 + al * A, -2 * c, 1 - al * A]; a = [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'hs':
        sq = 2 * math.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * c + sq), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sq)]
        a = [(A + 1) - (A - 1) * c + sq, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sq]
    elif kind == 'ls':
        sq = 2 * math.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * c + sq), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - sq)]
        a = [(A + 1) + (A - 1) * c + sq, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - sq]
    return np.array(b) / a[0], np.array(a) / a[0]

def flt(x, *spec): b, a = biquad(*spec); return signal.lfilter(b, a, x)

def follower(x, att, rel):
    e = np.abs(x); out = np.empty_like(e); aa, ar = math.exp(-1 / (att * SR)), math.exp(-1 / (rel * SR))
    # block-vectorised one-pole with attack/release (8-sample blocks are inaudible here)
    blk = 8; st = 0.0
    for i in range(0, len(e), blk):
        v = e[i:i + blk].max(); a = aa if v > st else ar; st = v + (st - v) * a ** blk; out[i:i + blk] = st
    return out

def lufs(x):
    y = flt(flt(x, 'hs', 1681.97, 0.7072, 4.0), 'hp', 38.13, 0.5003)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    p = np.array([np.mean(y[i:i + blk] ** 2) for i in range(0, max(1, len(y) - blk), hop)] or [np.mean(y * y)])
    l = -0.691 + 10 * np.log10(p + 1e-12); p = p[l > -70]
    if not len(p): return -70.0
    g = -0.691 + 10 * np.log10(p.mean()) - 10; p = p[(-0.691 + 10 * np.log10(p + 1e-12)) > g]
    return float(-0.691 + 10 * np.log10(p.mean()))

def chain(x):
    x = flt(x, 'hp', 75, 0.8)
    x = flt(x, 'ls', 160, 0.7, 1.5)          # body / proximity warmth
    x = flt(x, 'peak', 320, 1.1, -2.5)        # clear the boxy low-mids
    x = flt(x, 'peak', 3200, 0.9, 2.0)        # presence
    x = flt(x, 'hs', 10000, 0.7, 1.5)         # air
    # de-esser: 5-9 kHz band, reduce up to 7 dB when it jumps over the broadband level
    sos = signal.butter(2, [5000, 9000], 'bandpass', fs=SR, output='sos'); s = signal.sosfilt(sos, x)
    es, eb = follower(s, 0.001, 0.06), follower(x, 0.005, 0.12)
    red = np.clip((es / (eb + 1e-9) - 0.35) / 0.35, 0, 1) * (1 - 10 ** (-7 / 20)); x = x - s * red
    # compressor 3:1 above -20 dBFS-ish (relative to the take's level), 4 ms / 90 ms, soft knee
    x = x / (np.percentile(np.abs(x), 99.5) + 1e-9) * 0.5
    env = follower(x, 0.004, 0.09); ed = 20 * np.log10(env + 1e-9); th, ra, kn = -16.0, 3.0, 6.0
    over = ed - th; gr = np.where(over <= -kn / 2, 0, np.where(over >= kn / 2, over * (1 - 1 / ra), (over + kn / 2) ** 2 / (2 * kn) * (1 - 1 / ra)))
    x = x * 10 ** (-gr / 20)
    # very small room so the voice sits in the same space as the video's foley (short, dark, ≈ -22 dB wet)
    n = int(0.32 * SR); t = np.arange(n) / SR; rng = np.random.default_rng(7)
    ir = rng.standard_normal(n) * np.exp(-t * 6.91 / 0.32); ir = signal.sosfilt(signal.butter(2, 4500, 'lowpass', fs=SR, output='sos'), ir)
    ir[:int(0.012 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = signal.fftconvolve(x, ir)[:len(x)]; x = x + wet * 10 ** (-22 / 20)
    x = x * 10 ** ((-18 - lufs(x)) / 20)
    return limit(x)

def limit(x, ceil_db=-1.5, look=0.004, rel=0.06):
    """look-ahead brickwall: gain never lets a sample pass the ceiling; smooth attack/release, no hard clipping"""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    c = 10 ** (ceil_db / 20); w = int(look * SR)
    g = np.minimum(1.0, c / (np.abs(x) + 1e-12))
    g = minimum_filter1d(g, 2 * w + 1)            # hold the reduction around every peak
    g = uniform_filter1d(g, w)                     # smooth attack (still <= needed gain at the peak)
    # one-pole release so gain recovers gently
    a = np.exp(-1 / (rel * SR)); out = g.copy(); st = 1.0
    blk = 16
    for i in range(0, len(g), blk):
        v = g[i:i + blk].min(); st = v if v < st else v + (st - v) * a ** blk
        out[i:i + blk] = np.minimum(g[i:i + blk], st)
    return x * out

