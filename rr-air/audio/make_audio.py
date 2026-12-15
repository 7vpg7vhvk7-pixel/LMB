"""Звук для ролика RR Motors «Пневмоподвеска Range Rover»: музыка, переходы, акценты надписей,
короткие «пневматические» щелчки, сигнал ошибки (без звуков мотора). Голос — основной.
Использование: python3 make_audio.py <папка rr-air> <выход.wav>"""
import json, re, sys, wave
import numpy as np

ROOT, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(f'{ROOT}/voice/timeline.json', encoding='utf-8'))
SC = TL['scenes']; DUR = TL['total']; SR = 44100; N = int(SR * DUR)
rng = np.random.default_rng(44)
L = np.zeros(N); R = np.zeros(N); ML = np.zeros(N); MR = np.zeros(N); MUS = (ML, MR)
S = lambda i, off=0.0: SC[i][0] + off
def WT(i, pre, fb=0.0):
    for s in TL['subs']:
        if s['scene'] != i: continue
        for w in s.get('words', []):
            if re.sub(r'[^а-яa-z0-9]', '', w['w'].lower().replace('ё', 'е')).startswith(pre): return w['s']
    return S(i, fb)
def add(sig, t0, gain=1.0, pan=0.0, bus=None):
    i = int(t0 * SR)
    if i >= N or i < 0 or len(sig) == 0: return
    s = sig[: N - i] * gain; b = bus or (L, R)
    b[0][i:i + len(s)] += s * (1 - max(0, pan)); b[1][i:i + len(s)] += s * (1 + min(0, pan))
def tt(d): return np.arange(int(max(d, 0) * SR)) / SR
def env(d, a=.005, r=None): t = tt(d); e = np.minimum(1, t / max(a, 1e-4)); return e * (np.exp(-t / r) if r else 1)
def lowpass(x, cut):
    if len(x) == 0: return x
    a = np.exp(-2 * np.pi * cut / SR); k = int(SR * 5 / cut) + 1
    return np.convolve(x, (1 - a) * a ** np.arange(k))[: len(x)]
def highpass(x, cut): return x - lowpass(x, cut)
def noise(d): return rng.uniform(-1, 1, int(max(d, 0) * SR))
def note(n): return 440 * 2 ** ((n - 69) / 12)
def saw(f, d, det=0.0):
    t = tt(d); o = np.zeros_like(t)
    for h in range(1, 8): o += np.sin(2 * np.pi * f * (1 + det) * h * t + h) / h
    return o

