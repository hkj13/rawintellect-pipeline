"""Synthesize royalty-free music beds and sound effects for DatanerdzAI reels.

Usage:
  python datanerdzai/audio.py sfx --out public/dnz-sfx
  python datanerdzai/audio.py music --style house --seconds 19 --out public/dnz-01/music.wav

Everything is generated from scratch with numpy, so there is no licensing risk.
Each reel gets its own style (tempo, key, drums, instruments) so no two sound alike.
"""

import argparse
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter

SR = 44100
rng = np.random.default_rng(11)


# ---------- building blocks ----------
def t_(sec):
    return np.arange(int(sec * SR)) / SR


def lp(x, hz, order=2):
    b, a = butter(order, min(hz, SR / 2 - 100) / (SR / 2), "low")
    return lfilter(b, a, x)


def hp(x, hz, order=2):
    b, a = butter(order, hz / (SR / 2), "high")
    return lfilter(b, a, x)


def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], "band")
    return lfilter(b, a, x)


def sweep_filter(x, f0, f1, kind="low", blocks=64):
    """Filter in blocks with a cutoff moving from f0 to f1 (log scale)."""
    out = np.zeros_like(x)
    n = len(x)
    edges = np.linspace(0, n, blocks + 1).astype(int)
    zi = None
    for i in range(blocks):
        f = f0 * (f1 / f0) ** (i / max(1, blocks - 1))
        b, a = butter(2, np.clip(f, 30, SR / 2 - 200) / (SR / 2), kind)
        seg = x[edges[i] : edges[i + 1]]
        if zi is None or len(zi) != max(len(a), len(b)) - 1:
            zi = np.zeros(max(len(a), len(b)) - 1)
        y, zi = lfilter(b, a, seg, zi=zi)
        out[edges[i] : edges[i + 1]] = y
    return out


def env(n, a=0.005, d=0.1, s=0.0, r=0.05, hold=0.0):
    a_n, d_n, h_n, r_n = int(a * SR), int(d * SR), int(hold * SR), int(r * SR)
    e = np.concatenate([
        np.linspace(0, 1, max(1, a_n)),
        np.linspace(1, s, max(1, d_n)),
        np.full(h_n, s),
        np.linspace(s, 0, max(1, r_n)),
    ])
    if len(e) < n:
        e = np.concatenate([e, np.zeros(n - len(e))])
    return e[:n]


def expdecay(n, tau):
    return np.exp(-np.arange(n) / (tau * SR))


def saw(f, t):
    ph = (f * t) % 1.0
    return 2 * ph - 1


def square(f, t, duty=0.5):
    return np.where((f * t) % 1.0 < duty, 1.0, -1.0)


def tri(f, t):
    return 2 * np.abs(2 * ((f * t) % 1.0) - 1) - 1


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return (x / m * peak).astype(np.float32)


def reverb(x, mix=0.25, size=1.0):
    """Small Schroeder reverb: parallel combs then allpasses."""
    out = np.zeros(len(x) + int(SR * 1.5 * size))
    xp = np.concatenate([x, np.zeros(len(out) - len(x))])
    for d, g in [(0.0297, 0.77), (0.0371, 0.75), (0.0411, 0.73), (0.0437, 0.71)]:
        dn = int(d * SR * size)
        b = np.zeros(dn + 1); b[0] = 1
        a = np.zeros(dn + 1); a[0] = 1; a[dn] = -g
        out += lfilter(b, a, xp)
    for d, g in [(0.005, 0.7), (0.0017, 0.7)]:
        dn = int(d * SR)
        b = np.zeros(dn + 1); b[0] = -g; b[dn] = 1
        a = np.zeros(dn + 1); a[0] = 1; a[dn] = -g
        out = lfilter(b, a, out)
    out = lp(out, 6000)
    wet = out / (np.max(np.abs(out)) or 1) * np.max(np.abs(x))
    return xp * (1 - mix) + wet * mix


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------- drums ----------
def kick(punch=1.0, tone=50, dur=0.45):
    t = t_(dur)
    f = tone + 110 * punch * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * expdecay(len(t), 0.16)
    click = hp(rng.standard_normal(len(t)), 2000) * expdecay(len(t), 0.004) * 0.3
    return body + click


