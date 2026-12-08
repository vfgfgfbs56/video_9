#!/usr/bin/env python3
"""
mix.py — render the soundtrack for a story from the renderer's cues.json.

  python -I mix.py out/cues.json out/audio.wav [--from s] [--to s] [--target -20]
  python -I mix.py --demo board.wav          # every SFX kind 3x + 6 s of every ambience bed (listening test)

Layers (STYLE_BOOK §11):
  1. ambience bed per scene (crossfaded 0.6 s across scene changes) ............ ≈ -40…-34 LUFS
  2. SFX, one per visual event, panned by on-screen x, ±6 % pitch, ±1.5 dB ...... peaks ≈ -14…-28 dBFS
  3. small-room reverb send on SFX (RT ≈ 0.3 s, -14 dB) so they sit "in the space"
  4. music bed (music.py, original, moods per scene) ............................ ≈ -23 LUFS, ≈ 10 dB under the voice
Master: 25 Hz high-pass, loudness normalisation to story.loudness (default -24 LUFS), look-ahead limiter at -1 dBFS, TPDF dither.
Constant memory: works through a disk memmap, so 30-minute timelines are fine.
"""
import argparse, json, math, os, sys, wave, zlib
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import SR, GEN, LEVEL
from ambience import make_bed

CH = 30 * SR  # 30 s processing chunks
# measured calibration (dB) so each bed lands on its target loudness (STYLE_BOOK §11.2)
AMB_TRIM = {'room': 7.5, 'room_soft': 9.4, 'meadow': 6.6, 'forest': 11.2, 'ocean': 9.4, 'ocean_far': 10.5, 'night': 11.6, 'city': 7.5, 'space': 9.0, 'wind': 6.1, 'fireplace': 4.0, 'winter': 10.0}

def seed_of(*xs): return zlib.crc32('|'.join(map(str, xs)).encode()) & 0x7fffffff

def room_ir(rng, rt=0.32, pre=0.012):
    n = int((rt * 1.3 + pre) * SR); t = np.arange(n) / SR
    ir = np.zeros((n, 2), np.float32)
    for c in range(2):
        x = rng.standard_normal(n).astype(np.float32) * np.exp(-6.9 * t / rt)
        x = signal.sosfilt(signal.butter(2, [250, 5500], 'bandpass', fs=SR, output='sos'), x)
        x[:int(pre * SR)] = 0
        for d, g in ((0.007, 0.5), (0.013, 0.35), (0.019, 0.25)):   # early reflections
            i = int((pre + d + c * 0.0013) * SR); ir[i, c] += g
        ir[:, c] += x / (np.abs(x).max() + 1e-9) * 0.35
    return ir / np.sqrt((ir ** 2).sum(0)).max()

def vary_pitch(x, r):
    if abs(r - 1) < 1e-3: return x
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)

def pan2(x, p):
    a = (p + 1) * math.pi / 4; return np.stack([x * math.cos(a), x * math.sin(a)], 1)

def kweight_sos():
    # ITU-R BS.1770 K-weighting at 48 kHz
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return np.vstack([np.r_[b1, a1], np.r_[b2, a2]])

def loudness(buf):
    """integrated LUFS of a (n,2) memmap, streaming, with absolute+relative gating."""
    sos = kweight_sos(); zi = [np.zeros((2, 2)), np.zeros((2, 2))]
    blk = int(0.4 * SR); hop = int(0.1 * SR); powers = []
    carry = np.zeros((0, 2))
    for s in range(0, len(buf), CH):
        x = np.asarray(buf[s:s + CH], np.float64); y = np.empty_like(x)
        for c in range(2): y[:, c], zi[c] = signal.sosfilt(sos, x[:, c], zi=zi[c])
        y = np.vstack([carry, y]); sq = (y ** 2).sum(1)
        cs = np.concatenate([[0], np.cumsum(sq)])
        i = 0
        while i + blk <= len(sq): powers.append((cs[i + blk] - cs[i]) / blk); i += hop
        carry = y[i:]
    p = np.array(powers)
    if len(p) == 0: return -70.0
    p = p[-0.691 + 10 * np.log10(p + 1e-12) > -70]
    if len(p) == 0: return -70.0
    rel = -0.691 + 10 * np.log10(p.mean()) - 10
    p = p[-0.691 + 10 * np.log10(p + 1e-12) > rel]
    return float(-0.691 + 10 * np.log10(p.mean() + 1e-12))

