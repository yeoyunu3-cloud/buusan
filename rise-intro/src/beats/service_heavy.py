"""Service-explainer intro audio: 1112-4 (sub_clair + bounce hits, heavier) extended by 4 bars for
the explainer scenes, with hits on the scene beats and a hard stop on a final 808 boom."""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import lp, hp, peak, compress, reverb
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
x = load('s2/svc_hits.wav'); sub = load('s2/subclair.wav')
SP = 95 / 75; F = lambda fr: fr / SP / 30; DROP = F(108)
BEAT = 60 / 95; BAR = 4 * BEAT
# short cut: scenes 01/02 are 2 beats each, 03 and the end card 4 beats
S1, S2, S3, S4 = (DROP + k * BEAT for k in (6, 8, 10, 14)); END = DROP + 18 * BEAT
TAIL = 1.3
N = int((END + TAIL) * SR); x = x[:N]
# hard stop: the song cuts out on END, only the final hit rings
c = int(END * SR); k = int(0.02 * SR)
x[c - k:c] *= np.linspace(1, 0, k)[:, None]; x[c:] = 0

def oneshot(t, dur, lo=None, hi=None):
    s = sub[int((t - 0.004) * SR):int((t + dur) * SR)].copy()
    if hi: s = lp(s, hi)
    if lo: s = hp(s, lo)
    e = np.ones(len(s)); f = int(0.08 * SR); e[-f:] = np.linspace(1, 0, f) ** 2
    s *= e[:, None]; return s / np.abs(s).max()
kick = oneshot(63.655, 0.26, hi=220)
clk = oneshot(63.655, 0.26, lo=2500); clk[int(0.019 * SR):] = 0
kick = kick + clk * 0.3
kick /= np.abs(kick).max()
snare = oneshot(64.287, 0.22, lo=280)
def put(buf, s, t, g):
    i = int(round((t - 0.004) * SR)); n = min(len(s), len(buf) - i); buf[i:i + n] += s[:n] * g
# ranking widens 동 -> 구 -> 시 -> 전국, one per beat
for j in range(4): put(x, kick, S3 + j * BEAT, 0.45 + 0.08 * j)
put(x, snare, S3 + 3 * BEAT, 0.35)
put(x, snare, S2, 0.4)   # scene 02 cut
put(x, kick, S4, 0.7)    # end card slams in
# final hit
put(x, kick, END, 0.9); put(x, snare, END, 0.6)

d = int(DROP * SR) - int(0.004 * SR)
intro = lp(x[:d], 2500, 2) * 0.85
body = x[d:]
sat = hp(np.tanh(lp(body, 140) * 3.0) * 0.18, 90)
body = peak(peak(body, 55, 3, 0.8) + sat, 2500, 2, 0.6)
y = np.concatenate([intro, body]); k = int(0.012 * SR)
y[d - k:d + k] = np.linspace(1, 0, 2 * k)[:, None] * np.concatenate([intro, x[d:]])[d - k:d + k] + \
                 np.linspace(0, 1, 2 * k)[:, None] * y[d - k:d + k]

i0 = int((63.182 - 0.004) * SR); boom = lp(sub[i0:i0 + int(1.4 * SR)].copy(), 220)
boom[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))[:, None] ** 2
boom = np.tanh(boom / np.abs(boom).max() * 2.0)
send = np.zeros_like(y)
for t, g in ((DROP, 0.55), (F(156), 0.45), (S1, 0.3), (S3, 0.3), (S4, 0.4), (END, 0.7)):
    put(y, boom, t, g); put(send, boom, t, g)
put(send, snare, END, 0.5)
y += reverb(send, 1.6, 2.5, 0.02, 120) * 0.14

y = compress(y / np.abs(y).max(), -12, 2, 0.015, 0.15)
y = compress(y, -2, 10, 0.0005, 0.05)
y = y / np.abs(y).max() * 0.97
k = int(0.3 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); o.close()
print('ok', round(len(y) / SR, 3), 'S1..END frames', [round(t * 30, 2) for t in (S1, S2, S3, S4, END)])
