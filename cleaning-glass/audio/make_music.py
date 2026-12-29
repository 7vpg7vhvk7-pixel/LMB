"""Мягкая музыка под голос (без эффектов) и финальный микс.
python3 make_music.py <voice.wav> <out.wav> <длительность>"""
import sys, wave, numpy as np
SR = 48000; vsrc, out, D = sys.argv[1], sys.argv[2], float(sys.argv[3]); N = int(SR * D)
w = wave.open(vsrc); vs = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
if w.getnchannels() == 2: v = v.reshape(-1, 2).mean(1)
v = np.interp(np.arange(N) * vs / SR, np.arange(len(v)), v, right=0)
t = np.arange(N) / SR; m = np.zeros(N); rng = np.random.default_rng(1)
f = lambda n: 440 * 2 ** ((n - 69) / 12)
bpm = 84; beat = 60 / bpm; bar = beat * 4
chords = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60, 64], [58, 62, 65, 69]]   # Fmaj7 Am7 Dm9 Bbmaj7
for b in range(int(D / bar) + 1):
    c = chords[b % 4]; s0 = int(b * bar * SR); n = min(int(bar * SR * 1.25), N - s0)
    if n <= 0: break
    tt = np.arange(n) / SR; env = np.minimum(1, tt / 1.2) * np.minimum(1, (bar * 1.25 - tt) / 1.0)
    pad = sum(np.sin(2*np.pi*f(x)*tt + np.sin(2*np.pi*.3*tt)*.4) + .3*np.sin(2*np.pi*f(x)*2.003*tt) for x in c) / len(c)
    m[s0:s0+n] += pad * env * .16
    m[s0:s0+n] += np.sin(2*np.pi*f(c[0]-12)*tt) * env * .10
    for k in range(8):   # мягкие «колокольчики» арпеджио
        st = s0 + int(k * beat / 2 * SR); nn = min(int(SR * 1.4), N - st)
        if nn <= 0 or rng.random() < .3: continue
        x = c[(k * 2) % len(c)] + 12; tt2 = np.arange(nn) / SR
        m[st:st+nn] += (np.sin(2*np.pi*f(x)*tt2) + .25*np.sin(2*np.pi*f(x)*3*tt2)) * np.exp(-tt2 * 3.2) * .06
k = int(SR * .02); ve = np.convolve(np.abs(v), np.ones(k * 10) / (k * 10), 'same')
duck = 1 - .45 * np.clip(ve / (np.percentile(ve, 95) + 1e-9), 0, 1)
m *= duck * np.minimum(1, t / 1.5) * np.clip((D - t) / 2.5, 0, 1)
mix = v * .95 + m; mix /= max(1e-9, np.abs(mix).max() / .9)
o = wave.open(out, 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix * 32767).astype('<i2').tobytes()); o.close(); print('ok', out)
