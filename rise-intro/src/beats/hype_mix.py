"""RISE player hype cut (9.5s) on Sky Dive, 120 BPM (beat = 15 frames).
0-2s build: filtered song opening up, kicks on every beat, clap roll speeding into the drop,
reversed clap reverb swell. Drop at 2.0s (frame 60). Kick+clap on every 2-beat scene cut,
backbeat claps, 16th claps in the 동/구/시/전국 strobe (frames 180-210). Hard stop + final hit
at 8.0s (frame 240) with a reverb tail. Run from the scratchpad (needs lib2.py, s2/*.wav)."""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import lp, hp, compress, reverb
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
song = load('s2/skydive.wav'); snsrc = load('s2/subclair.wav')
BEAT = 0.5; DROP = 2.0; END = 8.0; TAIL = 1.5
OFF = 40.102 + 0.024 - DROP
N = int((END + TAIL) * SR)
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
B = lambda b: DROP + b * BEAT   # beat index relative to drop

# build: kicks every beat, clap roll 8ths -> 16ths, getting louder
for b in (-4, -3, -2, -1): K(B(b), 0.7)
roll = [-2, -1.5, -1, -0.75, -0.5, -0.375, -0.25, -0.125]
for j, b in enumerate(roll): C(B(b), 0.35 + 0.06 * j, 0.2)
# reversed clap-reverb swell into the drop
sw = reverb(np.pad(clap * 0.9, ((0, int(1.6 * SR)), (0, 0))), 1.6, 2.2, 0.0, 600)[::-1]
sw = sw[-int(1.5 * SR):]; sw /= np.abs(sw).max()
i0 = int(DROP * SR) - len(sw); hits[i0:i0 + len(sw)] += sw * 0.45
# drop + scene cuts every 2 beats
K(B(0), 1.0); C(B(0), 0.9, 0.8)
for b in range(2, 12, 2): K(B(b), 0.9); C(B(b), 0.8, 0.45)
for b in range(1, 12, 2): C(B(b), 0.55, 0.2)            # backbeat
for b in (8.25, 8.5, 8.75, 9.25, 9.5, 9.75): C(B(b), 0.5, 0.15)   # 동/구/시/전국 strobe
for b in (9, 10.5, 11, 11.5): K(B(b), 0.75)
# final hit
K(END, 1.0); C(END, 1.0, 1.2)

d = int(DROP * SR) - int(0.004 * SR)
pre = x[:d]; ramp = (np.arange(d) / d) ** 2.2
x[:d] = lp(pre, 700, 2) * (1 - ramp)[:, None] + lp(pre, 9000, 2) * ramp[:, None]
x[:d] *= (0.55 + 0.4 * ramp)[:, None]
y = x + hits + reverb(send, 1.3, 2.8, 0.015, 400) * 0.3
y = compress(y / np.abs(y).max(), -12, 2, 0.01, 0.12)
y = compress(y, -2, 10, 0.0005, 0.05)
y = y / np.abs(y).max() * 0.97
k = int(0.4 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); o.close()
print('ok', round(len(y) / SR, 3), 'frames', int(np.ceil(len(y) / SR * 30)))
