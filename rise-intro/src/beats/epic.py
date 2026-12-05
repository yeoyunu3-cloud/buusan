"""Version G: grand + heavy, bass-centred. F# power chords (no thirds), half-time.
Low brass "braam" on the big moments, distorted 808 + reese bass carry the track,
taiko-style toms on the landings, one huge snare per bar in a big room."""
import sys
from lib2 import *

drums = buf(); big = buf(); low = buf(); fx = buf(); side = Side()
b808 = np.zeros(N)

def kick():
    t = tt(0.5)
    s = np.sin(2 * np.pi * np.cumsum(46.25 + 150 * np.exp(-t * 30)) / SR) * np.exp(-t * 4)
    s += lp(noise(0.5), 2500) * np.exp(-t * 300) * 0.3
    return np.tanh(s * 2.6) * 0.9

def tom(f0=73.4, d=0.9):
    # taiko-ish: pitched body that drops a little + skin slap
    t = tt(d)
    body = np.sin(2 * np.pi * np.cumsum(f0 + f0 * 0.5 * np.exp(-t * 25)) / SR) * np.exp(-t * 5)
    slap = bp(noise(d), 200, 1800) * np.exp(-t * 45) * 0.6
    return np.tanh((body + slap) * 2.0) * 0.8

def snare():
    t = tt(0.5)
    body = np.sin(2 * np.pi * np.cumsum(165 + 80 * np.exp(-t * 60)) / SR) * np.exp(-t * 14)
    sn = bp(noise(0.5), 900, 7000) * np.exp(-t * 9) * 0.7
    env = sum(np.where(t >= o, np.exp(-(t - o) * (200 if j < 3 else 10)), 0) for j, o in enumerate((0, 0.01, 0.02, 0.03)))
    cl = bp(noise(0.5), 800, 4000) * env * 0.6
    return np.tanh(peak(body + sn + cl, 200, 5, 1.0) * 2.0) * 0.7

def impact(d=2.0):
    t = tt(d)
    boom = np.sin(2 * np.pi * np.cumsum(36.7 * 0 + 46.25 + 60 * np.exp(-t * 10)) / SR) * np.exp(-t * 1.8)
    return np.tanh(boom * 2.5) * 0.85

def braam(root, d=1.6, bright=1.0, sus=0.9):
    # low brass: stacked saws on root/fifth/octave, filter swells open then closes
    t = tt(d); notes = [root - 12, root, root + 7, root + 12, root + 19]
    raw = sum(blsaw(hz(n) * (1 + dt), t, rng.random(), 40) * (1.0 if n == root else 0.7)
              for n in notes for dt in (-0.006, 0.0, 0.006))
    raw /= 3 * len(notes)
    seg = int(0.02 * SR); out = np.zeros(len(t))
    for a in range(0, len(t), seg):
        ta = a / SR
        fc = 300 + bright * 2600 * (1 - np.exp(-ta * 12)) * np.exp(-ta * 1.6 * sus)
        blk = raw[max(0, a - 4096):a + seg]
        out[a:a + seg] = lp(blk, fc, 2)[-min(seg, len(t) - a):]
    env = np.minimum(1, t / 0.03) * np.exp(-t * sus); env[-2000:] *= np.linspace(1, 0, 2000)
    s = np.tanh(out * env * 4.0) * 0.6
    return np.stack([s * (1 + 0.15 * np.sin(2 * np.pi * 0.7 * t)), s * (1 - 0.15 * np.sin(2 * np.pi * 0.7 * t))], 1)

def reese(note, d):
    t = tt(d)
    L = blsaw(hz(note), t, 0, 30) + blsaw(hz(note) * 1.008, t, 0.4, 30)
    R = blsaw(hz(note) * 0.993, t, 0.6, 30) + blsaw(hz(note) * 1.003, t, 0.1, 30)
    env = np.minimum(1, t / 0.01) * np.minimum(1, np.maximum(d - t, 0) / 0.05)
    return np.tanh(lp(np.stack([L, R], 1), 380, 2) * env[:, None] * 2.2) * 0.35

def lay808(t0, note, length, glide_from=None):
    t = tt(length); f = np.full(len(t), hz(note))
    if glide_from is not None:
        f = hz(note) + (hz(glide_from) - hz(note)) * np.exp(-t * 25)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1, t * 600) * np.exp(-t * 0.3); env[-1200:] *= np.linspace(1, 0, 1200)
    s = np.tanh(np.sin(ph) * env * 7) * 0.8
    i = int(round(t0 * SR)); s = s[: N - i]
    c = min(N - i, 300); b808[i:i + c] *= np.linspace(1, 0, c); b808[i + c:] = 0
    b808[i:i + len(s)] += s

