"""RISE beat D: warm FM e-piano + supersaw chords, round kick, tight snap, sub.
A major, IV-iii-ii-V-I (Dmaj9 | C#m7 | Bm9 E6 | Amaj9). No sine pings, no hats.
Grid: 150 BPM, 16th = 0.1s, bar = 1.6s. DROP 3.6, logo bounces 4.0/4.4/4.8, i 5.2, end 8.4.
"""
import sys, wave
import numpy as np

SR = 44100; DUR = 9.6; N = int(SR * DUR)
rng = np.random.default_rng(7)
STEP = 0.1; BAR = 1.6; DROP = 3.6
drums = np.zeros((N, 2)); keys = np.zeros((N, 2)); pads = np.zeros((N, 2)); bassb = np.zeros(N)

def tt(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def put(buf, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N: return
    s = sig[: N - i] * gain
    if buf.ndim == 1: buf[i:i + len(s)] += s; return
    buf[i:i + len(s), 0] += s * np.sqrt(0.5 * (1 - pan)); buf[i:i + len(s), 1] += s * np.sqrt(0.5 * (1 + pan))
def lp(x, fc, o=4):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** o), len(x))
def hp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (fc / np.maximum(f, 1)) ** 4), len(x))
def bp(x, lo, hi): return hp(lp(x, hi), lo)

# ---------- drums ----------
def kick(big=False):
    t = tt(0.5 if big else 0.32)
    f = 46 + 140 * np.exp(-t * 38)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (5 if big else 9))
    cl = lp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 400) * 0.25
    return np.tanh((s + cl) * 1.8) * 0.9

def snap():
    t = tt(0.16)
    n = bp(rng.standard_normal(len(t)), 1400, 6000)
    env = np.exp(-t * 38) + 0.6 * np.exp(-np.maximum(t - 0.006, 0) * 60) * (t > 0.006)
    body = np.sin(2 * np.pi * np.cumsum(260 + 90 * np.exp(-t * 80)) / SR) * np.exp(-t * 30)
    return np.tanh(n * env * 0.7 + body * 0.6) * 0.55

def rimknock():
    t = tt(0.06)
    s = np.sin(2 * np.pi * np.cumsum(900 + 500 * np.exp(-t * 200)) / SR) * np.exp(-t * 70)
    return lp(s, 2500) * 0.35

# ---------- tonal ----------
def epiano(note, d=1.6, vel=1.0):
    # DX-style e-piano: 1:1 FM with decaying index + short tine, tremolo, warm lowpass
    t = tt(d); fc = hz(note)
    idx = (0.9 + 0.8 * vel) * np.exp(-t * 4.5) + 0.25
    s = np.sin(2 * np.pi * fc * t + idx * np.sin(2 * np.pi * fc * t))
    s += 0.12 * vel * np.sin(2 * np.pi * fc * 14 * t) * np.exp(-t * 60)  # tine
    s *= 1 + 0.08 * np.sin(2 * np.pi * 4.5 * t)
    env = np.minimum(1, t / 0.003) * np.exp(-t * 1.6)
    env[-800:] *= np.linspace(1, 0, 800)
    return lp(s * env, 3500) * 0.22 * vel

def chord_ep(notes, t0, buf, d=1.6, vel=1.0, strum=0.008):
    for k, n in enumerate(notes):
        put(buf, epiano(n, d, vel), t0 + k * strum, 1.0, pan=(k / max(1, len(notes) - 1) - 0.5) * 0.6)

def saw(f, t, ph=0.0): return 2 * ((f * t + ph) % 1) - 1

def supersaw(notes, d, cutoff, attack=0.01, release=0.15):
    t = tt(d); L = np.zeros(len(t)); R = np.zeros(len(t))
    for n in notes:
        for k, dt in enumerate((-0.006, -0.002, 0.002, 0.006)):
            v = saw(hz(n) * (1 + dt), t, rng.random())
            if k % 2: L += v
            else: R += v
    env = np.minimum(1, t / attack) * np.minimum(1, np.maximum(d - t, 0) / release)
    sc = 1 / (2 * len(notes))
    return np.stack([lp(L * sc, cutoff, 2) * env, lp(R * sc, cutoff, 2) * env], 1)

def put2(buf, st, t0, gain=1.0):
    i = int(round(t0 * SR)); s = st[: N - i] * gain; buf[i:i + len(s)] += s

def sweep_saw(notes, d, f0, f1):
    # chord whose filter opens over d (riser without noise)
    t = tt(d); out = np.zeros((len(t), 2)); seg = int(0.05 * SR)
    full = supersaw(notes, d, 20000, attack=d * 0.6, release=0.02)
    for a in range(0, len(t), seg):
        fc = f0 * (f1 / f0) ** (a / len(t))
        blk = full[max(0, a - 2048):a + seg]
        out[a:a + seg] = np.stack([lp(blk[:, c], fc, 2) for c in (0, 1)], 1)[-min(seg, len(t) - a):]
    return out

def sub(note, d):
    t = tt(d); s = np.sin(2 * np.pi * hz(note) * t)
    s = np.tanh(s * 1.6) + 0.15 * np.sin(4 * np.pi * hz(note) * t)
    env = np.minimum(1, t / 0.004) * np.exp(-t * 1.2); env[-600:] *= np.linspace(1, 0, 600)
    return s * env * 0.55

side = np.ones(N)
def duck(t, depth=0.7):
    i = int(round(t * SR)); n = min(int(0.3 * SR), N - i)
    side[i:i + n] = np.minimum(side[i:i + n], 1 - depth * np.exp(-np.arange(n) / SR * 11))

