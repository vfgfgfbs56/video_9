"""
sfx.py — synthesized, physically-flavoured sound effects. No samples, no downloads.
Every generator takes (rng, cue) and returns a mono float32 array at SR. They are designed to be
soft and realistic (Foley-like) rather than cartoon "boings": the picture is the cartoon, the sound is the room.
Each call randomises pitch/timbre slightly so 2 000 pops in a 25-minute video never sound identical.
"""
import numpy as np
from scipy import signal

SR = 48000

def t_(d): return np.arange(int(d * SR)) / SR

def env_exp(n, tau):
    return np.exp(-np.arange(n) / SR / tau).astype(np.float32)

def env_ar(n, a, r_curve=3.0):
    """attack fraction a, then power-law release"""
    x = np.linspace(0, 1, n, dtype=np.float32)
    up = np.clip(x / max(a, 1e-4), 0, 1)
    down = np.clip(1 - (x - a) / max(1 - a, 1e-4), 0, 1) ** r_curve
    return np.where(x < a, up, down).astype(np.float32)

def noise(n, rng, color='white'):
    w = rng.standard_normal(n).astype(np.float32)
    if color == 'white': return w
    f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1] if n > 1 else 1
    W = np.fft.rfft(w)
    W /= np.sqrt(f) if color == 'pink' else f
    out = np.fft.irfft(W, n).astype(np.float32)
    return out / (np.abs(out).max() + 1e-9)

def bp(x, lo, hi, order=2):
    lo = max(20, lo); hi = min(SR / 2 - 100, hi)
    sos = signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'); return signal.sosfilt(sos, x).astype(np.float32)
def lp(x, f, order=2): sos = signal.butter(order, min(f, SR / 2 - 100), 'lowpass', fs=SR, output='sos'); return signal.sosfilt(sos, x).astype(np.float32)
def hp(x, f, order=2): sos = signal.butter(order, max(f, 10), 'highpass', fs=SR, output='sos'); return signal.sosfilt(sos, x).astype(np.float32)

def sweep_noise(n, rng, f0, f1, q=1.4, color='white', steps=48):
    """band-passed noise whose centre frequency glides f0->f1 (exponential) — whooshes, swishes."""
    x = noise(n, rng, color); out = np.zeros(n, np.float32)
    edges = np.linspace(0, n, steps + 1).astype(int); win = None
    for i in range(steps):
        a, b = edges[i], edges[i + 1]
        u = (i + 0.5) / steps; fc = f0 * (f1 / f0) ** u
        lo, hi = fc / (1 + 1 / q), fc * (1 + 1 / q)
        pad = 600; a0 = max(0, a - pad); b0 = min(n, b + pad)
        seg = bp(x[a0:b0], lo, hi)
        out[a:b] = seg[a - a0:a - a0 + (b - a)]
    return out

def chirp(d, f0, f1, curve='exp'):
    t = t_(d)
    if curve == 'exp': f = f0 * (f1 / f0) ** (t / d)
    else: f = f0 + (f1 - f0) * t / d
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph).astype(np.float32)

def modal(d, freqs, decays, amps, rng=None, detune=0.0):
    """sum of exponentially decaying partials (wood, glass, bell, plastic)."""
    t = t_(d); out = np.zeros(len(t), np.float32)
    for f, tau, a in zip(freqs, decays, amps):
        if rng is not None and detune: f *= 1 + rng.uniform(-detune, detune)
        out += a * np.sin(2 * np.pi * f * t + (rng.uniform(0, 6.28) if rng is not None else 0)) * np.exp(-t / tau)
    return out.astype(np.float32)

def click(rng, f=3000, d=0.012):
    n = int(d * SR); return (bp(noise(n, rng), f * 0.6, f * 1.6) * env_exp(n, d / 4)).astype(np.float32)

def norm(x, peak=1.0):
    m = np.abs(x).max(); return (x / m * peak).astype(np.float32) if m > 0 else x

def fade_edges(x, fi=0.002, fo=0.01):
    n = len(x); a = min(n // 2, int(fi * SR)); b = min(n // 2, int(fo * SR))
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b)
    return x

# ------------------------------------------------------------------ generators
def g_pop(rng, cue, base=(820, 330), d=0.075, body=0.6):
    """soft 'bubble/cork' pop: falling sine + tiny transient. size>1 = lower & fuller."""
    s = cue.get('size', 1) or 1
    f0 = base[0] / s ** 0.5 * rng.uniform(0.9, 1.12); f1 = base[1] / s ** 0.5 * rng.uniform(0.9, 1.1)
    n = int(d * SR)
    x = chirp(d, f0, f1) * env_ar(n, 0.06, 2.2) * body
    tr = np.zeros(n, np.float32); c = click(rng, rng.uniform(2200, 3600), 0.01); tr[:len(c)] = c[:n]
    x = x + 0.25 * tr + 0.12 * lp(noise(n, rng, 'pink'), 1800) * env_exp(n, 0.012)
    return fade_edges(norm(x, 0.9))

def g_pop_soft(rng, cue): return g_pop(rng, cue, (620, 280), 0.06, 0.55) * 0.75
def g_pop_big(rng, cue):
    x = g_pop(rng, {**cue, 'size': 1.8}, (520, 170), 0.12, 0.8)
    n = int(0.16 * SR); w = sweep_noise(n, rng, 2500, 700, 1.2, 'pink') * env_ar(n, 0.15, 2) * 0.25
    out = np.zeros(max(len(x), n), np.float32); out[:len(x)] += x; out[:n] += w; return norm(out, 0.9)