def limiter(buf, ceil_db=-1.0, look=0.004, rel=0.12):
    ceil = 10 ** (ceil_db / 20); L = int(look * SR); state = 1.0; tail = np.zeros((L, 2), np.float32)
    a = math.exp(-1 / (rel * SR))
    for s in range(0, len(buf), CH):
        x = np.asarray(buf[s:s + CH], np.float32)
        ext = np.vstack([x, np.asarray(buf[s + CH:s + CH + L], np.float32)]) if s + CH < len(buf) else x
        pk = np.abs(ext).max(1)
        from scipy.ndimage import maximum_filter1d
        need = np.minimum(1.0, ceil / np.maximum(maximum_filter1d(pk, 2 * L + 1, origin=0), 1e-9))[:len(x)]
        # release smoothing (instant attack thanks to look-ahead window, exponential release)
        g, zf = signal.lfilter([1 - a], [1, -a], need, zi=[state * a])
        g = np.minimum(g, need); state = g[-1] if len(g) else state
        buf[s:s + CH] = np.clip(x * g[:, None], -ceil, ceil)

def write_wav(buf, path):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        rng = np.random.default_rng(1)
        for s in range(0, len(buf), CH):
            x = np.asarray(buf[s:s + CH], np.float32)
            d = (rng.random(x.shape) - rng.random(x.shape)) / 32768.0
            w.writeframes(np.clip((x + d) * 32767, -32768, 32767).astype('<i2').tobytes())

