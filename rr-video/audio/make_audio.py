"""Музыка, звуки мотора и финальный микс для ролика RR Motors «масло в мороз».
Читает voice/timeline.json и voice/voice.wav. Использование: python3 make_audio.py <папка rr-video> <выход.wav>"""
import json, re, sys, wave
import numpy as np

ROOT, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(f'{ROOT}/voice/timeline.json', encoding='utf-8'))
SC = TL['scenes']; DUR = TL['total']; SR = 44100; N = int(SR * DUR)
rng = np.random.default_rng(5); BEAT = 60 / 104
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
def tt(d): return np.arange(int(d * SR)) / SR
def env(d, a=0.005, r=None):
    t = tt(d); e = np.minimum(1, t / max(a, 1e-4)); return e * (np.exp(-t / r) if r else 1)
def lowpass(x, cut):
    if len(x) == 0: return x
    a = np.exp(-2 * np.pi * cut / SR); k = int(SR * 5 / cut) + 1
    return np.convolve(x, (1 - a) * a ** np.arange(k))[: len(x)]
def highpass(x, cut): return x - lowpass(x, cut)
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def note(n): return 440 * 2 ** ((n - 69) / 12)
def saw(f, d, det=0.0):
    t = tt(d); o = np.zeros_like(t)
    for h in range(1, 10): o += np.sin(2 * np.pi * f * (1 + det) * h * t + h) / h
    return o

# ===== музыка: тёмная, драйвовая (ля минор) =====
CH = {'Am': [57, 60, 64, 69], 'F': [53, 57, 60, 65], 'C': [55, 60, 64, 67], 'G': [55, 59, 62, 67], 'Dm': [50, 57, 62, 65]}
root = {'Am': 45, 'F': 41, 'C': 48, 'G': 43, 'Dm': 38}
seq = ['Am', 'F', 'C', 'G']; bar = BEAT * 4; t = S(1)
while t < DUR - 0.2:
    c = seq[int((t - S(1)) // (bar * 2)) % 4] if t < S(9) else ['Am', 'F', 'Dm', 'Am'][int((t - S(9)) // bar) % 4]
    d = min(bar * 1.5, DUR - t); e = np.minimum(1, tt(d) / 0.4) * np.minimum(1, (d - tt(d)) / 0.8)
    for n in CH[c]:
        i = int(t * SR); sl = lowpass(saw(note(n), d, -0.003), 1100) * e; sr_ = lowpass(saw(note(n), d, 0.003), 1100) * e
        m = min(len(sl), N - i); ML[i:i + m] += sl[:m] * 0.022; MR[i:i + m] += sr_[:m] * 0.022
    t += bar
def kick():
    d = 0.45; t = tt(d); f = 45 + 120 * np.exp(-t * 32); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
def snare(): return (highpass(noise(0.2), 1500) * env(0.2, 0.001, 0.05) + np.sin(2 * np.pi * 190 * tt(0.2)) * env(0.2, 0.001, 0.04) * .5)
def hat(): return highpass(noise(0.05), 7000) * env(0.05, 0.001, 0.012)
def bassnote(f, d=0.5):
    t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 4) * np.minimum(1, t / 0.01)
b = 0; start = WT(1, 'завел', 3.2)
while start + b * BEAT < DUR - 3:
    tb = start + b * BEAT; c = seq[int((tb - S(1)) // (bar * 2)) % 4] if tb < S(9) else 'Am'
    if not (S(6) <= tb < S(7)):            # «W = WINTER» — пауза бита, только атмосфера
        add(kick(), tb, 0.3, bus=MUS); add(bassnote(note(root[c])), tb, 0.15, bus=MUS)
        if b % 2: add(snare(), tb, 0.12, bus=MUS)
        add(hat(), tb + BEAT / 2, 0.05, 0.3, bus=MUS)
    b += 1

# ===== атмосфера и мотор =====
wind = lowpass(noise(S(3)), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.3 * tt(S(3))))
wf = np.minimum(1, tt(S(3)) / 0.5) * np.minimum(1, (S(3) - tt(S(3))) / 1.0); add(wind * wf, 0, 0.18)
d6 = SC[6][1] - SC[6][0] + 1; add(lowpass(noise(d6), 700) * np.minimum(1, tt(d6) / .4) * np.minimum(1, (d6 - tt(d6)) / .6), S(6) - .3, 0.2)
def engine_tone(rpm_fn, d, gain=1.0):
    t = tt(d); rpm = rpm_fn(t); f = rpm * 1000 / 60 * 2   # частота вспышек 4-цилиндрового
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h) / h for h in range(1, 6)) + 0.3 * noise(d)[:len(t)] * (0.5 + 0.5 * np.sin(ph))
    return lowpass(x, 900) * gain
