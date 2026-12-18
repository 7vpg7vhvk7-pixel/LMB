"""Музыка, эффекты и финальный микс для ролика про кариес.
Читает voice/timeline.json и voice/voice.wav, пишет stereo wav.
Использование: python3 make_audio.py <папка dental-video> <выход.wav>"""
import json, re, sys, wave
import numpy as np

ROOT, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(f'{ROOT}/voice/timeline.json', encoding='utf-8'))
SC = TL['scenes']; DUR = TL['total']; SR = 44100; N = int(SR * DUR)
rng = np.random.default_rng(11); BEAT = 0.6
L = np.zeros(N); R = np.zeros(N); ML = np.zeros(N); MR = np.zeros(N); MUS = (ML, MR)
S = lambda i, off=0.0: SC[i][0] + off

def WT(i, pre, fb=0.0):
    for s in TL['subs']:
        if s['scene'] != i: continue
        for w in s.get('words', []):
            if re.sub(r'[^а-я]', '', w['w'].lower().replace('ё', 'е')).startswith(pre): return w['s']
    return S(i, fb)

def add(sig, t0, gain=1.0, pan=0.0, bus=None):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    s = sig[: N - i] * gain; b = bus or (L, R)
    b[0][i:i + len(s)] += s * (1 - max(0, pan)); b[1][i:i + len(s)] += s * (1 + min(0, pan))
def tt(d): return np.arange(int(d * SR)) / SR
def env(d, a=0.005, r=None):
    t = tt(d); e = np.minimum(1, t / max(a, 1e-4)); return e * (np.exp(-t / r) if r else 1)
def lowpass(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); k = int(SR * 5 / cut) + 1
    return np.convolve(x, (1 - a) * a ** np.arange(k))[: len(x)]
def highpass(x, cut): return x - lowpass(x, cut)
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def note(n): return 440 * 2 ** ((n - 69) / 12)
def saw(f, d, det=0.0):
    t = tt(d); o = np.zeros_like(t)
    for h in range(1, 10): o += np.sin(2 * np.pi * f * (1 + det) * h * t + h) / h
    return o

# ===== музыка: светлая (ре мажор), в сценах боли — тревожная =====
CH = {'D': [62, 66, 69, 74], 'A': [61, 64, 69, 73], 'Bm': [59, 62, 66, 71], 'G': [55, 59, 62, 67],
      'X1': [58, 61, 64, 70], 'X2': [57, 60, 63, 69]}
