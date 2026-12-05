# Cut a Sky Dive section and precompute per-frame spectrum + loudness for RisePlayer.
import json, subprocess, sys, numpy as np, wave
SRC = sys.argv[1]            # skydive.wav (44.1k stereo)
OUT_WAV = sys.argv[2]
OUT_JSON = sys.argv[3]
START = float(sys.argv[4]) if len(sys.argv) > 4 else 34.102 + 0.024
DUR = float(sys.argv[5]) if len(sys.argv) > 5 else 18.0
FPS, SR = 30, 44100
ANALYZE_ONLY = len(sys.argv) > 6  # input is already the final mix: keep it untouched
BANDS = 28

w = wave.open(SRC); n = w.getnframes(); ch = w.getnchannels()
x = np.frombuffer(w.readframes(n), np.int16).astype(np.float32).reshape(-1, ch) / 32768
seg = x[int(START*SR):int((START+DUR)*SR)].copy()
L = len(seg); t = np.arange(L)/SR
env = np.clip(t/0.05, 0, 1) * np.clip((DUR - t)/1.6, 0, 1)
seg *= env[:, None]
if ANALYZE_ONLY: seg = x[int(START*SR):int((START+DUR)*SR)].copy()
else:
  wo = wave.open(OUT_WAV, 'wb');   wo.setnchannels(2); wo.setsampwidth(2); wo.setframerate(SR)
  wo.writeframes((np.clip(seg, -1, 1)*32767).astype(np.int16).tobytes()); wo.close()

mono = seg.mean(1); N = 4096; win = np.hanning(N)
edges = np.geomspace(45, 14000, BANDS+1); freqs = np.fft.rfftfreq(N, 1/SR)
frames = int(DUR*FPS); spec = np.zeros((frames, BANDS)); rms = np.zeros(frames)
for f in range(frames):
    c = int((f+0.5)/FPS*SR); a = max(0, c-N//2); b = a+N
    s = mono[a:b]; s = np.pad(s, (0, N-len(s)))
    m = np.abs(np.fft.rfft(s*win))
    for k in range(BANDS):
        sel = (freqs >= edges[k]) & (freqs < edges[k+1])
        spec[f, k] = m[sel].mean() if sel.any() else 0
    h = mono[max(0,c-735):c+735]; rms[f] = np.sqrt((h**2).mean()) if len(h) else 0
db = 20*np.log10(spec+1e-6)
ctr = np.sqrt(edges[:-1]*edges[1:])
db += 4.5*np.log2(ctr/ctr[0])              # pink tilt so highs show
db -= np.percentile(db, 99.5)              # global normalize keeps dynamics
v = np.clip((db + 34)/34, 0, 1) ** 1.6
out = np.zeros_like(v)                     # fast attack, slow release
for f in range(frames):
    prev = out[f-1] if f else 0
    out[f] = np.where(v[f] > prev, v[f], prev*0.82 + v[f]*0.18)
r = rms/np.percentile(rms, 99); r = np.clip(r, 0, 1)
json.dump({"fps": FPS, "bands": np.round(out, 3).tolist(), "rms": np.round(r, 3).tolist()}, open(OUT_JSON, 'w'))
print(frames, out.mean(), r.mean())
