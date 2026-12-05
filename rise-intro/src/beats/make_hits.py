"""Fit a ~95 BPM song to RiseIntroBounceBeat run at speed = bpm/75.
usage: make_hits.py song.wav bpm drop_approx_s out.wav
Finds the kick at the drop, cuts kick/snare one-shots from the song, and adds them on
every bounce of the animation that has no hit in the song."""
import sys, wave, json
import numpy as np
SR = 44100
src, BPM, DROP_APPROX, OUTP = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
w = wave.open(src); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
mono = x.mean(1)
def filt(s, lo=None, hi=None):
    f = np.fft.rfftfreq(len(s), 1 / SR); X = np.fft.rfft(s, axis=0); g = np.ones_like(f)
    if hi: g /= 1 + (f / hi) ** 4
    if lo: g /= 1 + (lo / np.maximum(f, 1)) ** 4
    return np.fft.irfft(X * (g[:, None] if s.ndim == 2 else g), len(s), axis=0)
H = int(0.002 * SR)
def env(sig): return np.array([np.abs(sig[i:i + H]).max() for i in range(0, len(sig) - H, H)])

# 1. drop: exact grid beat where the bass comes back (grid from snare/hat fold, phase 0)
MP3_DELAY = 0.024  # decoder padding: measured median onset offset vs grid over the whole song
DROP_T = DROP_APPROX + MP3_DELAY
speed = BPM / 75; DUR = int(np.ceil(288 / speed)) / 30
F = lambda fr: fr / speed / 30
OFF = DROP_T - F(108)

# 2. one-shots: scan the 16th grid after the drop for the cleanest kick and snare
B = 60 / BPM; best_k = best_s = (-1, 0)
for i in range(64):
    t = DROP_T + i * B / 4; s = mono[int(t * SR):int((t + 0.12) * SR)]
    X = np.abs(np.fft.rfft(s * np.hanning(len(s)))); f = np.fft.rfftfreq(len(s), 1 / SR)
    lo = np.sqrt((X[f < 150] ** 2).sum()); md = np.sqrt((X[(f > 600) & (f < 8000)] ** 2).sum())
    pre = mono[int((t - 0.05) * SR):int(t * SR)]; quiet_before = 1 / (np.sqrt(np.mean(pre ** 2)) + 1e-3)
    if lo / (md + 1) * lo > best_k[0]: best_k = (lo / (md + 1) * lo, t)
    if md / (lo + 50) * md * quiet_before ** 0.3 > best_s[0]: best_s = (md / (lo + 50) * md * quiet_before ** 0.3, t)
pre = 0.004
def shape(s, fade):
    n = len(s); e = np.ones(n); k2 = int(fade * SR); e[-k2:] = np.linspace(1, 0, k2) ** 2
    e[:32] = np.linspace(0, 1, 32); return s * e[:, None]
kt, st = best_k[1], best_s[1]
kk = x[int((kt - pre) * SR):int((kt + 0.26) * SR)]
click = np.zeros(len(kk)); click[:int(0.015 * SR)] = 1
kick = shape(filt(kk, hi=220) + filt(kk, lo=2500) * click[:, None], 0.08)
snare = shape(filt(x[int((st - pre) * SR):int((st + 0.22) * SR)], lo=280), 0.1)
kick /= np.abs(kick).max(); snare /= np.abs(snare).max()

# 3. place: before the drop always; after the drop only where the song is empty
lowenv = env(filt(mono, hi=150)); hienv = env(filt(mono, lo=600))
def kick_at(t):
    h = mono[int((t - 0.005) * SR):int((t + 0.05) * SR)]
    return np.abs(filt(h, hi=120)).max()
def snare_at(t):
    h = mono[int((t - 0.005) * SR):int((t + 0.06) * SR)]; p = mono[int((t - 0.08) * SR):int((t - 0.01) * SR)]
    return np.sqrt(np.mean(filt(h, lo=1500) ** 2)) / (np.sqrt(np.mean(filt(p, lo=1500) ** 2)) + 1e-4)
def has_hit(t):
    return kick_at(t) > 0.45 or snare_at(t) > 2.0
out = x[int(OFF * SR):int(OFF * SR) + int(DUR * SR)].copy() * 0.82
def put(s, t, g):
    i = int(round((t - pre) * SR)); n = min(len(s), len(out) - i); out[i:i + n] += s[:n] * g
plan = [(12, 'k', .75), (24, 'k', .75), (36, 'k', .75), (48, 'k', .75), (48, 's', .35), (60, 's', .5),
        (84, 'k', .85), (84, 's', .75), (90, 's', .35), (96, 's', .45)]
for fr in (120, 132, 144, 156):   # note head bounces: always a kick, softer where the song already hits
    plan.append((fr, 'k', .45 if has_hit(OFF + F(fr)) else .7))
plan.append((156, 's', .4))        # lands on the i
for fr, kind, g in plan: put(kick if kind == 'k' else snare, F(fr), g)
pk = np.abs(out).max()
if pk > 0.97: out = np.tanh(out / pk * 1.15) / np.tanh(1.15) * 0.97
k2 = int(0.3 * SR); out[-k2:] *= np.linspace(1, 0, k2)[:, None]
o = wave.open(OUTP, 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes()); o.close()
print(json.dumps(dict(drop=round(DROP_T, 3), off=round(OFF, 3), speed=round(speed, 4), frames=int(np.ceil(288 / speed)),
                      kick_src=round(kt, 3), snare_src=round(st, 3),
                      added_after_drop=[p[0] for p in plan if p[0] >= 120], song_hits_after_drop=[fr for fr in (120, 132, 144, 156) if has_hit(OFF + F(fr))], detail=[(fr, round(kick_at(OFF + F(fr)), 2), round(snare_at(OFF + F(fr)), 1)) for fr in (108, 120, 132, 144, 156)])))