def g_pop_del(rng, cue):
    """v1.14.3: one country disappears — a short, round 'bloop' (falling pitch, soft body, tiny sparkle on top), pitch
    varies per country so a chain sounds like a little melody, never a machine gun."""
    d = 0.11; n = int(d * SR); f0 = rng.uniform(560, 760); x = chirp(d, f0, f0 * 0.48) * env_ar(n, 0.04, 2.6) * 0.8
    sp = np.zeros(n, np.float32); m = int(0.05 * SR); sp[:m] = np.sin(2 * np.pi * rng.uniform(2400, 3000) * t_(0.05)) * env_exp(m, 0.012) * 0.12
    return fade_edges(norm(x + sp + 0.08 * lp(noise(n, rng, 'pink'), 1500) * env_exp(n, 0.01), 0.9))

def g_pop_out(rng, cue):
    d = 0.055; n = int(d * SR); x = chirp(d, rng.uniform(320, 380), rng.uniform(640, 760)) * env_ar(n, 0.3, 1.5) * 0.6
    return fade_edges(norm(x + 0.15 * lp(noise(n, rng, 'pink'), 2500) * env_ar(n, 0.2, 2), 0.6))

def g_swish(rng, cue, d=None, f=(700, 3200), lvl=0.8):
    d = d or rng.uniform(0.16, 0.22); n = int(d * SR)
    lo, hi = f[0] * rng.uniform(0.85, 1.15), f[1] * rng.uniform(0.85, 1.15)
    if rng.random() < 0.5: lo, hi = hi, lo
    x = sweep_noise(n, rng, lo, hi, 1.1, 'pink') * env_ar(n, rng.uniform(0.35, 0.55), 1.8)
    return fade_edges(norm(x, lvl))
def g_swish_soft(rng, cue): return g_swish(rng, cue, rng.uniform(0.11, 0.15), (900, 2600), 0.5)
def g_swoosh_big(rng, cue): return g_swish(rng, cue, rng.uniform(0.38, 0.46), (300, 2200), 0.85)

def g_air(rng, d, f=(400, 1800), lvl=0.4, a=0.5):
    n = int(d * SR); x = sweep_noise(n, rng, f[0], f[1], 0.8, 'pink') * env_ar(n, a, 1.6)
    return fade_edges(norm(x, lvl), 0.02, 0.05)
def g_trans_soft(rng, cue): return g_air(rng, max(0.3, cue.get('dur', 0.3) + 0.12), (500 * rng.uniform(.8, 1.2), 1400), 0.32, 0.55)
def g_trans_dip(rng, cue): return g_air(rng, 0.9, (220, 900), 0.45, 0.5)
def g_cam_move(rng, cue): return g_air(rng, float(np.clip(cue.get('dur', 0.8), 0.4, 2.5)), (250, 900), 0.28, 0.5)
def g_iris(rng, cue):
    d = 0.85; n = int(d * SR); x = g_air(rng, d, (300, 2400), 0.4, 0.6)
    sh = modal(d, [1760, 2640, 3520], [0.25, 0.2, 0.15], [0.2, 0.12, 0.08], rng, 0.01) * env_ar(n, 0.6, 1)
    return norm(x + sh, 0.6)
def g_flash(rng, cue):
    d = 0.5; n = int(d * SR); return norm(hp(noise(n, rng, 'pink'), 3000) * env_exp(n, 0.12) * 0.5 + modal(d, [2093, 3136], [0.2, 0.15], [0.3, 0.2], rng, 0.01), 0.5)
def g_punch(rng, cue):
    d = 0.2; n = int(d * SR); k = chirp(d, 140, 55) * env_exp(n, 0.06) * 0.8
    w = 0.3 * g_swish_soft(rng, cue); m = min(n, len(w)); k[:m] += w[:m]
    return norm(k, 0.8)

def g_tick(rng, cue, lvl=0.7):
    d = 0.035; n = int(d * SR)
    x = modal(d, [rng.uniform(1700, 2100), rng.uniform(3900, 4600)], [0.006, 0.004], [0.8, 0.4], rng) + 0.5 * np.pad(click(rng, 4200, 0.006), (0, n))[:n]
    return fade_edges(norm(x, lvl))
def g_tick_soft(rng, cue): return g_tick(rng, cue, 0.45)
def g_counter(rng, cue):
    a = g_tick(rng, cue, 0.6); b = g_tick(rng, cue, 0.45); gap = int(rng.uniform(0.028, 0.04) * SR)
    out = np.zeros(len(a) + gap + len(b), np.float32); out[:len(a)] += a; out[gap:gap + len(b)] += b; return out

def g_thud(rng, cue, f=(120, 48), d=0.22, lvl=0.9):
    n = int(d * SR); k = chirp(d, f[0] * rng.uniform(.9, 1.1), f[1]) * env_exp(n, d / 4)
    k += 0.25 * lp(noise(n, rng, 'pink'), 600) * env_exp(n, 0.02)
    return fade_edges(norm(k, lvl))
def g_drop(rng, cue): return g_thud(rng, cue, (160, 70), 0.16, 0.7)
def g_stamp(rng, cue):
    d = 0.25; n = int(d * SR)
    th = g_thud(rng, cue, (110, 55), 0.2, 0.8)
    slap = lp(noise(n, rng, 'pink'), 3500) * env_exp(n, 0.018) * 0.6
    squish = bp(noise(n, rng), 700, 1500) * env_ar(n, 0.05, 3) * 0.15
    out = slap + squish; out[:len(th)] += th
    return norm(out, 0.9)
