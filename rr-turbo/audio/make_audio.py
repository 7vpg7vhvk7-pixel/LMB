"""Звук для ролика RR Motors «Турбонаддув Range Rover»: музыка, мотор с рывками, свист турбины,
шипение утечки воздуха, сигнал ошибки, дым-тест, финальный разгон. Голос — основной, остальное приглушается.
Использование: python3 make_audio.py <папка rr-turbo> <выход.wav>"""
import json, re, sys, wave
import numpy as np

ROOT, OUT = sys.argv[1], sys.argv[2]
TL = json.load(open(f'{ROOT}/voice/timeline.json', encoding='utf-8'))
SC = TL['scenes']; DUR = TL['total']; SR = 44100; N = int(SR * DUR)
rng = np.random.default_rng(33)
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
def env(d, a=0.005, r=None):
    t = tt(d); e = np.minimum(1, t / max(a, 1e-4)); return e * (np.exp(-t / r) if r else 1)
def fades(x, a=.3, b=.5):
    t = np.arange(len(x)) / SR; d = len(x) / SR; return x * np.minimum(1, t / a) * np.minimum(1, (d - t) / b)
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

# ===== музыка: драйвовый тёмный бит (ми минор) =====
CH = {'Em': [52, 59, 64, 67], 'C': [48, 55, 60, 64], 'G': [55, 59, 62, 67], 'D': [50, 57, 62, 66], 'Am': [57, 60, 64, 69]}
root = {'Em': 40, 'C': 36, 'G': 43, 'D': 38, 'Am': 45}
BEAT = 60 / 112; bar = BEAT * 4; prog = ['Em', 'C', 'G', 'D']; t = 0.0
while t < DUR - .3:
    c = prog[int(t // (bar * 2)) % 4] if t < S(5) or t >= S(7) else ['Am', 'Em', 'C', 'Em'][int((t - S(5)) // bar) % 4]
    d = min(bar * 1.6, DUR - t); e = np.minimum(1, tt(d) / .5) * np.minimum(1, (d - tt(d)) / .8)
    for n in CH[c]:
        i = int(t * SR); sl = lowpass(saw(note(n), d, -.004), 1000) * e; sr_ = lowpass(saw(note(n), d, .004), 1000) * e
        m = min(len(sl), N - i); ML[i:i + m] += sl[:m] * .019; MR[i:i + m] += sr_[:m] * .019
    t += bar
def kick(): d = .45; t = tt(d); f = 45 + 120 * np.exp(-t * 32); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
def snare(): return highpass(noise(.2), 1500) * env(.2, .001, .05) + np.sin(2 * np.pi * 190 * tt(.2)) * env(.2, .001, .04) * .5
def hat(): return highpass(noise(.05), 7000) * env(.05, .001, .012)
def bass(f, d=.45): t = tt(d); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 4) * np.minimum(1, t / .01)
b = 0
while S(1) + b * BEAT < DUR - 3:
    tb = S(1) + b * BEAT; c = prog[int(tb // (bar * 2)) % 4]
    add(kick(), tb, .26, bus=MUS); add(bass(note(root[c])), tb, .13, bus=MUS)
    if b % 2: add(snare(), tb, .1, bus=MUS)
    add(hat(), tb + BEAT / 2, .045, .3, bus=MUS); b += 1

# ===== мотор и турбина =====
def engine_tone(rpm, d):
    t = tt(d); f = rpm(t) * 1000 / 60 * 3; ph = 2 * np.pi * np.cumsum(f) / SR
    return lowpass(sum(np.sin(ph * h) / h for h in range(1, 7)) + .25 * noise(d)[:len(t)] * (.5 + .5 * np.sin(ph)), 900)
def turbo_whistle(level, d, base=2600):
    t = tt(d); lv = level(t); f = base * (.35 + .65 * lv); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * lv * .6 + highpass(noise(d), 4000)[:len(t)] * lv * .15
jw = WT(1, 'рывк', 5.2); d1 = SC[1][1] - SC[1][0]
def rpm1(t):
    x = t / d1; r = 1.2 + 3.0 * np.clip(x * 1.4, 0, 1)
    j = np.where(t > jw - S(1) - .3, .9 * np.abs(np.sin((t - (jw - S(1))) * 7)) * (np.sin((t - (jw - S(1))) * 3.5) > 0), 0)
    return r - j
add(fades(engine_tone(rpm1, d1)), S(1), .16)
add(fades(turbo_whistle(lambda t: .25 + .2 * np.clip(t / d1, 0, 1), d1)), S(1), .04)
# сцены 2–4: утечка воздуха — шипение, ослабевший свист
lw = WT(2, 'нарушен', 2.2); dL = S(5) - lw
hiss = highpass(noise(dL), 2800) * (.6 + .4 * np.sin(2 * np.pi * 5 * tt(dL))); add(fades(hiss, .4, .6), lw, .05)
add(fades(turbo_whistle(lambda t: .35 + .1 * np.sin(t * 2), S(5) - S(2))), S(2), .03)
vw = WT(4, 'выход', 1.2); add(fades(highpass(noise(2.0), 2000), .1, .8), vw, .09, .3)          # выброс воздуха
# сцена 5: сигнал ошибки
ow = WT(5, 'ошибк', 5.6)
def beep(f=1800): t = tt(.16); return np.sin(2 * np.pi * f * t) * np.minimum(1, t / .005) * np.minimum(1, (.16 - t) / .02)
for k in range(3): add(beep(), ow + k * .28, .12)
# сцена 6: дым-тест (компрессор + шипение), замена — металлические щелчки
cw = WT(6, 'провер', 1.2); zw = WT(6, 'замен', 5.0)
add(fades(lowpass(noise(zw - cw), 900) * .6 + highpass(noise(zw - cw), 3000) * .3, .3, .4), cw, .06)
def clank(f=420): t = tt(.6); return sum(np.sin(2 * np.pi * f * k * 1.37 * t) / k for k in range(1, 6)) * np.exp(-t * 9) + highpass(noise(.6), 2000) * np.exp(-t * 40) * .5
for k in range(4): add(clank(400 + k * 70), zw + .2 + k * .22, .13, (-1) ** k * .4)
# сцена 7: уверенный разгон + свист турбины
d7 = SC[7][1] - SC[7][0]
add(fades(engine_tone(lambda t: 1.3 + 4.5 * np.clip(t / (d7 * .7), 0, 1) ** .7, d7), .2, .6), S(7), .17)
add(fades(turbo_whistle(lambda t: .3 + .7 * np.clip(t / (d7 * .7), 0, 1), d7), .2, .6), S(7), .06)

# ===== переходы, акценты =====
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
def sweep(f0, f1, d): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .2)
add(whoosh(.4), 0, .2); add(impact(1.3), .15, .5); add(sweep(300, 2400, .9), .35, .04)
for i in range(1, len(SC)): add(whoosh(), S(i) - .5, .15); add(impact(), S(i), .22)
for s in [WT(1, 'педал', 4.0), jw, WT(2, 'турбонад', 3.6), WT(3, 'эластичн', 5.0), WT(3, 'трещин', 7.6), vw, WT(5, 'мощн', 1.4), WT(5, 'расход', 3.0), cw + .2, WT(6, 'турбин', 3.6), zw + .3]:
    add(blip(1300 + 300 * rng.random()), s, .09, rng.uniform(-.4, .4))
for s in [WT(1, 'разгон', 1.4), WT(2, 'нарушен', 2.2), WT(4, 'выход', 1.2), ow, WT(7, 'записыв', 3.4), WT(8, 'восстанов', 3.2)]: add(pop(), s, .26)
add(impact(1.2), WT(3, 'трещин', 7.6), .3); add(impact(1.3), S(8) + .1, .4)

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
