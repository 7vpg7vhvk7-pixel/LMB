"""Кинематографичный звук для ролика RR Motors «Почему Range Rover теряет масло»:
атмосферная музыка, запуск двигателя, капли масла, металлические механизмы, акценты надписей, переходы.
Голос — основной, музыка и эффекты приглушаются под ним.
Использование: python3 make_audio.py <папка rr-oil-leak> <выход.wav>"""
import json, re, sys, wave
import numpy as np

ROOT, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(f'{ROOT}/voice/timeline.json', encoding='utf-8'))
SC = TL['scenes']; DUR = TL['total']; SR = 44100; N = int(SR * DUR)
rng = np.random.default_rng(21)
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
    for h in range(1, 8): o += np.sin(2 * np.pi * f * (1 + det) * h * t + h) / h
    return o

# ===== музыка: тёмный кинематографичный пэд + низкий пульс (ре минор) =====
CH = {'Dm': [50, 57, 62, 65], 'Bb': [46, 53, 58, 62], 'F': [53, 57, 60, 65], 'C': [48, 55, 60, 64], 'Gm': [43, 50, 55, 58]}
prog = ['Dm', 'Bb', 'F', 'C']; bar = 2.4; t = 0.0
while t < DUR - .3:
    c = prog[int(t // (bar * 2)) % 4] if t < S(5) else (['Dm', 'Bb', 'Gm', 'Dm'] if t < S(7) else ['F', 'C', 'Dm', 'Bb'])[int((t - (S(5) if t < S(7) else S(7))) // (bar * 2)) % 4]
    d = min(bar * 2.6, DUR - t); e = np.minimum(1, tt(d) / 1.0) * np.minimum(1, (d - tt(d)) / 1.4)
    cut = 700 if t < S(2) else 1100
    for n in CH[c]:
        i = int(t * SR); sl = lowpass(saw(note(n), d, -.004), cut) * e; sr_ = lowpass(saw(note(n), d, .004), cut) * e
        m = min(len(sl), N - i); ML[i:i + m] += sl[:m] * .02; MR[i:i + m] += sr_[:m] * .02
    t += bar * 2
drone = np.sin(2 * np.pi * note(38) * tt(DUR)) * (.6 + .4 * np.sin(2 * np.pi * .07 * tt(DUR))); add(lowpass(drone, 200), 0, .05, bus=MUS)
def kick(): d = .5; t = tt(d); f = 40 + 90 * np.exp(-t * 28); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6)
beat = 60 / 90; b = 0
while S(1) + b * beat < S(8) + 4:
    tb = S(1) + b * beat
    if b % 2 == 0: add(kick(), tb, .22, bus=MUS)
    if S(4) <= tb < S(7): add(highpass(noise(.04), 6000) * env(.04, .001, .01), tb + beat / 2, .035, .3, bus=MUS)
    b += 1

# ===== звуковые эффекты =====
def whoosh(d=.6):
    x = noise(d); t = tt(d); y = np.zeros_like(x)
    for a, bnd in [(0, .25), (.25, .5), (.5, .75), (.75, 1)]:
        seg = slice(int(a * len(x)), int(bnd * len(x))); y[seg] = highpass(lowpass(x, 500 + 4500 * bnd), 150)[seg]
    return y * (t / d) ** 2
def impact(big=1.0):
    d = 2.0; t = tt(d); f = 28 + 60 * np.exp(-t * 6)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8) + lowpass(noise(d), 1800) * np.exp(-t * 7) * .4) * big
def ping(f=1800):
    t = tt(.5); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 7)
def drip():
    t = tt(.35); f = 900 + 1400 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) + highpass(noise(.35), 3000) * np.exp(-t * 60) * .3
def clank(f=420):
    t = tt(.6); return (sum(np.sin(2 * np.pi * f * k * 1.37 * t) / k for k in range(1, 6)) * np.exp(-t * 9) + highpass(noise(.6), 2000) * np.exp(-t * 40) * .5)
def engine_tone(rpm_fn, d):
    t = tt(d); f = rpm_fn(t) * 1000 / 60 * 3; ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * h) / h for h in range(1, 7)) + .25 * noise(d)[:len(t)] * (.5 + .5 * np.sin(ph))
    return lowpass(x, 800)