def render(cues_path, out, t_from=0.0, t_to=None, target=None, quiet=False):
    J = json.load(open(cues_path)); total = J['total'] if t_to is None else min(J['total'], t_to)
    dur = max(0.1, total - t_from); N = int(dur * SR) + SR // 2
    tmp = out + '.f32'
    buf = np.memmap(tmp, np.float32, 'w+', shape=(N, 2))
    seed = J.get('seed', 'x')
    # ---- 1. ambience
    FADE = 0.6
    for i, a in enumerate(J.get('ambience', [])):
        t0 = max(t_from, a['t0'] - FADE / 2); t1 = min(total + 0.5, a['t1'] + FADE / 2)
        if t1 <= t0: continue
        bed = make_bed(a['kind'], np.random.default_rng(seed_of(seed, 'amb', i, a['kind'])))
        g = 10 ** ((a.get('gain', 0) + AMB_TRIM.get(a['kind'], 0)) / 20)
        s0, s1 = int((t0 - t_from) * SR), min(N, int((t1 - t_from) * SR))
        fi, fo = int(FADE * SR), int(FADE * SR)
        for s in range(s0, s1, CH):
            n = min(CH, s1 - s); x = bed.render(n) * g
            idx = np.arange(s, s + n)
            env = np.clip((idx - s0) / fi, 0, 1) * np.clip((s1 - idx) / fo, 0, 1)
            if a['t0'] - FADE / 2 <= 0.01 and s0 == 0: env = np.clip((s1 - idx) / fo, 0, 1) * np.clip(idx / (0.3 * SR), 0, 1)
            buf[s:s + n] += x * env[:, None]
    # ---- 2+3. SFX with room send
    ir = room_ir(np.random.default_rng(seed_of(seed, 'ir')))
    ir_sky = room_ir(np.random.default_rng(seed_of(seed, 'irsky')), rt=2.4, pre=0.03)   # open-air echo for thunder/lightning
    sfxb = np.memmap(out + '.sfx.f32', np.float32, 'w+', shape=(N, 2))   # SFX on their own bus: ducked only 2 dB under the voice
    allc = sorted([c for c in J.get('cues', []) if t_from - 0.05 <= c['t'] < total], key=lambda c: c['t'])
    vcues = [c for c in allc if c['kind'] == 'voice']; cues = [c for c in allc if c['kind'] != 'voice']
    last = {}; placed = 0; skipped = 0
    times = np.array([c['t'] for c in cues])
    for i, c in enumerate(cues):
        k = c['kind'] if c['kind'] in GEN else 'pop_soft'
        if k in last and c['t'] - last[k] < 0.03: skipped += 1; continue          # no flams of the same sound
        last[k] = c['t']
        crowd = int(((times > c['t'] - 0.08) & (times < c['t'] + 0.08)).sum()) - 1  # dense moments get quieter
        rng = np.random.default_rng(seed_of(seed, i, k, round(c['t'], 3)))
        try: x = GEN[k](rng, c).astype(np.float32)
        except Exception as e: print('[mix] sfx', k, 'failed:', e); continue
        x = vary_pitch(x, rng.uniform(0.94, 1.06))
        gdb = LEVEL.get(k, -22) + c.get('gain', 0) + float(os.environ.get('PANDA_SFX_GAIN', 0)) + rng.uniform(-1.5, 1.5) - 1.5 * max(0, crowd)
        x *= 10 ** (gdb / 20)
        p = float(np.clip((c.get('x', 960) / 1920 - 0.5) * 0.7, -0.45, 0.45))
        st = pan2(x, p)
        irk, wdb = (ir_sky, -9) if k in ('thunder', 'lightning') else (ir, -14)
        wet = np.stack([signal.fftconvolve(x, irk[:, 0]), signal.fftconvolve(x, irk[:, 1])], 1) * 10 ** (wdb / 20)
        y = np.zeros((len(wet), 2), np.float32); y[:len(st)] += st; y += wet
        s = int((c['t'] - t_from) * SR);
        if s < 0: y = y[-s:]; s = 0
        m = min(len(y), N - s)
        if m > 0: sfxb[s:s + m] += y[:m]; placed += 1
    # ---- 4. music bed (original, synthesized by music.py; ≈ 10 dB under the voice, ducked with everything else)
    if J.get('music'):
        from music import render_music
        render_music(buf, J['music'], t_from, total, seed); print(f"[mix] music: {', '.join(sorted({s.get('mood') or 'off' for s in (J['music'].get('segments') or [{}])}))}")
    # ---- 5. voice: duck everything under speech by 6 dB (30 ms attack / 350 ms release), then lay the lines on top
    if vcues:
        from scipy.io import wavfile
        vtmp = out + '.voice.f32'; vb = np.memmap(vtmp, np.float32, 'w+', shape=(N,))
        for c in vcues:
            try: sr_, x = wavfile.read(c['file'])
            except Exception as e: print('[mix] voice', c.get('id'), 'unreadable:', e); continue
            x = x.astype(np.float32); x = x.mean(1) if x.ndim > 1 else x
            if sr_ != SR: x = signal.resample_poly(x, SR, sr_).astype(np.float32)
            s0 = int((c['t'] - t_from) * SR)
            if s0 < 0: x = x[-s0:]; s0 = 0
            m = min(len(x), N - s0)
            if m > 0: vb[s0:s0 + m] += x[:m] * 10 ** (c.get('gain', 0) / 20)
        depth = 10 ** (-5 / 20); depthS = 10 ** (-2 / 20); aA = math.exp(-1 / (0.03 * SR)); aR = math.exp(-1 / (0.35 * SR)); st = 0.0
        for s in range(0, N, CH):
            v = np.abs(np.asarray(vb[s:s + CH], np.float64))
            tgt = (v > 10 ** (-40 / 20)).astype(np.float64)              # speech present
            # asymmetric smoothing: fast attack, slow release (vectorised per block of 480 samples)
            g = np.empty_like(tgt); blk = 480
            for i in range(0, len(tgt), blk):
                tv = tgt[i:i + blk].max() if len(tgt[i:i + blk]) else 0
                a = aA if tv > st else aR; st = tv + (st - tv) * a ** blk; g[i:i + blk] = st
            gain = 1 - (1 - depth) * g; gainS = 1 - (1 - depthS) * g
            x = np.asarray(buf[s:s + CH], np.float64) * gain[:, None] + np.asarray(sfxb[s:s + CH], np.float64) * gainS[:, None]
            buf[s:s + CH] = x + np.asarray(vb[s:s + CH])[:, None] * 0.7071 * 1.0
        del vb; os.remove(vtmp)
        print(f'[mix] voice: {len(vcues)} lines placed, music/beds ducked 5 dB, SFX 2 dB under speech')
    else:
        for s in range(0, N, CH): buf[s:s + CH] = np.asarray(buf[s:s + CH]) + np.asarray(sfxb[s:s + CH])
    del sfxb; os.remove(out + '.sfx.f32')
    # ---- master
    hp_sos = signal.butter(2, 25, 'highpass', fs=SR, output='sos'); zi = [np.zeros((1, 2)), np.zeros((1, 2))]
    for s in range(0, N, CH):
        x = np.asarray(buf[s:s + CH], np.float64)
        for ch in range(2): x[:, ch], zi[ch] = signal.sosfilt(hp_sos, x[:, ch], zi=zi[ch])
        buf[s:s + CH] = x
    lufs = loudness(buf)
    if target is None: target = J.get('loudness', -18.0 if J.get('voiced') else -24.0)   # -18 LUFS with voice, -24 silent cut (quiet, comfortable)
    if target is not False and lufs > -69:
        g = 10 ** ((target - lufs) / 20)
        for s in range(0, N, CH): buf[s:s + CH] = np.asarray(buf[s:s + CH]) * g
    limiter(buf, -1.0)
    lufs2 = loudness(buf); peak = max(float(np.abs(np.asarray(buf[s:s + CH])).max()) for s in range(0, N, CH))
    write_wav(buf, out); del buf; os.remove(tmp)
    if not quiet: print(f'[mix] {placed} sfx placed ({skipped} de-duplicated), {len(J.get("ambience", []))} beds, {dur:.1f} s, '
                        f'loudness {lufs2:.1f} LUFS, peak {20 * math.log10(peak + 1e-9):.1f} dBFS -> {out}')
    return lufs2