def g_step(rng, cue):
    d = 0.09; n = int(d * SR)
    x = lp(noise(n, rng, 'pink'), rng.uniform(700, 1100)) * env_exp(n, 0.018) + 0.4 * chirp(d, 140, 80) * env_exp(n, 0.02)
    return fade_edges(norm(x, 0.5))
def g_hop(rng, cue):
    up = g_swish_soft(rng, cue) * 0.5; land = g_step(rng, cue) * 1.2; off = int(0.33 * SR)
    out = np.zeros(off + len(land), np.float32); out[:len(up)] += up; out[off:off + len(land)] += land; return out
def g_cloth(rng, cue):
    d = rng.uniform(0.12, 0.2); n = int(d * SR)
    am = np.abs(lp(noise(n, rng), 40)); am /= am.max() + 1e-9
    x = bp(noise(n, rng), 900, 4200) * am * env_ar(n, 0.3, 1.5)
    return fade_edges(norm(x, 0.35))
def g_blip(rng, cue):
    d = 0.045; n = int(d * SR); f = rng.uniform(480, 600)
    return fade_edges(norm(chirp(d, f, f * 1.18) * env_ar(n, 0.15, 2), 0.3))
def g_wobble(rng, cue):
    d = 0.32; t = t_(d); f = 210 * rng.uniform(.9, 1.1) * (1 + 0.06 * np.sin(2 * np.pi * 13 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.1)
    return fade_edges(norm(x.astype(np.float32), 0.35))
def g_sparkle(rng, cue):
    d = 0.6; n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(4, 7)):
        f = rng.uniform(2600, 6200); o = int(i * rng.uniform(0.025, 0.05) * SR)
        p = modal(0.3, [f, f * 2.01], [0.08, 0.05], [0.5, 0.2], rng)
        m = min(len(p), n - o); out[o:o + m] += p[:m] * rng.uniform(0.5, 1)
    return fade_edges(norm(out, 0.35))
def bell(rng, f, d=0.8, lvl=0.5):
    return modal(d, [f, f * 2.76, f * 5.4, f * 1.5], [0.35, 0.15, 0.07, 0.2], [1, 0.35, 0.15, 0.2], rng, 0.003) * lvl
def g_ding_idea(rng, cue): x = bell(rng, rng.uniform(1250, 1400)); return fade_edges(norm(x, 0.45))
def g_ding_ok(rng, cue):
    a = bell(rng, 1047, 0.5); b = bell(rng, 1568, 0.7); o = int(0.09 * SR)
    out = np.zeros(o + len(b), np.float32); out[:len(a)] += a; out[o:] += b; return fade_edges(norm(out, 0.45))
def g_buzz_no(rng, cue):
    d = 0.22; t = t_(d); x = signal.sawtooth(2 * np.pi * 150 * t).astype(np.float32); x = lp(x, 900) * env_ar(len(t), 0.05, 1.2)
    return fade_edges(norm(x, 0.35))
def g_emote_alert(rng, cue):
    d = 0.11; n = int(d * SR); x = chirp(d, 900, 1800) * env_ar(n, 0.1, 2) * 0.5
    return fade_edges(norm(x + np.pad(g_tick(rng, cue, .3), (0, n))[:n], 0.45))
def g_emote_question(rng, cue):
    a = g_blip(rng, cue); b = g_blip(rng, cue); o = int(0.09 * SR); out = np.zeros(o + len(b), np.float32); out[:len(a)] += a; out[o:] += b * 1.1; return out
def g_emote_sweat(rng, cue):
    d = 0.05; n = int(d * SR); return fade_edges(norm(chirp(d, 1100, 2600) * env_ar(n, 0.1, 2.5), 0.3))
def g_emote_heart(rng, cue):
    a = g_pop_soft(rng, cue); b = g_pop_soft(rng, {**cue, 'size': 0.8}); o = int(0.11 * SR); out = np.zeros(o + len(b), np.float32); out[:len(a)] += a; out[o:] += b; return out
def g_emote_anger(rng, cue):
    d = 0.16; n = int(d * SR); return fade_edges(norm(bp(noise(n, rng, 'pink'), 300, 1400) * env_ar(n, 0.1, 2), 0.35))
def g_emote_zzz(rng, cue): return g_air(rng, 0.7, (200, 500), 0.2, 0.5)
def g_emote_note(rng, cue):
    f = rng.choice([523, 587, 659, 784]); return fade_edges(norm(modal(0.4, [f, 2 * f, 3 * f], [0.15, 0.08, 0.05], [1, .4, .2], rng), 0.35))
def g_draw(rng, cue):
    d = float(np.clip(cue.get('dur', 0.5), 0.25, 1.2)); n = int(d * SR)
    jit = np.abs(lp(noise(n, rng), 18)); jit /= jit.max() + 1e-9
    x = bp(noise(n, rng), 1800, 5200) * (0.3 + jit) * env_ar(n, 0.1, 1.2)
    return fade_edges(norm(x, 0.22), 0.01, 0.04)
def g_fill(rng, cue):
    d = float(np.clip(cue.get('dur', 0.6), 0.3, 1.5)); n = int(d * SR)
    x = chirp(d, 300, 900) * env_ar(n, 0.85, 1.5) * 0.25 + g_air(rng, d, (400, 2500), 0.25, 0.8)[:n]
    return fade_edges(norm(x, 0.35))