def snare(dur=0.3, tone=190, noise=0.8):
    t = t_(dur)
    body = np.sin(2 * np.pi * tone * t) * expdecay(len(t), 0.05)
    n = bp(rng.standard_normal(len(t)), 1500, 9000) * expdecay(len(t), 0.09) * noise
    return body * 0.6 + n


def clap(dur=0.35):
    n = len(t_(dur))
    noise = bp(rng.standard_normal(n), 900, 5000)
    e = np.zeros(n)
    for off in (0, 0.011, 0.022):
        o = int(off * SR)
        e[o:] += expdecay(n - o, 0.008 if off < 0.02 else 0.08)
    return noise * e


def hat(dur=0.06, open_=False):
    n = len(t_(0.35 if open_ else dur))
    x = hp(rng.standard_normal(n), 7000)
    return x * expdecay(n, 0.12 if open_ else 0.018)


def tick_clock():
    n = len(t_(0.05))
    x = bp(rng.standard_normal(n), 2500, 6000) * expdecay(n, 0.004)
    x += np.sin(2 * np.pi * 3200 * t_(0.05)) * expdecay(n, 0.006) * 0.5
    return x


def tom(f=110, dur=0.5):
    t = t_(dur)
    fr = f * (1 + 0.5 * np.exp(-t / 0.05))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * expdecay(len(t), 0.18)


# ---------- instruments ----------
def pluck(f, dur=0.3, bright=4000):
    t = t_(dur)
    x = saw(f, t) + 0.5 * saw(f * 1.006, t)
    x = lp(x, bright) * env(len(t), 0.002, dur * 0.8, 0, 0.02)
    return x


def keys(f, dur=0.6):
    """Electric-piano-ish: sine with a bell partial and tremolo."""
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * f * 2 * t) * expdecay(len(t), 0.15)
    x += 0.12 * np.sin(2 * np.pi * f * 3.98 * t) * expdecay(len(t), 0.05)
    x *= (1 + 0.15 * np.sin(2 * np.pi * 5 * t)) * expdecay(len(t), dur * 0.6)
    return x * env(len(t), 0.004, 0.01, 1, 0.08, dur - 0.1)


def piano(f, dur=1.2):
    t = t_(dur)
    x = sum((1 / (k ** 1.3)) * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * expdecay(len(t), 0.9 / k) for k in range(1, 7))
    return x * env(len(t), 0.003, 0.01, 1, 0.1, dur - 0.12)


def marimba(f, dur=0.35):
    t = t_(dur)
    x = np.sin(2 * np.pi * f * t) * expdecay(len(t), 0.18) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * expdecay(len(t), 0.03)
    return x


def pad(freqs, dur, cutoff=1800, det=0.004):
    t = t_(dur)
    x = np.zeros(len(t))
    for f in freqs:
        for d in (-det, 0, det):
            x += saw(f * (1 + d), t + rng.uniform(0, 1))
    x = lp(x, cutoff) / (len(freqs) * 3)
    return x * env(len(t), min(0.6, dur / 3), 0.1, 1, min(0.8, dur / 3), dur)


def bass(f, dur, kind="sine", cutoff=600):
    t = t_(dur)
    if kind == "saw":
        x = lp(saw(f, t), cutoff)
    elif kind == "square":
        x = lp(square(f, t), cutoff)
    else:
        x = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    return x * env(len(t), 0.005, 0.05, 0.8, 0.04, max(0, dur - 0.1))


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[: j - i] * gain


# chord progressions as MIDI roots + quality
PROGS = {
    "am": [(57, "m"), (53, "M"), (48, "M"), (55, "M")],  # Am F C G
    "dm": [(50, "m"), (46, "M"), (53, "M"), (48, "M")],  # Dm Bb F C
    "c": [(48, "M"), (55, "M"), (57, "m"), (53, "M")],  # C G Am F
    "em": [(52, "m"), (48, "M"), (55, "M"), (50, "M")],  # Em C G D
    "fm": [(53, "m"), (49, "M"), (56, "M"), (51, "M")],  # Fm Db Ab Eb
}


