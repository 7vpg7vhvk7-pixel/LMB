"""Мягкие звуки интерфейса под графику (тихо, под голос). python3 make_sfx.py <out.wav> <длительность>"""
import sys, wave, numpy as np
SR = 48000; out, D = sys.argv[1], float(sys.argv[2]); A = np.zeros((int(SR * D) + SR, 2)); rng = np.random.default_rng(3)
def add(x, t, g, pan=0.):
    i = int(t * SR); n = min(len(x), len(A) - i); A[i:i+n, 0] += x[:n] * g * (1 - pan); A[i:i+n, 1] += x[:n] * g * (1 + pan)
def whoosh(d=.7):
    n = int(SR * d); x = rng.standard_normal(n); t = np.linspace(0, 1, n); y = np.zeros(n); a = 0
    for k in range(n):  # однополюсный фильтр с плавающей частотой
        c = .02 + .25 * np.sin(np.pi * t[k]) ** 2; a += c * (x[k] - a); y[k] = a
    return y * np.sin(np.pi * t) ** 2
def tick(f=2600):
    t = np.arange(int(SR * .18)) / SR; return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*1.5*t)) * np.exp(-t * 38)
def chime():
    t = np.arange(int(SR * 1.6)) / SR; return sum(np.sin(2*np.pi*f*t) * np.exp(-t*k) * g for f, k, g in [(1318.5, 3, 1), (1975.5, 4, .5), (2637, 6, .25)])
for t in [.3, 10.95, 15.3, 22.75, 29.3, 34.15]: add(whoosh(), t - .15, .5)
for i, t in enumerate([5.0, 6.9, 9.1, 13.35, 14.3, 20.6, 21.7, 25.4, 26.9, 28.4, 31.0, 32.9, 35.8, 37.7, 39.3]):
    add(tick(2400 + 180 * (i % 3)), t, .10, (-.3, 0, .3)[i % 3])
add(chime(), 40.45, .07)
A = A[:int(SR * D)]; A = np.clip(A, -1, 1)
w = wave.open(out, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((A * 32767).astype('<i2').tobytes()); w.close(); print('ok', out)