def g_paper(rng, cue):
    d = rng.uniform(0.25, 0.4); n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(5, 10)):
        o = int(rng.uniform(0, d - 0.04) * SR); m = int(rng.uniform(0.01, 0.04) * SR)
        out[o:o + m] += bp(noise(m, rng), 1500, 7000) * env_exp(m, 0.008) * rng.uniform(0.3, 1)
    return fade_edges(norm(out, 0.45))
def g_type(rng, cue):
    d = float(cue.get('dur', 0.6)); n = int(d * SR); out = np.zeros(n + SR // 10, np.float32); t = 0
    while t < d: c = g_tick(rng, cue, rng.uniform(.25, .45)); o = int(t * SR); out[o:o + len(c)] += c; t += rng.uniform(0.05, 0.09)
    return out
def g_coin(rng, cue): return fade_edges(norm(modal(0.5, [2700, 4100, 6200], [0.2, 0.12, 0.08], [1, .6, .3], rng, 0.01), 0.4))
def g_splash(rng, cue):
    d = 0.5; n = int(d * SR); return fade_edges(norm(sweep_noise(n, rng, 3000, 600, 0.9, 'pink') * env_ar(n, 0.05, 2), 0.6))


# ---- v1.13: weather / emotion / New Year ----
def _crackle(rng, n, t_end, dens0, lo=400):
    """a cluster of broadband micro-impulses whose density falls off: the 'tearing' of a near lightning channel"""
    out = np.zeros(n, np.float32); t = 0.0
    while t < t_end:
        o = int(t * SR); m = int(rng.uniform(0.0008, 0.004) * SR)
        if o + m >= n: break
        imp = rng.standard_normal(m).astype(np.float32) * env_exp(m, rng.uniform(0.0004, 0.0015)) * rng.uniform(0.3, 1.0) * (1 - t / t_end) ** 0.7
        out[o:o + m] += imp; t += rng.exponential(1 / (dens0 * (1 - 0.85 * t / t_end) + 1))
    return hp(out, lo)

def g_thunder(rng, cue):
    """real thunder: (near) a tearing crack + a deep boom, then a long ROLL — low rumble with several uneven swells that
    come and go (sound arriving from different parts of the channel), slowly fading over 4-6 s"""
    near = cue.get('near', 1); d = float(np.clip(cue.get('dur', 5.0), 3.0, 7.0)); n = int(d * SR); out = np.zeros(n, np.float32); t = t_(d)
    if near:
        cr = _crackle(rng, int(0.5 * SR), 0.45, 900, 500); out[:len(cr)] += cr * 1.1
        bn = int(0.9 * SR); boom = chirp(0.9, 70, 32) * env_ar(bn, 0.02, 2.2) * 0.9 + lp(noise(bn, rng, 'brown'), 120) * env_ar(bn, 0.03, 2.0) * 0.8; out[:bn] += boom
    # rolling rumble: brown noise, low-passed, shaped by 4-7 gaussian swells at random times + a slow overall decay
    rum = lp(noise(n, rng, 'brown'), 180) * 0.7 + lp(bp(noise(n, rng, 'pink'), 60, 400), 300) * 0.5
    env = np.zeros(n, np.float32)
    for _ in range(rng.integers(4, 8)):
        c = rng.uniform(0.15 if near else 0.0, d * 0.7); w = rng.uniform(0.25, 0.9); a = rng.uniform(0.4, 1.0)
        env += a * np.exp(-0.5 * ((t - c) / w) ** 2).astype(np.float32)
    env *= np.exp(-t / (d * 0.45)).astype(np.float32); env /= env.max() + 1e-9
    if not near: env *= np.clip(t / 0.6, 0, 1).astype(np.float32)   # far thunder swells in, no crack
    out += rum / (np.abs(rum).max() + 1e-9) * env * (0.75 if near else 1.0)
    # faint distant crackles riding on the roll (near only)
    if near: c2 = _crackle(rng, n, d * 0.5, 60, 300) * 0.25 * env; out += c2
    return fade_edges(norm(out, 0.95), 0.001, 0.6)

def g_lightning(rng, cue):
    """the strike itself: a sharp electric SNAP (very dense crackle, bright) with a short sizzle — no synth zap"""
    d = 0.35; n = int(d * SR)
    x = _crackle(rng, n, 0.18, 4000, 1500) * 1.2
    x += hp(noise(n, rng), 2500) * env_exp(n, 0.025) * 0.5
    sn = int(0.02 * SR); x[:sn] += hp(noise(sn, rng), 800) * env_exp(sn, 0.004) * 1.5   # the snap transient
    return fade_edges(norm(x, 0.9), 0.0005, 0.05)
def g_angry(rng, cue):
    """a country gets angry: low throaty growl ('grrr') with rattle + a short grumble"""
    d = rng.uniform(0.55, 0.8); t = t_(d); n = len(t)
    f0 = rng.uniform(85, 120) * (1 + 0.08 * np.sin(2 * np.pi * 3 * t))
    rattle = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * rng.uniform(26, 34) * t))
    v = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR).astype(np.float32) * rattle
    v = bp(v, 160, 1400) + 0.3 * bp(noise(n, rng, 'pink'), 300, 1200)
    return fade_edges(norm(v * env_ar(n, 0.12, 1.4), 0.8), 0.01, 0.08)
def g_rumble(rng, cue):
    d = float(np.clip(cue.get('dur', 1.0), 0.5, 3)); n = int(d * SR)
    return fade_edges(norm(lp(noise(n, rng, 'brown'), 160) * env_ar(n, 0.2, 1.5), 0.8), 0.02, 0.2)
