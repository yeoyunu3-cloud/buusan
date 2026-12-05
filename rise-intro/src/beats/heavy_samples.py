"""Heavy beat built only from one-shots cut out of the three user-supplied songs.
Timing: RiseIntroBounceBeat at speed 95/75 (228 frames); an 8th note = one bounce (0.3158s)."""
import sys, wave
import numpy as np
sys.path.insert(0, '.')
from lib2 import reverb, compress, master, lp, hp, peak
SR = 44100
def load(p):
    w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2) / 32767
pump, sub, magic = load('hh/song_st.wav'), load('s2/subclair.wav'), load('s2/magic-moments.wav')
PRE = 0.004
def cut(x, t, d, fade=0.06):
    i = int((t - PRE) * SR); s = x[i:i + int((d + PRE) * SR)].copy(); k = int(fade * SR)
    s[:32] *= np.linspace(0, 1, 32)[:, None]; s[-k:] *= (np.linspace(1, 0, k) ** 2)[:, None]; return s
def norm(s): return s / np.abs(s).max()

# ---- one-shots ----
k_low = lp(cut(sub, 63.655, 0.32), 180)                     # sub_clair kick: weight
k_top = cut(pump, 41.422, 0.32)                             # pumpupthemind kick: punch
k_top = hp(k_top, 120) * np.r_[np.ones(int(0.03 * SR)), np.exp(-np.arange(len(k_top) - int(0.03 * SR)) / SR * 40)][:, None]
KICK = norm(np.tanh(norm(k_low) * 1.6 + norm(k_top) * 0.6))
SNARE = norm(hp(norm(cut(pump, 42.369, 0.25)) + 0.7 * norm(cut(magic, 81.247, 0.25)) + 0.5 * norm(cut(sub, 64.287, 0.25)), 250))
B808 = lp(cut(sub, 63.182, 0.62, 0.12), 260)               # A1 boom
B808 = norm(np.tanh(norm(B808) * 2.4))                       # drive -> harmonics you hear on small speakers
B808_SHORT = B808[:int(0.3 * SR)].copy(); B808_SHORT[-2000:] *= np.linspace(1, 0, 2000)[:, None]

DUR = 228 / 30; N = int(DUR * SR)
drums = np.zeros((N, 2)); bass = np.zeros((N, 2)); verb_send = np.zeros((N, 2))
def put(buf, s, t, g=1.0):
    i = int(round((t - PRE) * SR)); n = min(len(s), N - i)
    if n > 0: buf[i:i + n] += s[:n] * g
def put808(s, t, g=1.0):
    i = int(round((t - PRE) * SR)); c = min(400, N - i)
    bass[i:i + c] *= np.linspace(1, 0, c)[:, None]; bass[i + c:] = 0      # mono: new note cuts old
    n = min(len(s), N - i); bass[i:i + n] += s[:n] * g
SP = 95 / 75
F = lambda fr: fr / SP / 30
E = 60 / 95 / 2                                   # 8th = one bounce
DROP = F(108)

# ---- intro: every landing is kick + 808 ----
for k, fr in enumerate((12, 24, 36, 48)):
    put(drums, KICK, F(fr), 0.8 + 0.05 * k); put808(B808_SHORT, F(fr), 0.6 + 0.08 * k)
put(drums, SNARE, F(48), 0.5); put(verb_send, SNARE, F(48), 0.5)
put(drums, SNARE, F(60), 0.7); put(verb_send, SNARE, F(60), 0.7)
for j in range(1, 4):                              # 16th snare roll up to the centre landing
    put(drums, SNARE, F(60) + j * E / 2 * 1.333, 0.25 + 0.15 * j)
put(drums, KICK, F(84), 1.0); put(drums, SNARE, F(84), 1.0); put(verb_send, SNARE, F(84), 1.0); put808(B808, F(84), 0.9)
put(drums, KICK, F(90), 0.55); put(drums, SNARE, F(90), 0.35)
put(drums, KICK, F(96), 0.65); put(drums, SNARE, F(96), 0.45)

# ---- drop: 8th-note groove, K K S K | K . S K ----
PAT = {0: 'K8', 1: 'K', 2: 'S', 3: 'K', 4: 'K8S', 6: 'S', 7: 'K'}
n = 0
while DROP + n * E < DUR - 0.05:
    t = DROP + n * E; step = PAT.get(n % 8, '')
    end = n >= 12
    if n == 12: step = 'K8S'                        # final hit (the circle settles into the logo)
    elif end: step = 'K8' if n % 2 == 0 else ''
    if 'K' in step: put(drums, KICK, t, 1.0)
    if 'S' in step: put(drums, SNARE, t, 1.0); put(verb_send, SNARE, t, 0.8)
    if '8' in step: put808(B808, t, 1.0)
    elif 'K' in step and not end: put808(B808_SHORT, t, 0.7)
    n += 1
put(verb_send, KICK, DROP, 1.0); put(verb_send, KICK, F(156), 0.8)   # room boom on the drop and the i

room = reverb(verb_send, 1.8, 2.6, 0.02, 200)
mix = drums + bass * 1.1 + room * 0.35
mix = peak(mix, 60, 2.5, 0.8)
mix = compress(mix, -16, 4, 0.006, 0.12)
write_master = master(mix, 1.45, gaps=((DROP - 0.06, DROP - 0.004),), fade_s=0.15)
o = wave.open(sys.argv[1], 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.clip(write_master, -1, 1) * 32767).astype('<i2').tobytes()); o.close(); print('ok')