def demo(out):
    """sound board: each SFX kind 3 times (variation check) + 6 s of every bed, with an index json"""
    t = 0.5; cues = []; index = []
    for k in sorted(GEN):
        index.append({'t': round(t, 2), 'kind': k})
        for j in range(3): cues.append({'t': t + j * 0.7, 'kind': k, 'x': 400 + j * 560, 'gain': 0});
        t += 2.6
    amb = []
    for kind in ['room', 'room_soft', 'meadow', 'forest', 'ocean', 'ocean_far', 'night', 'city', 'space', 'wind', 'fireplace', 'winter']:
        index.append({'t': round(t, 2), 'ambience': kind}); amb.append({'kind': kind, 't0': t, 't1': t + 6}); t += 6.5
    J = {'total': t + 1, 'fps': 30, 'cues': cues, 'ambience': amb, 'seed': 'demo'}
    p = out + '.cues.json'; json.dump(J, open(p, 'w')); render(p, out); os.remove(p)
    json.dump(index, open(out + '.index.json', 'w'), indent=1); print('[demo] index ->', out + '.index.json')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('cues', nargs='?'); ap.add_argument('out', nargs='?')
    ap.add_argument('--from', dest='t_from', type=float, default=0.0); ap.add_argument('--to', dest='t_to', type=float)
    ap.add_argument('--target', type=float, default=None, help='integrated loudness target in LUFS (default: story.loudness or -24)')
    ap.add_argument('--demo')
    a = ap.parse_args()
    if a.demo: demo(a.demo)
    else: render(a.cues, a.out, a.t_from, a.t_to, a.target)