def g_jingle(rng, cue):
    """sleigh bells: a shaken cluster of small metallic bells"""
    d = 0.9; n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(9, 15)):
        f = rng.uniform(2400, 4200); o = int(min(d - 0.3, abs(rng.normal(0.12, 0.12))) * SR)
        p = modal(0.3, [f, f * 1.47, f * 2.09], [0.09, 0.06, 0.04], [0.6, 0.3, 0.2], rng)
        m = min(len(p), n - o); out[o:o + m] += p[:m] * rng.uniform(0.4, 1)
    out += hp(noise(n, rng), 5000) * env_exp(n, 0.08) * 0.15
    return fade_edges(norm(out, 0.6))
def g_chime(rng, cue):
    """magic New Year chime: rising 3-note celesta arpeggio + sparkle"""
    fs = [1047, 1319, 1568, 2093]; out = np.zeros(int(1.2 * SR), np.float32)
    for i, f in enumerate(fs):
        b = bell(rng, f, 0.7, 0.5); o = int(i * 0.07 * SR); m = min(len(b), len(out) - o); out[o:o + m] += b[:m]
    sp = g_sparkle(rng, cue); out[:len(sp)] += sp * 0.6
    return fade_edges(norm(out, 0.5))
def g_crackle(rng, cue):
    """a few fire crackles/pops (log in the fireplace)"""
    d = 0.6; n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(3, 8)):
        o = int(rng.uniform(0, d - 0.03) * SR); m = int(rng.uniform(0.003, 0.012) * SR)
        out[o:o + m] += bp(noise(m, rng), 1500, 9000) * env_exp(m, 0.002) * rng.uniform(0.3, 1)
    return fade_edges(norm(out, 0.5))
def g_sip(rng, cue):
    """a little tea sip: airy slurp"""
    d = 0.35; n = int(d * SR); return fade_edges(norm(sweep_noise(n, rng, 900, 2600, 2.5, 'pink') * env_ar(n, 0.4, 2), 0.35))
def g_clap(rng, cue):
    d = 0.08; n = int(d * SR); return fade_edges(norm(bp(noise(n, rng), 800, 4000) * env_exp(n, 0.012), 0.6))
def g_snow_puff(rng, cue):
    d = 0.3; n = int(d * SR); return fade_edges(norm(lp(noise(n, rng, 'pink'), 2200) * env_ar(n, 0.1, 2), 0.35))

def g_blizzard(rng, cue):
    """a snowstorm gust: broadband wind that swells and dies, a howling resonant whistle sweeping up and down, icy hiss"""
    d = float(np.clip(cue.get('dur', 1.5), 0.8, 3.0)) + 0.9; n = int(d * SR); t = t_(d)
    sw = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6
    wind = sweep_noise(n, rng, 250, 900, 0.9, 'pink') * 0.6 + lp(noise(n, rng, 'brown'), 300) * 0.5
    howl = np.zeros(n, np.float32); edges = np.linspace(0, n, 40).astype(int); base = noise(n, rng)
    for i in range(39):
        a, b = edges[i], edges[i + 1]; u = (i + 0.5) / 39; fc = 380 + 520 * np.sin(np.pi * u) ** 1.3 + 60 * np.sin(u * 17)
        pad = 800; a0, b0 = max(0, a - pad), min(n, b + pad); seg = bp(base[a0:b0], fc * 0.94, fc * 1.06, 2); howl[a:b] = seg[a - a0:a - a0 + (b - a)]
    hiss = hp(noise(n, rng), 4000) * 0.25
    x = (wind + howl / (np.abs(howl).max() + 1e-9) * 0.45 + hiss) * sw
    return fade_edges(norm(x.astype(np.float32), 0.9), 0.05, 0.3)

def g_bell(rng, cue):
    """notification bell: a small brass bell struck twice as it swings (bright inharmonic partials, gentle shimmer)"""
    d = 1.6; n = int(d * SR); out = np.zeros(n, np.float32)
    for k, (o, a) in enumerate([(0.0, 1.0), (0.17, 0.7), (0.36, 0.35)]):
        f = 2093 * rng.uniform(0.995, 1.005)
        b = modal(d - o, [f, f * 2.32, f * 4.25, f * 0.5, f * 3.1], [0.55, 0.3, 0.12, 0.7, 0.2], [1, 0.45, 0.2, 0.25, 0.15], rng, 0.002)
        t = np.arange(len(b)) / SR; b *= (1 + 0.15 * np.sin(2 * np.pi * 6 * t)).astype(np.float32)
        i = int(o * SR); m = min(len(b), n - i); out[i:i + m] += b[:m] * a
    return fade_edges(norm(out, 0.55), 0.001, 0.2)
def g_click(rng, cue):
    """mouse click: a crisp two-part plastic tick"""
    a = g_tick(rng, cue, 0.8); b = g_tick(rng, cue, 0.5); o = int(0.045 * SR); out = np.zeros(o + len(b), np.float32); out[:len(a)] += a; out[o:] += b; return out

# ---- v1.16 emotions: cartoon foley for Pancho's new dynamic moves ----
def g_boing(rng, cue):
    """spring boing: pitch-wobbling sine that bends up then settles (jumps, hat pop)"""
    d = 0.42; t = t_(d); f = rng.uniform(170, 210) * (1 + 0.9 * np.exp(-t / 0.05)) * (1 + 0.12 * np.sin(2 * np.pi * 18 * t) * np.exp(-t / 0.2))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.14)
    return fade_edges(norm(x.astype(np.float32), 0.4))