zw = WT(1, 'завел', 3.2); kw = WT(1, 'ключ', 2.2)
add(highpass(noise(0.12), 2000) * env(0.12, 0.001, 0.03), kw, 0.25)                         # щелчок ключа
crank = engine_tone(lambda t: 0.25 + 0 * t, zw - kw - 0.1) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 7 * tt(zw - kw - 0.1))))
add(crank, kw + 0.15, 0.10)                                                                 # стартер
idle_end = S(6); d = idle_end - zw
idle = engine_tone(lambda t: 0.85 + 1.6 * np.exp(-t * 3) + 0.03 * np.sin(t * 9), d)
add(idle * np.minimum(1, (d - tt(d)) / 1.0), zw, 0.14)
d8 = S(9) - S(8); gw = WT(8, 'газу', 1.5) - S(8); fw = WT(8, 'первы', 2.4) - S(8)
def rpm8(t):
    up = np.clip((t - gw + .2) / .6, 0, 1); down = np.clip((t - fw) / .8, 0, 1)
    return 1.0 + (7.4 - 1.0) * (1 - (1 - up) ** 3) * (1 - down) + (2.0 - 1.0) * down
add(engine_tone(rpm8, d8) * np.minimum(1, tt(d8) / .3) * np.minimum(1, (d8 - tt(d8)) / .8), S(8), 0.16)
# сухое трение наверху — металлический скрежет
d4 = SC[4][1] - SC[4][0]; scr = highpass(noise(d4), 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * tt(d4))) * np.minimum(1, tt(d4) / 1.5) * np.minimum(1, (d4 - tt(d4)) / .5)
add(scr, S(4), 0.035)

# ===== эффекты =====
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
def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .2)
add(whoosh(0.4), 0.0, 0.2); add(impact(1.3), 0.15, 0.5); add(sweep(300, 2400, 0.9), 0.35, 0.04)   # логотип
for i in range(2, len(SC)): add(whoosh(), S(i) - 0.5, 0.16); add(impact(), S(i), 0.24)
add(impact(1.2), zw, 0.4); add(impact(1.2), WT(9, 'приезж', 3.4), 0.45)
blips = [kw, zw + .1, WT(2, 'стекл', 1.5), WT(2, 'мед', 4.6), WT(3, 'насос', .2), WT(3, 'коленв', 2.2), WT(3, 'распред', 4.5),
         WT(4, 'пленк', 4.4), WT(5, 'канистр', 4.8), WT(9, 'провер', 4.9), WT(9, 'подбер', 5.4)]
blips += [S(7) + c['s'] - SC[7][0] for k, c in enumerate([x for x in TL['subs'] if x['scene'] == 7]) if k in (2, 4, 6)]
for k, s in enumerate(blips): add(blip(1300 + (k % 6) * 160), s, 0.09, 0.4 if k % 2 else -0.4)
endV = [s for s in TL['subs'] if s['scene'] == len(SC) - 1][-1]['e']
for s in [WT(1, 'масл', 4.6), WT(2, 'загуст', 3.8), WT(3, 'канал', 1), WT(4, 'всух', 2.2), WT(6, 'зим', 1.8), WT(8, 'газу', 1.5) + .3, endV + 1.6]:
    add(pop(), s, 0.26)
add(impact(1.0), endV + 0.3, 0.32); add(sweep(500, 2000, 0.6), endV + 0.7, 0.035)

# ===== голос + приглушение музыки и шумов под ним =====
with wave.open(f'{ROOT}/voice/voice.wav') as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = highpass(v, 90); v = v + 0.12 * highpass(lowpass(v, 5000), 2000); v = np.tanh(v * 1.3) / np.tanh(1.3)
envv = lowpass(np.abs(v), 6); envv = envv / (envv.max() + 1e-9); duck = 1 - 0.55 * np.clip(envv * 4, 0, 1)
L += ML * duck + v * 0.95; R += MR * duck + v * 0.95
fade = np.ones(N); fs = int((DUR - 1.2) * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
mix = np.stack([L * fade, R * fade], 1); mix = np.tanh(mix * 1.3) / np.tanh(1.3); mix /= np.max(np.abs(mix)) / 0.93
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok', OUT, round(DUR, 2), 's')
