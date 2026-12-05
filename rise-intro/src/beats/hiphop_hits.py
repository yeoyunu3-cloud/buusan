"""Song section (38.567s on) + one-shots cut from the same song on every bounce that lacks a hit."""
import sys, wave
import numpy as np
SR = 44100
w = wave.open(sys.argv[1]); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
OFF = 1157 / 30          # same trim as the composition (song kick 41.422s -> DROP)
DUR = 228 / 30
def seg(t, d): return x[int(t * SR):int((t + d) * SR)].copy()
def filt(s, lo=None, hi=None):
    f = np.fft.rfftfreq(len(s), 1 / SR); X = np.fft.rfft(s, axis=0)
    g = np.ones_like(f)
    if hi: g /= 1 + (f / hi) ** 4
    if lo: g /= 1 + (lo / np.maximum(f, 1)) ** 4
    return np.fft.irfft(X * g[:, None], len(s), axis=0)
def shape(s, fade):
    n = len(s); e = np.ones(n); k = int(fade * SR); e[-k:] = np.linspace(1, 0, k) ** 2
    e[:32] = np.linspace(0, 1, 32); return s * e[:, None]
pre = 0.004   # start a hair before the hit so the transient is intact
kick = seg(41.422 - pre, 0.26)
kick = shape(filt(kick, hi=220) + filt(kick, lo=2500) * np.r_[np.ones(int(0.015 * SR)), np.zeros(len(kick) - int(0.015 * SR))][:, None], 0.08)
snare = shape(filt(seg(42.369 - pre, 0.22), lo=280), 0.1)
kick /= np.abs(kick).max(); snare /= np.abs(snare).max()

out = seg(OFF, DUR) * 0.82
def put(s, t, g):
    i = int(round((t - pre) * SR)); n = min(len(s), len(out) - i); out[i:i + n] += s[:n] * g
F = lambda f: f / (95 / 75) / 30          # animation frame -> video seconds
for f in (12, 24, 36, 48): put(kick, F(f), 0.75)            # word landings
put(snare, F(48), 0.35)
put(snare, F(60), 0.5)                                       # small bounce on ENERGY
put(kick, F(84), 0.85); put(snare, F(84), 0.75)              # centre landing
put(snare, F(90), 0.35); put(snare, F(96), 0.45)             # tiny bounces
put(kick, F(120), 0.7)                                       # note head hits the R (song has no hit here)
pk = np.abs(out).max()
out = np.tanh(out / pk * 1.15) / np.tanh(1.15) * 0.97 if pk > 0.97 else out
k = int(0.3 * SR); out[-k:] *= np.linspace(1, 0, k)[:, None]
o = wave.open(sys.argv[2], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()); o.close(); print('ok peak', round(pk, 2))