def g_slide_up(rng, cue):
    """slide whistle going up (spin)"""
    d = 0.5; t = t_(d); f = 600 * (2.6 ** (t / d)); v = 1 + 0.02 * np.sin(2 * np.pi * 7 * t)
    x = np.sin(2 * np.pi * np.cumsum(f * v) / SR) * env_ar(len(t), 0.15, 1.5)
    return fade_edges(norm(x.astype(np.float32) + 0.05 * bp(noise(len(t), rng), 1500, 4000) * env_ar(len(t), 0.2, 2), 0.35))
def g_slide_down(rng, cue):
    d = 0.45; t = t_(d); f = 1500 * (0.4 ** (t / d))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_ar(len(t), 0.1, 1.5)
    return fade_edges(norm(x.astype(np.float32), 0.35))
def g_steam(rng, cue):
    """kettle hiss + little whistle (angry steam from the ears)"""
    d = 0.7; n = int(d * SR); t = t_(d)
    h = hp(noise(n, rng), 3500) * env_ar(n, 0.15, 1.8) * 0.7
    w = np.sin(2 * np.pi * np.cumsum(2300 * (1 + 0.03 * np.sin(2 * np.pi * 9 * t))) / SR).astype(np.float32) * env_ar(n, 0.3, 1.5) * 0.25
    return fade_edges(norm(h + w, 0.35))
def g_poof(rng, cue):
    """cartoon poof / small explosion (mind blown)"""
    d = 0.6; n = int(d * SR)
    x = lp(noise(n, rng, 'pink'), 1800) * env_exp(n, 0.09) + 0.6 * chirp(d, 160, 45) * env_exp(n, 0.12)
    return fade_edges(norm(x, 0.7))
def g_tweet(rng, cue):
    """two little bird chirps (woozy stars)"""
    out = np.zeros(int(0.45 * SR), np.float32)
    for i in range(3):
        d = 0.07; c = chirp(d, rng.uniform(2800, 3300), rng.uniform(4200, 4800)) * env_ar(int(d * SR), 0.1, 2)
        o = int(i * 0.12 * SR); out[o:o + len(c)] += c[:len(out) - o]
    return fade_edges(norm(out, 0.3))
def g_drip(rng, cue):
    d = 0.12; n = int(d * SR); return fade_edges(norm(chirp(d, 700, 1900) * env_exp(n, 0.03), 0.3))
def g_stomp(rng, cue): return g_thud(rng, cue, (95, 40), 0.2, 0.9)
def g_giggle(rng, cue):
    """soft cartoon 'je-je-je': short voiced bursts with an /e/ formant (no words)"""
    k = int(rng.integers(4, 6)); out = np.zeros(int((0.11 * k + 0.2) * SR), np.float32)
    for i in range(k):
        d = 0.075; t = t_(d); f0 = rng.uniform(300, 340) * (1 - 0.06 * i / k) * (1 + 0.04 * t / d)
        src = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR).astype(np.float32)
        v = bp(src, 480, 620) * 1.0 + bp(src, 1900, 2300) * 0.6 + bp(noise(len(t), rng), 2500, 5000) * 0.08
        v *= env_ar(len(t), 0.2, 1.5); o = int(i * 0.11 * SR); out[o:o + len(v)] += v
    return fade_edges(norm(out, 0.32))
def g_sob(rng, cue):
    """soft wobbly 'buaaa' wail, vowel-ish and short"""
    d = 0.8; t = t_(d); f0 = 360 * (1 - 0.25 * t / d) * (1 + 0.05 * np.sin(2 * np.pi * 7 * t))
    src = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR).astype(np.float32)
    v = (bp(src, 650, 900) + bp(src, 1100, 1400) * 0.5) * env_ar(len(t), 0.15, 1.3)
    return fade_edges(norm(v, 0.3), 0.01, 0.1)
def g_yawn(rng, cue):
    d = 1.1; t = t_(d); f0 = 260 * (1 + 0.3 * np.sin(np.pi * t / d)) * (1 - 0.3 * t / d)
    src = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR).astype(np.float32)
    v = (bp(src, 600, 1000) + 0.4 * bp(noise(len(t), rng, 'pink'), 400, 2000)) * env_ar(len(t), 0.35, 1.2)
    return fade_edges(norm(v, 0.28), 0.02, 0.15)
def g_shades(rng, cue):
    """sunglasses slide down + a cool 'ting'"""
    a = g_swish_soft(rng, cue) * 0.6; b = bell(rng, 2637, 0.5, 0.4); o = int(0.18 * SR)
    out = np.zeros(o + len(b), np.float32); out[:len(a)] += a; out[o:] += b; return fade_edges(norm(out, 0.4))
def g_heartbeat(rng, cue):
    out = np.zeros(int(0.6 * SR), np.float32)
    for o in (0, 0.2):
        th = g_thud(rng, cue, (70, 45), 0.14, 0.8); i = int(o * SR); out[i:i + len(th)] += th * (1 if o == 0 else 0.7)
    return fade_edges(norm(out, 0.5))


