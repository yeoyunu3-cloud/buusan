"""Hard trap beat locked to RiseIntroBounceBeat (150 BPM, beat = 0.4s = 12 frames).

Visual cues (seconds): word landings 0.4/0.8/1.2/1.6, small bounce 2.0,
centre landing 2.8, tiny bounces 3.0/3.2, circle fills 3.2-3.6, DROP 3.6,
logo bounces 4.0/4.4/4.8, lands on the i 5.2, white reveal 6.0-6.8.
"""
import sys
import wave

import numpy as np

SR = 44100
DUR = 9.6
N = int(SR * DUR)
rng = np.random.default_rng(3)
STEP = 0.1  # 16th note at 150 BPM
DROP = 3.6

drums = np.zeros((N, 2))
music = np.zeros((N, 2))  # gets reverb


def tt(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def put(buf, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N:
        return
    s = sig[: N - i] * gain
    buf[i : i + len(s), 0] += s * np.sqrt(0.5 * (1 - pan))
    buf[i : i + len(s), 1] += s * np.sqrt(0.5 * (1 + pan))


def lp(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 4), len(x))


def hp(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (fc / np.maximum(f, 1)) ** 4), len(x))


# ---------------- sounds ----------------
def kick():
    t = tt(0.35)
    f = 52 + 150 * np.exp(-t * 45)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    s += np.sin(2 * np.pi * 3000 * t) * np.exp(-t * 600) * 0.2
    return np.tanh(s * 2.0) * 0.8


def clap():
    t = tt(0.3)
    n = hp(lp(rng.standard_normal(len(t)), 7000), 1100)
    env = sum(np.where(t >= o, np.exp(-(t - o) * (160 if k < 3 else 20)), 0)
              for k, o in enumerate([0, 0.008, 0.016, 0.024]))
    body = np.sin(2 * np.pi * np.cumsum(230 + 80 * np.exp(-t * 60)) / SR) * np.exp(-t * 28)
    return np.tanh(n * env * 1.2 + body * 0.5) * 0.6


def hat(open_=False):
    t = tt(0.25 if open_ else 0.035)
    n = hp(rng.standard_normal(len(t)), 8500)
    return n * np.exp(-t * (14 if open_ else 110)) * 0.22


def bell(note, d=1.4):
    # FM bell: dark, glassy, clean
    t = tt(d)
    fc = hz(note)
    idx = 2.2 * np.exp(-t * 6)
    s = np.sin(2 * np.pi * fc * t + idx * np.sin(2 * np.pi * fc * 3.5 * t))
    s += 0.35 * np.sin(2 * np.pi * fc * 2 * t) * np.exp(-t * 4)
    env = np.minimum(1, t / 0.003) * np.exp(-t * 3.2)
    return s * env * 0.32


def pad(notes, d):
    t = tt(d)
    s = sum(2 * ((hz(n) * (1 + dt) * t) % 1) - 1 for n in notes for dt in (-0.004, 0.004))
    s = lp(s, 900) / (2 * len(notes))
    env = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.3)
    return s * env * 0.35


def crash():
    t = tt(1.8)
    return hp(rng.standard_normal(len(t)), 5000) * np.exp(-t * 2.6) * 0.16


def reverse_swell(note, d):
    b = bell(note, d * 1.6)[: int(d * SR)][::-1]
    c = crash()[: int(d * SR)][::-1] * 0.8
    return (b + c[: len(b)]) * np.linspace(0, 1, len(b)) ** 1.5


# 808 as one continuous line with glides: (time, midi, length, glide_from)
def b808(events):
    out = np.zeros(N)
    for t0, note, length, gl in events:
        t = tt(length)
        f = hz(note) * np.ones_like(t)
        if gl is not None:
            f = hz(note) + (hz(gl) - hz(note)) * np.exp(-t * 55)
        # no pitch punch: keeps the 808 exactly on the chord root
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.minimum(1, t * 500) * np.exp(-t * 0.9)
        env[-1200:] *= np.linspace(1, 0, 1200)
        s = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
        s = np.tanh(s * env * 2.4) * 0.8
        i = int(round(t0 * SR))
        s = s[: N - i]
        cut = min(N - i, 220)
        out[i : i + cut] *= np.linspace(1, 0, cut)  # monophonic: new note cuts the old one
        out[i + cut :] = 0
        out[i : i + len(s)] += s
    return out


