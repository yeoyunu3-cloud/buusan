"""Version N: Nike/Apple ad. Stomp + group clap, distorted 8th pulse bass, saw stabs.
A major, IV | vi | V | I  (D | F#m | E | A)."""
import sys
from lib2 import *

drums = buf(); syn = buf(); bass = buf(False); fx = buf(); side = Side()

def stomp(big=1.0):
    t = tt(0.45)
    body = np.sin(2 * np.pi * np.cumsum(55 + 90 * np.exp(-t * 30)) / SR) * np.exp(-t * 8)
    wood = lp(noise(0.45), 900) * np.exp(-t * 30) * 0.5
    thump = bp(noise(0.45), 150, 2500) * np.exp(-t * 90) * 0.6
    return np.tanh((body * big + wood + thump) * 2.2) * 0.9

def clap(spread=True):
    t = tt(0.5); out = np.zeros((len(t), 2))
    for p, off in ((-0.5, 0.0), (0.5, 0.004), (0.0, 0.009)) if spread else ((0.0, 0.0),):
        env = sum(np.where(t >= o + off, np.exp(-(t - o - off) * (220 if j < 3 else 16)), 0)
                  for j, o in enumerate((0, 0.009, 0.018, 0.027)))
        c = bp(noise(0.5), 900, 5500) * env
        c = peak(c, 1800, 4, 1.5)
        out[:, 0] += c * np.sqrt(0.5 * (1 - p)); out[:, 1] += c * np.sqrt(0.5 * (1 + p))
    return np.tanh(out * 0.9) * 0.6

def kick():
    t = tt(0.4)
    s = np.sin(2 * np.pi * np.cumsum(55 + 160 * np.exp(-t * 42)) / SR) * np.exp(-t * 7)
    s += lp(noise(0.4), 4000) * np.exp(-t * 350) * 0.3
    return np.tanh(s * 2.5) * 0.9

def snare(v=1.0):
    t = tt(0.2)
    s = bp(noise(0.2), 1500, 8000) * np.exp(-t * 28) * 0.6
    s += np.sin(2 * np.pi * np.cumsum(200 + 60 * np.exp(-t * 50)) / SR) * np.exp(-t * 35) * 0.7
    return np.tanh(s * 1.5) * 0.5 * v

def impact(d=1.6):
    t = tt(d)
    boom = np.sin(2 * np.pi * np.cumsum(36.7 + 70 * np.exp(-t * 12)) / SR) * np.exp(-t * 2.5)
    air = lp(noise(d), 3000) * np.exp(-t * 4) * 0.35
    return np.tanh((boom + air) * 2) * 0.8

def pulse_bass(root, d, open_=0.0):
    # 8th-note distorted saw pulse, filter envelope per note
    t = tt(d); out = np.zeros(len(t)); seg = int(0.2 * SR)
    raw = blsaw(hz(root), t, 0, 50) + 0.6 * blsaw(hz(root) * 1.004, t, 0.3, 50)
    for a in range(0, len(t), seg):
        n = min(seg, len(t) - a); tl = np.arange(n) / SR
        fc = 220 + (900 + 2500 * open_) * np.exp(-tl * 14)
        blk = raw[a:a + n]; y = np.zeros(n); st = 0.0
        g = 1 - np.exp(-2 * np.pi * fc / SR)
        for i in range(n):  # one-pole x2, time-varying cutoff
            st += g[i] * (blk[i] - st); y[i] = st
        z = np.zeros(n); st = 0.0
        for i in range(n): st += g[i] * (y[i] - st); z[i] = st
        out[a:a + n] = z * np.minimum(1, tl / 0.003) * np.exp(-tl * 4)
    return np.tanh(out * 3.0) * 0.5

def riser(d, f0=200, f1=4000):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    s = blsaw(f, t, 0, 30) * (t / d) ** 2
    return lp(s, 6000) * 0.25

# ---- intro: four stomps on the word landings, clap on the 2nd and 4th ----
for k, t in enumerate((0.4, 0.8, 1.2, 1.6)):
    put(drums, stomp(1.0 + 0.1 * k), t, 1.0)
    if k % 2: put(drums, clap(), t, 0.9)
put(syn, sawchord([57, 61, 64], 1.6, 900, attack=0.3, rel=0.4), 0.4, 0.25)   # soft A bed
# bounce up: snare roll into the centre landing
for k, t in enumerate(np.arange(2.0, 2.8, STEP / 2)):
    put(drums, snare(0.25 + 0.75 * k / 16), t, 0.7, pan=0.2 * (-1) ** k)
put(fx, riser(0.8), 2.0, 0.8)
put(drums, impact(0.8), 2.8, 0.8); put(drums, clap(), 2.8, 1.0); put(drums, stomp(1.3), 2.8, 1.0)
put(syn, sawchord([50, 57, 62, 66], 0.35, 2500, decay=6), 2.8, 0.5)
put(drums, stomp(0.7), 3.0, 0.6); put(drums, stomp(0.7), 3.2, 0.7)
put(fx, riser(0.32, 400, 8000), 3.2, 0.9)   # circle fills, then 80ms of silence

# ---- drop ----
prog = [(38, [62, 66, 69, 74]), (42, [61, 66, 69, 73]), (40, [59, 64, 68, 71])]  # D, F#m, E
for b, (root, ch) in enumerate(prog):
    bt = DROP + b * BAR
    put(bass, pulse_bass(root, BAR, open_=0.6 if b == 2 else 0.0), bt, 1.0)
    for s in range(16):
        t = bt + s * STEP
        if s in (0, 8) or (b == 2 and s == 14):
            put(drums, kick(), t, 1.0); side.duck(t)
        if s in (4, 12):
            put(drums, clap(), t, 1.0); put(drums, stomp(0.8), t, 0.6)
        if s in (2, 6, 10, 14):
            put(drums, snare(0.25), t, 0.5, pan=0.4)
    # saw stabs: on the beat 1 + the syncopated "and of 2" + bar end push
    for s, d in ((0, 0.3), (6, 0.15), (10, 0.15), (14, 0.12)):
        put(syn, sawchord(ch, d, 3200 if s == 0 else 2200, decay=8), bt + s * STEP, 0.55 if s == 0 else 0.4)
put(drums, impact(), DROP, 1.0)
put(drums, impact(1.2), DROP + BAR, 0.8)      # lands on the i
# logo bounces: octave stab accents (4.0 / 4.4 / 4.8)
for t, n in ((4.0, 69), (4.4, 73), (4.8, 76)):
    put(syn, sawchord([n, n + 12], 0.2, 4000, decay=10), t, 0.35, pan=0.2)
put(fx, riser(0.8, 300, 6000), 6.0, 0.6)       # white reveal
# ---- end: A, big ----
put(drums, impact(1.2), END, 1.0); put(drums, kick(), END, 1.0); put(drums, clap(), END, 1.0)
put(bass, pulse_bass(33, 0.2), END, 1.0)
put(syn, sawchord([57, 61, 64, 69, 73], 1.2, 3000, decay=2.5), END, 0.6)

g = side.g
music = syn * g[:, None] + fx
room = reverb(drums * 0.6 + music, 1.4, 3.5, 0.015, 400)
mix = drums + music + lp(bass * g, 3500)[:, None] * 0.8 + room * 0.18 * np.abs(drums).max()
write(sys.argv[1], master(mix, 1.2)); print("ok")