# ---- disneyland extras: ship horn, explosion, cracking, brakes, crowd voices, metal ----
def _voice(rng, d, f0, vib=5.5, formants=((800, 1200), (1150, 1600)), jitter=0.04):
    """one synthetic shouting voice: sawtooth with vibrato + glide, through two vowel formant bands"""
    t = t_(d); n = len(t)
    glide = f0 * (1 + rng.uniform(-0.15, 0.25) * np.clip(t / d, 0, 1)) * (1 + 0.03 * np.sin(2 * np.pi * vib * t + rng.uniform(0, 6)))
    glide *= 1 + jitter * lp(rng.standard_normal(n).astype(np.float32), 30) * 4
    v = signal.sawtooth(2 * np.pi * np.cumsum(glide) / SR).astype(np.float32)
    out = np.zeros(n, np.float32)
    for lo, hi in formants: out += bp(v, lo * rng.uniform(0.9, 1.1), hi * rng.uniform(0.9, 1.1))
    return out
def g_honk(rng, cue):
    """a big ship's horn: deep, rich, slightly detuned pair of tones, ~1.8 s with a soft attack and a long tail"""
    d = float(np.clip(cue.get('dur', 1.8), 0.8, 3.5)); n = int(d * SR); t = t_(d)
    f = rng.uniform(68, 82)
    v = sum(signal.sawtooth(2 * np.pi * f * k * t + rng.uniform(0, 6)).astype(np.float32) * a for k, a in ((1, 1), (1.006, 0.8), (2, 0.35)))
    v = lp(v, 900) + 0.15 * bp(noise(n, rng, 'pink'), 80, 500)
    return fade_edges(norm(v * env_ar(n, 0.12, 0.6), 0.85), 0.05, 0.4)
def g_exp(rng, cue):
    """an explosion: a deep thump, a broadband blast and falling debris crackle"""
    d = 2.4; n = int(d * SR); out = np.zeros(n, np.float32)
    bn = int(1.2 * SR); out[:bn] += chirp(1.2, 85, 28) * env_ar(bn, 0.01, 2.5) * 1.0
    out += lp(noise(n, rng, 'brown'), 400) * env_ar(n, 0.01, 3.2) * 1.1
    out += bp(noise(n, rng, 'pink'), 300, 5000) * env_ar(n, 0.005, 6) * 0.7
    cr = _crackle(rng, int(1.6 * SR), 1.5, 140, 800); o = int(0.25 * SR); out[o:o + len(cr)] += hp(cr, 900) * 0.35
    return fade_edges(norm(out, 0.95), 0.001, 0.3)
def g_ice_crack(rng, cue):
    """the ground cracking under strain: a chain of sharp snaps over a low groan"""
    d = float(np.clip(cue.get('dur', 1.2), 0.5, 2.5)); n = int(d * SR); out = np.zeros(n, np.float32)
    k = 0.0
    while k < d - 0.08:
        o = int(k * SR); m = int(0.06 * SR); sn = bp(noise(m, rng), 700, 6000) * env_exp(m, rng.uniform(0.004, 0.012)) * rng.uniform(0.5, 1)
        out[o:o + m] += sn; k += rng.exponential(0.09) + 0.02
    out += lp(noise(n, rng, 'brown'), 120) * env_ar(n, 0.3, 1) * 0.6
    return fade_edges(norm(out, 0.8), 0.002, 0.1)
def g_brake(rng, cue):
    """tyres skidding: a squealing band of noise with a wobbling tone"""
    d = 0.7; n = int(d * SR); t = t_(d)
    f = rng.uniform(1800, 2400) * (1 + 0.04 * np.sin(2 * np.pi * 11 * t))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR).astype(np.float32) * 0.5
    v = tone + bp(noise(n, rng), 1500, 4500) * 0.7
    return fade_edges(norm(v * env_ar(n, 0.05, 1.5), 0.55), 0.01, 0.12)
def g_clink(rng, cue):
    d = 0.6; f = rng.uniform(1700, 2300)
    return fade_edges(norm(modal(d, [f, f * 2.76, f * 5.4], [0.25, 0.12, 0.05], [1, 0.5, 0.25], rng, 0.02), 0.5))
def g_scream(rng, cue):
    """a crowd screaming in surprise: 14-20 voices, high, rising, overlapping"""
    d = float(np.clip(cue.get('dur', 1.6), 0.8, 3.0)); n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(14, 21)):
        dd = rng.uniform(0.5, d * 0.9); o = int(rng.uniform(0, d - dd) * SR); m = int(dd * SR)
        v = _voice(rng, dd, rng.uniform(260, 620), formants=((700, 1300), (2300, 3200))) * env_ar(m, 0.08, 1.6) * rng.uniform(0.3, 1)
        out[o:o + m] += v[:max(0, min(m, n - o))]
    out += bp(noise(n, rng, 'pink'), 400, 3000) * env_ar(n, 0.1, 1.2) * 0.25
    return fade_edges(norm(out, 0.7), 0.02, 0.2)
def g_gasp(rng, cue):
    """a crowd's 'oooh!' — many low voices sliding down"""
    d = 1.1; n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(12, 18)):
        o = int(rng.uniform(0, 0.15) * SR); m = n - o
        v = _voice(rng, m / SR, rng.uniform(140, 300), formants=((350, 700), (700, 1100))) * env_ar(m, 0.15, 1.3) * rng.uniform(0.4, 1)
        out[o:] += v
    return fade_edges(norm(out, 0.6), 0.03, 0.2)