# ===== музыка: спокойная, «премиальная» (ре минор → фа мажор в финале) =====
CH = {'Dm': [50, 57, 62, 65], 'Bb': [46, 53, 58, 62], 'F': [53, 57, 60, 65], 'C': [48, 55, 60, 64], 'Gm': [43, 50, 55, 58]}
root = {'Dm': 38, 'Bb': 34, 'F': 41, 'C': 36, 'Gm': 43}
BEAT = 60 / 100; bar = BEAT * 4; t = 0.0
def chord(t):
    if t >= S(8): return ['F', 'C', 'Dm', 'Bb'][int((t - S(8)) // (bar * 2)) % 4]
    if S(5) <= t < S(8): return ['Dm', 'Gm', 'Bb', 'Dm'][int((t - S(5)) // bar) % 4]
    return ['Dm', 'Bb', 'F', 'C'][int(t // (bar * 2)) % 4]
while t < DUR - .3:
    c = chord(t); d = min(bar * 1.6, DUR - t); e = np.minimum(1, tt(d) / .6) * np.minimum(1, (d - tt(d)) / .9)
    for n in CH[c]:
        i = int(t * SR); sl = lowpass(saw(note(n), d, -.004), 950) * e; sr_ = lowpass(saw(note(n), d, .004), 950) * e
        m = min(len(sl), N - i); ML[i:i + m] += sl[:m] * .019; MR[i:i + m] += sr_[:m] * .019
    t += bar
def kick(): d = .45; t = tt(d); f = 45 + 110 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
def hat(): return highpass(noise(.05), 7000) * env(.05, .001, .012)
def bass(f, d=.5): t = tt(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 4) * np.minimum(1, t / .01)
b = 0
while S(1) + b * BEAT < DUR - 3:
    tb = S(1) + b * BEAT
    if b % 2 == 0 or tb >= S(5): add(kick(), tb, .24, bus=MUS)
    add(bass(note(root[chord(tb)])), tb, .12, bus=MUS)
    if tb >= S(3): add(hat(), tb + BEAT / 2, .04, .3, bus=MUS)
    b += 1

# ===== эффекты =====
def whoosh(d=.55):
    x = noise(d); t = tt(d); y = np.zeros_like(x)
    for a, bnd in [(0, .25), (.25, .5), (.5, .75), (.75, 1)]:
        seg = slice(int(a * len(x)), int(bnd * len(x))); y[seg] = highpass(lowpass(x, 600 + 5000 * bnd), 200)[seg]
    return y * (t / d) ** 2
def impact(big=1.0):
    d = 1.6; t = tt(d); f = 30 + 70 * np.exp(-t * 8)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * .9 + lowpass(noise(d), 2500) * np.exp(-t * 9) * .5) * big
def blip(f=1600): t = tt(.09); return np.sin(2 * np.pi * f * t) * np.exp(-t * 45)
def pop(): t = tt(.2); return np.sin(2 * np.pi * (180 + 300 * np.exp(-t * 40)) * t) * np.exp(-t * 18)
def puff(d=.35): return highpass(lowpass(noise(d), 3500), 600) * env(d, .01, .09)          # короткий «пневматический» выдох
def beep(f=1800): t = tt(.16); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .005) * np.minimum(1, (.16 - t) / .02)
def clank(f=420): t = tt(.6); return sum(np.sin(2 * np.pi * f * k * 1.37 * t) / k for k in range(1, 6)) * np.exp(-t * 9) + highpass(noise(.6), 2000) * np.exp(-t * 40) * .5
def sweep(f0, f1, d): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .2)
add(whoosh(.4), 0, .2); add(impact(1.3), .15, .5); add(sweep(300, 2400, .9), .35, .04)
for i in range(1, len(SC)): add(whoosh(), S(i) - .5, .14); add(impact(.9), S(i), .2)
add(puff(), WT(2, 'сжат', 5.2), .12); add(sweep(500, 1400, .9), WT(3, 'просвет', 2.0), .03)
for k in range(3): add(puff(.2), WT(5, 'воздух', 1.5) + k * .5, .08, (-1) ** k * .3)
for s in [WT(4, 'грязи', 2.2), WT(4, 'влаги', 2.8), WT(4, 'нагрузок', 3.6), WT(5, 'интенсив', 3.6), WT(6, 'перегрев', 2.6),
          WT(7, 'поднима', 2.0), WT(7, 'опуска', 2.8), WT(8, 'герметичн', 1.6), WT(8, 'компрес', 3.6), WT(8, 'пневмоба', 6.8),
          WT(9, 'причин', .7), WT(9, 'ремонт', 2.2), WT(9, 'запчаст', 3.6)]:
    add(blip(1300 + 300 * rng.random()), s, .09, rng.uniform(-.4, .4))
for k in range(3): add(beep(), WT(7, 'ошибк', 6.8) + k * .28, .1)
add(impact(1.2), WT(4, 'микротрещ', 6.4), .3); add(impact(1.3), WT(6, 'строя', 3.9), .38)
for k in range(3): add(clank(420 + k * 70), WT(9, 'ремонт', 2.2) + .2 + k * .22, .12, (-1) ** k * .4)
for s in [WT(1, 'выход', 4.2), WT(2, 'баллон', 3.6), WT(4, 'микротрещ', 6.4), WT(5, 'интенсив', 3.6), WT(7, 'диагност', 8.8), WT(9, 'запчаст', 3.6), WT(10, 'комфорт', 7.4)]:
    add(pop(), s, .24)
add(impact(1.3), S(10) + .1, .4)

# ===== голос + приглушение =====
with wave.open(f'{ROOT}/voice/voice.wav') as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = highpass(v, 80); v = v + .1 * highpass(lowpass(v, 5000), 2000); v = np.tanh(v * 1.25) / np.tanh(1.25)
envv = lowpass(np.abs(v), 6); envv = envv / (envv.max() + 1e-9); duck = 1 - .58 * np.clip(envv * 4, 0, 1); fxd = 1 - .35 * np.clip(envv * 4, 0, 1)
L = L * fxd + ML * duck + v * .95; R = R * fxd + MR * duck + v * .95
fade = np.ones(N); fs = int((DUR - 1.3) * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
mix = np.stack([L * fade, R * fade], 1); mix = np.tanh(mix * 1.25) / np.tanh(1.25); mix /= np.max(np.abs(mix)) / .93
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok', OUT, round(DUR, 2), 's')