# ===== modern / sharp: no hi-hats, no noise percussion =====
def rim():
    # tight tonal snap: two short sines + a 4ms click, no hiss
    t = tt(0.12)
    s = np.sin(2 * np.pi * 1750 * t) * np.exp(-t * 90) * 0.6
    s += np.sin(2 * np.pi * np.cumsum(440 + 220 * np.exp(-t * 120)) / SR) * np.exp(-t * 45)
    s[:180] += np.sin(2 * np.pi * 5200 * t[:180]) * np.linspace(0.5, 0, 180)
    return np.tanh(s * 1.4) * 0.55


def tick():
    # glassy high tick (pure tone, 10ms), used sparingly instead of hats
    t = tt(0.025)
    return np.sin(2 * np.pi * 7400 * t) * np.exp(-t * 300) * 0.12


def tight_kick():
    t = tt(0.16)
    f = 80 + 180 * np.exp(-t * 70)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 24)
    s[:90] += np.linspace(0.4, 0, 90)
    return np.tanh(s * 2.2) * 0.85


def glass(note, d=0.5):
    # sharp, clean pluck: sine + light FM sparkle, fast decay
    t = tt(d)
    fc = hz(note)
    s = np.sin(2 * np.pi * fc * t + 0.9 * np.exp(-t * 30) * np.sin(2 * np.pi * fc * 2 * t))
    s += 0.25 * np.sin(2 * np.pi * fc * 4.01 * t) * np.exp(-t * 25)
    env = np.minimum(1, t / 0.0015) * np.exp(-t * 9)
    return s * env * 0.3


def stab(notes, d=0.22):
    # filtered square chord, crisp attack, short
    t = tt(d)
    # sine + octave + fifth partials only, so every overtone stays inside the chord
    s = sum(np.sin(2 * np.pi * hz(n) * (1 + dt) * t) + 0.35 * np.sin(4 * np.pi * hz(n) * (1 + dt) * t)
            + 0.12 * np.sin(6 * np.pi * hz(n) * (1 + dt) * t) for n in notes for dt in (-0.003, 0.003))
    s = s / (2 * len(notes))
    env = np.minimum(1, t / 0.002) * np.exp(-t * 14)
    return s * env * 0.5


def sub_drop(note=30):
    # tuned: settles on the bar's root instead of an off-key 38Hz
    t = tt(1.4)
    f0 = hz(note)
    s = np.sin(2 * np.pi * np.cumsum(f0 + f0 * np.exp(-t * 18)) / SR) * np.exp(-t * 2.2)
    return np.tanh(s * 1.8) * 0.8


def tone_swell(note, d):
    t = tt(d)
    s = sum(np.sin(2 * np.pi * hz(note + o) * t) for o in (0, 7, 12))
    return s / 3 * (t / d) ** 2.5 * 0.45


FS, A, B, CS, E = 78, 81, 83, 85, 88
side = np.ones(N)  # sidechain envelope (ducks pad on kicks)


def duck(t):
    i = int(round(t * SR))
    n = min(int(0.25 * SR), N - i)
    side[i : i + n] = np.minimum(side[i : i + n], 1 - 0.75 * np.exp(-np.arange(n) / SR * 14))


# ===== A. minimal tech: clicks, pings, sub; almost no melody =====
def click(bright=1.0):
    t = tt(0.02)
    s = np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 400) + 0.4 * np.sin(2 * np.pi * 9000 * t) * np.exp(-t * 900) * bright
    return s * 0.35


def ping(note, d=0.6):
    # metallic ping: sine ring-modulated by its 2.76x partial, short
    t = tt(d)
    fc = hz(note)
    s = np.sin(2 * np.pi * fc * t) * (0.7 + 0.3 * np.sin(2 * np.pi * fc * 2.0 * t))
    return s * np.minimum(1, t / 0.001) * np.exp(-t * 8) * 0.3


