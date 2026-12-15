"""Synthesize the library's cinematic SFX kit into public/sfx/*.wav (48 kHz stereo).

Run:  "C:/Users/PC/Documents/Video Studio/.venv/Scripts/python.exe" -I -X utf8 scripts/make_sfx.py
Deterministic (fixed seed), so re-running gives identical files.

Sounds (names are what catalog cues reference):
  whoosh_air   soft, wide air whoosh for entrances / slides
  whoosh_deep  low, heavy sweep for full-screen reveals and transitions
  sub_hit      deep cinematic impact with a short tail (big numbers, slams)
  shimmer      glassy bell cluster with long decay (reveals, highlights)
  glint        tiny bright sparkle (accent words, chip pops)
  tick         soft muted click (counter steps, list items)
  riser        tension build, ~1.2 s, ends at the hit
  swell        reversed-cymbal swell, ~0.9 s, peaks at its end
"""
import os
import numpy as np
import soundfile as sf

SR = 48000
rng = np.random.default_rng(11)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "sfx")


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def bandsweep(n, f0, f1, q=0.25):
    """Noise through a band-pass whose centre sweeps f0 -> f1 (STFT shaping)."""
    noise = rng.standard_normal(n + 2048)
    hop, win = 256, 1024
    out = np.zeros(n + 2048)
    w = np.hanning(win)
    freqs = np.fft.rfftfreq(win, 1 / SR)
    for st in range(0, n, hop):
        p = st / max(1, n)
        fc = f0 * (f1 / f0) ** p
        g = np.exp(-0.5 * ((freqs - fc) / (fc * q * 4)) ** 2)
        out[st:st + win] += np.fft.irfft(np.fft.rfft(noise[st:st + win] * w) * g) * w
    return out[:n]


def lowpass(x, cutoff):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec *= 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(spec, len(x))


def reverb(x, secs=1.4, mix=0.25, seed=0):
    """Cheap stereo room: convolve with decaying noise, different per channel."""
    r = np.random.default_rng(seed)
    n = int(SR * secs)
    t = np.arange(n) / SR
    outs = []
    for ch in range(2):
        ir = r.standard_normal(n) * np.exp(-t * 4.5 / secs)
        ir = lowpass(ir, 6000 - ch * 800)
        ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
        m = len(x) + n
        wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)  # FFT convolution
        dry = np.pad(x, (0, n))
        outs.append(dry * (1 - mix) + wet * mix * 3)
    return np.stack(outs, 1)


def stereo(x, width=0.0):
    """Mono -> stereo with a tiny Haas delay for width."""
    d = int(SR * 0.012 * width)
    left = np.pad(x, (0, d))
    right = np.pad(x, (d, 0))
    return np.stack([left, right], 1)


def fit(x, peak):
    x = x if x.ndim == 2 else stereo(x)
    # trim trailing near-silence, short fade at the end
    e = np.max(np.abs(x), 1)
    last = np.nonzero(e > 1e-4 * e.max())[0][-1] + 1
    x = x[:last]
    f = min(len(x), int(SR * 0.05))
    x[-f:] *= np.linspace(1, 0, f)[:, None]
    return norm(x, peak)


def whoosh_air():
    n = int(SR * 0.7)
    x = bandsweep(n, 500, 4200, 0.3) * np.sin(np.linspace(0, np.pi, n)) ** 2.2
    return fit(reverb(norm(x), 0.9, 0.2, 1), 0.55)


def whoosh_deep():
    n = int(SR * 0.95)
    u = np.linspace(0, 1, n)
    x = bandsweep(n, 120, 1600, 0.35) * np.sin(np.pi * u ** 1.2) ** 1.6  # peak a little late
    t = np.arange(n) / SR
    rumble = np.sin(2 * np.pi * np.cumsum(45 + 40 * t) / SR) * np.sin(np.linspace(0, np.pi, n)) * 0.5
    return fit(reverb(norm(x) + rumble, 1.2, 0.25, 2), 0.8)


def sub_hit():
    n = int(SR * 1.6)
    t = np.arange(n) / SR
    f = 62 * np.exp(-t * 5) + 34
    body = np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6) * 1.8)
    crack = lowpass(rng.standard_normal(n), 2500) * np.exp(-t * 28) * 0.35
    return fit(reverb(body + crack, 2.0, 0.22, 3), 0.95)


def bell(f, dur, decay, detune=0.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    partials = [(1, 1), (2.0, 0.35), (2.76, 0.3), (5.4, 0.12)]
    return sum(a * np.sin(2 * np.pi * f * (m + detune) * t) for m, a in partials) * np.exp(-t * decay)


def shimmer():
    n = int(SR * 2.2)
    x = np.zeros(n)
    for i, (f, d) in enumerate([(1760, 2.0), (2217, 2.3), (2637, 2.6), (3520, 3.0)]):
        b = bell(f, 2.0, d, 0.002 * i)
        off = int(SR * 0.035 * i)
        x[off:off + len(b)] += b[: n - off] * (0.9 - 0.12 * i)
    att = int(SR * 0.01)
    x[:att] *= np.linspace(0, 1, att)
    return fit(reverb(x, 2.4, 0.35, 4), 0.45)


def glint():
    x = bell(3136, 0.6, 9) + bell(4699, 0.6, 11) * 0.5
    return fit(reverb(x, 1.0, 0.3, 5), 0.4)


def tick():
    n = int(SR * 0.06)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 140) + lowpass(rng.standard_normal(n), 5000) * np.exp(-t * 260) * 0.4
    return fit(stereo(x), 0.35)


def riser(dur=1.2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * np.cumsum(f0 * 4 ** (t / dur)) / SR) for f0 in (110, 110.7, 165))
    nz = bandsweep(n, 300, 7000, 0.3)
    x = (norm(tone) * 0.5 + norm(nz) * 0.7) * (t / dur) ** 2.2
    x[-int(SR * 0.01):] *= np.linspace(1, 0, int(SR * 0.01))
    return norm(stereo(x, 0.6), 0.7)  # no trim/fade: it must end exactly on the hit


def swell(dur=0.9):
    n = int(SR * dur)
    t = np.arange(n) / SR
    cym = lowpass(rng.standard_normal(n), 9000) - lowpass(rng.standard_normal(n), 2500) * 0.6
    x = cym * (t / dur) ** 3
    x[-int(SR * 0.008):] *= np.linspace(1, 0, int(SR * 0.008))
    return norm(stereo(x, 0.8), 0.5)


KIT = dict(
    whoosh_air=whoosh_air, whoosh_deep=whoosh_deep, sub_hit=sub_hit, shimmer=shimmer,
    glint=glint, tick=tick, riser=riser, swell=swell,
)

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, fn in KIT.items():
        x = fn()
        sf.write(os.path.join(OUT, f"{name}.wav"), x.astype(np.float32), SR, subtype="PCM_16")
        print(f"{name:12s} {len(x) / SR:5.2f}s")
