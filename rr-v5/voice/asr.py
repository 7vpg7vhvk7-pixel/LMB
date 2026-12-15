"""Распознавание русской речи с метками времени слов (sherpa-onnx, zipformer-ru).
Использование: python3 asr.py <папка модели> <аудио> <words.json>"""
import sys, json, subprocess, numpy as np, sherpa_onnx
M, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
rec = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f'{M}/encoder.onnx', decoder=f'{M}/decoder.onnx', joiner=f'{M}/joiner.onnx',
        tokens=f'{M}/tokens.txt', num_threads=4, decoding_method='greedy_search')
raw = subprocess.run(['ffmpeg','-nostdin','-v','error','-i',src,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
a = np.frombuffer(raw, np.float32); words = []; step = 16000*12; i = 0
while i < len(a):
    j = min(len(a), i + step)
    if j < len(a):
        w = a[j-16000*2:j+16000*2]; e = np.convolve(w**2, np.ones(1600)/1600, 'same'); j = j-16000*2+int(np.argmin(e))
    if j - i < 8000: break                      # слишком короткий хвост — пропускаем
    s = rec.create_stream(); s.accept_waveform(16000, a[i:j]); rec.decode_stream(s); r = s.result; cur = None
    for tok, ts in zip(r.tokens, r.timestamps):
        t = i/16000 + ts
        if tok.startswith('▁') or tok.startswith(' ') or cur is None:
            if cur: words.append(cur)
            cur = {'w': tok.replace('▁','').strip(), 's': round(t,3)}
        else: cur['w'] += tok
        cur['e'] = round(t + 0.08, 3)
    if cur: words.append(cur)
    i = j
for k in range(len(words)-1): words[k]['e'] = round(min(words[k+1]['s'], max(words[k]['e'], words[k]['s']+0.12)),3)
json.dump(words, open(out,'w',encoding='utf-8'), ensure_ascii=False)
print(' '.join(f"{w['w']}[{w['s']:.1f}]" for w in words))
