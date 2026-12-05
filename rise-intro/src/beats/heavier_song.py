"""1112-2 (sub_clair + bounce hits) made heavier: muffled intro -> full drop, low end boosted and
saturated after the drop, the song's own 808 boom layered on the drop and the i-landing."""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import lp, hp, peak, compress, reverb
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
x = load('s2/subclair_hits.wav'); sub = load('s2/subclair.wav')
N = len(x); SP = 95 / 75; F = lambda fr: fr / SP / 30; DROP = F(108)
d = int(DROP * SR) - int(0.004 * SR)

# intro: darker (lowpass 2.5k, a touch quieter) so the drop opens up
intro = lp(x[:d], 2500, 2) * 0.85
# after drop: +5dB at 55Hz, and a saturated copy of the sub band for audible harmonics
body = x[d:]
lowband = lp(body, 140)
sat = hp(np.tanh(lowband * 3.0) * 0.18, 90)          # harmonics of the bass (2nd/3rd) in 100-400Hz
body = peak(peak(body, 55, 3, 0.8) + sat, 2500, 2, 0.6)  # keep snare/hat bite
y = np.concatenate([intro, body]); k = int(0.012 * SR)
y[d - k:d + k] = np.linspace(1, 0, 2 * k)[:, None] * np.concatenate([intro, x[d:]])[d - k:d + k] + \
                 np.linspace(0, 1, 2 * k)[:, None] * y[d - k:d + k]

# the song's own 808 boom (63.182s, A1) on the drop and the i-landing, with a room tail
i0 = int((63.182 - 0.004) * SR); boom = lp(sub[i0:i0 + int(0.9 * SR)].copy(), 220)
boom[-int(0.2 * SR):] *= np.linspace(1, 0, int(0.2 * SR))[:, None] ** 2
boom = np.tanh(boom / np.abs(boom).max() * 2.0)
send = np.zeros_like(y)
for t, g in ((DROP, 0.55), (F(156), 0.45)):
    i = int((t - 0.004) * SR); n = min(len(boom), N - i); y[i:i + n] += boom[:n] * g; send[i:i + n] += boom[:n] * g
y += reverb(send, 1.6, 2.5, 0.02, 120) * 0.12

# glue + limit
y = compress(y / np.abs(y).max(), -12, 2, 0.015, 0.15)
y = compress(y, -2, 10, 0.0005, 0.05)          # peak catch only, keeps punch
y = y / np.abs(y).max() * 0.97
k = int(0.15 * SR); y[-k:] *= np.linspace(1, 0, k)[:, None]
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); o.close(); print('ok')