# chord voicings (mid register, no high pings)
AMAJ9 = [57, 61, 64, 68, 71]       # A C# E G# B
DMAJ9 = [54, 57, 61, 64]           # F# A C# E over D bass
CSM7 = [56, 59, 64, 68]            # G# B E G#  (C#m7 shell over C#)
BM9 = [57, 61, 62, 66]             # A C# D F#  over B
E69 = [56, 59, 61, 66]             # G# B C# F# over E

# ---------- intro: 4 word landings, each a chord stab climbing ----------
intro = [[57, 61, 64], [57, 61, 64, 68], [61, 64, 68, 71], [64, 68, 71, 73]]
for k, (t, ch) in enumerate(zip([0.4, 0.8, 1.2, 1.6], intro)):
    chord_ep(ch, t, keys, d=0.9, vel=0.7 + 0.08 * k)
    put(drums, rimknock(), t, 0.9 if k % 2 == 0 else 0.7, pan=0.15 * (-1) ** k)
put(bassb, sub(33, 1.6), 0.4, 0.5)
put(drums, kick(), 2.0, 0.6)
put2(pads, sweep_saw([57, 61, 64, 68], 0.8, 250, 3500), 2.0, 0.5)    # bounce up
put(drums, kick(), 2.8, 0.9); put(drums, snap(), 2.8, 0.8)
chord_ep([57, 64, 68, 71], 2.8, keys, d=0.4, vel=0.9)
put(bassb, sub(33, 0.4), 2.8, 0.7)
put(drums, rimknock(), 3.0, 0.6, pan=0.3); put(drums, rimknock(), 3.2, 0.6, pan=-0.3)
put2(pads, sweep_saw(DMAJ9, 0.35, 300, 6000), 3.2, 0.55)              # circle fills

# ---------- drop: 3 bars ----------
prog = [(DMAJ9, 38, None), (CSM7, 37, None), (BM9, 35, (E69, 40))]
for b, (ch, root, half) in enumerate(prog):
    bt = DROP + b * BAR
    for s in range(16):
        t = bt + s * STEP
        if s in (0, 10) or (b == 1 and s == 3):
            put(drums, kick(big=(s == 0 and b != 2)), t, 1.0); duck(t)
        if s == 8:
            put(drums, snap(), t, 1.0)
        if s in (6, 14):
            put(drums, rimknock(), t, 0.45, pan=0.35)
    # bass follows kicks
    if half is None:
        put(bassb, sub(root, 1.0), bt, 1.0); put(bassb, sub(root, 0.6), bt + 10 * STEP, 0.9)
    else:
        put(bassb, sub(root, 0.8), bt, 1.0); put(bassb, sub(half[1], 0.6), bt + 8 * STEP, 1.0)
    # keys: full chord on 1, syncopated stabs on the "and"s
    first = ch if half is None else ch
    chord_ep(first, bt, keys, d=1.0, vel=1.0)
    chord_ep(first, bt + 6 * STEP, keys, d=0.25, vel=0.6, strum=0.003)
    second = first if half is None else half[0]
    chord_ep(second, bt + (8 if half else 10) * STEP, keys, d=0.6, vel=0.8)
    chord_ep(second, bt + 14 * STEP, keys, d=0.2, vel=0.55, strum=0.003)
    # warm supersaw bed, sidechained
    if half is None:
        put2(pads, supersaw(ch, BAR, 1400, attack=0.02, release=0.2), bt, 0.55)
    else:
        put2(pads, supersaw(ch, BAR / 2, 1400, 0.02, 0.1), bt, 0.55)
        put2(pads, supersaw(half[0], BAR / 2, 1400, 0.02, 0.15), bt + BAR / 2, 0.55)

# logo bounces + landing on the i: e-piano melody, mid register
for t, n, v in [(4.0, 69, 0.9), (4.4, 73, 0.95), (4.8, 76, 1.0), (5.2, 75, 1.0)]:
    put(keys, epiano(n, 0.9, v), t, 1.3, pan=0.1)
    put(keys, epiano(n - 12, 0.9, v * 0.6), t, 0.6, pan=-0.1)
# white reveal: filter opens on the bar-3 chord
put2(pads, sweep_saw(BM9 + [69], 0.8, 400, 7000), 6.0, 0.45)
put(keys, epiano(73, 0.8, 0.8), 6.8, 1.0); put(keys, epiano(78, 0.8, 0.7), 7.6, 0.8)

# ---------- ending: Amaj9 resolves ----------
END = DROP + 3 * BAR
put(drums, kick(big=True), END, 1.0); put(drums, snap(), END, 0.5); duck(END, 0.5)
chord_ep([45] + AMAJ9, END, keys, d=1.2, vel=1.0, strum=0.012)
put(bassb, sub(33, 1.2), END, 1.0)
put2(pads, supersaw(AMAJ9, 1.2, 1800, 0.01, 0.6), END, 0.5)

# ---------- mix ----------
irn = int(1.1 * SR)
ir = rng.standard_normal(irn) * np.exp(-np.arange(irn) / SR * 5); ir[: int(0.015 * SR)] = 0
def conv(x):
    n = len(x) + irn
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]
music = keys + pads * side[:, None]
wet = np.stack([hp(conv(music[:, c]), 400) for c in (0, 1)], 1)
wet *= 0.22 * np.abs(music).max() / (np.abs(wet).max() + 1e-9)
bassb = lp(bassb, 400) * side ** 0.3
mix = drums * 0.9 + music + wet + bassb[:, None] * 0.8
mix /= np.abs(mix).max(); mix = np.tanh(mix * 1.4)
fade = int(1.0 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix = mix / np.abs(mix).max() * 0.95
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((mix * 32767).astype("<i2").tobytes()); w.close(); print("ok")
