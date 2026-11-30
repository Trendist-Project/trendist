#!/usr/bin/env python3
"""릴스 소리: 공통 BGM(심장박동 킥 + E minor 패드 + 조여 오는 상승음 + 엔딩 히트)과 편마다의 효과음을 numpy로 직접 합성한다.
사용: python3 audio.py render <cues.json> <out.wav>   (cues.json = {"duration": 15.0, "cues": [[초, "이름", 음량], ...]})
필요: pip install numpy. 외부 샘플·음원을 쓰지 않아 라이선스 문제가 없다. 효과음은 낮고 부드럽게(3kHz 이하) 만든다."""
import json, sys
import numpy as np

SR = 44100
rng = np.random.default_rng(7)

def tt(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, d=0.2, floor=0.0):
    t = np.arange(n) / SR; e = np.exp(-t / max(d, 1e-3)); e[: int(a * SR)] *= np.linspace(0, 1, max(1, int(a * SR))); return e * (1 - floor) + floor * (t < d)
def lowpass(x, fc):  # 간단한 FFT 저역 통과
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f > fc] = 0; return np.fft.irfft(X, len(x))
def mx(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[: len(x)] += x
    return o
def put(buf, x, t0, gain=1.0):
    i = int(t0 * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += x[: j - i] * gain
def sine(f, d, a=0.004, dec=0.15):
    t = tt(d); return np.sin(2 * np.pi * f * t) * env(len(t), a, dec)
def sweep(f0, f1, d, dec=0.2):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d); ph = 2 * np.pi * np.cumsum(f) / SR; return np.sin(ph) * env(len(t), 0.003, dec)
def noise(d, dec=0.15, fc=3000): n = rng.standard_normal(int(d * SR)); return lowpass(n, fc) * env(len(n), 0.002, dec) * 0.5

# ---- 효과음 이름 → 소리 ----
def sfx(name):
    if name == 'whoosh': t = tt(0.5); n = lowpass(rng.standard_normal(len(t)), 2500) * np.sin(np.pi * t / 0.5) ** 2; return n * 0.5
    if name == 'hit': return mx(sweep(180, 50, 0.25, 0.09) * 0.9, noise(0.08, 0.03, 2500) * 0.5)
    if name == 'pop': return sweep(700, 320, 0.12, 0.05) * 0.7
    if name == 'ding': return (sine(1320, 0.6, 0.003, 0.22) + 0.5 * sine(1980, 0.6, 0.003, 0.16)) * 0.5
    if name == 'boom': return mx(sweep(120, 38, 0.9, 0.35) * 0.95, noise(0.35, 0.12, 1800) * 0.5)
    if name == 'zap': t = tt(0.3); f = 900 - 600 * (t / 0.3); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25 * env(len(t), 0.002, 0.1)
    if name == 'heal': return sum(sine(f, 0.5, 0.01, 0.25) * g for f, g in [(523, 0.5), (659, 0.5), (784, 0.5)]) * 0.5
    if name == 'levelup': x = np.zeros(int(0.9 * SR)); [put(x, sine(f, 0.4, 0.004, 0.2), k * 0.12) for k, f in enumerate([523, 659, 784, 1047])]; return x * 0.5
    if name == 'tick': return sine(1500, 0.05, 0.001, 0.015) * 0.5
    if name == 'shield': t = tt(0.8); return sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 6 * t)) for f in (440, 554, 659)) * env(len(t), 0.05, 0.4) * 0.18
    if name == 'swirl': t = tt(0.6); return np.sin(2 * np.pi * (300 + 200 * np.sin(2 * np.pi * 3 * t)) * t + 5 * np.sin(2 * np.pi * 5 * t)) * env(len(t), 0.02, 0.3) * 0.3
    if name == 'lock': return mx(sine(240, 0.18, 0.002, 0.06), noise(0.05, 0.02, 2500)) * 0.7
    if name == 'coin': return mx(sine(988, 0.08, 0.002, 0.05), sine(1319, 0.3, 0.002, 0.14)) * 0.5
    if name == 'roar': t = tt(0.9); return mx(lowpass(rng.standard_normal(len(t)), 700) * env(len(t), 0.08, 0.5) * 0.8, sweep(90, 60, 0.9, 0.5) * 0.4)
    if name == 'splash': return noise(0.5, 0.18, 2800) * 0.9
    if name == 'zapbig': return mx(sweep(1200, 90, 0.5, 0.18) * 0.6, noise(0.2, 0.06, 2800) * 0.5)
    raise SystemExit('알 수 없는 효과음: ' + name)

# ---- 공통 BGM: 어두운 서스펜스(116bpm, E minor), 끝(길이-1.6초)에 히트 ----
def bgm(dur):
    n = int(dur * SR); b = np.zeros(n); beat = 60 / 116
    k = 0
    while k * beat < dur:  # 심장박동(쿵-쿵)
        put(b, sweep(62, 38, 0.3, 0.12) * 0.95, k * beat); put(b, sweep(58, 36, 0.25, 0.10) * 0.55, k * beat + beat * 0.30); k += 1
    t = tt(dur)
    pad = sum(np.sin(2 * np.pi * f * t + p) for f, p in [(82.4, 0), (123.5, 1), (164.8, 2), (82.9, 0.5), (196.0, 3)]) * 0.07
    pad *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.22 * t); pad *= np.clip(t / 1.2, 0, 1); b += lowpass(pad, 900)
    notes = [329.6, 392.0, 493.9, 659.3]  # E4 G4 B4 E5 아르페지오(조금씩 커짐)
    s = beat / 2; i = 0
    while 1.6 + i * s < dur - 1.7:
        tg = 1.6 + i * s; g = 0.03 + 0.07 * min(1, tg / (dur - 3)); put(b, lowpass(sine(notes[i % 4], 0.5, 0.004, 0.18), 2400), tg, g); i += 1
    r0 = dur - 4.4; rl = 2.8  # 조여 오는 상승음
    if r0 > 0:
        tr = tt(rl); riser = lowpass(rng.standard_normal(len(tr)), 2800) * (tr / rl) ** 2 * 0.25; put(b, riser, r0)
    h0 = dur - 1.6  # 엔딩 히트
    put(b, mx(sweep(110, 36, 1.4, 0.55) * 0.9, noise(0.5, 0.16, 2200) * 0.6), h0)
    b[:int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR)); b[-int(0.18 * SR):] *= np.linspace(1, 0, int(0.18 * SR))
    return b

def render(spec, out):
    dur = float(spec['duration']); mix = bgm(dur) * 0.62; sfxbuf = np.zeros(len(mix))
    for c in spec.get('cues', []):
        t0, name = c[0], c[1]; vol = c[2] if len(c) > 2 else 1.0
        put(sfxbuf, lowpass(sfx(name), 3200), t0, 0.5 * vol)
    m = mix + sfxbuf; m /= max(1.0, np.max(np.abs(m)) / 0.92)
    st = np.stack([m, m], 1); import wave
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())

if __name__ == '__main__':
    if len(sys.argv) >= 4 and sys.argv[1] == 'render':
        render(json.load(open(sys.argv[2])), sys.argv[3]); print('ok', sys.argv[3])
    else:
        raise SystemExit(__doc__)