def subhit(note=33, d=1.0):
    t = tt(d)
    f0 = hz(note)
    s = np.sin(2 * np.pi * np.cumsum(2 * f0 + 3 * f0 * np.exp(-t * 60)) / SR) * np.exp(-t * 9)
    return s * 0.5


def rumble(note, d):
    # 16th-note sub pulses for motion
    t = tt(d)
    s = np.sin(2 * np.pi * hz(note) * t)
    gate = np.exp(-((t % STEP) / STEP) * 5)
    return s * gate * 0.35


def sweep(f0, f1, d):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 2 * 0.25


padbuf = np.zeros((N, 2))
bass = []
for t, n in zip([0.4, 0.8, 1.2, 1.6], [69, 69, 76, 81]):
    put(drums, click(), t, 1.0, pan=-0.2)
    put(drums, subhit(33, 0.25), t, 0.45)
    put(music, ping(n + 12, 0.4), t, 0.8, pan=0.2)
put(drums, click(0.6), 2.0, 0.7)
put(music, sweep(200, 1600, 0.8), 2.0, 0.8)
put(drums, subhit(33, 0.4), 2.8, 0.7)
put(drums, click(), 2.8, 1.0)
put(drums, click(0.4), 3.0, 0.5, pan=0.3)
put(drums, click(0.4), 3.2, 0.5, pan=-0.3)
put(music, sweep(80, 900, 0.4), 3.2, 1.0)

BAR = 16 * STEP
bars = [DROP + k * BAR for k in range(3)]
put(drums, subhit(33, 0.5), DROP, 0.8)
for k, bt in enumerate(bars):
    for s in range(16):
        t = bt + s * STEP
        if s in (0, 8):
            put(drums, tight_kick(), t, 0.55)
            duck(t)
        if s % 4 == 2:
            put(drums, click(0.7), t, 0.55, pan=(-0.3, 0.3)[(s // 4) % 2])
        if s == 12:
            put(drums, rim(), t, 0.6)
    for s2 in range(1, 16, 2):
        put(music, ping((81, 88, 85, 88)[(s2 // 2) % 4] + 12, 0.08), bt + s2 * STEP, 0.18, pan=(-0.4, 0.4)[(s2 // 2) % 2])
    put(padbuf, pad([69, 76, 81], BAR), bt, 0.35)  # airy fifth, an octave up
for t, n in zip([4.0, 4.4, 4.8], [76, 81, 85]):  # logo bounces: E A C#
    put(music, ping(n + 12), t, 1.0, pan=0.15)
put(music, ping(88 + 12, 1.0), 5.2, 1.0)  # lands on the i
put(drums, subhit(33, 0.4), 5.2, 0.6)
put(music, sweep(300, 2400, 0.8), 6.0, 0.5)  # white reveal
put(music, ping(93, 0.8), 6.8, 0.6)
END = DROP + 3 * BAR
put(drums, subhit(33, 0.5), END, 0.7)
put(music, ping(81, 1.2), END, 0.8)
put(music, ping(88, 1.2), END, 0.5)
bass_line = b808(bass)
music += padbuf * side[:, None]

# ---- mix: short, bright room ----
irn = int(0.8 * SR)
ir = rng.standard_normal(irn) * np.exp(-np.arange(irn) / SR * 7)
ir[: int(0.012 * SR)] = 0


def conv(x):
    n = len(x) + irn
    return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[:len(x)]


wet = np.stack([hp(conv(music[:, c]), 500) for c in (0, 1)], 1)
wet *= 0.18 * np.abs(music).max() / (np.abs(wet).max() + 1e-9)
mix = drums + music + wet + bass_line[:, None] * 0.85
mix /= np.abs(mix).max()
mix = np.tanh(mix * 1.25)
fade = int(1.2 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
mix = mix / np.abs(mix).max() * 0.95
w = wave.open(sys.argv[1], "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(SR)
w.writeframes((mix * 32767).astype("<i2").tobytes())
w.close()
print("ok")