def chord(root, q):
    third = 3 if q == "m" else 4
    return [root, root + third, root + 7]


def music(style: str, seconds: float) -> np.ndarray:
    L = seconds + 0.5
    buf = np.zeros(int(L * SR))
    drums = np.zeros_like(buf)
    cfg = {
        "house": (122, "am"), "boombap": (90, "dm"), "emotive": (76, "c"), "pop": (112, "c"),
        "ticking": (128, "fm"), "synthwave": (100, "em"), "lofi": (80, "dm"), "cinematic": (96, "am"), "smooth": (84, "c"), "tech": (92, "am"),
    }[style]
    bpm, key = cfg
    beat = 60 / bpm
    bar = beat * 4
    prog = PROGS[key]
    nbars = int(L / bar) + 1
    duck = np.ones_like(buf)  # sidechain envelope from kicks

    def sidechain(at, depth=0.6, rel=0.18):
        i = int(at * SR)
        n = int(rel * SR)
        if i >= len(duck):
            return
        seg = 1 - depth * np.exp(-np.arange(n) / (0.06 * SR))
        j = min(len(duck), i + n)
        duck[i:j] = np.minimum(duck[i:j], seg[: j - i])

    for b in range(nbars):
        t0 = b * bar
        root, q = prog[b % 4]
        notes = chord(root, q)
        if style == "house":
            for k in range(4):
                place(drums, kick(1.0, 48), t0 + k * beat, 0.9); sidechain(t0 + k * beat)
                place(drums, hat(open_=True), t0 + k * beat + beat / 2, 0.18)
                if k in (1, 3):
                    place(drums, clap(), t0 + k * beat, 0.45)
            for k in range(8):
                place(buf, bass(midi(root - 12), beat / 2 * 0.9, "saw", 500), t0 + k * beat / 2 + beat / 4, 0.35)
            for s in (0, 1.5, 3):  # off-beat chord stabs
                for n in notes:
                    place(buf, pluck(midi(n + 12), 0.22, 3000), t0 + s * beat + beat / 2, 0.16)
        elif style == "boombap":
            sw = beat * 0.08
            for k, at in enumerate([0, 1.75, 2.5]):
                place(drums, kick(0.8, 52), t0 + at * beat, 0.9)
            for at in (1, 3):
                place(drums, snare(0.3, 180, 0.9), t0 + at * beat, 0.5)
            for k in range(8):
                place(drums, hat(), t0 + k * beat / 2 + (sw if k % 2 else 0), 0.16)
            for n in notes + [notes[0] + 10]:
                place(buf, keys(midi(n), bar * 0.95), t0, 0.16)
            place(buf, bass(midi(root - 24), beat * 1.5), t0, 0.45)
            place(buf, bass(midi(root - 24), beat * 1.0), t0 + 2.5 * beat, 0.4)
        elif style == "emotive":
            arp = notes + [notes[0] + 12, notes[1] + 12, notes[0] + 12, notes[2], notes[1]]
            for k, n in enumerate(arp):
                place(buf, piano(midi(n + 12), 1.4), t0 + k * beat / 2, 0.16)
            place(buf, piano(midi(root - 12), bar), t0, 0.22)
            place(buf, pad([midi(n) for n in notes], bar + 0.3, 1200), t0, 0.22)
            if t0 > L * 0.45:  # lift in the second half
                for k in range(4):
                    place(drums, kick(0.5, 55), t0 + k * beat, 0.5)
                for k in (1, 3):
                    place(drums, clap(), t0 + k * beat, 0.18)
        elif style == "pop":
            mel = [0, 4, 7, 12, 7, 4, 9, 7]
            for k in range(4):
                place(drums, kick(0.9, 52), t0 + k * beat, 0.75); sidechain(t0 + k * beat, 0.4)
                if k in (1, 3):
                    place(drums, clap(), t0 + k * beat, 0.4)
            for k in range(8):
                place(drums, hat(0.04), t0 + k * beat / 2 + beat / 4, 0.12)
                place(buf, marimba(midi(root + 12 + mel[k] - (3 if q == "m" and mel[k] == 4 else 0))), t0 + k * beat / 2, 0.22)
            place(buf, bass(midi(root - 12), beat * 0.9, "square", 400), t0, 0.3)
            place(buf, bass(midi(root - 12), beat * 0.9, "square", 400), t0 + 2 * beat, 0.3)
            place(buf, pad([midi(n + 12) for n in notes], bar, 2200), t0, 0.08)
        elif style == "ticking":
            for k in range(16):
                place(drums, tick_clock(), t0 + k * beat / 4, 0.25 if k % 4 == 0 else 0.12)
            place(drums, kick(1.2, 45, 0.6), t0, 0.9)
            place(drums, kick(1.2, 45, 0.6), t0 + 2.5 * beat, 0.6)
            for k in range(8):
                place(buf, bass(midi(root - 12), beat / 2 * 0.7, "saw", 350 + 150 * (b % 4)), t0 + k * beat / 2, 0.3)
            place(buf, pad([midi(n + 12) for n in notes], bar, 1000), t0, 0.12)
        elif style == "synthwave":
            for k in range(4):
                place(drums, kick(1.0, 50), t0 + k * beat, 0.8); sidechain(t0 + k * beat, 0.5)
            for at in (1, 3):
                place(drums, reverb(snare(0.4, 200, 1.0), 0.4)[: int(0.8 * SR)], t0 + at * beat, 0.45)
            arp = notes + [notes[0] + 12]
            for k in range(16):
                place(buf, pluck(midi(arp[k % 4] + 12), beat / 4 * 0.9, 2500 + 1500 * np.sin(b + k / 3)), t0 + k * beat / 4, 0.14)
            place(buf, pad([midi(n) for n in notes], bar, 1500, 0.008), t0, 0.16)
            for k in range(8):
                place(buf, bass(midi(root - 12), beat / 2 * 0.8, "saw", 450), t0 + k * beat / 2, 0.3)
        elif style == "lofi":
            sw = beat * 0.12
            place(drums, lp(kick(0.6, 55), 1500), t0, 0.7)
            place(drums, lp(kick(0.6, 55), 1500), t0 + 2.6 * beat, 0.55)
            for at in (1, 3):
                place(drums, lp(snare(0.25, 200, 0.7), 4000), t0 + at * beat, 0.35)
            for k in range(8):
                place(drums, lp(hat(0.05), 9000), t0 + k * beat / 2 + (sw if k % 2 else 0), 0.1)
            seventh = notes + [root + (10 if q == "m" else 11)]
            for n in seventh:
                place(buf, lp(keys(midi(n), bar), 2000), t0, 0.15)
            place(buf, bass(midi(root - 24), beat * 1.8), t0, 0.4)
            place(buf, bass(midi(root - 24 + 7), beat * 1.5), t0 + 2 * beat, 0.3)
        elif style == "smooth":
            # warm pads and a soft sub only: nothing percussive that could sound like an effect
            place(buf, pad([midi(n) for n in notes] + [midi(notes[1] + 12)], bar + 0.6, 1100, 0.005), t0, 0.32)
            place(buf, bass(midi(root - 24), bar * 0.95), t0, 0.35)
            for k in range(8):
                place(drums, lp(hat(0.03), 7000), t0 + k * beat / 2 + beat / 4, 0.035)
        elif style == "tech":
            # steady pulse for explainers: muted bass pulse, airy pad, soft kick on 1 and 3
            for k in (0, 2):
                place(drums, lp(kick(0.5, 50), 900), t0 + k * beat, 0.45); sidechain(t0 + k * beat, 0.3)
            for k in range(8):
                place(buf, lp(bass(midi(root - 12), beat / 2 * 0.6, "saw", 300), 500), t0 + k * beat / 2, 0.22)
            place(buf, pad([midi(n + 12) for n in notes], bar + 0.5, 1400, 0.006), t0, 0.2)
        elif style == "cinematic":
            place(buf, pad([midi(n) for n in notes] + [midi(root - 12)], bar + 0.4, 900 + 300 * b, 0.006), t0, 0.28)
            for k in range(4):
                place(drums, tom(70 + 5 * (k % 2)), t0 + k * beat, 0.35 + 0.08 * b)
            if b % 2 == 1:
                for k in range(4):
                    place(drums, tom(140), t0 + 3 * beat + k * beat / 4, 0.25)
            for k in range(8):
                place(buf, pluck(midi(notes[k % 3] + 24), 0.3, 2500), t0 + k * beat / 2, 0.08 + 0.01 * b)

    if style == "lofi":  # vinyl crackle and dust
        crackle = (rng.random(len(buf)) > 0.9995) * rng.standard_normal(len(buf)) * 0.4
        buf += lp(crackle, 5000) + lp(rng.standard_normal(len(buf)) * 0.01, 2000)
        buf = lp(buf, 4500)

    mix = reverb(buf, 0.18)[: len(buf)] * duck + drums
    fade_in, fade_out = int(0.4 * SR), int(1.2 * SR)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)
    mix = np.tanh(mix / (np.max(np.abs(mix)) or 1) * 1.4)
    st = np.stack([mix, np.roll(mix, int(0.012 * SR)) * 0.95 + mix * 0.05], axis=1)  # cheap width
    return norm(st, 0.85)