def riser(d, f0=40, f1=400):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    s = blsaw(f, t, 0, 20) * (t / d) ** 2
    return np.tanh(lp(s, 2500) * 2) * 0.35

def rev(x, d):
    s = x[: int(d * SR)][::-1]
    return s * (np.linspace(0, 1, len(s)) ** 2)[:, None]

# ---- intro: taiko toms on the 4 word landings, bass drone grows under them ----
for k, t in enumerate((0.4, 0.8, 1.2, 1.6)):
    put(drums, tom(73.4 if k % 2 == 0 else 92.5), t, 0.8 + 0.07 * k, pan=0.15 * (-1) ** k)
    put(drums, kick(), t, 0.9)
dr = reese(30, 3.52); dr *= np.linspace(0.5, 1.2, len(dr))[:, None]
put(low, dr, 0.0, 0.7)                                   # F#1 drone, swelling to the drop
lay808(0.4, 30, 1.6)
put(drums, tom(110), 2.0, 0.7)
for k, t in enumerate(np.arange(2.2, 2.8, STEP)):          # tom run up into the landing
    put(drums, tom((73.4, 82.4, 92.5, 110, 123.5, 138.6)[k]), t, 0.5 + 0.08 * k, pan=(k / 5 - 0.5) * 0.6)
put(fx, riser(0.8), 2.0, 0.8)
put(drums, kick(), 2.8, 1.0); put(drums, snare(), 2.8, 0.9); lay808(2.8, 30, 0.35)
put(big, braam(30, 0.4, 0.6), 2.8, 0.6)
put(drums, tom(92.5), 3.0, 0.6); put(drums, tom(110), 3.2, 0.7)
put(big, rev(braam(30, 1.0), 0.34), 3.2, 1.0)              # reverse braam as the circle fills

# ---- drop: 3 bars, half-time; bass is the lead ----
prog = [30, 26, 28]   # F#1, D1, E1  (power chords only)
for b, r in enumerate(prog):
    bt = DROP + b * BAR
    put(big, braam(r + 12, BAR + 0.05, 1.0 if b != 1 else 0.8, sus=0.25), bt, 0.95)
    lay808(bt, r, 0.95)
    lay808(bt + 10 * STEP, r, 0.35)
    lay808(bt + 13 * STEP, r + 7, 0.3, r)
    put(low, reese(r + 12, BAR), bt, 0.55)
    for s in range(16):
        t = bt + s * STEP
        if s in (0, 10) or (b == 2 and s == 14):
            put(drums, kick(), t, 1.0); side.duck(t, 0.5)
        if s == 8:
            put(drums, snare(), t, 1.4)
        if s in (3, 6) or (b == 2 and s in (12, 13, 15)):
            put(drums, tom(73.4 if s != 15 else 110), t, 0.45, pan=0.3)
put(drums, impact(), DROP, 0.6)
put(drums, impact(1.6), DROP + BAR, 0.55)                     # lands on the i
for t, f in ((4.0, 92.5), (4.4, 110), (4.8, 123.5)):         # logo bounces
    put(drums, tom(f), t, 0.8)
put(fx, riser(0.8, 60, 700), 6.0, 0.6)                       # white reveal

# ---- end: one last F# braam + sub boom ----
put(drums, impact(1.5), END, 1.0); put(drums, kick(), END, 1.0); put(drums, snare(), END, 0.8)
put(big, braam(42, 1.2, 1.2, sus=0.15), END, 1.1); lay808(END, 30, 1.2)
put(low, reese(42, 1.2), END, 0.8)
put(drums, kick(), END + 0.8, 0.8); put(drums, tom(73.4), END + 0.8, 0.8)

g = side.g
room = reverb(drums * 0.7 + big * 0.6, 2.2, 2.2, 0.03, 250)
mix = (drums + big * g[:, None] + low * g[:, None] + fx
       + lp(b808, 4000)[:, None] * 0.8 + room * 0.25 * np.abs(drums).max())
mix = hp(mix, 35, 2)               # keep sub tight, not boomy
mix = peak(mix, 900, 3, 0.7)        # mids so it hits on laptop/projector speakers
mix = peak(mix, 4500, -4, 0.6)       # tame the top so it feels darker/bigger
write(sys.argv[1], master(mix, 1.4, fade_s=0.2)); print("ok")
