"""Version M: heavy hip-hop (150 BPM half-time). Distorted gliding 808, hard snare+clap,
sparse hats with rolls, dark saw riff that is muffled in the intro and opens on the drop.
F# minor: F#m | D | E (riff on chord tones)."""
import sys
from lib2 import *

drums = buf(); hats = buf(); syn = buf(); fx = buf(); side = Side()
b808 = np.zeros(N)

def kick():
    t = tt(0.25)
    s = np.sin(2 * np.pi * np.cumsum(61.7 + 200 * np.exp(-t * 60)) / SR) * np.exp(-t * 18)
    s += lp(noise(0.25), 5000) * np.exp(-t * 500) * 0.4
    return np.tanh(s * 3) * 0.8

def snare():
    t = tt(0.3)
    body = np.sin(2 * np.pi * np.cumsum(185 + 90 * np.exp(-t * 70)) / SR) * np.exp(-t * 22)
    sn = bp(noise(0.3), 1800, 9000) * np.exp(-t * 16) * 0.8
    env = sum(np.where(t >= o, np.exp(-(t - o) * (250 if j < 2 else 14)), 0) for j, o in enumerate((0, 0.01, 0.02)))
    cl = bp(noise(0.3), 1000, 5000) * env * 0.7
    s = peak(body * 0.9 + sn + cl, 220, 4, 1.2)
    return np.tanh(s * 2.2) * 0.6

def hat(v=1.0, open_=False):
    d = 0.22 if open_ else 0.04; t = tt(d)
    m = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3140, 4270, 5920, 7350, 8210, 10200))
    s = hp(m / 6 + 0.4 * noise(d), 7000) * np.exp(-t * (12 if open_ else 90))
    return s * 0.12 * v

def reese(note, d, cutoff):
    t = tt(d); L = blsaw(hz(note), t, 0, 50) + blsaw(hz(note) * 1.009, t, 0.37, 50)
    R = blsaw(hz(note) * 0.993, t, 0.6, 50) + blsaw(hz(note) * 1.004, t, 0.1, 50)
    env = np.minimum(1, t / 0.005) * np.exp(-t * 3.5) * np.minimum(1, np.maximum(d - t, 0) / 0.03)
    return lp(np.stack([L, R], 1) * env[:, None] * 0.25, cutoff, 2)

def lay808(t0, note, length, glide_from=None):
    t = tt(length); f = np.full(len(t), hz(note))
    if glide_from is not None:
        f = hz(note) + (hz(glide_from) - hz(note)) * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, t * 600) * np.exp(-t * 0.8); env[-900:] *= np.linspace(1, 0, 900)
    s = np.tanh(np.sin(ph) * env * 5) * 0.75          # hard drive -> audible harmonics on phones
    i = int(round(t0 * SR)); s = s[: N - i]
    c = min(N - i, 300); b808[i:i + c] *= np.linspace(1, 0, c); b808[i + c:] = 0
    b808[i:i + len(s)] += s

def impact(d=1.4):
    t = tt(d)
    return np.tanh(np.sin(2 * np.pi * np.cumsum(36.7 + 80 * np.exp(-t * 14)) / SR) * np.exp(-t * 3) * 2.5) * 0.7

def rev_swell(d):
    s = reese(66, d * 1.5, 5000)[: int(d * SR)][::-1]
    return s * np.linspace(0, 1, len(s))[:, None] ** 2 * 2

FS = 66
RIFF = [(0, 66), (3, 69), (6, 73), (8, 71), (10, 69), (12, 73), (14, 76)]   # F#4 A4 C#5 B4 A4 C#5 E5

# ---- intro: muffled riff note on each word landing (as if from another room) ----
for k, (t, n) in enumerate(zip((0.4, 0.8, 1.2, 1.6), (66, 69, 73, 71))):
    put(syn, reese(n, 0.5, 700 + 250 * k), t, 1.0)
    put(drums, kick(), t, 0.35 + 0.1 * k)
put(syn, reese(69, 0.6, 1400), 2.0, 0.8)
# hop: hat roll accelerating into the centre landing
roll = [2.0 + x for x in np.r_[np.arange(0, 0.4, 0.1), np.arange(0.4, 0.8, 0.05)]]
for k, t in enumerate(roll):
    put(hats, hat(0.4 + 0.6 * k / len(roll)), t, 1.0, pan=0.25)
put(drums, snare(), 2.8, 1.0); lay808(2.8, 30, 0.3)
put(hats, hat(0.8), 3.0, 1.0, pan=0.3); put(hats, hat(0.8), 3.2, 1.0, pan=-0.3)
put(syn, rev_swell(0.32), 3.2, 0.8)

# ---- drop: 3 bars ----
roots = [30, 26, 28]   # F#1, D1, E1
for b, r in enumerate(roots):
    bt = DROP + b * BAR
    for s in range(16):
        t = bt + s * STEP
        if s in (0, 7, 10) or (b == 1 and s == 3):
            put(drums, kick(), t, 1.0); side.duck(t, 0.6)
        if s == 8:
            put(drums, snare(), t, 1.0)
        if b == 2 and s == 15:
            put(drums, snare(), t, 0.5)
        # hats: 8ths, triplet roll at bar 1 end, 16ths in bar 3's second half
        if b == 0 and s >= 13:
            if s == 13:
                for j in range(6): put(hats, hat(0.5 + 0.08 * j), t + j * 0.3 / 6, 1.0, pan=0.25)
        elif s % 2 == 0 or (b == 2 and s >= 8):
            put(hats, hat(0.9 if s % 4 == 0 else 0.55), t, 1.0, pan=0.25)
        if s == 6 and b != 2:
            put(hats, hat(0.7, True), t, 1.0, pan=-0.3)
    # 808: root on 1, repeat on 7, slide up an octave-fifth move on 10, back down on 14
    lay808(bt, r, 0.68)
    lay808(bt + 7 * STEP, r, 0.3)
    lay808(bt + 10 * STEP, r + 12, 0.38, r)
    lay808(bt + 14 * STEP, r + 7, 0.2)
    # riff: filter fully open in the drop
    for s, n in RIFF:
        if b == 2 and s > 10: continue
        put(syn, reese(n, 0.28, 4200), bt + s * STEP, 0.9, pan=-0.1)
        put(syn, reese(n - 12, 0.28, 1800), bt + s * STEP, 0.4)
put(drums, impact(), DROP, 0.9)
put(drums, impact(1.0), DROP + BAR, 0.7)      # lands on the i
# logo bounces: hit the riff harder on 4.0 / 4.4 / 4.8
for t in (4.0, 4.4, 4.8):
    put(drums, kick(), t, 0.5)
put(fx, rev_swell(0.8), 6.0, 0.4)             # white reveal
# ---- end: F#m, 808 rings ----
lay808(END, 30, 1.2)
put(drums, kick(), END, 1.0); put(drums, snare(), END, 0.7); put(drums, impact(), END, 0.8)
for n in (66, 69, 73): put(syn, reese(n, 1.2, 3000), END, 0.6)

g = side.g
music = syn * g[:, None] + fx
room = reverb(music + drums * 0.3, 1.0, 5, 0.02, 500)
mix = drums + hats + music + lp(b808, 3000)[:, None] * 0.9 + room * 0.15 * np.abs(music).max()
write(sys.argv[1], master(mix, 1.3)); print("ok")
