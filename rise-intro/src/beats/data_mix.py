"""Audio for DataSlideMotion (deck slide 02 motion, 13s @30fps, 120 BPM grid = 15 frames/beat).
Sky Dive with its drop placed on the x13 slam (4.0s, frame 120). Before the drop: filtered song
opening up, a kick+clap on the counter landing (1.0s), soft kick when the chart starts (2.0s),
clap roll + reversed clap-reverb swell while the 2024 bar shoots up (3.0-4.0s).
After the drop: kick+clap on each camera move (4.5s/5.0s, 7.0s/7.5s), reversed swell into the
pull-back landing, hard stop + final hit at 10.0s (frame 300) with a reverb tail, then silence over
the static slide. Run from src/beats with the scratchpad s2/ folder: python3 data_mix.py out.wav S2DIR"""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import lp, hp, compress, reverb
SR = 44100
S2 = sys.argv[2]
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
song = load(S2 + '/skydive.wav'); snsrc = load(S2 + '/subclair.wav')
BEAT = 0.5; DROP = 4.0; END = 10.0; TOTAL = 13.0
OFF = 40.102 + 0.024 - DROP
N = int(TOTAL * SR)
x = song[int(OFF * SR):int(OFF * SR) + N].copy() * 0.8
c = int(END * SR); k = int(0.015 * SR); x[c - k:c] *= np.linspace(1, 0, k)[:, None]; x[c:] = 0

def cut(src, t, dur):
    s = src[int((t - 0.004) * SR):int((t + dur) * SR)].copy()
    e = np.ones(len(s)); f = int(0.06 * SR); e[-f:] = np.linspace(1, 0, f) ** 2; e[:32] = np.linspace(0, 1, 32)
    return s * e[:, None]
kick = lp(cut(song, 45.102, 0.24), 4000); kick /= np.abs(kick).max()
sn = hp(cut(snsrc, 64.287, 0.25), 900)
t = np.arange(len(sn)) / SR
env = sum(np.where(t >= o, np.exp(-(t - o) * 180), 0) for o in (0, 0.009, 0.018)) * 0.8 + \
      np.where(t >= 0.026, np.exp(-(t - 0.026) * 22), 0)
clap = sn * np.minimum(env, 1)[:, None]; clap /= np.abs(clap).max()

hits = np.zeros_like(x); send = np.zeros_like(x)
def put(s, at, g, wet=0.0):
    i = int(round((at - 0.004) * SR))
    if i >= N or i < 0: return
    n = min(len(s), N - i); hits[i:i + n] += s[:n] * g; send[i:i + n] += s[:n] * g * wet
K = lambda at, g: put(kick, at, g)
C = lambda at, g, wet=0.3: put(clap, at, g, wet)
def swell(end, dur, g):
    sw = reverb(np.pad(clap * 0.9, ((0, int((dur + 0.6) * SR)), (0, 0))), dur + 0.6, 2.2, 0.0, 600)[::-1]
    sw = sw[-int(dur * SR):]; sw /= np.abs(sw).max()
    i0 = int(end * SR) - len(sw); hits[i0:i0 + len(sw)] += sw * g

K(1.0, 0.8); C(1.0, 0.7, 0.6)            # counter lands
K(2.0, 0.55)                              # chart starts
for b in (2.5, 3.0, 3.5): K(b, 0.6)
roll = [3.0, 3.25, 3.5, 3.625, 3.75, 3.875]
for j, b in enumerate(roll): C(b, 0.3 + 0.07 * j, 0.2)
swell(DROP, 1.0, 0.45)
K(DROP, 1.0); C(DROP, 1.0, 1.0)           # x13 slam / drop
C(4.5, 0.55, 0.4); K(5.0, 0.8); C(5.0, 0.6, 0.3)   # pan to 61%
C(7.0, 0.55, 0.4); K(7.5, 0.8); C(7.5, 0.6, 0.3)   # pan to 66%
swell(END, 1.2, 0.5)
K(END, 1.0); C(END, 1.0, 1.4)             # pull-back lands on the full slide

d = int(DROP * SR) - int(0.004 * SR)
pre = x[:d]; rp = (np.arange(d) / d) ** 2.0
x[:d] = lp(pre, 500, 2) * (1 - rp)[:, None] + lp(pre, 9000, 2) * rp[:, None]
x[:d] *= (0.45 + 0.45 * rp)[:, None]
y = x + hits + reverb(send, 1.6, 2.8, 0.015, 400) * 0.3
y = compress(y / np.abs(y).max(), -12, 2, 0.01, 0.12)
y = compress(y, -2, 10, 0.0005, 0.05)
y = y / np.abs(y).max() * 0.97
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); o.close()
print('ok', round(len(y) / SR, 3))