root = {'D': 38, 'A': 45, 'Bm': 47, 'G': 43, 'X1': 46, 'X2': 45}
pain = (S(4), SC[5][1]); build = S(3); final_t = WT(7, 'помни')
def chord_at(t):
    if pain[0] <= t < pain[1]: return ['X1', 'X2'][int((t - pain[0]) // 2.4) % 2]
    if t >= final_t: return ['D', 'G', 'A', 'D'][int((t - final_t) // 2.4) % 4]
    return ['D', 'A', 'Bm', 'G'][int(t // 4.8) % 4]
t = 0.0
while t < DUR - 0.2:
    c = chord_at(t); d = min(3.6, DUR - t)
    e = np.minimum(1, tt(d) / 0.5) * np.minimum(1, (d - tt(d)) / 0.9); cut = 1000 if t < build else 1600
    for n in CH[c]:
        i = int(t * SR); sl = lowpass(saw(note(n), d, -0.003), cut) * e; sr_ = lowpass(saw(note(n), d, 0.003), cut) * e
        m = min(len(sl), N - i); ML[i:i + m] += sl[:m] * 0.026; MR[i:i + m] += sr_[:m] * 0.026
    t += 2.4

def kick():
    d = 0.45; t = tt(d); f = 45 + 110 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
def hat(): return highpass(noise(0.05), 7000) * env(0.05, 0.001, 0.012)
def bassnote(f, d=0.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5) * np.minimum(1, t / 0.01)
b = 0
while b * BEAT < DUR - 2.5:
    tb = b * BEAT
    if tb >= S(1):
        add(bassnote(note(root[chord_at(tb)])), tb, 0.16, bus=MUS)
        if tb >= build or b % 2 == 0: add(kick(), tb, 0.32 if tb >= build else 0.22, bus=MUS)
    if tb >= S(2): add(hat(), tb + BEAT / 2, 0.055, 0.3, bus=MUS); add(hat(), tb, 0.03, -0.3, bus=MUS)
    b += 1
for k in range(int(S(1) / (BEAT * 2))): add(lowpass(kick(), 300), k * BEAT * 2, 0.14, bus=MUS)
# сердцебиение в сценах боли
hb = pain[0] + 0.2
while hb < pain[1] - 0.4:
    add(lowpass(kick(), 200), hb, 0.3, bus=MUS); add(lowpass(kick(), 200), hb + 0.18, 0.2, bus=MUS); hb += 0.75
d = pain[1] - pain[0]; t = tt(d)
al = np.sin(2 * np.pi * 220 * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 2 * t))) * np.minimum(1, t / .3) * np.minimum(1, (d - t) / .5)
add(lowpass(al, 1100), pain[0], 0.022, bus=MUS)

# ===== эффекты =====
def tick(): return highpass(noise(0.02), 3000) * env(0.02, 0.0005, 0.004)
for s in range(0, int(DUR)): add(tick(), s, 0.08, 0.5)
def whoosh(d=0.5):
    x = noise(d); t = tt(d); y = np.zeros_like(x)
    for a, bnd in [(0, .25), (.25, .5), (.5, .75), (.75, 1)]:
        seg = slice(int(a * len(x)), int(bnd * len(x))); y[seg] = highpass(lowpass(x, 600 + 5000 * bnd), 200)[seg]
    return y * (t / d) ** 2
def impact(big=1.0):
    d = 1.6; t = tt(d); f = 30 + 70 * np.exp(-t * 8)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * 0.9 + lowpass(noise(d), 2500) * np.exp(-t * 9) * 0.5) * big
def blip(f=1600):
    t = tt(0.09); return np.sin(2 * np.pi * f * t) * np.exp(-t * 45)
def pop():
    t = tt(0.2); return np.sin(2 * np.pi * (180 + 300 * np.exp(-t * 40)) * t) * np.exp(-t * 18)
def key(): return highpass(noise(0.015), 2500) * env(0.015, 0.0005, 0.003)
def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .2)

for i in range(1, len(SC)): add(whoosh(), S(i) - 0.5, 0.18); add(impact(), S(i), 0.28)
add(sweep(400, 2400, 0.9), 0.0, 0.035)                       # проявление аватара
add(whoosh(0.6), WT(0, 'почему') - 0.6, 0.15)                 # аватар уходит в бейдж
for w, g in [(WT(0, 'кариес'), .4), (WT(4, 'пульпит'), .55), (WT(5, 'предел'), .45)]: add(impact(1.2), w, g)
blips = [S(1, .3), S(1, .6), S(1, .9), WT(1, 'бактер') + .4, WT(2, 'дентин'), WT(2, 'холод'), WT(2, 'горяч'), WT(2, 'сладк'),
         WT(3, 'пульп'), WT(3, 'нерв'), WT(3, 'сосуд'), WT(4, 'пульпит') + .3, WT(5, 'корн'), WT(5, 'воспален'), S(7, .3), WT(7, 'раньш')]
blips += [S(6, .2 + k * .5) for k in range(5)]
for k, s in enumerate(blips): add(blip(1400 + (k % 6) * 150), s, 0.09, 0.4 if k % 2 else -0.4)
endV = [s for s in TL['subs'] if s['scene'] == 7][-1]['e']
for s in [WT(0, 'серьезн'), WT(1, 'малого'), WT(2, 'появля') + .3, WT(3, 'пульп'), WT(4, 'сильн'), WT(6, 'болет'), WT(7, 'прощ'), endV + 1.3]:
    add(pop(), s, 0.26)
for a in [S(1), S(2), S(3), S(4), S(5), endV + 1.6]:
    t = a
    while t < a + 0.6: add(key(), t, 0.06 + rng.uniform(0, .03), rng.uniform(-.5, .5)); t += 0.045 + rng.uniform(0, .03)
add(impact(1.0), endV + 0.1, 0.3)

# ===== голос + приглушение музыки под ним =====
with wave.open(f'{ROOT}/voice/voice.wav') as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = highpass(v, 90); v = v + 0.12 * highpass(lowpass(v, 5000), 2000); v = np.tanh(v * 1.3) / np.tanh(1.3)
envv = lowpass(np.abs(v), 6); envv = envv / (envv.max() + 1e-9)
duck = 1 - 0.55 * np.clip(envv * 4, 0, 1)
L += ML * duck + v * 0.95; R += MR * duck + v * 0.95
fade = np.ones(N); fs = int((DUR - 1.2) * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
fi = int(0.2 * SR); fade[:fi] *= np.linspace(0, 1, fi)
mix = np.stack([L * fade, R * fade], 1); mix = np.tanh(mix * 1.3) / np.tanh(1.3); mix /= np.max(np.abs(mix)) / 0.93
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok', OUT, round(DUR, 2), 's')
