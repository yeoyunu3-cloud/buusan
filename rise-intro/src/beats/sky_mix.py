"""Service intro on Liquify - Sky Dive (120 BPM), YouTube-ad style: kicks + claps on every bounce,
claps on the backbeat after the drop, kick+clap on every scene cut, hard stop on the last hit.
Animation runs at 120/75 = 1.6x so one bounce = one 8th note; the song's drop (40.102s) lands on frame 108."""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import lp, hp, compress, reverb
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
song = load('s2/skydive.wav'); snsrc = load('s2/subclair.wav')
SP = 120 / 75; F = lambda fr: fr / SP / 30; DROP = F(108)
BEAT = 0.5
S1, S2, S3, S4 = (DROP + k * BEAT for k in (8, 12, 16, 20)); END = DROP + 24 * BEAT
TAIL = 1.3
DROP_SONG = 40.102; OFF = DROP_SONG - DROP
N = int((END + TAIL) * SR)
x = song[int(OFF * SR):int(OFF * SR) + N].copy() * 0.8
c = int(END * SR); k = int(0.02 * SR); x[c - k:c] *= np.linspace(1, 0, k)[:, None]; x[c:] = 0

def cut(src, t, dur):
    s = src[int((t - 0.004) * SR):int((t + dur) * SR)].copy()
    e = np.ones(len(s)); f = int(0.06 * SR); e[-f:] = np.linspace(1, 0, f) ** 2; e[:32] = np.linspace(0, 1, 32)
    return s * e[:, None]
# kick: the song's own (four on the floor, 45.102s)
kick = lp(cut(song, 45.102, 0.24), 4000); kick /= np.abs(kick).max()
# clap: real snare (sub_clair 64.287s), high-passed and gated into three quick bursts + a short tail
sn = hp(cut(snsrc, 64.287, 0.25), 900)
t = np.arange(len(sn)) / SR
env = sum(np.where(t >= o, np.exp(-(t - o) * 180), 0) for o in (0, 0.009, 0.018)) * 0.8 + \
      np.where(t >= 0.026, np.exp(-(t - 0.026) * 22), 0)
clap = sn * np.minimum(env, 1)[:, None]; clap /= np.abs(clap).max()

hits = np.zeros_like(x); send = np.zeros_like(x)
def put(s, at, g, wet=0.0):
    i = int(round((at - 0.004) * SR))
    if i >= N: return
    n = min(len(s), N - i); hits[i:i + n] += s[:n] * g; send[i:i + n] += s[:n] * g * wet
K = lambda at, g: put(kick, at, g)
C = lambda at, g, wet=0.35: put(clap, at, g, wet)

# bounce intro (before the drop the song is a build, so every landing gets a hit)
for fr in (12, 24, 36): K(F(fr), 0.75)
K(F(48), 0.75); C(F(48), 0.5)
C(F(60), 0.6)
K(F(84), 0.85); C(F(84), 0.8)
C(F(90), 0.4); C(F(96), 0.5)
K(DROP, 0.6); C(DROP, 0.7, 0.6)
# logo: the note head bounces (8ths) get a kick, the landing on the i a clap
for fr in (120, 132, 144): K(F(fr), 0.45)
K(F(156), 0.6); C(F(156), 0.75, 0.5)
# backbeat claps after the drop, until the hard stop
b = DROP + BEAT
while b < END - 0.01:
    C(b, 0.55, 0.25); b += 2 * BEAT
# scene cuts
for s in (S1, S2, S3, S4): K(s, 0.8); C(s, 0.75, 0.5)
for j in (1, 2, 3): C(S2 + j * BEAT, 0.45)            # 02: dot hop on each beat
for j in (1, 2, 3): K(S3 + j * BEAT, 0.55 + 0.1 * j)  # 03: 동 > 구 > 시 > 전국
C(S3 + 3 * BEAT, 0.8, 0.5)
# final hit
K(END, 1.0); C(END, 1.0, 1.0)

d = int(DROP * SR) - int(0.004 * SR)
x[:d] = lp(x[:d], 3000, 2) * 0.85   # build stays darker so the drop opens up
k = int(0.01 * SR); x[d - k:d] *= 1
y = x + hits + reverb(send, 1.2, 3.0, 0.015, 400) * 0.25
y = compress(y / np.abs(y).max(), -12, 2, 0.01, 0.12)
y = compress(y, -2, 10, 0.0005, 0.05)
y = y / np.abs(y).max() * 0.97
k = int(0.3 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); o.close()
print('ok', round(len(y) / SR, 3), 'frames', [round(v * 30, 2) for v in (DROP, S1, S2, S3, S4, END)], 'total', int(np.ceil(len(y) / SR * 30)))