# ---------- sound effects ----------
def sfx_bank() -> dict:
    s = {}
    n = lambda sec: rng.standard_normal(len(t_(sec)))
    # whooshes
    x = n(0.55); s["whoosh"] = norm(sweep_filter(x, 300, 6000, "low") * np.sin(np.linspace(0, np.pi, len(x))) ** 2)
    x = n(0.8); s["whoosh_low"] = norm(sweep_filter(x, 1500, 150, "low") * np.sin(np.linspace(0, np.pi, len(x))) ** 1.5)
    x = n(0.25); s["swish"] = norm(sweep_filter(x, 1500, 9000, "high") * np.sin(np.linspace(0, np.pi, len(x))))
    x = n(0.18); s["whip"] = norm(bp(x, 2000, 8000) * np.linspace(1, 0, len(x)) ** 2 * np.linspace(0, 1, len(x)) ** 0.2)
    # riser and reverse cymbal
    t = t_(1.4); x = sweep_filter(n(1.4), 200, 9000, "low") * np.linspace(0, 1, len(t)) ** 2
    x += 0.3 * np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / 1.4) ** 2) / SR) * np.linspace(0, 1, len(t)) ** 2
    s["riser"] = norm(x)
    x = hp(n(1.0), 5000) * np.linspace(0, 1, len(t_(1.0))) ** 3; s["reverse"] = norm(x)
    # impacts
    t = t_(1.2); sub = np.sin(2 * np.pi * np.cumsum(30 + 90 * np.exp(-t / 0.08)) / SR) * expdecay(len(t), 0.4)
    s["impact"] = norm(sub + lp(n(1.2), 2000) * expdecay(len(t), 0.06) * 0.6)
    t = t_(0.7); s["boom_soft"] = norm(lp(np.sin(2 * np.pi * np.cumsum(45 + 60 * np.exp(-t / 0.05)) / SR) * expdecay(len(t), 0.25), 400))
    t = t_(0.4); s["stamp"] = norm(kick(0.6, 70, 0.4) * 0.8 + bp(n(0.4), 300, 3000) * expdecay(len(t), 0.03))
    # UI
    t = t_(0.04); s["click"] = norm(np.sin(2 * np.pi * 1800 * t) * expdecay(len(t), 0.004) + hp(n(0.04), 3000) * expdecay(len(t), 0.002) * 0.4)
    s["tick"] = norm(tick_clock())
    for i in range(3):
        t = t_(0.07); x = bp(n(0.07), 1200 + 600 * i, 7000) * expdecay(len(t), 0.008) + np.sin(2 * np.pi * (300 + 60 * i) * t) * expdecay(len(t), 0.01) * 0.6
        s[f"key{i}"] = norm(x, 0.7)
    t = t_(0.15); s["pop"] = norm(np.sin(2 * np.pi * np.cumsum(300 + 900 * (t / 0.15)) / SR) * expdecay(len(t), 0.04))
    t = t_(0.2); s["pop2"] = norm(np.sin(2 * np.pi * np.cumsum(900 - 500 * (t / 0.2)) / SR) * expdecay(len(t), 0.05))
    # bells
    def bell(f, dur=1.4):
        t = t_(dur)
        return sum(a * np.sin(2 * np.pi * f * r * t) * expdecay(len(t), dur * d) for r, a, d in [(1, 1, 0.5), (2.76, 0.4, 0.2), (5.4, 0.2, 0.1), (8.9, 0.1, 0.05)])
    s["ding"] = norm(reverb(bell(1318.5), 0.3))
    x = np.zeros(int(1.6 * SR))
    for k, f in enumerate([1046.5, 1318.5, 1568.0, 2093.0]):
        place(x, bell(f, 1.2), k * 0.08, 0.8)
    s["success"] = norm(reverb(x, 0.3))
    x = np.zeros(int(0.6 * SR)); place(x, bell(880, 0.4), 0); place(x, bell(1318.5, 0.5), 0.12); s["notif"] = norm(x)
    # glitch: crushed square bursts
    x = np.zeros(int(0.5 * SR))
    for k in range(9):
        f = rng.uniform(80, 1200); d = rng.uniform(0.02, 0.06)
        place(x, square(f, t_(d)) * rng.uniform(0.3, 1), rng.uniform(0, 0.45))
    x = np.round(x * 4) / 4; s["glitch"] = norm(hp(x, 120))
    t = t_(0.35); s["zap"] = norm(square(1, t) * 0 + np.sin(2 * np.pi * np.cumsum(2500 * np.exp(-t / 0.08) + 100) / SR) * expdecay(len(t), 0.1))
    # paper / page flip
    t = t_(0.35); s["paper"] = norm(bp(n(0.35), 800, 6000) * (np.abs(np.sin(np.linspace(0, 5 * np.pi, len(t)))) ** 3) * expdecay(len(t), 0.15))
    # counter roll: fast ticks speeding up
    x = np.zeros(int(1.3 * SR)); at = 0; gap = 0.09
    while at < 1.2:
        place(x, tick_clock(), at, 0.8); at += gap; gap = max(0.025, gap * 0.9)
    s["counter"] = norm(x)
    # bass drop and heart thump
    t = t_(1.0); s["drop"] = norm(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t / 0.35) + 30) / SR) * expdecay(len(t), 0.5))
    # shimmer (logo reveal)
    x = np.zeros(int(1.8 * SR))
    for k, f in enumerate([1567.98, 1975.53, 2349.32, 2637.02, 3135.96]):
        place(x, bell(f, 1.0) * 0.5, k * 0.05)
    s["shimmer"] = norm(reverb(x, 0.45))
    # mouse/check mark
    t = t_(0.12); s["check"] = norm(np.sin(2 * np.pi * 1200 * t) * expdecay(len(t), 0.03) + np.sin(2 * np.pi * 1800 * t) * expdecay(len(t), 0.02) * 0.5)
    # cross/error buzz
    t = t_(0.25); s["buzz"] = norm(lp(square(110, t) + square(116, t), 1800) * env(len(t), 0.005, 0.05, 0.6, 0.05, 0.12))
    # camera shutter (for "save")
    x = np.zeros(int(0.3 * SR)); place(x, hp(n(0.03), 2000) * expdecay(len(t_(0.03)), 0.005), 0); place(x, hp(n(0.05), 1500) * expdecay(len(t_(0.05)), 0.01), 0.07); s["shutter"] = norm(x)
    return s


def main():
    p = argparse.ArgumentParser()
    p.add_argument("what", choices=["sfx", "music"])
    p.add_argument("--style")
    p.add_argument("--seconds", type=float)
    p.add_argument("--out", required=True)
    a = p.parse_args()
    if a.what == "sfx":
        out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
        for k, v in sfx_bank().items():
            sf.write(out / f"{k}.wav", v, SR)
        print("sfx:", len(list(out.glob('*.wav'))))
    else:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        sf.write(a.out, music(a.style, a.seconds), SR)
        print("music", a.style, a.seconds)


if __name__ == "__main__":
    main()
