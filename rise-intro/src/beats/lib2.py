"""Shared synth + mix helpers (150 BPM grid, 9.6s)."""
import wave
import numpy as np

SR = 44100; DUR = 9.6; N = int(SR * DUR)
STEP = 0.1; BAR = 1.6; DROP = 3.6; END = 8.4
rng = np.random.default_rng(11)

def tt(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def buf(st=True): return np.zeros((N, 2)) if st else np.zeros(N)

def put(b, sig, t, gain=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= N: return
    s = sig[: N - i] * gain
    if b.ndim == 1: b[i:i + len(s)] += s if s.ndim == 1 else s.mean(1); return
    if s.ndim == 2: b[i:i + len(s)] += s; return
    b[i:i + len(s), 0] += s * np.sqrt(0.5 * (1 - pan)); b[i:i + len(s), 1] += s * np.sqrt(0.5 * (1 + pan))

def _f(x): return np.fft.rfftfreq(len(x), 1 / SR)
def lp(x, fc, o=4):
    if x.ndim == 2: return np.stack([lp(x[:, c], fc, o) for c in (0, 1)], 1)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (_f(x) / fc) ** o), len(x))
def hp(x, fc, o=4):
    if x.ndim == 2: return np.stack([hp(x[:, c], fc, o) for c in (0, 1)], 1)
    return np.fft.irfft(np.fft.rfft(x) / (1 + (fc / np.maximum(_f(x), 1)) ** o), len(x))
def bp(x, lo, hi): return hp(lp(x, hi), lo)
def peak(x, fc, gain_db, q=1.0):
    if x.ndim == 2: return np.stack([peak(x[:, c], fc, gain_db, q) for c in (0, 1)], 1)
    f = _f(x); g = 10 ** (gain_db / 20)
    bell = np.exp(-0.5 * (np.log2(np.maximum(f, 1) / fc) * 2 * q) ** 2)
    return np.fft.irfft(np.fft.rfft(x) * (1 + (g - 1) * bell), len(x))
def noise(d): return rng.standard_normal(int(d * SR))

def reverb(x, size=1.2, decay=4.0, pre=0.02, hpf=300):
    irn = int(size * SR); out = []
    for c in (0, 1):
        ir = rng.standard_normal(irn) * np.exp(-np.arange(irn) / SR * decay)
        ir[: int(pre * SR)] = 0; ir = lp(ir, 6000)
        n = len(x) + irn
        out.append(np.fft.irfft(np.fft.rfft(x[:, c], n) * np.fft.rfft(ir, n), n)[:len(x)])
    w = hp(np.stack(out, 1), hpf)
    return w / (np.abs(w).max() + 1e-9)

def env_follow(x, att=0.003, rel=0.12, blk=64):
    m = np.abs(x).max(1) if x.ndim == 2 else np.abs(x)
    nb = len(m) // blk; e = m[: nb * blk].reshape(nb, blk).max(1)
    a = np.exp(-blk / SR / att); r = np.exp(-blk / SR / rel); out = np.zeros(nb); v = 0.0
    for i in range(nb):
        c = a if e[i] > v else r; v = c * v + (1 - c) * e[i]; out[i] = v
    return np.interp(np.arange(len(m)), np.arange(nb) * blk, out)

def compress(x, thr_db=-18, ratio=4, att=0.004, rel=0.12, makeup=True):
    e = env_follow(x, att, rel) + 1e-9
    lvl = 20 * np.log10(e); over = np.maximum(lvl - thr_db, 0)
    g = 10 ** (-over * (1 - 1 / ratio) / 20)
    y = x * (g[:, None] if x.ndim == 2 else g)
    return y / np.abs(y).max() * np.abs(x).max() if makeup else y

def master(mix, drive=1.6, gaps=((3.52, 3.6),), fade_s=0.9):
    mix = hp(mix, 28)
    for a, b in gaps:  # hard silence right before a hit
        i, j = int(a * SR), int(b * SR); k = int(0.01 * SR)
        mix[i - k:i] *= np.linspace(1, 0, k)[:, None]; mix[i:j] = 0
    mix /= np.abs(mix).max()
    glue = compress(mix, -12, 2.5, 0.015, 0.15)  # slow attack keeps transients
    mix = 0.8 * glue + 0.2 * compress(mix, -28, 8, 0.002, 0.08)
    mix = np.tanh(mix / np.abs(mix).max() * drive) / np.tanh(drive)
    mix = compress(mix, -3, 20, 0.0005, 0.05)  # limiter
    fade = int(fade_s * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
    return mix / np.abs(mix).max() * 0.97

def write(path, mix):
    w = wave.open(path, "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()); w.close()

class Side:
    def __init__(self): self.g = np.ones(N)
    def duck(self, t, depth=0.8, rate=9):
        i = int(round(t * SR)); n = min(int(0.4 * SR), N - i)
        self.g[i:i + n] = np.minimum(self.g[i:i + n], 1 - depth * np.exp(-np.arange(n) / SR * rate))

def blsaw(f, t, ph=0.0, maxh=60):
    """band-limited saw (no aliasing fizz). f may be scalar or array (glide)."""
    phase = 2 * np.pi * (np.cumsum(np.broadcast_to(f, t.shape)) / SR + ph)
    f0 = float(np.max(f)); K = int(min(maxh, 15000 / f0))
    return (2 / np.pi) * sum(((-1) ** (k + 1)) * np.sin(k * phase) / k for k in range(1, K + 1))

def sawchord(notes, d, cutoff, det=(-0.007, 0, 0.007), attack=0.004, decay=None, rel=0.05):
    t = tt(d); L = np.zeros(len(t)); R = np.zeros(len(t))
    for n in notes:
        for k, dt in enumerate(det):
            v = blsaw(hz(n) * (1 + dt), t, rng.random(), 40)
            L += v * (1.0 if k != 2 else 0.5); R += v * (1.0 if k != 0 else 0.5)
    env = np.minimum(1, t / attack) * np.minimum(1, np.maximum(d - t, 0) / rel)
    if decay: env *= np.exp(-t * decay)
    s = np.stack([L, R], 1) / (len(notes) * len(det)) * env[:, None]
    return lp(s, cutoff, 2)