def g_cheer(rng, cue):
    """a crowd cheering: voices + applause"""
    d = float(np.clip(cue.get('dur', 2.5), 1.2, 4)); n = int(d * SR); out = np.zeros(n, np.float32)
    for i in range(rng.integers(16, 24)):
        dd = rng.uniform(0.4, 1.2); o = int(rng.uniform(0, d - dd) * SR); m = int(dd * SR)
        v = _voice(rng, dd, rng.uniform(220, 520), formants=((600, 1200), (1600, 2600))) * env_ar(m, 0.1, 1.5) * rng.uniform(0.3, 0.9)
        out[o:o + m] += v[:max(0, min(m, n - o))]
    k = 0.0
    while k < d - 0.03:
        o = int(k * SR); m = int(0.025 * SR); out[o:o + m] += bp(noise(m, rng), 900, 5000) * env_exp(m, 0.006) * rng.uniform(0.2, 0.6); k += rng.exponential(0.012)
    return fade_edges(norm(out * env_ar(n, 0.08, 0.8), 0.7), 0.02, 0.3)
def g_creak(rng, cue):
    """big metal structure groaning (a ferris wheel straining)"""
    d = float(np.clip(cue.get('dur', 1.4), 0.6, 3)); n = int(d * SR); t = t_(d)
    f = rng.uniform(70, 110) * (1 + 0.35 * np.sin(2 * np.pi * rng.uniform(0.6, 1.2) * t)) 
    stick = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * rng.uniform(18, 30) * t))
    v = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR).astype(np.float32) * stick
    v = bp(v, 150, 2200) + bp(noise(n, rng, 'pink'), 600, 2500) * 0.2
    return fade_edges(norm(v * env_ar(n, 0.25, 1.2), 0.55), 0.05, 0.2)
def g_crash(rng, cue):
    """a heavy metal structure hitting the ground: impact + clangs + debris"""
    d = 2.2; n = int(d * SR); out = np.zeros(n, np.float32)
    bn = int(0.8 * SR); out[:bn] += chirp(0.8, 90, 35) * env_ar(bn, 0.005, 2.5)
    out += bp(noise(n, rng, 'pink'), 200, 6000) * env_ar(n, 0.003, 5) * 0.8
    for i in range(7):
        f = rng.uniform(300, 1400); o = int(rng.uniform(0, 0.5) * SR); c = modal(1.2, [f, f * 1.93, f * 3.1], [0.5, 0.3, 0.15], [1, 0.6, 0.3], rng, 0.03)
        m = min(len(c), n - o); out[o:o + m] += c[:m] * rng.uniform(0.2, 0.5)
    cr = _crackle(rng, int(1.4 * SR), 1.3, 90, 700); o = int(0.15 * SR); out[o:o + len(cr)] += hp(cr, 700) * 0.4
    return fade_edges(norm(out, 0.9), 0.001, 0.3)
def g_firework(rng, cue):
    """a firework: a deep pop high in the air + a sparkling crackle tail"""
    d = 2.0; n = int(d * SR); out = np.zeros(n, np.float32)
    bn = int(0.5 * SR); out[:bn] += chirp(0.5, 110, 45) * env_ar(bn, 0.005, 3) + lp(noise(bn, rng, 'brown'), 300) * env_ar(bn, 0.005, 3) * 0.6
    cr = _crackle(rng, int(1.5 * SR), 1.4, 260, 1500); o = int(0.3 * SR); out[o:o + len(cr)] += hp(cr, 2000) * 0.35
    return fade_edges(norm(out, 0.6), 0.001, 0.3)
def g_wave(rng, cue):
    """a big body of water displaced (a hull dipping): a slow surge and a hiss"""
    d = 2.0; n = int(d * SR)
    v = lp(noise(n, rng, 'brown'), 300) * env_ar(n, 0.25, 1.5) + bp(noise(n, rng, 'pink'), 800, 6000) * env_ar(n, 0.35, 1.2) * 0.5
    return fade_edges(norm(v, 0.6), 0.05, 0.4)

GEN = {k[2:]: v for k, v in globals().items() if k.startswith('g_') and callable(v) and k != 'g_air'}
GEN['whoosh'] = g_swish

# base levels in dBFS peak (before the cue's own gain). Tuned so SFX sit "in the room", never on top.
LEVEL = {
    'pop': -12, 'pop_soft': -15, 'pop_del': -14, 'pop_big': -11, 'pop_out': -19, 'swish': -17, 'swish_soft': -19, 'swoosh_big': -14,
    'trans_soft': -22, 'trans_dip': -24, 'iris': -21, 'flash': -22, 'cam_move': -24, 'punch': -18,
    'tick': -22, 'tick_soft': -22, 'counter': -16, 'thud': -16, 'drop': -18, 'stamp': -11, 'step': -24, 'hop': -22,
    'cloth': -23, 'blip': -23, 'wobble': -23, 'sparkle': -16, 'ding_idea': -16, 'ding_ok': -17, 'buzz_no': -22,
    'emote_alert': -21, 'emote_question': -21, 'emote_sweat': -21, 'emote_heart': -22, 'emote_anger': -18,
    'emote_zzz': -22, 'emote_note': -24, 'draw': -15, 'fill': -24, 'paper': -17, 'type': -24, 'coin': -21, 'splash': -19, 'whoosh': -17,
    'thunder': -2, 'lightning': -5, 'angry': -1, 'rumble': -8, 'jingle': -17, 'chime': -16, 'crackle': -22, 'sip': -20, 'clap': -18, 'snow_puff': -22, 'blizzard': -8, 'bell': -19, 'click': -15,
    'boing': -20, 'slide_up': -22, 'slide_down': -22, 'steam': -21, 'poof': -16, 'tweet': -24, 'drip': -24, 'stomp': -17,
    'giggle': -21, 'sob': -22, 'yawn': -22, 'shades': -19, 'heartbeat': -18,
}