# запуск двигателя и включение фар (сцена 0 → 1)
st = .3; crank = engine_tone(lambda t: .22 + 0 * t, .7) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 8 * tt(.7))))
add(highpass(noise(.08), 2500) * env(.08, .001, .02), st, .25); add(crank, st, .1)
dI = S(2) + 1.0 - (st + .7); idle = engine_tone(lambda t: .8 + 1.8 * np.exp(-t * 2.5) + .03 * np.sin(t * 7), dI)
add(idle * np.minimum(1, (dI - tt(dI)) / 1.2), st + .7, .12); add(impact(1.1), st + .7, .32)
# капли масла
dw = WT(1, 'появля', 2.3) - S(1); add(drip(), S(1) + dw + .9, .45, -.2)
rw = WT(2, 'резинов', 2.8); pw = WT(2, 'перест', 6.5)
for k in range(4): add(drip(), pw + .6 + k * 1.25, .2, .3)
for k, s in enumerate([WT(3, 'прокладк', 1.2), WT(3, 'сальник', 2.0), WT(3, 'соедин', 3.0)]): add(drip(), s + .7, .3, (-1) ** k * .3)
dp = WT(4, 'давлен', 6.8)
for k in range(3): add(drip(), dp + .3 + k * .45, .22, .25)
cut7 = WT(7, 'снижен', 2.0); add(drip(), S(7) + 1.0, .55)
# работа механизмов (тихий ход в сценах двигателя), шипение газов
for i in (3, 4, 6):
    d = SC[i][1] - SC[i][0]; mech = engine_tone(lambda t: 1.0 + .02 * np.sin(t * 5), d) * np.minimum(1, tt(d) / .4) * np.minimum(1, (d - tt(d)) / .4)
    add(mech, S(i), .06)
d4 = SC[4][1] - SC[4][0]; hiss = highpass(noise(d4), 2500) * np.minimum(1, tt(d4) / .6) * np.minimum(1, (d4 - tt(d4)) / .5); add(hiss, S(4), .03)
add(lowpass(noise(1.6), 400) * np.linspace(0, 1, int(1.6 * SR)), dp, .1)                    # рост давления
# exploded view: металлические щелчки разборки и сборки
for k in range(5): add(clank(380 + k * 60), S(6) + .1 + k * .17, .14, (-1) ** k * .4)
rs = WT(6, 'восстан', 2.6)
for k in range(5): add(clank(520 - k * 40), rs + .2 + k * .2, .14, (-1) ** k * .4)
# переходы и акценты надписей
for i in range(1, len(SC)): add(whoosh(), S(i) - .55, .14); add(impact(.8), S(i), .18)
for s in [WT(1, 'появля', 2.3) + .7, WT(2, 'нагрев', 1.3), WT(2, 'охлажд', 1.9), WT(2, 'теря', 3.4), S(3) + .05, WT(4, 'вентиляц', 3.0),
          WT(5, 'выявля', .9), WT(5, 'источн', 1.8), WT(5, 'переупл', 6.4), S(6) + .05, WT(7, 'откладыв', 3.6)]:
    add(ping(1500 + 200 * rng.random()), s, .06, rng.uniform(-.4, .4))
add(impact(1.3), WT(4, 'неисправ', 1.9) + .2, .3)
add(impact(1.4), S(8) + .2, .4); add(whoosh(.8), S(8) - .2, .12)
for s in [S(8) + 1.0, S(8) + 1.3, WT(8, 'будем', 2.5)]: add(ping(1300), s, .05)
# финальная фара/двигатель в сцене 7
d7 = SC[7][1] - (cut7); add(engine_tone(lambda t: .9 + .4 * np.exp(-t * 2), d7) * np.minimum(1, tt(d7) / .5) * np.minimum(1, (d7 - tt(d7)) / 1.0), cut7, .08)

# ===== голос + приглушение =====
with wave.open(f'{ROOT}/voice/voice.wav') as w:
    v = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = highpass(v, 80); v = v + .1 * highpass(lowpass(v, 5000), 2000); v = np.tanh(v * 1.25) / np.tanh(1.25)
envv = lowpass(np.abs(v), 6); envv = envv / (envv.max() + 1e-9); duck = 1 - .6 * np.clip(envv * 4, 0, 1)
fx_duck = 1 - .35 * np.clip(envv * 4, 0, 1)
L = L * fx_duck + ML * duck + v * .95; R = R * fx_duck + MR * duck + v * .95
fade = np.ones(N); fs = int((DUR - 1.5) * SR); fade[fs:] = np.linspace(1, 0, N - fs) ** 1.5
mix = np.stack([L * fade, R * fade], 1); mix = np.tanh(mix * 1.25) / np.tanh(1.25); mix /= np.max(np.abs(mix)) / .93
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('ok', OUT, round(DUR, 2), 's')
