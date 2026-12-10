"""Перечёркивание вставок в ролике: красная вспышка + красный крест поверх каждой картинки.
Использование: python3 cross_out.py <вход.mov> <overlays.json> <выход.mp4>"""
import json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC, OVJ, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
W, H, FPS = 1080, 1920, 30
OV = json.load(open(OVJ, encoding='utf-8'))
RED = (255, 38, 56)

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = clamp(x); return 1 - (1 - x) ** 3

def rounded_mask(w, h, r):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=255); return np.asarray(m, np.float32) / 255

def cross_layer(w, h, p1, p2):
    """Крест в рамке w×h; p1, p2 — прогресс прорисовки линий (0..1). Рисуем в 2× для сглаживания."""
    S = 2; img = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    ins = 0.1; ax, ay, bx, by = w * ins * S, h * ins * S, w * (1 - ins) * S, h * (1 - ins) * S
    th = int(max(18, min(w, h) * 0.075)) * S
    lines = []
    if p1 > 0: lines.append(((ax, ay), (ax + (bx - ax) * p1, ay + (by - ay) * p1)))
    if p2 > 0: lines.append(((bx, ay), (bx + (ax - bx) * p2, ay + (by - ay) * p2)))
    glow = Image.new('RGBA', img.size, (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for a, b in lines: g.line([a, b], fill=RED + (200,), width=th + 30 * S)
    glow = glow.filter(ImageFilter.GaussianBlur(14 * S))
    for a, b in lines:
        d.line([a, b], fill=(255, 255, 255, 255), width=th + 10 * S)
        for c in (a, b): d.ellipse([c[0] - (th + 10 * S) / 2, c[1] - (th + 10 * S) / 2, c[0] + (th + 10 * S) / 2, c[1] + (th + 10 * S) / 2], fill=(255, 255, 255, 255))
    for a, b in lines:
        d.line([a, b], fill=RED + (255,), width=th)
        for c in (a, b): d.ellipse([c[0] - th / 2, c[1] - th / 2, c[0] + th / 2, c[1] + th / 2], fill=RED + (255,))
    out = Image.alpha_composite(glow, img).resize((w, h), Image.LANCZOS)
    return np.asarray(out, np.float32) / 255

# зона красного оттенка для каждой вставки (для вырезанных предметов — только сам предмет)
TINT = {'iphone': ('round', 48), 'zya': ('rect', 0), 'wb': ('rect', 0), 'bag': ('body', 0), 'tickets': ('rect', 0)}
masks = {}
for k, o in OV.items():
    x0, y0, x1, y1 = o['bbox']; w, h = x1 - x0, y1 - y0
    kind, r = TINT.get(k, ('rect', 0))
    if kind == 'round': m = rounded_mask(w, h, r)
    elif kind == 'body':
        m = np.zeros((h, w), np.float32); top = int(h * 0.5); m[top:, :] = rounded_mask(w, h - top, 12)
    else: m = np.ones((h, w), np.float32)
    masks[k] = m

dec = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-i', SRC, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                        '-i', SRC, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p',
                        '-c:a', 'copy', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
n = 0; fsz = W * H * 3
while True:
    buf = dec.stdout.read(fsz)
    if len(buf) < fsz: break
    t = n / FPS; f = np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
    for k, o in OV.items():
        if not (o['start'] <= t < o['end']): continue
        u = t - o['start']; x0, y0, x1, y1 = o['bbox']; w, h = x1 - x0, y1 - y0
        # красная вспышка: два мигания, потом ровный лёгкий оттенок
        blink = 0.55 if (u < 0.3 and int(u / 0.075) % 2 == 0) else 0.2
        reg = f[y0:y1, x0:x1]; a = (masks[k] * blink)[..., None]
        reg[:] = reg * (1 - a) + (reg * np.array([1.0, .25, .28]) * .6 + np.array([1.0, .12, .18]) * .4) * a
        # красная вспышка по краям кадра в момент появления
        if u < 0.2:
            yy, xx = np.ogrid[:H, :W]; v = ((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2
            va = (np.clip(v - 0.55, 0, 1) * 0.55 * (1 - u / 0.2))[..., None]
            f[:] = f * (1 - va) + np.array([1.0, .1, .15]) * va
        # крест
        cl = cross_layer(w, h, ease((u - 0.04) / 0.12), ease((u - 0.14) / 0.12))
        al = cl[..., 3:4]; f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - al) + cl[..., :3] * al
    enc.stdin.write((np.clip(f, 0, 1) * 255).astype(np.uint8).tobytes()); n += 1
enc.stdin.close(); enc.wait(); dec.wait()
print('кадров:', n, '→', OUT)
